// WAWIS 15.55 — klient i urządzenie niemontowane przez firmę, dodawane w „Serwisach” (właściciel 25.12.2026).
// Prawdziwy PostgreSQL (PGlite) z funkcjami i indeksami z repozytorium: moduł zapisuje przez nie dokładnie to, co na
// produkcji. Na końcu zgodność atrap. Dane fikcyjne. Ekrany: E2E mobile-/desktop-service-client-add-v1555.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import {
  AlreadyInDatabaseError, addServiceClient, addServiceDevice, assertSerialIsFree, findExistingClient, hasDeviceData,
  searchClientsWithoutDevice, validateServiceClient, validateServiceDevice,
} from '../src/mobile791/modules/service-client-add.js';
import { mergeClientSearch, searchServiceClients } from '../src/mobile791/modules/sms-followups.js';
import { mockContractorDuplicateError, mockDeviceUniqueError } from '../src/lib/mockClientDeviceRules.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
let checks = 0;
const eq = (actual, expected, message) => { assert.deepEqual(actual, expected, message); checks += 1; };
const ok = (value, message) => { assert.ok(value, message); checks += 1; };
const fails = async (promise, pattern, message) => { const error = await promise.then(() => null, (err) => err); assert.ok(error, `${message}: brak błędu`); assert.match(error.message, pattern, message); checks += 1; return error; };

// ---------- 1. Baza z definicji w repozytorium ----------
function definition(path, name) {
  const source = read(path);
  const start = source.search(new RegExp(`create or replace function public\\.${name}\\(`, 'i'));
  assert.ok(start >= 0, `brak ${name} w ${path}`);
  const rest = source.slice(start);
  const tag = rest.match(/\bas\s+(\$[a-z_]*\$)/i)[1];
  const open = rest.indexOf(tag);
  const close = rest.indexOf(tag, open + tag.length) + tag.length;
  return `${rest.slice(0, close)}${rest.slice(close, close + 200).split(';')[0]};`;
}
const helpers = 'supabase/rebuild/20260917045530_n7_v1089_public_helpers_baseline.sql';
const db = new PGlite();
await db.exec(`
  create role authenticated;
  create function public.current_user_is_admin() returns boolean language sql stable as $$ select coalesce(current_setting('test.admin', true), '') = 'yes' $$;
  create table public.contractors (id uuid primary key default gen_random_uuid(), company_name text not null, contact_person text, phone text, email text,
    city text, street text, notes text, nip text, is_active boolean not null default true, addresses jsonb not null default '[]', created_at timestamptz not null default now());
  -- Wartości domyślne jak na produkcji (odczyt 25.12.2026): zgoda na SMS włączona, jeśli zapis jej nie poda.
  create table public.devices (id uuid primary key default gen_random_uuid(), contractor_id uuid references public.contractors(id) on delete set null,
    model text not null default '', serial_number text not null, notes text, installation_date date, status text not null default 'aktywne',
    source_job_id text unique, source_kind text not null default 'manual', service_reminder_years integer not null default 5,
    sms_consent boolean not null default true, sms_reminder_enabled boolean not null default true, created_at timestamptz not null default now());
  create unique index devices_serial_number_key on public.devices using btree (lower(btrim(serial_number))) where (nullif(btrim(serial_number), ''::text) is not null);
  alter table public.devices enable row level security; alter table public.contractors enable row level security;
  create policy devices_admin_select on public.devices for select using (public.current_user_is_admin());
  create policy devices_admin_insert on public.devices for insert with check (public.current_user_is_admin());
  create policy contractors_select on public.contractors for select to authenticated using (true);
  grant usage on schema public to authenticated; grant select, insert, update, delete on public.devices, public.contractors to authenticated;
`);
for (const name of ['normalize_contractors_text', 'normalize_contractors_email', 'normalize_contractors_nip']) await db.exec(definition(helpers, name));
await db.exec(definition('supabase/migrations/current/20260929113000_contractor_normalization_v1179.sql', 'normalize_contractors_phone'));
await db.exec(definition('supabase/rebuild/20260917045924_n7_v1089_function_exactness_fix.sql', 'normalize_contractor_addresses'));
await db.exec(definition('supabase/migrations/20260928080000_mobile_contractor_overwrite_v1161.sql', 'enforce_contractors_contact_duplicates'));
await db.exec(definition('supabase/rebuild/20260917045604_n7_v1089_admin_core_baseline.sql', 'admin_upsert_contractor'));
await db.exec(definition('supabase/migrations/20261028193000_service_visits_admin_stage1.sql', 'service_visit_admin_search'));
await db.exec(`
  create trigger contractors_contact_duplicates_guard before insert or update of company_name, email, phone, nip on public.contractors
    for each row execute function public.enforce_contractors_contact_duplicates();
  create unique index contractors_company_name_unique_idx on public.contractors using btree (public.normalize_contractors_text(company_name));
`);

