// WAWIS 15.56 — SMS-y dla urządzeń spoza montaży: administrator decyduje, czy klient je dostaje i ile lat (właściciel 26.12.2026).
// Cała baza odtworzona z repozytorium (PGlite): (1) dotychczasowi klienci — licznik kolejki i wysyłka identyczne przed
// i po zmianie, (2) plan nowych urządzeń, (3) funkcje serwera SMS uruchomione na niby-kliencie, (4) moduł SMS i atrapa.
// Dane fikcyjne. Ekrany: E2E mobile-/desktop-device-sms-plan-v1556.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { buildSync } from 'esbuild';
import { describeSmsPlan, isExternalDevice, oldestLastService, saveDeviceSmsPlan, smsPlanDates, yearsLabel } from '../src/mobile791/modules/device-sms-plan.js';
import { EXTERNAL_DEVICE_TEMPLATE, buildReminderMessage, buildSmsTargets, deriveSmsQueue, getReminderSchedule } from '../src/modules/sms.js';
import { buildEndedReminderRows } from '../src/modules/sms-ended.js';
import { fetchAdminDevices } from '../src/modules/devices-fetch.js';
import { mockSetDeviceSmsPlan } from '../src/lib/mockDeviceSmsPlan.js';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
let checks = 0;
const eq = (actual, expected, message) => { assert.deepEqual(actual, expected, message); checks += 1; };
const ok = (value, message) => { assert.ok(value, message); checks += 1; };

// ---------- Baza ----------
const MIGRATION = 'supabase/migrations/20261226120000_device_sms_plan_v1556.sql';
const harness = read('scripts/audit-v1089/rebuild-rehearsal.mjs');
const platformSql = harness.match(/const platformSql = `([\s\S]*?)`;/)[1].replace(/\\\\/g, '\\');
const db = new PGlite();
await db.exec(platformSql);
const files = JSON.parse(read('supabase/rebuild/manifest-v1089.json')).files;
const apply = (sql) => db.exec(sql.replace(/create extension if not exists (?:pgcrypto|pg_cron|pg_net)[^;]*;/gi, ''));
for (const file of files.slice(0, files.indexOf(MIGRATION))) await apply(read(file));
// Tożsamość wywołującego sterowana w teście.
await db.exec(`
  create or replace function auth.jwt() returns jsonb language sql stable as $$ select jsonb_build_object('role', coalesce(current_setting('test.role', true), '')) $$;
  create or replace function auth.role() returns text language sql stable as $$ select coalesce(current_setting('test.role', true), '') $$;
  create or replace function public.current_user_is_admin() returns boolean language sql stable as $$ select coalesce(current_setting('test.admin', true), '') = 'yes' $$;
  select set_config('test.role', 'service_role', false), set_config('test.admin', 'yes', false);
`);
const rows = async (sql, params) => (await db.query(sql, params)).rows;
const one = async (sql, params) => Object.values((await rows(sql, params))[0] || {})[0];
const today = await one("select (now() at time zone 'Europe/Warsaw')::date::text");
const shift = (expression) => one(`select (date '${today}' ${expression})::date::text`);

