// WAWIS 15.37 — strażnik kopii zapasowej na harmonogramie bazy (PUSH) i jednorazowy kod dla cen paliw.
// Uruchamia PRAWDZIWY handler Edge backup-watchdog (vm + atrapy Supabase/fetch/web-push), bez sieci i bez produkcji.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { stripTypeScriptTypes } from 'node:module';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const strip = (source) => stripTypeScriptTypes(source.replace(/^import\s[\s\S]*?;\s*$/gm, '').replace(/^export\s+/gm, ''));

// ---------- czyste funkcje ----------
const helpersContext = { Intl, Date, Number, String, Array, Object, Math, JSON };
vm.createContext(helpersContext);
vm.runInContext(`${strip(read('supabase/functions/backup-watchdog/watchdog.ts'))}
globalThis.__w = { parseBackupWatchdogRun, assessBackupAge, buildBackupStalePush, MAX_AGE_HOURS, BACKUP_RUNS_URL, BACKUP_WATCHDOG_EVENT_TYPE };`, helpersContext);
const w = helpersContext.__w;
const runId = '11111111-2222-4333-8444-555555555555';
const token = 'b'.repeat(64);
const now = Date.parse('2026-12-19T12:00:00Z');
assert.equal(w.MAX_AGE_HOURS, 26, 'próg jak strażnik GitHuba');
assert.match(w.BACKUP_RUNS_URL, /repos\/wawis-klima\/wawis\/actions\/workflows\/backup-r2\.yml\/runs\?status=success/);
assert.equal(w.parseBackupWatchdogRun({ runId, token }), null, 'bez typu zdarzenia — odrzucone');
assert.equal(w.parseBackupWatchdogRun({ eventType: 'backup_watchdog_v1537', runId, token: 'x' }), null);
assert.deepEqual({ ...w.parseBackupWatchdogRun({ eventType: 'backup_watchdog_v1537', runId, token }) }, { runId, token });
const fresh = w.assessBackupAge({ workflow_runs: [{ updated_at: '2026-12-19T05:16:00Z' }] }, now);
assert.equal(fresh.stale, false); assert.equal(fresh.ageHours, 6);
const stale = w.assessBackupAge({ workflow_runs: [{ updated_at: '2026-12-18T09:00:00Z' }] }, now);
assert.equal(stale.stale, true); assert.equal(stale.ageHours, 27);
assert.equal(w.assessBackupAge({ workflow_runs: [] }, now).stale, true, 'brak jakiejkolwiek udanej kopii — alarm');
assert.equal(w.assessBackupAge({ message: 'rate limit' }, now).known, false, 'dziwna odpowiedź — bez alarmu');
const push = w.buildBackupStalePush(stale);
assert.equal(push.title, 'Brak kopii zapasowej WAWIS');
assert.match(push.body, /27 h temu/);
assert.equal(push.eventKey, 'backup_stale:2026-12-18T09:00:00Z', 'jeden PUSH na jedną przerwę w kopiach');

