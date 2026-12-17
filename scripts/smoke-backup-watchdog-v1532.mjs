// WAWIS 15.32 — strażnik kopii zapasowej (zgoda właściciela 17.12.2026). Wykonuje prawdziwą logikę
// scripts/backup/backup-watchdog.mjs na atrapie API GitHuba: wiek kopii, uruchomienie awaryjne, jedno zgłoszenie,
// brak spamu, fail-closed. Sprawdza też harmonogramy w workflowach (dwie kopie dziennie, strażnik co godzinę).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ALERT_LABEL, BACKUP_WORKFLOW, MAX_AGE_HOURS, githubApi, hoursSince, runWatchdog } from './backup/backup-watchdog.mjs';

const REPO = 'wawis-klima/wawis';
const NOW = Date.parse('2026-12-17T18:00:00Z');
const hoursAgo = (h) => new Date(NOW - h * 3_600_000).toISOString();

function fakeApi({ lastSuccess = hoursAgo(5), inProgress = 0, queued = 0, openIssues = [], failOn = null } = {}) {
  const calls = [];
  const api = async (method, path, body) => {
    calls.push({ method, path, body });
    if (failOn && path.includes(failOn)) throw new Error('HTTP 502');
    if (method === 'GET' && path.includes(`/actions/workflows/${BACKUP_WORKFLOW}/runs?status=success`)) {
      return { total_count: lastSuccess ? 1 : 0, workflow_runs: lastSuccess ? [{ updated_at: lastSuccess, conclusion: 'success' }] : [] };
    }
    if (method === 'GET' && path.includes('status=in_progress')) return { total_count: inProgress, workflow_runs: [] };
    if (method === 'GET' && path.includes('status=queued')) return { total_count: queued, workflow_runs: [] };
    if (method === 'POST' && path.endsWith(`/actions/workflows/${BACKUP_WORKFLOW}/dispatches`)) return null;
    if (method === 'GET' && path.includes(`/issues?labels=${ALERT_LABEL}&state=open`)) return openIssues;
    if (method === 'POST' && path.endsWith('/labels')) throw new Error('HTTP 422 already_exists');
    if (method === 'POST' && path.endsWith('/issues')) return { number: 101 };
    throw new Error(`Nieoczekiwane wywołanie ${method} ${path}`);
  };
  return { api, calls };
}
const quiet = () => {};
const posted = (calls, suffix) => calls.filter((c) => c.method === 'POST' && c.path.endsWith(suffix));

assert.equal(MAX_AGE_HOURS, 26);
assert.equal(hoursSince('nie-data', NOW), Infinity);
assert.equal(hoursSince(hoursAgo(31.7), NOW), 31);

// 1. Świeża kopia (5 h) → nic nie robi, zielono.
{
  const { api, calls } = fakeApi({ lastSuccess: hoursAgo(5) });
  const r = await runWatchdog({ api, repo: REPO, nowMs: NOW, log: quiet });
  assert.deepEqual([r.stale, r.dispatched, r.alert, r.exitCode], [false, false, 'none', 0]);
  assert.equal(calls.filter((c) => c.method === 'POST').length, 0);
}

// 2. Granica: 25 h → jeszcze OK; 26 h → alarm.
{
  const ok = await runWatchdog({ api: fakeApi({ lastSuccess: hoursAgo(25.9) }).api, repo: REPO, nowMs: NOW, log: quiet });
  assert.equal(ok.stale, false);
  const { api, calls } = fakeApi({ lastSuccess: hoursAgo(26) });
  const r = await runWatchdog({ api, repo: REPO, nowMs: NOW, log: quiet });
  assert.equal(r.stale, true);
  assert.equal(posted(calls, '/dispatches').length, 1);
}

// 3. Przypadek z audytu (32 h, nic w toku) → kopia od razu na main + jedno zgłoszenie z etykietą, czerwony przebieg.
{
  const { api, calls } = fakeApi({ lastSuccess: hoursAgo(32) });
  const r = await runWatchdog({ api, repo: REPO, nowMs: NOW, log: quiet });
  assert.deepEqual([r.stale, r.dispatched, r.alert, r.exitCode], [true, true, 'created', 1]);
  const dispatch = posted(calls, '/dispatches');
  assert.equal(dispatch.length, 1);
  assert.deepEqual(dispatch[0].body, { ref: 'main' }, 'kopia z gałęzi main (środowisko wawis-backup)');
  assert.ok(dispatch[0].path.includes(`/actions/workflows/${BACKUP_WORKFLOW}/`));
  const issue = posted(calls, '/issues');
  assert.equal(issue.length, 1);
  assert.match(issue[0].body.title, /Brak kopii zapasowej WAWIS od 32 h/);
  assert.deepEqual(issue[0].body.labels, [ALERT_LABEL], 'ta sama etykieta, którą zamyka udana kopia');
}

