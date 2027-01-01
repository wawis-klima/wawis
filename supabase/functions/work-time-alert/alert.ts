// WAWIS 15.84 — powiadomienie o 7:15, gdy rejestrator godzin nie działa (zgoda właściciela 01.01.2027: „Ok rób”, po audycie).
// Bez importów: test node uruchamia ten plik wprost.

export const WORK_TIME_ALERT_EVENT_TYPE = "work_time_alert_v1584";
export const SILENT_MINUTES = 15; // tak samo jak ostrzeżenie w „Godzinach”; iPad zgłasza się co 5 minut

export type MorningFacts = { date?: string; now?: string; last_seen_at?: string | null; expected?: number; present?: number };
export type MorningAlert = { kind: "silent" | "nobody"; title: string; body: string; tag: string; eventKey: string };

export function parseWorkTimeAlertRun(body: unknown): { runId: string; token: string } | null {
  const record = body && typeof body === "object" ? body as Record<string, unknown> : {};
  if (record.eventType !== WORK_TIME_ALERT_EVENT_TYPE) return null;
  const runId = String(record.runId || "").trim();
  const token = String(record.token || "").trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(runId)) return null;
  if (!/^[0-9a-f]{64}$/i.test(token)) return null;
  return { runId, token };
}

const FIXED = ["01-01", "01-06", "05-01", "05-03", "08-15", "11-01", "11-11", "12-24", "12-25", "12-26"];

/** Dzień roboczy w Polsce. Te same święta co src/modules/polish-holidays.js (zgodność pilnuje smoke-work-time-alert-v1584). */
export function isPolishWorkday(date: string): boolean {
  const noon = Date.parse(`${date}T12:00:00Z`);
  if (!Number.isFinite(noon)) return false;
  const weekday = new Date(noon).getUTCDay();
  if (weekday === 0 || weekday === 6 || FIXED.includes(date.slice(5))) return false;
  const year = Number(date.slice(0, 4));
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const sum = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  const easter = Date.UTC(year, Math.floor(sum / 31) - 1, (sum % 31) + 1, 12);
  return ![1, 60].includes(Math.round((noon - easter) / 86_400_000)); // Poniedziałek Wielkanocny i Boże Ciało
}

function warsaw(iso: string): { date: string; time: string } {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Warsaw", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).formatToParts(new Date(iso)).map((part) => [part.type, part.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}`.replace(/^0/, "") };
}

/** Stan rejestratora z bazy → powiadomienie albo null. Jedno dziennie (eventKey = dzień). */
export function decideMorningAlert(facts: MorningFacts | null): MorningAlert | null {
  const date = String(facts?.date || "");
  const now = Date.parse(String(facts?.now || ""));
  const seen = Date.parse(String(facts?.last_seen_at || ""));
  // Bez iPada, w dzień wolny i gdy nikt nie ma się odbić (brak breloków i PIN-ów, wszyscy na urlopie) nie ma o czym pisać.
  if (!Number.isFinite(now) || !Number.isFinite(seen) || !isPolishWorkday(date) || !(Number(facts?.expected) > 0)) return null;
  const common = { tag: "work-time-morning", eventKey: `work_time_morning:${date}` };
  if (now - seen > SILENT_MINUTES * 60_000) {
    const last = warsaw(new Date(seen).toISOString());
    const since = last.date === date ? last.time : `${last.date.slice(8)}.${last.date.slice(5, 7)}, ${last.time}`;
    return {
      kind: "silent", title: "Rejestrator godzin nie odpowiada",
      body: `iPad przy wejściu nie łączy się od ${since}. Sprawdź ładowarkę, Wi-Fi i czy ekran nie jest zablokowany.`, ...common,
    };
  }
  if (Number(facts?.present) > 0) return null;
  return {
    kind: "nobody", title: "Nikt się dziś nie odbił",
    body: "Rejestrator nie zapisał jeszcze żadnego przyjścia. Sprawdź czytnik i iPad przy wejściu.", ...common,
  };
}