// Połączenie jak w aplikacji: rola `authenticated` z RLS, te same wywołania co supabase-js.
let admin = true;
let loseNextInsertAnswer = false;
let requests = [];
async function run(sql, params = []) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('test.admin', $1, true)", [admin ? 'yes' : 'no']);
    await tx.exec('set local role authenticated');
    return (await tx.query(sql, params)).rows.map((row) => Object.fromEntries(Object.entries(row).map(([key, value]) => [key,
      value instanceof Date ? (key === 'installation_date' ? `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}` : value.toISOString()) : value])));
  });
}
const answer = async (work) => { try { return { data: await work(), error: null }; } catch (error) { return { data: null, error: { code: error.code, message: error.message } }; } };
class Query {
  constructor(table) { this.table = table; this.where = []; this.params = []; }
  select(columns) { this.columns = columns; return this; }
  ilike(field, pattern) { this.params.push(pattern); this.where.push(`t.${field} ilike $${this.params.length}`); return this; }
  eq(field, value) { this.params.push(value); this.where.push(`t.${field} = $${this.params.length}`); return this; }
  order(field) { this.sort = field; return this; }
  limit(value) { this.max = value; return this; }
  insert(row) { this.row = row; return this; }
  single() { this.one = true; return this; }
  maybeSingle() { this.one = true; return this; }
  then(resolve, reject) { return this.execute().then(resolve, reject); }
  async execute() {
    requests.push(this.row ? `insert ${this.table}` : `select ${this.table}`);
    const plain = this.columns.replace(/,?\s*(?:[a-z_]+:)?[a-z_]+\([^)]*\)/g, '').split(',').filter(Boolean).map((name) => `t.${name.trim()}`);
    if (/devices\(id\)/.test(this.columns)) plain.push("(select coalesce(jsonb_agg(jsonb_build_object('id', d.id)), '[]'::jsonb) from public.devices d where d.contractor_id = t.id) as devices");
    if (/contractor:contractors\(/.test(this.columns)) plain.push('(select to_jsonb(c) from public.contractors c where c.id = t.contractor_id) as contractor');
    const result = await answer(async () => {
      if (this.row) {
        const names = Object.keys(this.row);
        return run(`insert into public.${this.table} as t (${names.join(',')}) values (${names.map((_, index) => `$${index + 1}`).join(',')}) returning ${plain.join(',')}`, Object.values(this.row));
      }
      return run(`select ${plain.join(',')} from public.${this.table} t${this.where.length ? ` where ${this.where.join(' and ')}` : ''}${this.sort ? ` order by t.${this.sort}` : ''}${this.max ? ` limit ${this.max}` : ''}`, this.params);
    });
    if (this.row && loseNextInsertAnswer) { loseNextInsertAnswer = false; return { data: null, error: { message: 'TypeError: Load failed' } }; }
    return this.one && result.data ? { ...result, data: result.data[0] || null } : result;
  }
}
const supabase = {
  from: (table) => new Query(table),
  rpc: async (name, payload) => {
    requests.push(name);
    const names = Object.keys(payload);
    const value = (key) => (key === 'p_addresses' ? JSON.stringify(payload[key]) : payload[key]);
    const result = await answer(() => run(`select * from public.${name}(${names.map((key, index) => `${key} => $${index + 1}`).join(', ')})`, names.map(value)));
    return name === 'admin_upsert_contractor' && result.data ? { ...result, data: result.data[0] } : result;
  },
};
const all = async (sql) => (await db.query(sql)).rows;
const DEV = (n) => `00000000-0000-4000-9000-0000000000${String(n).padStart(2, '0')}`;

