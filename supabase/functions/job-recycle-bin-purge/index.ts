import { createClient } from "npm:@supabase/supabase-js@2.105.4";

// WAWIS 15.41 — Kosz zleceń (Diagnostyka na komputerze): trwałe usunięcie karty z kosza razem z jej plikami
// oraz usunięcie plików, do których nie prowadzi żadna karta. Wzór: purge-service-visit (13.95).
// 15.42: akcja „preview” — linki ważne 10 minut do zdjęć i protokołów karty z kosza (tylko odczyt; przeglądarka nie
// widzi plików usuniętej karty, bo polityki Storage wymagają istniejącej karty — celowo bez zmian).
// Lista plików pochodzi wyłącznie z bazy (job_purge_prepare_v1541 / job_orphan_files_v1541) — nigdy z przeglądarki.
// Kolejność przy karcie: prepare (blokuje przywracanie) → Storage API → ponowne prepare = 0 plików → finalize
// (usuwa wpis kosza tylko, gdy w Storage nie ma już żadnego pliku tej karty).

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const uuidFolder = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/./i;
const BUCKETS = ["job-photos", "job-protocols", "job-protocol-signatures"];
const MAX_FILES = 5000;
const PREVIEW_BUCKETS = ["job-photos", "job-protocols"];
const PREVIEW_SECONDS = 600;

type FileRef = { bucket: string; path: string };

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json; charset=utf-8" } });
}

function secret(name: string, fallback: string) {
  const direct = Deno.env.get(name) || "";
  if (direct) return direct;
  try {
    const parsed = JSON.parse(Deno.env.get(fallback) || "{}");
    return String(parsed.default || Object.values(parsed)[0] || "");
  } catch {
    return "";
  }
}

// Tylko trzy miejsca na pliki kart; przy karcie — tylko jej folder; przy plikach bez karty — folder z numerem karty.
function validFiles(value: unknown, prefix: string | null): FileRef[] | null {
  if (!Array.isArray(value) || value.length > MAX_FILES) return null;
  const files: FileRef[] = [];
  for (const item of value) {
    const bucket = String((item as FileRef)?.bucket || "");
    const path = String((item as FileRef)?.path || "");
    if (!BUCKETS.includes(bucket) || !path || path.includes("..") || path.startsWith("/")) return null;
    if (prefix ? !path.startsWith(prefix) : !uuidFolder.test(path)) return null;
    files.push({ bucket, path });
  }
  return files;
}

// deno-lint-ignore no-explicit-any
async function removeAll(admin: any, files: FileRef[]) {
  for (const bucket of BUCKETS) {
    const paths = files.filter((file) => file.bucket === bucket).map((file) => file.path);
    for (let index = 0; index < paths.length; index += 100) {
      const { error } = await admin.storage.from(bucket).remove(paths.slice(index, index + 100));
      if (error) return false;
    }
  }
  return true;
}