// 4. Kopia w toku lub w kolejce → bez drugiego uruchomienia, ale alarm.
for (const busy of [{ inProgress: 1 }, { queued: 1 }]) {
  const { api, calls } = fakeApi({ lastSuccess: hoursAgo(30), ...busy });
  const r = await runWatchdog({ api, repo: REPO, nowMs: NOW, log: quiet });
  assert.equal(r.dispatched, false);
  assert.equal(posted(calls, '/dispatches').length, 0);
  assert.equal(r.alert, 'created');
}

// 5. Zgłoszenie już otwarte (np. godzinę wcześniej) → bez nowego zgłoszenia i bez czerwonego przebiegu (bez spamu),
//    ale kopia nadal uruchamiana, jeśli żadna nie trwa.
{
  const { api, calls } = fakeApi({ lastSuccess: hoursAgo(28), openIssues: [{ number: 77 }] });
  const r = await runWatchdog({ api, repo: REPO, nowMs: NOW, log: quiet });
  assert.deepEqual([r.alert, r.exitCode, r.dispatched], ['existing', 0, true]);
  assert.equal(posted(calls, '/issues').length, 0);
}

// 6. Nigdy nie było udanej kopii → traktowane jak brak kopii.
{
  const { api, calls } = fakeApi({ lastSuccess: null });
  const r = await runWatchdog({ api, repo: REPO, nowMs: NOW, log: quiet });
  assert.equal(r.stale, true);
  assert.match(posted(calls, '/issues')[0].body.title, /Brak udanej kopii zapasowej WAWIS/);
}

// 7. Błąd API → wyjątek (skrypt kończy się czerwonym przebiegiem — fail-closed), nigdy „wszystko w porządku”.
{
  const { api } = fakeApi({ failOn: 'status=success' });
  await assert.rejects(runWatchdog({ api, repo: REPO, nowMs: NOW, log: quiet }), /HTTP 502/);
}

// 8. Klient API: nagłówki, 204 bez treści, błąd HTTP jako wyjątek.
{
  const seen = [];
  const api = githubApi({ token: 't0k', fetchImpl: async (url, init) => {
    seen.push({ url, init });
    if (url.endsWith('/boom')) return { ok: false, status: 403, text: async () => 'forbidden' };
    if (init.method === 'POST') return { ok: true, status: 204 };
    return { ok: true, status: 200, json: async () => ({ ok: 1 }) };
  } });
  assert.deepEqual(await api('GET', '/x'), { ok: 1 });
  assert.equal(await api('POST', '/y', { ref: 'main' }), null);
  assert.equal(seen[0].init.headers.Authorization, 'Bearer t0k');
  assert.equal(seen[1].init.body, JSON.stringify({ ref: 'main' }));
  await assert.rejects(api('GET', '/boom'), /HTTP 403/);
}

// 9. Workflowy: dwie kopie dziennie, strażnik co godzinę z minimalnymi uprawnieniami, bez sekretów kopii.
{
  const backup = fs.readFileSync(new URL('../.github/workflows/backup-r2.yml', import.meta.url), 'utf8');
  const crons = [...backup.matchAll(/- cron: '([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(crons, ['20 0 * * *', '20 12 * * *'], 'dwie kopie dziennie');
  assert.match(backup, /concurrency:\s*\n\s*group: wawis-backup-r2\s*\n\s*cancel-in-progress: false/, 'kopie nie nakładają się i nie przerywają');
  assert.match(backup, /Close failure alerts after a successful backup/, 'udana kopia zamyka zgłoszenia backup-failure');
  const watchdog = fs.readFileSync(new URL('../.github/workflows/backup-watchdog.yml', import.meta.url), 'utf8');
  assert.match(watchdog, /- cron: '47 \* \* \* \*'/, 'strażnik co godzinę');
  assert.match(watchdog, /permissions:\s*\n\s*contents: read\s*\n\s*actions: write[^\n]*\n\s*issues: write/);
  assert.doesNotMatch(watchdog, /secrets\.|environment:/, 'strażnik bez sekretów i środowiska kopii');
  assert.match(watchdog, /run: node scripts\/backup\/backup-watchdog\.mjs/);
}

console.log('PASS WAWIS 15.32 — strażnik kopii: wiek kopii, kopia awaryjna, jedno zgłoszenie, fail-closed, harmonogramy.');