await db.exec(`insert into public.contractors (company_name, phone, email, city, street) values
  ('Testowska Anna', '500 100 200', 'anna@example.test', 'Próbno', 'Leśna 12'), ('Testowski Adam', '600200300', null, 'Inne', 'Polna 2'),
  ('Hotel 50% Rabatu', '+48 700 300 400', null, 'Próbno', 'Rynek 1'), ('Z Urządzeniem Testowski', '511222333', null, 'Próbno', 'Długa 7')`);
await db.exec(`insert into public.devices (contractor_id, model, serial_number, source_kind) select id, 'Model karty', 'JW: KARTA-1 | JZ: KARTA-2', 'job' from public.contractors where company_name like 'Z %'`);

// ---------- 2. Wyszukiwanie klientów bez urządzenia ----------
const without = async (query) => (await searchClientsWithoutDevice({ supabase, query })).map((row) => row.name).sort();
eq(await without('testowsk'), ['Testowska Anna', 'Testowski Adam'], 'tylko klienci bez urządzenia');
eq(await without('próbno testowska'), ['Testowska Anna'], 'słowa w dowolnej kolejności');
eq(await without('500100200'), ['Testowska Anna'], 'telefon zapisany ze spacjami');
eq(await without('+48 600 200 300'), ['Testowski Adam'], 'telefon wpisany z kierunkowym');
eq(await without('700300400'), ['Hotel 50% Rabatu'], 'telefon zapisany z kierunkowym');
eq(await without('12'), ['Testowska Anna'], 'numer domu');
eq(await without('50%'), ['Hotel 50% Rabatu'], 'znak % nie znaczy „wszystko”');
eq(await without('%%'), [], 'same znaki specjalne');
eq(await without('leśna'), ['Testowska Anna'], 'ulica z polskim znakiem');
requests = [];
eq([await without(' x '), requests], [[], []], 'jeden znak nie pyta bazy');
await fails(searchClientsWithoutDevice({ supabase: { from: () => ({ select() { return this; }, ilike() { return this; }, order() { return this; }, limit: async () => ({ data: null, error: new Error('brak sieci') }) }) }, query: 'abc' }), /brak sieci/, 'błąd nie udaje pustej listy');
const both = mergeClientSearch({ groups: [...await searchServiceClients({ supabase, query: 'testowsk' }), ...await searchClientsWithoutDevice({ supabase, query: 'testowsk' })], rows: [], query: 'testowsk' });
eq(both.map((row) => [row.contractor_name, row.devices.length]), [['Z Urządzeniem Testowski', 1], ['Testowska Anna', 0], ['Testowski Adam', 0]], 'jedna lista: najpierw klienci z urządzeniem');

// ---------- 3. Nowy klient ----------
eq(validateServiceClient({ name: ' ', phone: '500600700' }), 'Wpisz imię i nazwisko albo nazwę firmy.', 'bez nazwy');
ok(/numer telefonu/.test(validateServiceClient({ name: 'Nowy', phone: '123' })), 'bez telefonu');
ok(/e-mail jest niepełny/.test(validateServiceClient({ name: 'Nowy', phone: '500600700', email: 'nowy@' })), 'zły e-mail');
const fresh = await addServiceClient({ supabase, client: { name: '  Nowy   Zewnętrzny ', phone: '500 600 700', city: 'Próbno', street: 'Krótka 3', email: ' Nowy@Example.TEST ' } });
eq([fresh.name, fresh.phone, fresh.city, fresh.street, fresh.email], ['Nowy Zewnętrzny', '500 600 700', 'Próbno', 'Krótka 3', 'nowy@example.test'], 'zapisany klient');
eq(await all("select company_name, city, street, addresses->0->>'street' as adres, is_active from public.contractors where phone = '500 600 700'"),
  [{ company_name: 'Nowy Zewnętrzny', city: 'Próbno', street: 'Krótka 3', adres: 'Krótka 3', is_active: true }], 'klient w bazie');