// ---------- 1. Dotychczasowi klienci bez zmian ----------
await db.exec(`alter table public.jobs disable trigger user`);
await db.exec(`
  insert into public.contractors (id, company_name, phone) select ('10000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid, 'Klient Testowy ' || n, (500000000 + n)::text from generate_series(1, 60) n;
  insert into public.jobs (id, client, phone, contractor_id, installation_date, sms_consent, sms_reminder_enabled, service_reminder_years)
    select ('20000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid, 'Montaż ' || n, (500000000 + n)::text, ('10000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
           date '${today}' - (n * 41), n % 7 <> 0, n % 5 <> 0, case when n % 4 = 0 then 10 else 5 end from generate_series(1, 30) n;
  insert into public.devices (id, contractor_id, model, serial_number, installation_date, source_job_id, source_kind, service_reminder_years, sms_consent)
    select ('30000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid, ('10000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid, 'Model ' || n, 'SN-' || n, date '${today}' - (n * 41),
           case when n <= 20 then '20000000-0000-4000-8000-' || lpad(n::text, 12, '0') end, case when n <= 20 then 'job' else 'manual_import' end, 5, n % 6 <> 0
      from generate_series(1, 60) n where n <= 20 or n > 30;
`);
const existing = async () => {
  const result = { licznik: await rows(`select n, private.sms_actionable_queue_count_at((date '${today}' + n * 9)) as ile from generate_series(-60, 60) n order by n`), wysylka: [] };
  for (const { id } of await rows("select id from public.devices where source_kind <> 'manual' order by id")) for (const cycle of [1, 2, 3, 5, 6]) {
    await db.exec('begin');
    const claim = await one('select public.claim_service_sms_group_v2(null, null, $1, $2)', [id, cycle]);
    await db.exec('rollback');
    delete claim.claim_id; delete claim.reminder_group_id;
    result.wysylka.push([id, cycle, claim]);
  }
  return result;
};
const before = await existing();
ok(before.licznik.some((row) => row.ile > 0) && before.wysylka.filter((row) => row[2].ok).length >= 5, 'próba obejmuje klientów z SMS-em do wysłania');
await apply(read(MIGRATION));
await apply(read(MIGRATION)); // drugie wykonanie niczego nie psuje
eq(await existing(), before, 'dotychczasowi klienci: te same terminy, ten sam licznik, ta sama wysyłka');

// ---------- 2. Plan urządzenia spoza montaży ----------
const CLIENT = '10000000-0000-4000-8000-000000000099';
const DEV = (n) => `40000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`;
await db.exec(`insert into public.contractors (id, company_name, phone) values ('${CLIENT}', 'Zewnętrzny Testowy', '600 700 800'), ('10000000-0000-4000-8000-000000000098', 'Bez Telefonu', null)`);
const addExternal = (n, contractor = CLIENT) => db.exec(`insert into public.devices (id, contractor_id, model, serial_number, source_kind, sms_consent, sms_reminder_enabled) values ('${DEV(n)}', '${contractor}', 'Obcy ${n}', 'OB-${n}', 'manual', false, false)`);
await addExternal(1); await addExternal(2, '10000000-0000-4000-8000-000000000098');
const plain = (error) => ({ data: null, error: { message: error.message, code: error.code } });
const supabase = {
  rpc: async (name, payload) => {
    const names = Object.keys(payload);
    try { return { data: await one(`select public.${name}(${names.map((key, index) => `${key} => $${index + 1}`).join(', ')}) as x`, Object.values(payload)), error: null }; } catch (error) { return plain(error); }
  },
};
const device = async (n) => (await rows(`select id, source_kind, source_job_id, sms_consent, sms_reminder_enabled, sms_plan_base_date::text, sms_plan_first_cycle, sms_plan_years from public.devices where id = '${DEV(n)}'`))[0];
const count = (day) => one(`select private.sms_actionable_queue_count_at(date '${day}')`);
const refused = async (args, pattern, why) => { const error = await saveDeviceSmsPlan({ supabase, deviceId: DEV(1), ...args }).then(() => null, (err) => err); assert.ok(error, why); assert.match(error.message, pattern, why); checks += 1; };

