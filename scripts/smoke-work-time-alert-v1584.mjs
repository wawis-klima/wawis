// WAWIS 15.84 — powiadomienie o 7:15, gdy rejestrator godzin nie działa.
// Uruchamia PRAWDZIWY handler Edge work-time-alert (vm + atrapy Supabase/web-push), bez sieci i bez produkcji. Baza: smoke-work-time-db-v1562.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { stripTypeScriptTypes } from 'node:module';
import { holidayName } from '../src/modules/polish-holidays.js';
import { DEVICE_SILENT_MINUTES, isWorkday } from '../src/modules/work-time.js';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const strip = (source) => stripTypeScriptTypes(source.replace(/^import\s[\s\S]*?;\s*$/gm, '').replace(/^export\s+/gm, ''));
const helpers = { Intl, Date, Number, String, Array, Object, Math, JSON };
vm.createContext(helpers);
vm.runInContext(`${strip(read('supabase/functions/work-time-alert/alert.ts'))}\nglobalThis.__a = { decideMorningAlert, isPolishWorkday, parseWorkTimeAlertRun, SILENT_MINUTES };`, helpers);
const alert = helpers.__a;

// ---------- dni robocze zgodne z „Godzinami” ----------
for (let time = Date.UTC(2026, 0, 1, 12), last = Date.UTC(2046, 0, 1); time < last; time += 86_400_000) {
  const date = new Date(time).toISOString().slice(0, 10);
  assert.equal(alert.isPolishWorkday(date), isWorkday(date), `${date} ${holidayName(date)}`);
}
assert.equal(alert.SILENT_MINUTES, DEVICE_SILENT_MINUTES, 'ten sam próg ciszy iPada co w „Godzinach”');

// ---------- decyzja ----------
const facts = (more = {}) => ({ date: '2027-01-04', now: '2027-01-04T06:15:00Z', last_seen_at: '2027-01-04T06:12:00Z', expected: 5, present: 0, ...more });
const decide = (more) => alert.decideMorningAlert(facts(more));
assert.equal(decide().kind, 'nobody');
assert.match(decide().body, /Sprawdź czytnik i iPad/);
assert.equal(decide({ present: 1 }), null, 'ktoś się odbił — rejestrator działa');
assert.equal(decide({ last_seen_at: '2027-01-04T04:40:00Z', present: 3 }).kind, 'silent', 'iPad umilkł już po odbiciach');
assert.match(decide({ last_seen_at: '2027-01-04T04:40:00Z' }).body, /nie łączy się od 5:40\./);
assert.match(decide({ last_seen_at: '2027-01-02T21:10:00Z' }).body, /nie łączy się od 02\.01, 22:10\./);
assert.equal(decide({ last_seen_at: '2027-01-04T06:00:01Z' }).kind, 'nobody', 'dwa pominięte zgłoszenia to jeszcze nie cisza');
for (const quiet of [{ expected: 0 }, { last_seen_at: null }, { date: '2027-01-06' }, { date: '2027-01-02' }, { now: '' }]) assert.equal(decide(quiet), null, JSON.stringify(quiet));
assert.equal(alert.decideMorningAlert(null), null);
assert.equal(decide().eventKey, decide({ last_seen_at: '2027-01-04T04:40:00Z' }).eventKey, 'jedno powiadomienie dziennie, niezależnie od przyczyny');

