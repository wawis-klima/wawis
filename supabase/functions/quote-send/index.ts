// WAWIS 15.07 — wysyłka wyceny do klienta: SMS z linkiem (SMSAPI) i e-mail z linkiem i PDF (Resend, biuro@wawis.pl).
// Tylko administrator z potwierdzonym logowaniem (current_user_is_admin: rola + MFA + brak blokady).
// Pierwsza wysyłka nadaje wycenie losowy kod linku i stan „wysłana”; przypomnienie — tylko do wysłanej bez odpowiedzi.
// Bez nowych sekretów: SMSAPI_ACCESS_TOKEN, RESEND_API_KEY (jak SMS-y serwisowe i protokoły).
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  buildQuoteEmail, buildQuoteSms, canSend, MAX_PDF_BASE64, MIN_SECONDS_BETWEEN_SENDS, newPublicToken, normalizeEmail,
  normalizePhone, quoteLink, safePdfFileName,
} from "./logic.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const FROM_EMAIL = "biuro@wawis.pl";
const FROM_HEADER = `WAWIS Klimatyzacja <${FROM_EMAIL}>`;

type ChannelResult = { ok: boolean; error?: string; skipped?: boolean };

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Dozwolona jest wyłącznie wysyłka POST." }, 405);
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    if (!supabaseUrl || !anonKey || !serviceRoleKey) return json({ error: "Brakuje konfiguracji serwera." }, 500);
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: request.headers.get("Authorization") || "" } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: authData, error: authError } = await userClient.auth.getUser();
    if (authError || !authData?.user) return json({ error: "Zaloguj się ponownie." }, 401);
    const { data: isAdmin, error: adminError } = await userClient.rpc("current_user_is_admin");
    if (adminError || isAdmin !== true) return json({ error: "Wyceny wysyła tylko administrator (z potwierdzonym logowaniem)." }, 403);
    const adminClient = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });

    const body = await request.json().catch(() => null) as Record<string, unknown> | null;
    if (!body) return json({ error: "Nieprawidłowe żądanie." }, 400);
    const kind = body.kind === "reminder" ? "reminder" : "send";
    const channels = (body.channels && typeof body.channels === "object" ? body.channels : {}) as Record<string, unknown>;
    const wantSms = channels.sms === true;
    const wantEmail = channels.email === true;
    if (!wantSms && !wantEmail) return json({ error: "Wybierz SMS albo e-mail." }, 400);
    const quoteId = String(body.quoteId || "");
    if (!/^[0-9a-f-]{36}$/i.test(quoteId)) return json({ error: "Nieznana wycena." }, 400);

    const { data: quote, error: quoteError } = await adminClient.from("quotes")
      .select("id, number, status, client_name, client_phone, client_email, valid_until, public_token, total_net")
      .eq("id", quoteId).maybeSingle();
    if (quoteError) return json({ error: "Nie udało się odczytać wyceny." }, 503);
    if (!quote) return json({ error: "Nie znaleziono wyceny." }, 404);
    const blocked = canSend(quote.status, kind);
    if (blocked) return json({ error: blocked }, 409);
    const { count: itemsCount } = await adminClient.from("quote_items").select("id", { count: "exact", head: true }).eq("quote_id", quote.id);
    if (!itemsCount) return json({ error: "Wycena nie ma pozycji." }, 409);

    const since = new Date(Date.now() - MIN_SECONDS_BETWEEN_SENDS * 1000).toISOString();
    const { count: recent } = await adminClient.from("quote_events").select("id", { count: "exact", head: true })
      .eq("quote_id", quote.id).in("kind", ["sent", "reminder"]).gte("created_at", since);
    if (recent) return json({ error: "Wycena została przed chwilą wysłana. Odczekaj pół minuty." }, 429);

    const phone = normalizePhone(quote.client_phone);
    const email = normalizeEmail(quote.client_email);
    if (wantSms && !phone) return json({ error: "Brak poprawnego numeru telefonu klienta (9 cyfr)." }, 422);
    if (wantEmail && !email) return json({ error: "Brak poprawnego adresu e-mail klienta." }, 422);
    const pdfBase64 = typeof body.pdfBase64 === "string" ? body.pdfBase64 : "";
    if (wantEmail && (!pdfBase64 || pdfBase64.length > MAX_PDF_BASE64 || !/^[A-Za-z0-9+/=]+$/.test(pdfBase64))) {
      return json({ error: "Nie udało się dołączyć PDF wyceny." }, 422);
    }

    let token = String(quote.public_token || "");
    if (!token) {
      token = newPublicToken();
      const { data: saved, error: tokenError } = await adminClient.from("quotes").update({ public_token: token })
        .eq("id", quote.id).is("public_token", null).select("public_token").maybeSingle();
      if (tokenError) return json({ error: "Nie udało się przygotować linku do wyceny." }, 500);
      if (!saved?.public_token) {
        const { data: again } = await adminClient.from("quotes").select("public_token").eq("id", quote.id).maybeSingle();
        token = String(again?.public_token || "");
        if (!token) return json({ error: "Nie udało się przygotować linku do wyceny." }, 500);
      }
    }
    const link = quoteLink(token);
    const { data: settings } = await adminClient.from("sms_settings")
      .select("is_enabled, sender_name, service_phone, company_name").order("updated_at", { ascending: false }).limit(1).maybeSingle();
    const servicePhone = formatPhone(normalizePhone(settings?.service_phone || "606553984"));
    const netText = `${formatPLN(Number(quote.total_net) || 0)} netto`;

    const results: { sms?: ChannelResult; email?: ChannelResult } = {};
    if (wantSms) {
      const token = Deno.env.get("SMSAPI_ACCESS_TOKEN") || "";
      if (settings && settings.is_enabled === false) results.sms = { ok: false, error: "Moduł SMS jest wyłączony w ustawieniach." };
      else if (!token) results.sms = { ok: false, error: "Brakuje konfiguracji SMSAPI." };
      else {
        const message = buildQuoteSms({ kind, company: settings?.company_name || "WaWis-Klima", number: quote.number, link, phone: servicePhone });
        results.sms = await sendSms({ token, to: phone, message, from: String(settings?.sender_name || Deno.env.get("SMSAPI_SENDER") || "").trim() });
      }
    }
    if (wantEmail) {
      const resendKey = Deno.env.get("RESEND_API_KEY") || "";
      if (!resendKey) results.email = { ok: false, error: "Brakuje konfiguracji e-mail." };
      else {
        const mail = buildQuoteEmail({ kind, clientName: String(quote.client_name || ""), number: quote.number, link, validUntil: quote.valid_until, netText, phone: servicePhone });
        results.email = await sendEmail({
          key: resendKey, to: email, ...mail, quoteId: quote.id, kind,
          attachment: { filename: safePdfFileName(body.pdfFileName), content: pdfBase64 },
        });
      }
    }

    const events = Object.entries(results).map(([channel, result]) => ({
      quote_id: quote.id, kind: kind === "reminder" ? "reminder" : "sent", channel, ok: Boolean(result?.ok), note: result?.ok ? "" : String(result?.error || "").slice(0, 500),
    }));
    if (events.length) await adminClient.from("quote_events").insert(events);
    const anyOk = Object.values(results).some((result) => result?.ok);
    if (anyOk) {
      const nowIso = new Date().toISOString();
      const sentChannels = Object.entries(results).filter(([, result]) => result?.ok).map(([channel]) => channel).join(",");
      const patch: Record<string, unknown> = kind === "reminder"
        ? { last_reminder_at: nowIso }
        : { sent_at: nowIso, sent_channels: sentChannels, ...(quote.status === "szkic" ? { status: "wyslana", status_changed_at: nowIso } : {}) };
      await adminClient.from("quotes").update({ ...patch, updated_at: nowIso }).eq("id", quote.id);
    }
    return json({ ok: anyOk, link, results }, anyOk ? 200 : 502);
  } catch (error) {
    console.error("quote-send", error instanceof Error ? error.message : String(error));
    return json({ error: "Nie udało się wysłać wyceny. Spróbuj ponownie." }, 500);
  }
});

