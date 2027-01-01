// WAWIS 15.84 — powiadomienie o 7:15, gdy rejestrator godzin nie działa: iPad milczy albo nikt się nie odbił.
// Wywołuje wyłącznie zadanie bazy (private.run_work_time_alert_v1584, dni robocze o 7:15) z jednorazowym kodem; stan rejestratora
// oddaje baza przy potwierdzeniu kodu (claim_work_time_alert_v1584, tylko service_role). Bez danych pracowników w powiadomieniu.
// Wysyłka jak w backup-watchdog (15.37): jedno powiadomienie na telefon dziennie. Bez nowych sekretów, nic nie zmienia w godzinach.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import { decideMorningAlert, parseWorkTimeAlertRun } from "./alert.ts";

const DELIVERY_LOG_TYPE = "work_time_alert";

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), { status, headers: { "Content-Type": "application/json" } });
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return json({ error: "Dozwolone tylko POST." }, 405);
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    if (!supabaseUrl || !serviceRoleKey) return json({ error: "Brak konfiguracji." }, 500);

    const run = parseWorkTimeAlertRun(await request.json().catch(() => null));
    if (!run) return json({ error: "Zadanie nieautoryzowane." }, 403);

    const adminClient = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const claimed = await adminClient.rpc("claim_work_time_alert_v1584", { p_run_id: run.runId, p_token: run.token });
    if (claimed.error) return json({ error: "Nie udało się potwierdzić zadania." }, 503);
    if (!claimed.data) return json({ error: "Zadanie nieautoryzowane lub już wykonane." }, 403);

    const alert = decideMorningAlert(claimed.data);
    if (!alert) return json({ ok: true, alert: null });
    const vapid = {
      publicKey: Deno.env.get("WEB_PUSH_VAPID_PUBLIC_KEY") || "",
      privateKey: Deno.env.get("WEB_PUSH_VAPID_PRIVATE_KEY") || "",
      subject: Deno.env.get("WEB_PUSH_VAPID_SUBJECT") || "mailto:admin@example.com",
    };
    if (!vapid.publicKey || !vapid.privateKey) return json({ error: "Brak konfiguracji PUSH.", alert: alert.kind }, 500);
    const receiptEndpoint = `${supabaseUrl.replace(/\/$/, "")}/functions/v1/push-delivery-receipt`;
    const push = await sendToAdmins({ adminClient, vapid, receiptEndpoint, content: alert });
    return json({ ok: !push.error, alert: alert.kind, ...push });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : String(error) }, 500);
  }
});

type PushContent = { title: string; body: string; tag: string; eventKey: string };

// deno-lint-ignore no-explicit-any
async function sendToAdmins({ adminClient, vapid, receiptEndpoint, content }: { adminClient: any; vapid: { publicKey: string; privateKey: string; subject: string }; receiptEndpoint: string; content: PushContent }): Promise<{ delivered: number; error?: string }> {
  const { data: admins, error: adminsError } = await adminClient
    .from("profiles").select("id").in("role", ["Administrator", "admin"]);
  if (adminsError) return { delivered: 0, error: "Nie udało się pobrać administratorów." };
  const userIds = [...new Set((admins || []).map((row: { id?: string }) => String(row.id || "")).filter(Boolean))];
  if (!userIds.length) return { delivered: 0, error: "Brak administratora." };

  const { data: subscriptions, error: subscriptionsError } = await adminClient
    .from("push_subscriptions")
    .select("id, user_id, endpoint, p256dh, auth, lifecycle_token, ownership_generation")
    .in("user_id", userIds).eq("is_active", true);
  if (subscriptionsError) return { delivered: 0, error: "Nie udało się pobrać subskrypcji PUSH." };
  if (!subscriptions?.length) return { delivered: 0, error: "Administrator nie ma aktywnych powiadomień PUSH." };

  webpush.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);
  let delivered = 0;
  for (const subscription of subscriptions) {
    const claim = await adminClient.rpc("push_claim_delivery_v1268", {
      p_subscription_id: subscription.id, p_recipient_user_id: subscription.user_id, p_event_key: content.eventKey,
    });
    if (claim.error || claim.data !== true) continue;

    const attempt = await createDeliveryAttempt(adminClient, { user_id: subscription.user_id, job_id: null, type: DELIVERY_LOG_TYPE });
    const payload = JSON.stringify({
      type: DELIVERY_LOG_TYPE,
      jobId: null,
      title: content.title,
      body: content.body,
      url: "/",
      tag: content.tag,
      recipientUserId: String(subscription.user_id || ""),
      subscriptionGeneration: Number(subscription.ownership_generation || 0),
      deliveryReceipt: attempt && receiptEndpoint
        ? { deliveryLogId: attempt.id, receiptToken: attempt.token, endpoint: receiptEndpoint }
        : null,
    });
    try {
      await webpush.sendNotification({ endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } }, payload, { urgency: "high", TTL: 86400 });
      delivered += 1;
      if (attempt?.id) await adminClient.from("push_delivery_log").update({ status: "sent", response_code: 201, error_message: null }).eq("id", attempt.id);
    } catch (error) {
      const statusCode = typeof (error as { statusCode?: number })?.statusCode === "number" ? (error as { statusCode: number }).statusCode : null;
      const status = statusCode === 404 || statusCode === 410 ? "expired" : "error";
      if (attempt?.id) {
        await adminClient.from("push_delivery_log").update({
          status, response_code: statusCode, error_message: error instanceof Error ? error.message : String(error),
        }).eq("id", attempt.id);
      }
      if (statusCode === 404 || statusCode === 410) {
        await adminClient.rpc("push_subscription_expire_atomic", {
          p_request_user_id: subscription.user_id,
          p_endpoint: subscription.endpoint,
          p_p256dh: subscription.p256dh,
          p_auth: subscription.auth,
          p_lifecycle_token: subscription.lifecycle_token || "",
          p_expected_generation: subscription.ownership_generation,
        });
      }
    }
  }
  return { delivered };
}

// deno-lint-ignore no-explicit-any
async function createDeliveryAttempt(adminClient: any, row: Record<string, unknown>) {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const token = btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  const receiptTokenHash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const { data, error } = await adminClient
    .from("push_delivery_log")
    .insert({ ...row, status: "sending", response_code: null, error_message: null, receipt_token_hash: receiptTokenHash })
    .select("id").single();
  if (error || !data?.id) return null;
  return { id: String(data.id), token };
}