const later = await shift("+ interval '11 months'");
const quiet = await count(later);
eq(describeSmsPlan(await device(1), today).state, 'off', 'domyślnie bez SMS-ów');
await refused({ years: 2, lastService: await shift('+ 1') }, /ostatnich 12 miesięcy/, 'data z przyszłości');
await refused({ years: 2, lastService: await shift("- interval '1 year' - interval '1 day'") }, /ostatnich 12 miesięcy/, 'serwis sprzed ponad roku');
await refused({ years: 11, lastService: today }, /od 1 do 10 lat/, 'za dużo lat');
await refused({ years: 2 }, /Podaj datę/, 'bez daty');
await refused({ deviceId: DEV(2), years: 1, lastService: today }, /numeru telefonu/, 'klient bez telefonu');
await refused({ deviceId: '30000000-0000-4000-8000-000000000001', years: 1, lastService: today }, /nie montowała firma/, 'urządzenie z montażu');
await refused({ deviceId: '30000000-0000-4000-8000-000000000040', years: 0 }, /nie montowała firma/, 'stara baza: zgód nie ruszamy');
await db.exec("select set_config('test.admin', 'no', false)");
await refused({ years: 1, lastService: today }, /Tylko administrator/, 'pracownik nie zmieni SMS-ów');
await db.exec("select set_config('test.admin', 'yes', false)");
eq(await one("select count(*)::int from public.devices where sms_plan_base_date is not null"), 0, 'odmowy niczego nie zapisały');
eq(await rows("select grantee from information_schema.routine_privileges where routine_name = 'admin_set_device_sms_plan_v1556' and grantee in ('anon', 'PUBLIC')"), [], 'funkcja zamknięta dla niezalogowanych');

const saved = await saveDeviceSmsPlan({ supabase, deviceId: DEV(1), years: 2, lastService: today });
eq(await device(1), { id: DEV(1), source_kind: 'manual', source_job_id: null, ...saved }, 'zapisany plan = to, co pokazuje ekran');
const dates = smsPlanDates(today, 2);
eq(dates, [later, await shift("+ interval '23 months'")], 'terminy na ekranie jak w bazie');
for (const day of ['2027-03-31', '2028-02-29', '2026-08-31', '2026-12-26']) eq(smsPlanDates(day, 3),
  (await rows(`select private.device_sms_plan_due_date_v1556(date '${day}', 4, 3, n)::text as d from generate_series(3, 7) n`)).map((row) => row.d).filter(Boolean), `przycięcie miesiąca i granice planu: ${day}`);
eq([await count(await shift("+ interval '11 months' - interval '1 day'")) - quiet <= 0, await count(later) - quiet, await count(dates[1]) > 0], [true, 1, true], 'licznik: SMS pojawia się w terminie');
eq(await count(await shift("+ interval '40 months'")) - (await (async () => { await db.exec('begin'); await saveDeviceSmsPlan({ supabase, deviceId: DEV(1), years: 0 }); const n = await count(await shift("+ interval '40 months'")); await db.exec('rollback'); return n; })()), 0, 'po ostatnim roku cisza');
ok((await one('select public.claim_service_sms_group_v2(null, null, $1, 1)', [DEV(1)])).reason === 'outside_active_window', 'przed terminem nie da się wysłać');

// Termin nadszedł (ostatni serwis 11 miesięcy temu): wysyłka po zatwierdzeniu, z rozpoznaniem urządzenia spoza montaży.
const base = await shift("- interval '11 months' - interval '3 days'");
await saveDeviceSmsPlan({ supabase, deviceId: DEV(1), years: 1, lastService: base });
const LOG = '50000000-0000-4000-8000-000000000001';
const addLog = (id, cycle, due, status = 'pending_approval') => db.query(`insert into public.sms_log (id, device_id, client, phone, message, sms_type, provider, status, reminder_cycle, reminder_due_date, reminder_group_id, reminder_group_primary)
  values ($1, '${DEV(1)}', 'Zewnętrzny Testowy', '48600700800', 'x', 'service_reminder', 'smsapi', $2, $3, $4::date, private.ensure_sms_reminder_group_for_member('48600700800', $4::date, '${DEV(1)}', null), true)`, [id, status, cycle, due]);
