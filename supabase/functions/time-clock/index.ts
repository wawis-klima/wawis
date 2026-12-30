// WAWIS 15.62 — rejestrator godzin przy wejściu (iPad). Zgoda właściciela 28.12.2026: „Bez konta, nowa funkcja”.
// Bez logowania (verify_jwt = false): wpuszcza wyłącznie losowy klucz urządzenia, który administrator może odłączyć.
// Zapisuje odbicie breloka, oddaje zegar z imionami do wyświetlenia i od 15.75 przyjmuje zdjęcie do odbicia (jeśli włączone).
// Raz dziennie, na wezwanie bazy, kasuje zdjęcia starsze niż 30 dni. Nie ma dostępu do klientów, montaży ani zapisanych godzin.
import { createClient } from "npm:@supabase/supabase-js@2";
import { describeDatabaseError, parseRequest, PHOTO_BUCKET, purgePhotos, savePhoto } from "./logic.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (payload: unknown, status = 200) => new Response(JSON.stringify(payload), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
});

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Nieobsługiwane żądanie.", retry: false }, 405);
  try {
    const parsed = parseRequest(await request.text());
    if (!parsed.ok) return json({ error: parsed.error, retry: false }, parsed.status);
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    if (!supabaseUrl || !serviceRoleKey) return json({ error: "Usługa chwilowo niedostępna.", retry: true }, 503);
    const client = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await client.rpc(parsed.rpc, parsed.args);
    if (error) {
      const failure = describeDatabaseError(error);
      if (failure.retry) console.error("time-clock", parsed.rpc, error.code, error.message);
      return json({ error: failure.error, retry: failure.retry }, failure.status);
    }
    if (parsed.rpc !== "work_time_photo_claim_v1575" && parsed.rpc !== "work_time_photos_due_v1575") return json(data);
    const files = client.storage.from(PHOTO_BUCKET);
    const store = {
      upload: async (path: string, image: Uint8Array) => ({ error: (await files.upload(path, image, { contentType: "image/jpeg", upsert: true, cacheControl: "0" })).error }),
      remove: async (paths: string[]) => ({ error: (await files.remove(paths)).error }),
      due: async () => ((await client.rpc("work_time_photos_due_v1575")).data as string[] | null) || [],
      purged: async (paths: string[]) => ({ error: (await client.rpc("work_time_photos_purged_v1575", { p_paths: paths })).error }),
    };
    const outcome = parsed.rpc === "work_time_photo_claim_v1575" ? await savePhoto(data, parsed.image, store) : await purgePhotos(data || [], store);
    if (outcome.status !== 200) console.error("time-clock", parsed.rpc, "storage");
    return json(outcome.body, outcome.status);
  } catch (error) {
    console.error("time-clock", error instanceof Error ? error.message : String(error));
    return json({ error: "Usługa chwilowo niedostępna.", retry: true }, 503);
  }
});