// To jedyne miejsce trwałego kasowania plików kart. Nigdy nie dawaj przeglądarce klucza serwisowego
// ani prawa kasowania w Storage.
Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (request.method !== "POST") return reply({ error: "Dozwolone tylko POST." }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL") || "";
    const anon = secret("SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEYS");
    const serviceKey = secret("SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEYS");
    if (!url || !anon || !serviceKey) return reply({ error: "Brak konfiguracji serwera." }, 503);
    const authorization = request.headers.get("Authorization") || "";
    if (!/^Bearer\s+\S+$/.test(authorization)) return reply({ error: "Zaloguj się ponownie." }, 401);
    const session = createClient(url, anon, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: identity, error: identityError } = await session.auth.getUser();
    if (identityError || !identity.user) return reply({ error: "Sesja wygasła." }, 401);
    // Konto z kodem z telefonu musi mieć sesję potwierdzoną kodem (aal2) — jak w purge-service-visit.
    const { data: mfaOk, error: mfaError } = await session.rpc("current_user_mfa_ok");
    if (mfaError || mfaOk !== true) return reply({ error: "Potwierdź logowanie kodem z telefonu." }, 403);
    const { data: profile, error: profileError } = await admin.from("profiles")
      .select("role").eq("id", identity.user.id).maybeSingle();
    if (profileError || profile?.role !== "Administrator") {
      return reply({ error: "Tylko administrator może nieodwracalnie usuwać karty i pliki." }, 403);
    }

    const body = await request.json().catch(() => ({})) as { action?: string; archiveId?: string; confirmation?: string };
    const actor = identity.user.id;

    // 15.42: podgląd — tylko odczyt, bez potwierdzenia usuwania. Lista plików wyłącznie z bazy.
    if (body.action === "preview") {
      const archiveId = String(body.archiveId || "").trim();
      if (!uuid.test(archiveId)) return reply({ error: "Nieprawidłowy wpis kosza." }, 400);
      const { data: plan, error: planError } = await admin.rpc("job_recycle_bin_preview_files_v1542", {
        p_archive_id: archiveId, p_actor_id: actor,
      });
      const jobId = String(plan?.jobId || "");
      if (planError || !uuid.test(jobId)) return reply({ error: planError?.message || "Nie udało się otworzyć podglądu." }, 409);
      const files = validFiles(plan.files, `${jobId}/`);
      if (!files || files.some((file) => !PREVIEW_BUCKETS.includes(file.bucket))) {
        return reply({ error: "Nieprawidłowy zakres plików podglądu." }, 409);
      }
      const urls: Record<string, string> = {};
      for (const bucket of PREVIEW_BUCKETS) {
        const paths = files.filter((file) => file.bucket === bucket).map((file) => file.path);
        if (!paths.length) continue;
        const { data: signed, error: signError } = await admin.storage.from(bucket).createSignedUrls(paths, PREVIEW_SECONDS);
        if (signError) return reply({ error: "Nie udało się przygotować podglądu plików." }, 502);
        for (const item of signed || []) {
          if (item?.signedUrl && !item.error && item.path) urls[`${bucket}/${item.path}`] = item.signedUrl;
        }
      }
      return reply({ ok: true, urls, expiresInSeconds: PREVIEW_SECONDS });
    }

    if (body.confirmation !== "PERMANENT_DELETE") return reply({ error: "Nieprawidłowe lub niepotwierdzone usunięcie." }, 400);

    if (body.action === "purge") {
      const archiveId = String(body.archiveId || "").trim();
      if (!uuid.test(archiveId)) return reply({ error: "Nieprawidłowy wpis kosza." }, 400);
      const prepareArgs = { p_archive_id: archiveId, p_actor_id: actor };
      const { data: plan, error: prepareError } = await admin.rpc("job_purge_prepare_v1541", prepareArgs);
      const jobId = String(plan?.jobId || "");
      if (prepareError || !uuid.test(jobId)) {
        return reply({ error: prepareError?.message || "Nie udało się rozpocząć bezpiecznego usuwania." }, 409);
      }
      const files = validFiles(plan.files, `${jobId}/`);
      if (!files) return reply({ error: "Nieprawidłowy zakres plików; operacja wstrzymana." }, 409);
      if (!(await removeAll(admin, files))) {
        return reply({ error: "Nie usunięto wszystkich plików. Karta została w koszu (przywracanie zablokowane). Ponów usuwanie." }, 503);
      }
      const { data: again, error: verifyError } = await admin.rpc("job_purge_prepare_v1541", prepareArgs);
      if (verifyError || !Array.isArray(again?.files) || again.files.length !== 0) {
        return reply({ error: "Nie potwierdzono usunięcia plików. Karta została w koszu. Ponów usuwanie." }, 503);
      }
      const { data: finished, error: finalizeError } = await admin.rpc("job_purge_finalize_v1541", {
        p_archive_id: archiveId, p_actor_id: actor, p_files_deleted: files.length,
      });
      if (finalizeError || finished !== true) {
        return reply({ error: "Pliki usunięte, ale wpis kosza został. Ponów usuwanie." }, 409);
      }
      return reply({ ok: true, deleted: true, files: files.length });
    }

    if (body.action === "orphans") {
      const { data: list, error: listError } = await admin.rpc("job_orphan_files_v1541", { p_actor_id: actor });
      if (listError) return reply({ error: listError.message || "Nie udało się sprawdzić plików." }, 409);
      const files = validFiles(list, null);
      if (!files) return reply({ error: "Nieprawidłowy zakres plików; operacja wstrzymana." }, 409);
      if (!files.length) return reply({ ok: true, files: 0 });
      if (!(await removeAll(admin, files))) return reply({ error: "Nie usunięto wszystkich plików. Ponów operację." }, 503);
      const { data: after, error: afterError } = await admin.rpc("job_orphan_files_v1541", { p_actor_id: actor });
      const left = new Set((Array.isArray(after) ? after : []).map((file: FileRef) => `${file.bucket}/${file.path}`));
      if (afterError || files.some((file) => left.has(`${file.bucket}/${file.path}`))) {
        return reply({ error: "Nie potwierdzono usunięcia plików. Ponów operację." }, 503);
      }
      await admin.rpc("job_orphan_files_audit_v1541", { p_actor_id: actor, p_files_deleted: files.length });
      return reply({ ok: true, files: files.length });
    }

    return reply({ error: "Nieznana operacja." }, 400);
  } catch (error) {
    console.error("job_recycle_bin_purge_error", error instanceof Error ? error.message : String(error));
    return reply({ error: "Nie udało się dokończyć operacji. Sprawdź kosz i ponów w razie potrzeby." }, 500);
  }
});