// ---------- handler ----------
function load(state) {
  let handler = null;
  const context = {
    Deno: { env: { get: (name) => `fixture-${name}` }, serve: (fn) => { handler = fn; } },
    Response, Request, URL, TextEncoder, Uint8Array, crypto, btoa, console, Intl, Date, JSON, Math, Number, String, Array, Object, Promise, Error, Set,
    webpush: { setVapidDetails() {}, sendNotification: async (_sub, payload, options) => { if (state.fail) throw Object.assign(new Error('gone'), { statusCode: state.fail }); state.sent.push({ ...JSON.parse(payload), options }); } },
    createClient: () => ({
      rpc: async (name, args) => {
        state.rpc.push(name);
        if (name === 'claim_work_time_alert_v1584') return { data: state.facts, error: null };
        if (name === 'push_claim_delivery_v1268') {
          const key = `${args.p_subscription_id}:${args.p_event_key}`;
          if (state.claimed.has(key)) return { data: false, error: null };
          state.claimed.add(key); return { data: true, error: null };
        }
        return { data: true, error: null };
      },
      from: (table) => {
        const q = {
          select() { return q; }, in() { return q; }, eq() { return q; }, update(value) { state.log.push(value); return q; },
          insert() { return { select: () => ({ single: async () => ({ data: { id: 'log-1' }, error: null }) }) }; },
          then(resolve) {
            if (table === 'profiles') resolve({ data: [{ id: 'admin-1' }], error: null });
            else if (table === 'push_subscriptions') resolve({ data: state.subscriptions, error: null });
            else resolve({ data: null, error: null });
          },
        };
        return q;
      },
    }),
  };
  vm.createContext(context);
  vm.runInContext(`${strip(read('supabase/functions/work-time-alert/alert.ts'))}\n${strip(read('supabase/functions/work-time-alert/index.ts'))}`, context);
  return handler;
}
const valid = { eventType: 'work_time_alert_v1584', runId: '11111111-2222-4333-8444-555555555555', token: 'b'.repeat(64) };
const post = (body) => new Request('https://local.invalid/fn', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const fresh = (more = {}) => ({ sent: [], rpc: [], log: [], claimed: new Set(), facts: facts(), subscriptions: [{ id: 'sub-1', user_id: 'admin-1', endpoint: 'https://push.invalid/1', p256dh: 'k', auth: 'a', ownership_generation: 1 }], ...more });

let state = fresh(); let handler = load(state);
for (const bad of [{}, { ...valid, token: 'x' }, { ...valid, eventType: 'inne' }]) assert.equal((await handler(post(bad))).status, 403);
assert.equal(state.rpc.length, 0, 'bez kodu nie pyta nawet bazy');
state = fresh({ facts: null }); handler = load(state);
assert.equal((await handler(post(valid))).status, 403, 'kod zużyty albo obcy');
state = fresh(); handler = load(state);
assert.deepEqual(await (await handler(post(valid))).json(), { ok: true, alert: 'nobody', delivered: 1 });
assert.equal(state.sent[0].title, 'Nikt się dziś nie odbił');
assert.equal(state.sent[0].type, 'work_time_alert');
assert.equal(state.sent[0].recipientUserId, 'admin-1');
assert.ok(state.sent[0].deliveryReceipt.receiptToken);
assert.equal(state.sent[0].options.urgency, 'high');
await handler(post(valid));
assert.equal(state.sent.length, 1, 'drugi raz tego samego dnia cisza');
state = fresh({ facts: facts({ present: 2 }) }); handler = load(state);
assert.deepEqual(await (await handler(post(valid))).json(), { ok: true, alert: null });
assert.equal(state.sent.length, 0);
state = fresh({ subscriptions: [] }); handler = load(state);
assert.equal((await (await handler(post(valid))).json()).ok, false, 'bez telefonu z powiadomieniami wynik mówi o błędzie');
state = fresh({ fail: 410 }); handler = load(state);
assert.equal((await (await handler(post(valid))).json()).delivered, 0);
assert.equal(state.log.at(-1).status, 'expired');

// ---------- harmonogram: lato i zima ----------
const sql = read('supabase/migrations/20270101090000_work_time_alert_v1584.sql');
assert.match(sql, /cron\.schedule\('wawis-work-time-alert-v1584', '15 5,6 \* \* 1-5'/);
for (const [date, hour] of [['2027-01-04', 6], ['2027-07-05', 5], ['2027-03-29', 5], ['2027-10-25', 5], ['2027-11-02', 6]]) {
  const hits = [5, 6].filter((utc) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', hour: '2-digit', hourCycle: 'h23' }).format(new Date(Date.UTC(...date.split('-').map((part, index) => Number(part) - (index === 1 ? 1 : 0)), utc, 15))) === '07');
  assert.deepEqual(hits, [hour], `${date}: dokładnie jedno uruchomienie o 7:15`);
}
assert.match(read('supabase/config.toml'), /\[functions\.work-time-alert\]\nverify_jwt = false/);
console.log('smoke-work-time-alert-v1584: OK');
