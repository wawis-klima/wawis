// WAWIS 15.10 — SMS do administratora, gdy PUSH na jego telefonie się zatnie (brak potwierdzenia odbioru 15 min).
// Wywołuje wyłącznie zadanie bazy (private.run_push_stall_check_v1510) z jednorazowym kodem; funkcja przyjmuje
// zadanie tylko po potwierdzeniu kodu w bazie (claim_push_stall_alert_v1510, tylko service_role).
// SMS na numer serwisowy z ustawień SMS (decyzja właściciela: 606 553 984). Bez nowych sekretów (SMSAPI jak SMS-y serwisowe).
import { createClient } from "npm:@supabase/supabase-js@2";
import { buildPushStallSms, DEFAULT_ALERT_PHONE, normalizePhone, parsePushStallRun } from "./logic.ts";

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), { status, headers: { "Content-Type": "application/json" } });
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return json({ error: "Dozwolone tylko POST." }, 405);
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    if (!supabaseUrl || !serviceRoleKey) return json({ error: "Brak konfiguracji." }, 500);

    const run = parsePushStallRun(await request.json().catch(() => null));
    if (!run) return json({ error: "Zadanie nieautoryzowane." }, 403);

    const adminClient = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const claimed = await adminClient.rpc("claim_push_stall_alert_v1510", { p_run_id: run.runId, p_token: run.token });
    if (claimed.error) return json({ error: "Nie udało się potwierdzić zadania." }, 503);
    const alert = claimed.data as { userId?: string; oldestPushAt?: string; stalledCount?: number } | null;
    if (!alert || typeof alert !== "object") return json({ error: "Zadanie nieautoryzowane lub już wykonane." }, 403);

    const { data: settings } = await adminClient.from("sms_settings")
      .select("sender_name, service_phone").order("updated_at", { ascending: false }).limit(1).maybeSingle();
    const to = normalizePhone(settings?.service_phone || DEFAULT_ALERT_PHONE) || normalizePhone(DEFAULT_ALERT_PHONE);
    const message = buildPushStallSms({ oldestPushAt: alert.oldestPushAt, stalledCount: alert.stalledCount });
    const token = Deno.env.get("SMSAPI_ACCESS_TOKEN") || "";
    const result = token
      ? await sendSms({ token, to, message, from: String(settings?.sender_name || Deno.env.get("SMSAPI_SENDER") || "").trim() })
      : { ok: false, error: "Brakuje konfiguracji SMSAPI." };

    await adminClient.rpc("finish_push_stall_alert_v1510", {
      p_run_id: run.runId,
      p_token: run.token,
      p_result: { ...result, to: `${to.slice(0, 5)}…${to.slice(-3)}`, length: message.length },
    });
    return json({ ok: result.ok, ...(result.ok ? {} : { error: result.error }) }, result.ok ? 200 : 502);
  } catch (error) {
    console.error("push-stall-alert", error instanceof Error ? error.message : String(error));
    return json({ error: "Błąd wewnętrzny ostrzeżenia PUSH." }, 500);
  }
});

async function sendSms({ token, to, message, from }: { token: string; to: string; message: string; from: string }): Promise<{ ok: boolean; error?: string }> {
  try {
    const payload = new URLSearchParams({ to, message, format: "json", encoding: "utf-8" });
    if (from) payload.set("from", from);
    const response = await fetch("https://api.smsapi.pl/sms.do", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: payload,
      signal: AbortSignal.timeout(20000),
    });
    const text = await response.text();
    let parsed: Record<string, unknown> = {};
    try { parsed = text ? JSON.parse(text) : {}; } catch { parsed = {}; }
    const first = Array.isArray(parsed.list) ? (parsed.list[0] || {}) as Record<string, unknown> : {};
    if (!response.ok || parsed.error != null || first.error != null || !first.id) {
      const code = parsed.error ?? first.error ?? response.status;
      return { ok: false, error: `SMSAPI odrzuciło wiadomość (kod ${code}).` };
    }
    return { ok: true };
  } catch (error) {
    return { ok: false, error: `Nie udało się wysłać SMS: ${error instanceof Error ? error.message : String(error)}` };
  }
}