async function sendSms({ token, to, message, from }: { token: string; to: string; message: string; from: string }): Promise<ChannelResult> {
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

async function sendEmail({ key, to, subject, text, html, attachment, quoteId, kind }: {
  key: string; to: string; subject: string; text: string; html: string; attachment: { filename: string; content: string }; quoteId: string; kind: string;
}): Promise<ChannelResult> {
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        from: FROM_HEADER,
        reply_to: FROM_EMAIL,
        to: [to],
        subject,
        text,
        html,
        attachments: [attachment],
        tags: [{ name: "source", value: "wawis_quote" }, { name: "quote_id", value: quoteId }, { name: "kind", value: kind }],
      }),
    });
    const parsed = await response.json().catch(() => ({})) as Record<string, unknown>;
    if (!response.ok || !parsed.id) return { ok: false, error: `Serwer poczty odrzucił wiadomość (${response.status}).` };
    return { ok: true };
  } catch (error) {
    return { ok: false, error: `Nie udało się wysłać e-maila: ${error instanceof Error ? error.message : String(error)}` };
  }
}

function formatPhone(phone48: string): string {
  const d = String(phone48 || "").replace(/^48/, "");
  return d.length === 9 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : "";
}

function formatPLN(value: number): string {
  const [whole, cents] = (Math.round(((Number(value) || 0) + Number.EPSILON) * 100) / 100).toFixed(2).split(".");
  return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, " ")},${cents} zł`;
}

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}
