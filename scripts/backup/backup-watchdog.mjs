// WAWIS 15.32 (zgoda właściciela 17.12.2026) — strażnik kopii zapasowej.
// GitHub uruchamia zaplanowaną kopię (backup-r2.yml) z opóźnieniem 6–21 h; przerwa między kopiami sięgała 32 h.
// Strażnik (co godzinę) sprawdza wiek ostatniej UDANEJ kopii. Gdy ma 26 h lub więcej:
//   1) uruchamia kopię od razu (workflow_dispatch), jeśli żadna nie jest w toku ani w kolejce;
//   2) otwiera zgłoszenie z etykietą backup-failure (GitHub powiadamia właściciela) — jedno; kolejne godziny nie
//      dokładają powiadomień, a zgłoszenie zamyka najbliższa udana kopia (krok w backup-r2.yml).
// Tylko API GitHuba (token przebiegu): bez sekretów kopii, bez połączenia z produkcją.

export const MAX_AGE_HOURS = 26;
export const BACKUP_WORKFLOW = 'backup-r2.yml';
export const ALERT_LABEL = 'backup-failure';

export function hoursSince(iso, nowMs) {
  const time = Date.parse(String(iso || ''));
  if (!Number.isFinite(time)) return Infinity;
  return Math.floor((nowMs - time) / 3_600_000);
}

export async function runWatchdog({ api, repo, nowMs = Date.now(), log = console.log, maxAgeHours = MAX_AGE_HOURS }) {
  const runs = (status) => api('GET', `/repos/${repo}/actions/workflows/${BACKUP_WORKFLOW}/runs?status=${status}&per_page=1`);
  const success = await runs('success');
  const lastSuccessAt = success?.workflow_runs?.[0]?.updated_at || null;
  const ageHours = hoursSince(lastSuccessAt, nowMs);
  const ageLabel = Number.isFinite(ageHours) ? `${ageHours} h` : 'brak udanej kopii';
  log(`Ostatnia udana kopia: ${lastSuccessAt || 'brak'} (${ageLabel})`);
  if (ageHours < maxAgeHours) return { stale: false, ageHours, lastSuccessAt, dispatched: false, alert: 'none', exitCode: 0 };

  const inProgress = Number((await runs('in_progress'))?.total_count || 0);
  const queued = Number((await runs('queued'))?.total_count || 0);
  let dispatched = false;
  if (inProgress === 0 && queued === 0) {
    await api('POST', `/repos/${repo}/actions/workflows/${BACKUP_WORKFLOW}/dispatches`, { ref: 'main' });
    dispatched = true;
    log('Uruchomiono kopię awaryjnie (workflow_dispatch).');
  } else {
    log(`Kopia jest w toku lub w kolejce (w toku: ${inProgress}, w kolejce: ${queued}) — bez drugiego uruchomienia.`);
  }

  const open = await api('GET', `/repos/${repo}/issues?labels=${ALERT_LABEL}&state=open&per_page=1`);
  if (Array.isArray(open) && open.length > 0) {
    log(`Zgłoszenie #${open[0].number} jest już otwarte — bez kolejnego powiadomienia.`);
    return { stale: true, ageHours, lastSuccessAt, dispatched, alert: 'existing', exitCode: 0 };
  }

  try {
    await api('POST', `/repos/${repo}/labels`, { name: ALERT_LABEL, color: 'B60205', description: 'Nieudana kopia zapasowa' });
  } catch {
    // Etykieta już istnieje.
  }
  const title = Number.isFinite(ageHours)
    ? `Brak kopii zapasowej WAWIS od ${ageHours} h`
    : 'Brak udanej kopii zapasowej WAWIS';
  const body = [
    `Ostatnia udana kopia zapasowa: ${lastSuccessAt || 'brak'} (${ageLabel}; próg ${maxAgeHours} h).`,
    dispatched
      ? 'Strażnik uruchomił kopię od razu. Zgłoszenie zamknie się samo po udanej kopii.'
      : 'Kopia jest właśnie w toku lub w kolejce. Zgłoszenie zamknie się samo po udanej kopii.',
    'Dane produkcyjne nie są zmieniane (kopia tylko odczytuje produkcję).',
  ].join('\n\n');
  const issue = await api('POST', `/repos/${repo}/issues`, { title, body, labels: [ALERT_LABEL] });
  log(`Otwarto zgłoszenie #${issue?.number ?? '?'}: ${title}`);
  return { stale: true, ageHours, lastSuccessAt, dispatched, alert: 'created', exitCode: 1 };
}

export function githubApi({ token, baseUrl = 'https://api.github.com', fetchImpl = fetch }) {
  return async (method, path, body) => {
    const response = await fetchImpl(`${baseUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw new Error(`GitHub API ${method} ${path}: HTTP ${response.status} ${text.slice(0, 200)}`);
    }
    if (response.status === 204) return null;
    return response.json();
  };
}

const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || '';
  const repo = process.env.GITHUB_REPOSITORY || '';
  if (!token || !repo) {
    console.error('::error::Brak GH_TOKEN lub GITHUB_REPOSITORY');
    process.exit(2);
  }
  runWatchdog({ api: githubApi({ token }), repo })
    .then((result) => {
      if (result.exitCode) console.log(`::error::Brak kopii zapasowej od ${result.ageHours} h — ${result.dispatched ? 'uruchomiono kopię awaryjnie' : 'kopia w toku'}.`);
      process.exit(result.exitCode);
    })
    .catch((error) => {
      // Fail-closed: błąd strażnika ma być widoczny (czerwony przebieg), a nie wyglądać jak „wszystko w porządku”.
      console.error(`::error::Strażnik kopii nie mógł sprawdzić stanu: ${error.message}`);
      process.exit(1);
    });
}
