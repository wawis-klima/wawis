// WAWIS 15.07 — strona wyceny dla klienta (link z SMS-a / e-maila: https://serwis.wawis.pl/?w=<kod>).
// Funkcja bez logowania (verify_jwt = false). Kod w linku jest długi i losowy (32+ znaki); bez niego nie ma dostępu.
// Akcje: info (podgląd; pierwsze otwarcie zapisuje datę i wysyła PUSH), accept (jednorazowo, tylko wysłana i ważna),
// question (pytanie klienta: limity, pole-pułapka, PUSH). Zwraca wyłącznie dane z wyceny — bez notatki wewnętrznej.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import {
  buildAdminPush, canAccept, cleanText, LIMITS, normalizeToken, publicQuoteView, questionRateLimitError, quoteNet,
  validateQuestion, warsawToday,
} from "./logic.ts";
import { sendAdminPush } from "./push.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const IP_SALT = "wawis-quote-public-v1507";
const QUOTE_COLUMNS = "id, number, status, client_name, client_street, client_city, issue_date, valid_until, vat_mode, layout, intro, scope, discount_note, client_notes, opened_at, accepted_at, accept_note";

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Nieobsługiwane żądanie." }, 405);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    if (!supabaseUrl || !serviceRoleKey) return json({ error: "Usługa chwilowo niedostępna." }, 503);
    const adminClient = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });

    const raw = await request.text();
    if (raw.length > 8000) return json({ error: "Wiadomość jest za długa." }, 413);
    let body: Record<string, unknown> | null = null;
    try { body = JSON.parse(raw); } catch { body = null; }
    if (!body || typeof body !== "object") return json({ error: "Nieprawidłowe żądanie." }, 400);

    const token = normalizeToken(body.token);
    if (!token) return json({ error: "Nie znaleziono wyceny." }, 404);
    const { data: quote, error: quoteError } = await adminClient.from("quotes").select(QUOTE_COLUMNS).eq("public_token", token).maybeSingle();
    if (quoteError) return json({ error: "Usługa chwilowo niedostępna." }, 503);
    if (!quote) return json({ error: "Nie znaleziono wyceny." }, 404);
    const { data: items, error: itemsError } = await adminClient.from("quote_items")
      .select("section_index, section_title, name, quantity, unit, price_net, position").eq("quote_id", quote.id).order("position", { ascending: true });
    if (itemsError) return json({ error: "Usługa chwilowo niedostępna." }, 503);
    const rows = Array.isArray(items) ? items : [];
    const { data: settings } = await adminClient.from("sms_settings").select("service_phone").order("updated_at", { ascending: false }).limit(1).maybeSingle();
    const today = warsawToday();
    const net = quoteNet(rows);
    const pushContext = { adminClient, supabaseUrl };

    const action = String(body.action || "info");
    if (action === "info") {
      // Podgląd przez pracownika (zalogowanego na tym urządzeniu) nie liczy się jako otwarcie przez klienta.
      const preview = body.preview === true;
      const visible = quote.status === "wyslana" || quote.status === "zaakceptowana";
      if (!preview && visible && !quote.opened_at) {
        const { data: firstOpen } = await adminClient.from("quotes").update({ opened_at: new Date().toISOString() })
          .eq("id", quote.id).is("opened_at", null).select("id").maybeSingle();
        if (firstOpen?.id) {
          await adminClient.from("quote_events").insert({ quote_id: quote.id, kind: "opened", ip_hash: (await hashIp(request)) || null });
          await notify(pushContext, `quote_opened:${quote.id}`, buildAdminPush("opened", { quote, net }));
        }
      }
      return json(publicQuoteView({ quote, items: rows, settings, today }));
    }

    if (action === "accept") {
      if (String(body.website ?? "").trim()) return json({ error: "Nie udało się zapisać akceptacji." }, 400);
      if (quote.status === "zaakceptowana") return json({ ok: true, already: true, acceptedAt: quote.accepted_at });
      if (!canAccept(quote, today)) {
        return json({ error: "Ta wycena jest już nieaktualna. Zadzwoń do nas — przygotujemy nową." }, 409);
      }
      const note = cleanText(body.note, LIMITS.noteMax);
      const acceptedAt = new Date().toISOString();
      const { data: updated, error: updateError } = await adminClient.from("quotes")
        .update({ status: "zaakceptowana", accepted_at: acceptedAt, accept_note: note, status_changed_at: acceptedAt, updated_at: acceptedAt })
        .eq("id", quote.id).eq("status", "wyslana").select("id").maybeSingle();
      if (updateError) return json({ error: "Nie udało się zapisać akceptacji. Spróbuj ponownie albo zadzwoń." }, 500);
      if (!updated?.id) {
        // Równoległe kliknięcie albo zmiana w biurze — odczyt stanu po operacji.
        const { data: now } = await adminClient.from("quotes").select("status, accepted_at").eq("id", quote.id).maybeSingle();
        if (now?.status === "zaakceptowana") return json({ ok: true, already: true, acceptedAt: now.accepted_at });
        return json({ error: "Ta wycena jest już nieaktualna. Zadzwoń do nas." }, 409);
      }
      await adminClient.from("quote_events").insert({ quote_id: quote.id, kind: "accepted", note, ip_hash: (await hashIp(request)) || null });
      await notify(pushContext, `quote_accepted:${quote.id}`, buildAdminPush("accepted", { quote, net, note }));
      return json({ ok: true, acceptedAt });
    }

    if (action === "question") {
      if (!(quote.status === "wyslana" || quote.status === "zaakceptowana")) return json({ error: "Ta wycena jest nieaktualna. Zadzwoń do nas." }, 409);
      const validation = validateQuestion(body);
      if (!validation.ok) return json({ error: validation.error, field: validation.field }, 422);
      const ipHash = await hashIp(request);
      const since24h = new Date(Date.now() - 24 * 3600_000).toISOString();
      const since1h = new Date(Date.now() - 3600_000).toISOString();
      const count = async (build: (q: any) => any) => {
        const { count: n, error } = await build(adminClient.from("quote_events").select("id", { count: "exact", head: true }).eq("kind", "question"));
        if (error) throw new Error("Nie udało się sprawdzić limitu pytań.");
        return Number(n || 0);
      };
      const limited = questionRateLimitError({
        perQuote: await count((q) => q.eq("quote_id", quote.id).gte("created_at", since24h)),
        perIp: ipHash ? await count((q) => q.eq("ip_hash", ipHash).gte("created_at", since24h)) : 0,
        global: await count((q) => q.gte("created_at", since1h)),
      });
      if (limited) return json({ error: limited }, 429);
      const { text, phone } = validation.value;
      const { error: insertError } = await adminClient.from("quote_events").insert({
        quote_id: quote.id, kind: "question", channel: phone ? `tel:${phone}` : "", note: text, ip_hash: ipHash || null,
      });
      if (insertError) return json({ error: "Nie udało się wysłać pytania. Zadzwoń do nas." }, 500);
      await adminClient.from("quotes").update({ question_at: new Date().toISOString() }).eq("id", quote.id);
      await notify(pushContext, `quote_question:${quote.id}:${Date.now()}`, buildAdminPush("question", { quote, net, note: text, phone }));
      return json({ ok: true });
    }

    return json({ error: "Nieobsługiwane żądanie." }, 400);
  } catch (error) {
    console.error("quote-public", error instanceof Error ? error.message : String(error));
    return json({ error: "Usługa chwilowo niedostępna. Zadzwoń do nas." }, 500);
  }
});