const due = smsPlanDates(base, 1)[0];
await addLog(LOG, 1, due);
await db.exec('begin');
const claim = await one('select public.claim_service_sms_group_v2($1, null, null, 1)', [LOG]);
eq([claim.ok, claim.consent_source, claim.current_due_date, claim.recipient_phone, claim.client], [true, 'external_device', due, '48600700800', 'Zewnętrzny Testowy'], 'wysyłka z planu');
await refused({ years: 0 }, /Trwa wysyłanie/, 'plan nie zmienia się w trakcie wysyłki');
await db.exec('rollback');
eq((await one('select public.claim_service_sms_group_v2(null, null, $1, 2)', [DEV(1)])).reason, 'missing_installation_date', 'numer spoza planu nie wychodzi');

// Wyłączenie zdejmuje SMS z kolejki; włączenie od nowa nie trafia na zużyty numer.
await saveDeviceSmsPlan({ supabase, deviceId: DEV(1), years: 0 });
eq(await rows(`select status, reminder_group_primary from public.sms_log where id = '${LOG}'`), [{ status: 'deleted', reminder_group_primary: false }], 'niewysłany SMS znika z kolejki');
eq(describeSmsPlan(await device(1), today).state, 'off', 'wyłączone');
ok((await one('select public.claim_service_sms_group_v2(null, null, $1, 1)', [DEV(1)])).reason === 'sms_disabled', 'po wyłączeniu nic nie wyjdzie');
eq((await saveDeviceSmsPlan({ supabase, deviceId: DEV(1), years: 1, lastService: base })).sms_plan_first_cycle, 2, 'następny numer SMS-a');
await addLog('50000000-0000-4000-8000-000000000002', 2, due);
eq((await saveDeviceSmsPlan({ supabase, deviceId: DEV(1), years: 3, lastService: base })).sms_plan_first_cycle, 2, 'zmiana samej liczby lat nie zaczyna od nowa');
eq(await one("select status from public.sms_log where id = '50000000-0000-4000-8000-000000000002'"), 'pending_approval', 'SMS czekający na zatwierdzenie zostaje');
await db.exec("update public.sms_log set status = 'delivered', provider_message_id = 'p-1', sent_at = now(), delivered_at = now() where id = '50000000-0000-4000-8000-000000000002'");
const afterService = await saveDeviceSmsPlan({ supabase, deviceId: DEV(1), years: 2, lastService: today });
eq([afterService.sms_plan_first_cycle, await one("select status from public.sms_log where id = '50000000-0000-4000-8000-000000000002'")], [3, 'delivered'], 'po serwisie: nowe terminy od niego, wysłany SMS zostaje w historii');
eq(await count(today) - before.licznik.find((row) => row.n === 0).ile, 0, 'po zmianie daty nie ma podwójnego SMS-a');
await assert.rejects(db.query(`update public.devices set sms_plan_years = null where id = '${DEV(1)}'`), /devices_sms_plan_check_v1556/); checks += 1;

// Ponowna wysyłka z „Niewysłanych”.
await saveDeviceSmsPlan({ supabase, deviceId: DEV(1), years: 0 });
await addExternal(3); await saveDeviceSmsPlan({ supabase, deviceId: DEV(3), years: 1, lastService: base });
await db.query(`insert into public.contractors (id, company_name, phone) values ('10000000-0000-4000-8000-000000000097', 'Drugi Zewnętrzny', '600700801')`);
await db.exec(`update public.devices set contractor_id = '10000000-0000-4000-8000-000000000097' where id = '${DEV(3)}'`);
await db.query(`insert into public.sms_log (id, device_id, client, phone, message, sms_type, provider, status, reminder_cycle, reminder_due_date) values ('50000000-0000-4000-8000-000000000003', '${DEV(3)}', 'Drugi', '48600700801', 'x', 'service_reminder', 'smsapi', 'not_sent', 1, $1::date)`, [due]);
eq([(await one("select public.claim_service_sms_not_sent_retry('50000000-0000-4000-8000-000000000003')")).consent_source], ['external_device'], 'ponowna wysyłka też zna urządzenie spoza montaży');

