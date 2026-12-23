// WAWIS 15.47 — ponowne „Wystaw fakturę” po wyjściu z Fakturowni bez wystawienia dokumentu (zgłoszenie właściciela 23.12.2026).
// Wykonuje prawdziwy kod Edge Function z atrapą bazy i Fakturowni. Sekwencja: pierwsza próba na kartotece bez external_id
// przechodzi, a przy drugiej Fakturownia zwraca dla tej samej kartoteki inny external_id niż wysłany.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { transform } from 'esbuild';

const file = process.env.WAWIS_FAKTUROWNIA_EDGE || new URL('../supabase/functions/fakturownia-client/index.ts', import.meta.url);
const source = fs.readFileSync(file, 'utf8').replace(/^import .*?;\s*$/gm, '');
assert(!source.includes('import {'), 'Test musi wykonać aktualny kod funkcji');
const code = (await transform(source, { loader: 'ts', target: 'es2022', format: 'iife' })).code;

const JOB_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const JOB_B = 'aaaaaaaa-aaaa-4aaa-8aaa-bbbbbbbbbbbb';
const JOB_OTHER = 'aaaaaaaa-aaaa-4aaa-8aaa-cccccccccccc';
const CONTRACTOR = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const OTHER_CONTRACTOR = 'bbbbbbbb-bbbb-4bbb-8bbb-cccccccccccc';
const NIP = '1234567890';

function createWorld({ externalId = '', attempts = [] } = {}) {
  const job = (id, contractor_id) => ({ id, contractor_id, client: 'Firma Testowa', city: 'Zawiercie', street: 'Testowa 1', status: 'Zakończone', vat_invoice_fakturownia_confirmed: false });
  const contractor = (id) => ({ id, company_name: 'Firma Testowa', nip: NIP, city: 'Zawiercie', street: 'Testowa 1' });
  const tables = {
    profiles: [{ id: 'user', role: 'Administrator' }],
    jobs: [job(JOB_A, CONTRACTOR), job(JOB_B, CONTRACTOR), job(JOB_OTHER, OTHER_CONTRACTOR)],
    contractors: [contractor(CONTRACTOR), contractor(OTHER_CONTRACTOR)],
    fakturownia_invoice_attempts: attempts,
  };
  const providerClient = { id: 19, name: 'Firma Testowa', tax_no: NIP, external_id: externalId };
  const writes = [];
  const db = { from(table) {
    let rows = tables[table];
    const query = {
      select() { return query; },
      eq(column, value) { rows = rows.filter((row) => String(row[column]) === String(value)); return query; },
      in(column, values) { rows = rows.filter((row) => values.includes(row[column])); return query; },
      limit(count) { rows = rows.slice(0, count); return query; },
      async maybeSingle() { return { data: rows[0] || null, error: null }; },
      async upsert(value) {
        tables[table] = [...tables[table].filter((row) => row.job_id !== value.job_id), value];
        return { data: value, error: null };
      },
      then(resolve) { resolve({ data: rows, error: null }); },
    };
    return query;
  } };
  let handler;
  const sandbox = {
    createClient: (_url, key) => (key === 'anon'
      ? { auth: { getUser: async () => ({ data: { user: { id: 'user' } }, error: null }) }, rpc: async () => ({ data: true, error: null }) }
      : db),
    buildJobInvoiceOid: (id) => `WAWIS-JOB-${id}`, findIssuedVatInvoiceForJob: () => null, inspectManualInvoiceMatch: () => ({ ok: false }),
    findInvoiceCandidatesForManualConfirmation: () => [], isIssuedVatInvoiceRecord: () => true,
    Deno: { serve(fn) { handler = fn; }, env: { get: (name) => ({ SUPABASE_URL: 'https://fake.test', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'service', FAKTUROWNIA_API_TOKEN: 'secret' })[name] || '' } },
    async fetch(input, options) {
      const url = new URL(String(input));
      const method = options?.method || 'GET';
      let result = [];
      if (method !== 'GET') {
        writes.push({ method, path: url.pathname });
        providerClient.external_id = 'inny-zapis-dostawcy';
        result = { id: providerClient.id };
      } else if (url.pathname === '/clients.json' && url.searchParams.get('tax_no') === NIP) result = [providerClient];
      return new Response(JSON.stringify(result), { status: 200 });
    },
    URL, URLSearchParams, Request, Response, Headers, AbortController, DOMException, setTimeout, clearTimeout, console, JSON, Array, String, Boolean, Object, Number, Intl, Date, Set, encodeURIComponent,
  };
  vm.runInNewContext(code, sandbox, { timeout: 3000 });
  return {
    writes, tables,
    async prepare(jobId) {
      const response = await handler(new Request('https://edge.test', { method: 'POST', headers: { Authorization: 'Bearer mock' }, body: JSON.stringify({ action: 'prepare', jobId }) }));
      return { status: response.status, body: await response.json() };
    },
  };
}

const attempt = (job_id, taxNo = NIP, client_id = '19') => ({ job_id, client_id, buyer_snapshot: { taxNo }, expires_at: '2020-01-01T00:00:00Z' });
const BLOCKED = /powiązana z innym kontrahentem/;

// Zgłoszony przypadek: otwarcie, wyjście bez faktury, ponowne otwarcie tego samego montażu.
const world = createWorld();
const first = await world.prepare(JOB_A);
assert.equal(first.status, 200, JSON.stringify(first.body));
assert.equal(world.writes.length, 1);
for (const label of ['drugie', 'trzecie']) {
  const again = await world.prepare(JOB_A);
  assert.equal(again.status, 200, `${label} otwarcie: ${JSON.stringify(again.body)}`);
  assert.equal(again.body.clientId, '19');
  assert.match(again.body.invoiceUrl, /\/invoices\/new\?.*client_id=19/);
}
assert.equal(world.writes.length, 1, 'Ponowne otwarcie nie nadpisuje kartoteki i nie tworzy nowej');
assert.equal(world.tables.fakturownia_invoice_attempts.length, 1, 'Jedna próba na montaż');

// Inny montaż tego samego kontrahenta korzysta z tej samej kartoteki.
assert.equal((await world.prepare(JOB_B)).status, 200);

// Ochrona przed pomyleniem klientów zostaje.
for (const [label, options, jobId] of [
  ['brak wcześniejszej próby', { externalId: 'obcy' }, JOB_A],
  ['próba innego kontrahenta', { externalId: 'obcy', attempts: [attempt(JOB_OTHER)] }, JOB_A],
  ['próba z innym NIP', { externalId: 'obcy', attempts: [attempt(JOB_A, '9999999999')] }, JOB_A],
  ['próba bez NIP', { externalId: 'obcy', attempts: [attempt(JOB_A, '')] }, JOB_A],
  ['próba na innej kartotece', { externalId: 'obcy', attempts: [attempt(JOB_A, NIP, '20')] }, JOB_A],
]) {
  const guarded = createWorld(options);
  const result = await guarded.prepare(jobId);
  assert.equal(result.status, 500, label);
  assert.match(result.body.error, BLOCKED, label);
  assert.equal(guarded.writes.length, 0, `${label}: bez zapisu w Fakturowni`);
}
console.log('PASS WAWIS 15.47 — ponowne otwarcie formularza Fakturowni po wyjściu bez faktury; obce kartoteki nadal zablokowane.');