// deno-lint-ignore no-explicit-any
async function notify({ adminClient, supabaseUrl }: { adminClient: any; supabaseUrl: string }, eventKey: string, message: { title: string; body: string }) {
  try {
    await sendAdminPush({
      adminClient, webpush,
      vapid: {
        publicKey: Deno.env.get("WEB_PUSH_VAPID_PUBLIC_KEY") || "",
        privateKey: Deno.env.get("WEB_PUSH_VAPID_PRIVATE_KEY") || "",
        subject: Deno.env.get("WEB_PUSH_VAPID_SUBJECT") || "mailto:admin@example.com",
      },
      receiptEndpoint: `${supabaseUrl.replace(/\/$/, "")}/functions/v1/push-delivery-receipt`,
      eventKey,
      logType: "quote",
      title: message.title,
      body: message.body,
      tag: eventKey,
      url: "/",
    });
  } catch (error) {
    // Zapis w bazie = sukces dla klienta; powiadomienie jest dodatkiem (lista wycen i tak pokazuje stan).
    console.warn("Powiadomienie o wycenie nie zostało wysłane.", error instanceof Error ? error.message : String(error));
  }
}

async function hashIp(request: Request): Promise<string> {
  const forwarded = request.headers.get("x-forwarded-for") || request.headers.get("cf-connecting-ip") || "";
  const ip = forwarded.split(",")[0].trim();
  if (!ip) return "";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${IP_SALT}:${ip}`));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}