const before = (await all('select count(*)::int as n from public.contractors'))[0].n;
for (const [client, name, why] of [
  [{ name: 'Ktoś Inny', phone: '+48500100200' }, 'Testowska Anna', 'ten sam telefon w innym zapisie'],
  [{ name: 'testowski  ADAM', phone: '999888777' }, 'Testowski Adam', 'ta sama nazwa'],
  [{ name: 'Ktoś Trzeci', phone: '999888666', email: 'ANNA@example.test' }, 'Testowska Anna', 'ten sam e-mail'],
]) {
  const error = await fails(addServiceClient({ supabase, client }), /jest już w bazie: .*Nic nie zapisano/, why);
  eq([error instanceof AlreadyInDatabaseError, error.kind, error.client.name], [true, 'client', name], `${why}: wskazuje istniejącego klienta`);
}
eq((await all('select count(*)::int as n from public.contractors'))[0].n, before, 'duplikat nie tworzy klienta');
eq(await findExistingClient({ supabase, name: 'Nie Ma', phone: '111222333' }), null, 'brak dopasowania');

// ---------- 4. Urządzenie bez SMS-ów ----------
eq([hasDeviceData({}), hasDeviceData({ serial: 'X' }), hasDeviceData({ model: ' ' })], [false, true, false], 'puste pola = klient bez urządzenia');
ok(/markę i model/.test(validateServiceDevice({ model: '', serial: 'X' })), 'model wymagany');
ok(/z przyszłości/.test(validateServiceDevice({ model: 'M', installationDate: '2027-01-02' }, '2026-12-25')), 'data z przyszłości');
const added = await addServiceDevice({ supabase, contractorId: fresh.id, deviceId: DEV(1), device: { model: ' Obcy  Model 3,5 ', serial: ' ZEW-1 ', installationDate: '2022-06-10' }, today: '2026-12-25' });
eq([added.id, added.model, added.serial_number, added.installation_date], [DEV(1), 'Obcy Model 3,5', 'ZEW-1', '2022-06-10'], 'zapisane urządzenie');
eq(await all(`select source_kind, status, source_job_id, sms_consent, sms_reminder_enabled from public.devices where id = '${DEV(1)}'`),
  [{ source_kind: 'manual', status: 'aktywne', source_job_id: null, sms_consent: false, sms_reminder_enabled: false }], 'bez zgody i bez SMS-ów, choć baza domyślnie je włącza');
ok(/const smsConsent = linkedJob \? linkedJob\.sms_consent === true : device\.sms_consent === true;/.test(read('supabase/functions/generate-service-sms-queue/index.ts'))
  && /if \(!schedule\.length \|\| !phone \|\| !smsConsent \|\| !smsReminderEnabled\) continue;/.test(read('supabase/functions/generate-service-sms-queue/index.ts')), 'kolejka SMS pomija urządzenie bez zgody');
eq((await searchServiceClients({ supabase, query: 'ZEW-1' })).map((group) => group.name), ['Nowy Zewnętrzny'], 'od razu do znalezienia po numerze seryjnym');
eq(await without('Zewnętrzny'), [], 'klient przestał być „bez urządzenia”');
await addServiceDevice({ supabase, contractorId: fresh.id, deviceId: DEV(2), device: { model: 'Bez numeru' } });
await addServiceDevice({ supabase, contractorId: fresh.id, deviceId: DEV(3), device: { model: 'Drugie bez numeru', serial: '  ' } });
eq((await all(`select count(*)::int as n from public.devices where contractor_id = '${fresh.id}'`))[0].n, 3, 'kilka urządzeń bez numeru');

