// WAWIS 15.62 — rejestrator godzin: sprawdzenie żądania z iPada (czyste funkcje, testowane w Node).

export const MAX_BODY_LENGTH = 2000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type TimeClockRequest =
  | { ok: true; rpc: "work_time_kiosk_state_v1562"; args: { p_key: string } }
  | { ok: true; rpc: "work_time_punch_v1562"; args: { p_key: string; p_card: string; p_client_id: string; p_at: string | null; p_offline: boolean } }
  | { ok: false; status: number; error: string };

const fail = (status: number, error: string): TimeClockRequest => ({ ok: false, status, error });

export function parseRequest(raw: string): TimeClockRequest {
  if (raw.length > MAX_BODY_LENGTH) return fail(413, "Żądanie jest za długie.");
  let body: Record<string, unknown> | null = null;
  try { body = JSON.parse(raw); } catch { body = null; }
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail(400, "Nieprawidłowe żądanie.");
  const key = typeof body.key === "string" ? body.key : "";
  if (!/^[0-9a-f]{64}$/.test(key)) return fail(401, "To urządzenie nie jest rejestratorem.");
  if (body.action === "state") return { ok: true, rpc: "work_time_kiosk_state_v1562", args: { p_key: key } };
  if (body.action !== "punch") return fail(400, "Nieobsługiwane żądanie.");
  const card = typeof body.card === "string" ? body.card.replace(/[^0-9A-Za-z]/g, "").toUpperCase() : "";
  if (!/^[0-9A-Z]{4,40}$/.test(card)) return fail(422, "Nieprawidłowy odczyt breloka.");
  const clientId = typeof body.clientId === "string" ? body.clientId : "";
  if (!UUID.test(clientId)) return fail(422, "Brak numeru próby.");
  const at = typeof body.at === "string" && !Number.isNaN(Date.parse(body.at)) ? new Date(body.at).toISOString() : null;
  return { ok: true, rpc: "work_time_punch_v1562", args: { p_key: key, p_card: card, p_client_id: clientId, p_at: at, p_offline: body.offline === true } };
}

// Błąd bazy → odpowiedź dla iPada. „retry” = odbicie zostaje w kolejce i zostanie ponowione.
export function describeDatabaseError(error: { code?: string; message?: string }): { status: number; error: string; retry: boolean } {
  if (error?.code === "28000") return { status: 401, error: "To urządzenie nie jest rejestratorem.", retry: false };
  if (error?.code === "22023") return { status: 422, error: String(error.message || "Nieprawidłowe odbicie."), retry: false };
  return { status: 503, error: "Usługa chwilowo niedostępna.", retry: true };
}
