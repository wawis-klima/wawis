// WAWIS 15.37 — strażnik kopii zapasowej na harmonogramie bazy (decyzja właściciela 19.12.2026: „Strażnik kopii
// na harmonogramie bazy zamiast GitHuba”; alarm: PUSH; ponawianie kopii zostaje w strażniku GitHuba).
// Bez importów: test node uruchamia ten plik wprost.

export const BACKUP_WATCHDOG_EVENT_TYPE = "backup_watchdog_v1537";
export const MAX_AGE_HOURS = 26;
export const BACKUP_RUNS_URL =
  "https://api.github.com/repos/wawis-klima/wawis/actions/workflows/backup-r2.yml/runs?status=success&per_page=1";

export function parseBackupWatchdogRun(body: unknown): { runId: string; token: string } | null {
  const record = body && typeof body === "object" ? body as Record<string, unknown> : {};
  if (record.eventType !== BACKUP_WATCHDOG_EVENT_TYPE) return null;
  const runId = String(record.runId || "").trim();
  const token = String(record.token || "").trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(runId)) return null;
  if (!/^[0-9a-f]{64}$/i.test(token)) return null;
  return { runId, token };
}

/** Wiek ostatniej udanej kopii z odpowiedzi API GitHuba (publiczne repozytorium, bez klucza). */
export function assessBackupAge(apiBody: unknown, nowMs: number, maxAgeHours = MAX_AGE_HOURS) {
  const runs = (apiBody as { workflow_runs?: Array<{ updated_at?: string }> } | null)?.workflow_runs;
  if (!Array.isArray(runs)) return { known: false, stale: false, lastSuccessAt: null as string | null, ageHours: null as number | null };
  const lastSuccessAt = runs[0]?.updated_at ? String(runs[0].updated_at) : null;
  const time = lastSuccessAt ? Date.parse(lastSuccessAt) : NaN;
  // Lista bez żadnej udanej kopii to też alarm (np. po zmianie nazwy przepływu).
  if (!Number.isFinite(time)) return { known: true, stale: true, lastSuccessAt: null, ageHours: null };
  const ageHours = Math.floor((nowMs - time) / 3_600_000);
  return { known: true, stale: ageHours >= maxAgeHours, lastSuccessAt, ageHours };
}

export function formatWarsawTime(iso: unknown): string {
  const date = new Date(String(iso || ""));
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("pl-PL", {
    timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
  }).format(date);
}

/** Treść PUSH. Klucz zdarzenia = ostatnia udana kopia: jedno powiadomienie na jedną przerwę w kopiach. */
export function buildBackupStalePush({ lastSuccessAt, ageHours }: { lastSuccessAt: string | null; ageHours: number | null }) {
  const body = lastSuccessAt
    ? `Ostatnia udana kopia: ${formatWarsawTime(lastSuccessAt)} (${ageHours} h temu). Strażnik GitHuba próbuje ją ponowić. Jeśli alarm wróci, sprawdź GitHub → Actions → „WAWIS backup to R2”.`
    : "Nie znaleziono żadnej udanej kopii zapasowej. Sprawdź GitHub → Actions → „WAWIS backup to R2”.";
  return {
    title: "Brak kopii zapasowej WAWIS",
    body,
    tag: "backup-stale",
    eventKey: `backup_stale:${lastSuccessAt || "none"}`,
  };
}