// Odpowiedź zginęła, zapis się udał: ponowna próba nie tworzy drugiego urządzenia.
loseNextInsertAnswer = true;
const retry = { supabase, contractorId: fresh.id, deviceId: DEV(4), device: { model: 'Słaby zasięg', serial: 'ZEW-4' } };
await fails(addServiceDevice(retry), /Load failed/, 'brak odpowiedzi to błąd, nie sukces');
eq((await addServiceDevice(retry)).id, DEV(4), 'druga próba zwraca to samo urządzenie');
eq((await all("select count(*)::int as n from public.devices where model = 'Słaby zasięg'"))[0].n, 1, 'jedno urządzenie po dwóch próbach');

// Zajęty numer seryjny.
for (const serial of ['zew-1', 'KARTA-2', 'JW: karta-1 | jz: karta-2']) {
  const error = await fails(assertSerialIsFree({ supabase, serial }), /numerem seryjnym jest już w katalogu, u klienta: /, `zajęty numer ${serial}`);
  eq(error.kind, 'serial', 'rodzaj błędu');
}
await assertSerialIsFree({ supabase, serial: 'ZEW' }); await assertSerialIsFree({ supabase, serial: '' }); checks += 1;
await fails(addServiceDevice({ supabase, contractorId: fresh.id, deviceId: DEV(5), device: { model: 'M', serial: 'zew-1' } }), /u klienta: Nowy Zewnętrzny/, 'numer zajęty w chwili zapisu');

// Tylko administrator.
admin = false;
await fails(addServiceDevice({ supabase, contractorId: fresh.id, deviceId: DEV(6), device: { model: 'M' } }), /row-level security/, 'pracownik nie doda urządzenia');
await fails(addServiceClient({ supabase, client: { name: 'Od Pracownika', phone: '500600799' } }), /Tylko administrator/, 'pracownik nie doda klienta');
admin = true;

// ---------- 5. Atrapy odmawiają tak samo jak baza ----------
const store = { contractors: await all('select * from public.contractors'), devices: await all('select * from public.devices') };
for (const [payload, refused] of [
  [{ p_company_name: 'testowska anna', p_phone: '111111111' }, true], [{ p_company_name: 'X', p_phone: '48 500 100 200' }, true],
  [{ p_company_name: 'X', p_phone: '111111111', p_email: 'Anna@Example.test' }, true], [{ p_company_name: 'X', p_phone: '111111111' }, false],
]) {
  const real = await answer(() => run('select id from public.admin_upsert_contractor(p_company_name => $1, p_phone => $2, p_email => $3)', [payload.p_company_name, payload.p_phone, payload.p_email || null]));
  eq([Boolean(real.error), Boolean(mockContractorDuplicateError(store, payload))], [refused, refused], `atrapa = baza: ${JSON.stringify(payload)}`);
}
eq([mockDeviceUniqueError(store, [{ id: 'n', serial_number: ' ZEW-1' }])?.code, mockDeviceUniqueError(store, [{ id: DEV(1), serial_number: '' }])?.code, mockDeviceUniqueError(store, [{ id: 'n', serial_number: '' }])],
  ['23505', '23505', null], 'atrapa: unikalny numer i identyfikator');

// ---------- 6. Ekran ----------
const adminPanel = read('src/mobile791/components/devices/ServiceAdminPanel.jsx');
ok(/if \(!devices\.length\) \{ openAddForm\(\{client,from:'protocol'\}\);return; \}/.test(adminPanel), 'protokół bez urządzenia prowadzi do formularza, nie do błędu');
ok(!/type="search"/.test(read('src/mobile791/components/devices/ServiceClientDeviceForm.jsx')), 'nadal jedno pole wyszukiwania');
await db.close();
console.log(`PASS: WAWIS 15.55 klient i urządzenie spoza montaży (${checks} sprawdzeń)`);