// ---------- handler ----------
function loadHandler(state) {
  let handler = null;
  const context = {
    Deno: { env: { get: (name) => `fixture-${name}` }, serve: (fn) => { handler = fn; } },
    Response, Request, URL, AbortController, TextEncoder, Uint8Array, crypto, btoa,
    setTimeout, clearTimeout, console, Intl, Date, JSON, Math, Number, String, Array, Object, Promise, Error, Set,
    fetch: async (url) => {
      state.fetches.push(String(url));
      if (state.github === 'error') return new Response('{}', { status: 403 });
      return new Response(JSON.stringify(state.github), { status: 200 });
    },
    webpush: { setVapidDetails() {}, sendNotification: async (_sub, payload) => { state.sent.push(JSON.parse(payload)); } },
    createClient: () => ({
      rpc: async (name, args) => {
        state.rpc.push(name);
        if (name === 'claim_backup_watchdog_v1537') return { data: state.claim, error: null };
        if (name === 'push_claim_delivery_v1268') {
          const key = `${args.p_subscription_id}:${args.p_event_key}`;
          if (state.claimedEvents.has(key)) return { data: false, error: null };
          state.claimedEvents.add(key); return { data: true, error: null };
        }
        if (name === 'finish_backup_watchdog_v1537') { state.finished.push(args.p_result); return { data: true, error: null }; }
        return { data: null, error: { message: `unexpected ${name}` } };
      },
      from: (table) => {
        const q = {
          select() { return q; }, in() { return q; }, eq() { return q; }, update() { return q; },
          insert() { return { select: () => ({ single: async () => ({ data: { id: 'log-1' }, error: null }) }) }; },
          then(resolve) {
            if (table === 'profiles') resolve({ data: [{ id: 'admin-1' }], error: null });
            else if (table === 'push_subscriptions') resolve({ data: [{ id: 'sub-1', user_id: 'admin-1', endpoint: 'https://push.invalid/1', p256dh: 'k', auth: 'a', ownership_generation: 1 }], error: null });
            else resolve({ data: null, error: null });
          },
        };
        return q;
      },
    }),
  };
  vm.createContext(context);
  vm.runInContext(`${strip(read('supabase/functions/backup-watchdog/watchdog.ts'))}\n${strip(read('supabase/functions/backup-watchdog/index.ts'))}`, context);
  assert.equal(typeof handler, 'function');
  return handler;
}
const newState = (extra = {}) => ({ fetches: [], sent: [], rpc: [], finished: [], claimedEvents: new Set(), claim: true, github: { workflow_runs: [{ updated_at: '2020-01-01T00:00:00Z' }] }, ...extra });
const post = (body) => new Request('https://local.invalid/fn', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const valid = { eventType: 'backup_watchdog_v1537', runId, token };

let state = newState();
let handler = loadHandler(state);
assert.equal((await handler(post({}))).status, 403, 'bez kodu — odrzucone');
assert.equal((await handler(post({ ...valid, token: 'zly' }))).status, 403);
assert.equal(state.fetches.length + state.rpc.length, 0, 'bez kodu: ani GitHub, ani baza');

state = newState({ claim: false }); handler = loadHandler(state);
assert.equal((await handler(post(valid))).status, 403, 'kod nieważny/użyty — odrzucone');
assert.equal(state.fetches.length, 0, 'odrzucony kod: bez odczytu GitHuba');

state = newState(); handler = loadHandler(state);
const staleRes = await handler(post(valid));
assert.equal(staleRes.status, 200);
assert.equal(state.sent.length, 1, 'stara kopia — PUSH do administratora');
assert.equal(state.sent[0].title, 'Brak kopii zapasowej WAWIS');
assert.equal(state.sent[0].type, 'backup_watchdog');
assert.equal(state.finished.at(-1).stale, true);
await handler(post(valid));
assert.equal(state.sent.length, 1, 'kolejna godzina tej samej przerwy — bez drugiego PUSH');

state = newState({ github: { workflow_runs: [{ updated_at: new Date(Date.now() - 3 * 3600000).toISOString() }] } }); handler = loadHandler(state);
await handler(post(valid));
assert.equal(state.sent.length, 0, 'świeża kopia — bez PUSH');
assert.equal(state.finished.at(-1).stale, false);

state = newState({ github: 'error' }); handler = loadHandler(state);
await handler(post(valid));
assert.equal(state.sent.length, 0, 'GitHub niedostępny — bez fałszywego alarmu');
assert.match(String(state.finished.at(-1).error), /GitHub HTTP 403/, 'błąd zapisany w wyniku zadania');

// ---------- migracje ----------
const watchdogSql = read('supabase/migrations/20261219110000_backup_watchdog_db_v1537.sql');
assert.match(watchdogSql, /if v_hour < 7 or v_hour >= 21 then/, 'bez PUSH w nocy');
assert.match(watchdogSql, /revoke all on private\.backup_watchdog_runs_v1537 from public, anon, authenticated;/);
assert.match(watchdogSql, /claim_backup_watchdog_v1537[^]*auth\.role\(\), ''\) <> 'service_role'[^]*interval '15 minutes'/);
assert.match(watchdogSql, /grant execute on function public\.claim_backup_watchdog_v1537\(uuid, text\) to service_role;/);
assert.doesNotMatch(watchdogSql, /to (anon|authenticated)\b/, 'nic dla anon/authenticated');
assert.match(watchdogSql, /cron\.schedule\('wawis-backup-watchdog-v1537', '29 \* \* \* \*'/);
assert.doesNotMatch(watchdogSql, /\b(drop |truncate|delete from public\.)/i, 'bez usuwania danych');
const fuelSql = read('supabase/migrations/20261219100000_fuel_snapshot_one_time_code_v1537.sql');
assert.match(fuelSql, /claim_fuel_snapshot_v1537[^]*service_role[^]*processed_at is null[^]*interval '15 minutes'/);
assert.match(fuelSql, /cron\.alter_job\(job\.jobid, command := 'select private\.run_fuel_snapshot_v1537\(\);'\)/);
assert.doesNotMatch(fuelSql, /to (anon|authenticated)\b/);
const manifest = read('supabase/rebuild/manifest-v1089.json');
assert.ok(manifest.includes('20261219100000_fuel_snapshot_one_time_code_v1537.sql') && manifest.includes('20261219110000_backup_watchdog_db_v1537.sql'));
// Strażnik GitHuba zostaje (decyzja właściciela: alarm w bazie, ponawianie kopii w GitHubie).
assert.ok(fs.existsSync(new URL('../.github/workflows/backup-watchdog.yml', import.meta.url)));

console.log('OK smoke-backup-watchdog-db-v1537: kod jednorazowy, PUSH raz na przerwę, bez alarmu przy błędzie GitHuba, bez nocy; ceny paliw z kodem');
