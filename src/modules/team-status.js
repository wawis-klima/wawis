// WAWIS 15.35 — karta „Zespół” w Centrum 360 (audyt 17.12.2026, decyzja właściciela 18.12.2026).
// Dane z funkcji bazy admin_team_status_v1535 (tylko odczyt, tylko administrator). Tu wyłącznie ocena stanu
// i teksty — bez zapisu. Błąd odczytu pokazujemy jako błąd, nigdy jako „wszystko w porządku”.

export const TEAM_STATUS_RPC = 'admin_team_status_v1535';

const DAY_MS = 24 * 60 * 60 * 1000;

function toNumberOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function parseTime(value) {
  if (!value) return null;
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : null;
}

/** Porównuje numery wersji „15.08” i „15.33” liczbowo (część główna, potem dwucyfrowa poboczna). */
export function compareAppVersions(left = '', right = '') {
  const parse = (value) => String(value || '').trim().split('.').map((part) => Number.parseInt(part, 10) || 0);
  const a = parse(left);
  const b = parse(right);
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    const diff = (a[index] || 0) - (b[index] || 0);
    if (diff !== 0) return diff < 0 ? -1 : 1;
  }
  return 0;
}

export function formatTeamDate(value, now = Date.now()) {
  const time = parseTime(value);
  if (time === null) return '';
  const date = new Date(time);
  const today = new Date(now);
  const sameDay = date.toDateString() === today.toDateString();
  const yesterday = new Date(now - DAY_MS).toDateString() === date.toDateString();
  const clock = date.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
  if (sameDay) return `dziś ${clock}`;
  if (yesterday) return `wczoraj ${clock}`;
  return date.toLocaleDateString('pl-PL', { day: 'numeric', month: 'numeric' });
}

/** Ocena powiadomień PUSH: brak subskrypcji, wysyłane i niewyświetlane (przypadek Krystiana), działają, brak danych. */
export function assessTeamPush(row = {}) {
  const active = toNumberOrNull(row.push_active_subscriptions) || 0;
  const sent = toNumberOrNull(row.push_sent_30d) || 0;
  const displayed = toNumberOrNull(row.push_displayed_30d) || 0;
  if (active === 0) return { tone: 'bad', label: 'Wyłączone', detail: 'Brak włączonych powiadomień na telefonie.' };
  if (sent > 0 && displayed === 0) {
    return { tone: 'bad', label: `Nie wyświetlają się (0/${sent})`, detail: 'Telefon dostaje powiadomienia, ale żadne się nie wyświetliło (30 dni).' };
  }
  if (sent > 0 && displayed / sent < 0.5) {
    return { tone: 'warn', label: `${displayed}/${sent} wyświetlonych`, detail: 'Część powiadomień się nie wyświetla (30 dni).' };
  }
  if (sent > 0) return { tone: 'ok', label: `Działają (${displayed}/${sent})`, detail: 'Wyświetlone / wysłane w 30 dni.' };
  return { tone: 'neutral', label: 'Brak danych', detail: 'W 30 dni nie wysłano powiadomień.' };
}

export function assessTeamVersion(row = {}, currentVersion = '') {
  const version = String(row.phone_version || '').trim();
  if (!version) return { tone: 'neutral', label: '—', detail: 'Telefon nie zgłosił jeszcze wersji.' };
  const older = currentVersion && compareAppVersions(version, currentVersion) < 0;
  return older
    ? { tone: 'warn', label: `${version} (starsza)`, detail: `Aktualna wersja: ${currentVersion}. Wersja z ostatniego zgłoszenia telefonu.` }
    : { tone: 'ok', label: version, detail: 'Wersja z ostatniego zgłoszenia telefonu.' };
}

export function assessTeamActivity(row = {}, now = Date.now()) {
  const time = parseTime(row.last_activity_at);
  if (time === null) return { tone: 'neutral', label: '—', detail: 'Brak aktywności w danych.' };
  const label = formatTeamDate(row.last_activity_at, now);
  return now - time > 7 * DAY_MS
    ? { tone: 'warn', label, detail: 'Brak aktywności od ponad 7 dni.' }
    : { tone: 'ok', label, detail: 'Ostatnie logowanie, zdjęcie albo zgłoszenie aplikacji.' };
}

export function assessTeamQueue(row = {}) {
  const pending = toNumberOrNull(row.queue_pending);
  const errors = toNumberOrNull(row.queue_errors);
  if (pending === null && errors === null) return { tone: 'neutral', label: '—', detail: 'Telefon nie zgłosił stanu kolejki w 7 dni.' };
  if ((errors || 0) > 0) return { tone: 'bad', label: `${errors} z błędem`, detail: 'Zdjęcia z błędem wysyłki w telefonie.' };
  if ((pending || 0) > 0) return { tone: 'warn', label: `${pending} czeka`, detail: 'Zdjęcia czekają na wysłanie z telefonu.' };
  return { tone: 'ok', label: 'Pusta', detail: 'Wszystkie zdjęcia wysłane (ostatnie zgłoszenie telefonu).' };
}

export function assessTeamNameplates(row = {}) {
  const issues = toNumberOrNull(row.nameplate_issues_7d) || 0;
  return issues > 0
    ? { tone: 'warn', label: `${issues}`, detail: 'Problemy z odczytem tabliczek w 7 dni.' }
    : { tone: 'ok', label: '0', detail: 'Bez problemów z tabliczkami w 7 dni.' };
}

export function buildTeamStatusRows(rows = [], { currentVersion = '', now = Date.now() } = {}) {
  return (Array.isArray(rows) ? rows : []).map((row) => {
    const cells = {
      version: assessTeamVersion(row, currentVersion),
      activity: assessTeamActivity(row, now),
      push: assessTeamPush(row),
      queue: assessTeamQueue(row),
      nameplates: assessTeamNameplates(row),
    };
    const attention = Object.values(cells).some((cell) => cell.tone === 'bad' || cell.tone === 'warn');
    return {
      id: String(row.user_id || row.full_name || ''),
      name: String(row.full_name || 'Bez nazwy'),
      role: String(row.role || ''),
      cells,
      attention,
      critical: Object.values(cells).some((cell) => cell.tone === 'bad'),
    };
  });
}

export async function loadTeamStatus({ supabase } = {}) {
  if (!supabase?.rpc) throw new Error('Brak połączenia z bazą.');
  const { data, error } = await supabase.rpc(TEAM_STATUS_RPC);
  if (error) throw new Error(String(error.message || 'Nie udało się odczytać stanu zespołu.'));
  if (!data || !Array.isArray(data.rows)) throw new Error('Nieprawidłowa odpowiedź bazy.');
  return { rows: data.rows, generatedAt: data.generated_at || null };
}
