// WAWIS 15.10 — ostrzeżenie SMS o zaciętych PUSH: czysta logika (bez importów, testowana w Node).

export const PUSH_STALL_EVENT_TYPE = "push_stall_v1510";
export const DEFAULT_ALERT_PHONE = "606553984";

export function parsePushStallRun(body: unknown): { runId: string; token: string } | null {
  const record = body && typeof body === "object" ? body as Record<string, unknown> : {};
  if (record.eventType !== PUSH_STALL_EVENT_TYPE) return null;
  const runId = String(record.runId || "").trim();
  const token = String(record.token || "").trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(runId)) return null;
  if (!/^[0-9a-f]{64}$/i.test(token)) return null;
  return { runId, token };
}

/** Polski numer → 48XXXXXXXXX albo "" (jak przy SMS-ach serwisowych). */
export function normalizePhone(input: unknown): string {
  const raw = String(input ?? "").trim();
  if (!raw || !/^[0-9+()\s.-]+$/.test(raw)) return "";
  let digits = raw.replace(/\D+/g, "");
  if (digits.length === 13 && digits.startsWith("0048")) digits = digits.slice(2);
  else if (digits.length === 9) digits = `48${digits}`;
  return digits.length === 11 && digits.startsWith("48") ? digits : "";
}

export function formatWarsawTime(iso: unknown): string {
  const date = new Date(String(iso || ""));
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("pl-PL", { timeZone: "Europe/Warsaw", hour: "2-digit", minute: "2-digit" }).format(date);
}

/** Treść SMS: bez polskich znaków (1 SMS = 160 znaków GSM), z godziną pierwszego zaciętego PUSH. */
export function buildPushStallSms({ oldestPushAt, stalledCount }: { oldestPushAt: unknown; stalledCount: unknown }): string {
  const time = formatWarsawTime(oldestPushAt);
  const count = Math.max(1, Number(stalledCount) || 1);
  const since = time ? ` od ${time}` : "";
  const what = count === 1 ? "1 powiadomienie" : `${count} powiadomien`;
  return `WAWIS: PUSH na Twoim telefonie nie dochodza${since} (${what}). Otworz WAWIS i przelacz PUSH na OFF, potem na ON.`.slice(0, 160);
}