// ---------- 3. Funkcje serwera ----------
const compile = (path) => buildSync({ entryPoints: [new URL(path, root).pathname], bundle: true, write: false, format: 'esm', platform: 'neutral', external: ['npm:*'], logLevel: 'silent' }).outputFiles[0].text;
async function edge(path, { tables, rpc, body = {} }) {
  const stub = globalThis.__edge = { handler: null, inserted: [], tables, rpc };
  const code = compile(path).replace(/import [^;]*?from\s*["']npm:[^"']+["'];?/g, '')
    .replace(/^/, `const createClient = globalThis.__edgeClient; const webpush = {}; const webpush_default = webpush;\n`);
  globalThis.__edgeClient = () => {
    const query = (table) => {
      const state = { filters: [], range: null, insert: null };
      const api = new Proxy({}, { get: (_t, key) => {
        if (key === 'then') return (resolve) => {
          if (state.insert) { stub.inserted.push(state.insert); return resolve({ data: null, error: null }); }
          const data = (stub.tables[table] || []).filter((row) => state.filters.every((test) => test(row)));
          return resolve({ data: state.single ? data[0] || null : state.range ? data.slice(state.range[0], state.range[1] + 1) : data, error: null });
        };
        if (key === 'insert') return (row) => { state.insert = row; return api; };
        if (key === 'eq') return (field, value) => { state.filters.push((row) => row[field] === value); return api; };
        if (key === 'in') return (field, values) => { state.filters.push((row) => values.includes(row[field])); return api; };
        if (key === 'range') return (from, to) => { state.range = [from, to]; return api; };
        if (key === 'single' || key === 'maybeSingle') return () => { state.single = true; return api; };
        return () => api;
      } });
      return api;
    };
    return { from: query, rpc: async (name, args) => stub.rpc(name, args), auth: { getUser: async () => ({ data: { user: { id: 'admin' } }, error: null }) } };
  };
  globalThis.Deno = { serve: (handler) => { stub.handler = handler; }, env: { get: (name) => ({ SMSAPI_SENDER: '' }[name] ?? 'https://test.invalid') } };
  await import(`data:text/javascript;base64,${Buffer.from(`${code}\n//${Math.random()}`).toString('base64')}`);
  const response = await stub.handler(new Request('https://test.invalid', { method: 'POST', body: JSON.stringify(body) }));
  return { result: await response.json(), inserted: stub.inserted };
}
const settings = { is_enabled: true, service_phone: '111222333', company_name: 'Firma Testowa', template_service_reminder: 'Przegląd wymagany dla gwarancji. {service_phone} {company_name}' };
const contractor = { company_name: 'Klient', phone: '600700800' };
const generated = await edge('supabase/functions/generate-service-sms-queue/index.ts', {
  tables: { profiles: [{ id: 'admin', role: 'Administrator' }], sms_settings: [settings], jobs: [], sms_log: [{ id: 'l', device_id: 'sent', reminder_cycle: 3, status: 'delivered', sms_type: 'service_reminder', provider_message_id: 'p' }], devices: [
    { id: 'own', contractor_id: 'c1', source_job_id: null, installation_date: base, service_reminder_years: 5, sms_consent: true, sms_reminder_enabled: true, contractor },
    { id: 'plan', contractor_id: 'c2', source_job_id: null, installation_date: '2019-01-01', service_reminder_years: 5, sms_consent: true, sms_reminder_enabled: true, sms_plan_base_date: base, sms_plan_first_cycle: 4, sms_plan_years: 1, contractor },
    { id: 'sent', contractor_id: 'c3', source_job_id: null, installation_date: null, service_reminder_years: 5, sms_consent: true, sms_reminder_enabled: true, sms_plan_base_date: base, sms_plan_first_cycle: 3, sms_plan_years: 2, contractor },
    { id: 'off', contractor_id: 'c4', source_job_id: null, installation_date: null, service_reminder_years: 5, sms_consent: false, sms_reminder_enabled: false, contractor },
    { id: 'nodate', contractor_id: 'c5', source_job_id: null, installation_date: null, service_reminder_years: 5, sms_consent: true, sms_reminder_enabled: true, contractor },
  ] },
  rpc: (name, args) => ({ data: name === 'current_user_mfa_ok' ? true : name === 'ensure_service_sms_group_v2' ? `60000000-0000-4000-8000-00000000000${args.p_device_id.length}` : null, error: null }),
});
const externalText = 'Zbliża się przegląd klimatyzacji. Umów termin: 111222333. Firma Testowa';
eq(generated.inserted.map((row) => [row.device_id, row.reminder_cycle, row.reminder_due_date, row.status, row.message]), [
  ['own', 1, due, 'pending_approval', 'Przegląd wymagany dla gwarancji. 111222333 Firma Testowa'],
  ['plan', 4, due, 'pending_approval', externalText],
], `kolejka: własne urządzenie jak dotąd, plan z innym numerem i treścią (${JSON.stringify(generated.result)})`);

for (const [source, expected] of [['external_device', externalText], ['legacy_device', 'Przegląd wymagany dla gwarancji. 111222333 Firma Testowa'], ['job', 'Przegląd wymagany dla gwarancji. 111222333 Firma Testowa']]) {
  const sentTexts = [];
  globalThis.fetch = async (_url, options) => { sentTexts.push(options.body.get('message')); return new Response(JSON.stringify({ list: [{ id: 'sms-1' }] }), { status: 200 }); };
  await edge('supabase/functions/send-service-sms/index.ts', {
    tables: { profiles: [{ id: 'admin', role: 'Administrator' }], sms_settings: [settings], sms_log: [{ id: LOG, device_id: DEV(1), status: 'pending_approval', reminder_cycle: 1 }] },
    rpc: (name) => ({ error: null, data: name === 'current_user_mfa_ok' ? true : name === 'get_smsapi_callback_auth_tokens' ? { current: 'a'.repeat(64) }
      : /^claim/.test(name) ? { ok: true, claim_id: LOG, reminder_group_id: LOG, recipient_phone: '48600700800', current_due_date: due, client: 'Klient', cycle: 1, consent_source: source } : { ok: true, log_id: LOG } }),
    body: { mode: 'approval', logIds: [LOG] },
  });
  eq(sentTexts, [expected], `treść wysłanego SMS-a: ${source}`);
}

// ---------- 4. Moduł SMS na komputerze ----------
const listed = { source_job_id: null, contractor_id: 'c', contractor_name: 'Klient', contractor_phone: '600700800', source_kind: 'manual', sms_consent: true, sms_reminder_enabled: true, installation_date: '2019-01-01' };
const planRow = { sms_plan_base_date: base, sms_plan_first_cycle: 4, sms_plan_years: 1 };
const client = (error = null) => ({ rpc: () => ({ range: async () => ({ data: [{ ...listed, id: 'plan' }, { ...listed, id: 'own', source_kind: 'manual_import', contractor_id: 'd', contractor_phone: '600700802', installation_date: base }], error: null }) }),
  from: () => ({ select() { return this; }, in() { return this; }, limit: async () => (error ? { data: null, error } : { data: [{ id: 'plan', ...planRow }], error: null }) }) });
const loaded = await fetchAdminDevices({ supabase: client(), isAdmin: true, trySync: false });
const targets = buildSmsTargets({ devices: loaded.devices });
const queue = deriveSmsQueue(targets, []);
eq(queue.map((row) => [row.id, row.reminder_cycle, row.service_due_date]).sort(), [['own', 1, due], ['plan', 4, due]], 'kolejka na ekranie = kolejka na serwerze');
eq(buildReminderMessage(queue.find((row) => row.id === 'plan'), settings), externalText, 'podgląd treści bez gwarancji');
ok(buildReminderMessage(queue.find((row) => row.id === 'own'), settings).includes('gwarancji'), 'podgląd własnego klienta bez zmian');
eq(buildEndedReminderRows(targets, new Date('2040-01-01')).map((row) => row.id), ['own'], '„Zakończone” bez urządzeń spoza montaży');
const broken = await fetchAdminDevices({ supabase: client({ message: 'brak sieci' }), isAdmin: true, trySync: false });
eq([deriveSmsQueue(buildSmsTargets({ devices: broken.devices }), []).map((row) => row.id), /spoza montaży/.test(broken.staleReason)], [['own'], true], 'błąd odczytu planu: ostrzeżenie zamiast SMS-a o gwarancji');
for (const path of ['supabase/functions/generate-service-sms-queue/index.ts', 'supabase/functions/send-service-sms/index.ts']) ok(read(path).includes(`const EXTERNAL_DEVICE_TEMPLATE = "${EXTERNAL_DEVICE_TEMPLATE}";`), `ta sama treść: ${path}`);
eq(getReminderSchedule(base, 1)[0].dueDate, due, 'ten sam rachunek miesięcy');

// ---------- 5. Ekran i atrapa ----------
eq([1, 2, 4, 5].map(yearsLabel), ['1 rok', '2 lata', '4 lata', '5 lat'], 'odmiana lat');
eq([isExternalDevice({ source_kind: 'manual' }), isExternalDevice({ source_kind: 'manual_import' }), isExternalDevice({ source_kind: 'manual', source_job_id: 'x' })], [true, false, false], 'wybór tylko przy urządzeniach spoza montaży');
eq(describeSmsPlan({ sms_plan_base_date: '2024-01-10', sms_plan_years: 1, sms_consent: true, sms_reminder_enabled: true }, '2026-12-26').state, 'ended', 'zakończony plan');
eq(oldestLastService('2028-02-29'), await one("select (date '2028-02-29' - interval '1 year')::date::text"), 'najstarsza dozwolona data');
const mockStore = { devices: [], contractors: [{ id: CLIENT, phone: '600 700 800' }, { id: 'brak', phone: null }], sms_log: [] };
await db.exec('delete from private.sms_delivery_claims');
await addExternal(7);
mockStore.devices.push({ id: DEV(7), contractor_id: CLIENT, source_kind: 'manual', sms_consent: false, sms_reminder_enabled: false });
for (const [years, last] of [[2, today], [2, today], [3, base], [0, null], [1, null], [12, today], [1, await shift('+ 2')], [1, await shift("- interval '1 year'")], [1, await shift("- interval '1 year' - interval '1 day'")], [5, today]]) {
  const payload = { p_device_id: DEV(7), p_years: years || null, p_last_service: last };
  const real = await supabase.rpc('admin_set_device_sms_plan_v1556', payload);
  const mock = mockSetDeviceSmsPlan({ store: mockStore, payload, isAdmin: true });
  eq([mock.data, mock.error?.message || null, mock.error?.code || null], [real.data, real.error?.message || null, real.error?.code || null], `atrapa = baza: ${years} / ${last}`);
}

// ---------- 6. Wycofanie ----------
await db.exec(read('docs/device-sms-plan-rollback-v1556.sql'));
eq(await one("select count(*)::int from information_schema.columns where table_schema = 'public' and table_name = 'devices' and column_name like 'sms_plan%'"), 0, 'wycofanie usuwa kolumny');
await db.exec("delete from public.devices where source_kind = 'manual'; ");
eq((await existing()).licznik, before.licznik, 'po wycofaniu licznik jak przed 15.56');
await db.close();
console.log(`PASS: WAWIS 15.56 SMS-y urządzeń spoza montaży (${checks} sprawdzeń)`);
