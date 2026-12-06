// WAWIS 15.07 — wyceny, etap 2: logika strony klienta i wysyłki, PRAWDZIWE handlery Edge (vm + atrapy w pamięci),
// migracja, podpięcie strony ?w=<kod>. Bez sieci: SMSAPI, Resend i PUSH są atrapami.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { stripTypeScriptTypes } from 'node:module';
import * as pub from '../supabase/functions/quote-public/logic.ts';
import * as push from '../supabase/functions/quote-public/push.ts';
import * as send from '../supabase/functions/quote-send/logic.ts';
import { quoteNeedsReminder, quotePublicLink, quoteEventLabel } from '../src/modules/quotes.js';
import { readQuoteTokenFromLocation } from '../src/public-quote/public-quote-api.js';

const TOKEN = 'Abcdefghijklmnopqrstuvwxyz012345_-XY';

// ---------- 1. Logika ----------
assert.equal(pub.normalizeToken(TOKEN), TOKEN);
assert.equal(pub.normalizeToken('short'), '');
assert.equal(pub.normalizeToken(`${TOKEN}'; drop`), '');
assert.equal(send.newPublicToken().length, 32);
assert.match(send.newPublicToken(), /^[A-Za-z0-9_-]{32}$/);
assert.notEqual(send.newPublicToken(), send.newPublicToken());
assert.equal(send.quoteLink(TOKEN), `https://serwis.wawis.pl/?w=${TOKEN}`);
assert.equal(quotePublicLink(TOKEN), `https://serwis.wawis.pl/?w=${TOKEN}`);
assert.equal(readQuoteTokenFromLocation({ search: `?w=${TOKEN}` }), TOKEN);
assert.equal(readQuoteTokenFromLocation({ search: '?w=abc' }), '');
assert.equal(readQuoteTokenFromLocation({ search: '?qr=UYE8EYCQ' }), '');

for (const kind of ['send', 'reminder']) {
  const sms = send.buildQuoteSms({ kind, company: 'WaWis-Klima', number: 'W/12/2026/107', link: send.quoteLink(send.newPublicToken()), phone: '606 553 984' });
  assert.ok(sms.length <= 160, `SMS (${kind}) mieści się w jednej wiadomości: ${sms.length}`);
  assert.ok(/^[\x20-\x7E]+$/.test(sms), 'SMS bez polskich znaków');
  assert.match(sms, /https:\/\/serwis\.wawis\.pl\/\?w=/);
}
const mail = send.buildQuoteEmail({ kind: 'send', clientName: 'Jan <b>Kowalski</b>', number: 'W/12/2026/07', link: send.quoteLink(TOKEN), validUntil: '2026-12-20', netText: '6 400,00 zł netto', phone: '606 553 984' });
assert.equal(mail.subject, 'Wycena W/12/2026/07 – WAWIS Klimatyzacja');
assert.ok(!mail.html.includes('<b>Kowalski'), 'HTML z danymi klienta jest escapowany');
assert.match(mail.text, /ważna do 20\.12\.2026/);
assert.equal(send.normalizeEmail(' Jan@Example.PL '), 'jan@example.pl');
assert.equal(send.normalizeEmail('jan@example'), '');
assert.equal(send.canSend('szkic', 'send'), '');
assert.equal(send.canSend('wyslana', 'reminder'), '');
assert.notEqual(send.canSend('zaakceptowana', 'send'), '');
assert.notEqual(send.canSend('szkic', 'reminder'), '');
assert.equal(pub.canAccept({ status: 'wyslana', valid_until: '2026-12-20' }, '2026-12-20'), true);
assert.equal(pub.canAccept({ status: 'wyslana', valid_until: '2026-12-19' }, '2026-12-20'), false);
assert.equal(pub.canAccept({ status: 'szkic' }, '2026-12-20'), false);
assert.equal(pub.quoteNet([{ quantity: 2, price_net: 2150 }, { quantity: 1, price_net: 1500 }]), 5800);
assert.deepEqual(pub.validateQuestion({ text: '  Czy  można\u0000 na balkonie? ', phone: '600 100 200' }), { ok: true, value: { text: 'Czy można na balkonie?', phone: '48600100200' } });
assert.equal(pub.validateQuestion({ text: 'ab' }).field, 'text');
assert.equal(pub.validateQuestion({ text: 'Pytanie', phone: '123' }).field, 'phone');
assert.equal(pub.validateQuestion({ text: 'Pytanie', website: 'x' }).ok, false);

// Przypomnienie po 3 dniach od wysyłki / ostatniego przypomnienia; nie dla zaakceptowanej ani po terminie.
const now = new Date('2026-12-10T10:00:00Z');
assert.equal(quoteNeedsReminder({ status: 'wyslana', sent_at: '2026-12-07T09:00:00Z', valid_until: '2026-12-20' }, now, '2026-12-10'), true);
assert.equal(quoteNeedsReminder({ status: 'wyslana', sent_at: '2026-12-08T09:00:00Z', valid_until: '2026-12-20' }, now, '2026-12-10'), false);
assert.equal(quoteNeedsReminder({ status: 'wyslana', sent_at: '2026-12-01T09:00:00Z', last_reminder_at: '2026-12-09T09:00:00Z', valid_until: '2026-12-20' }, now, '2026-12-10'), false);
assert.equal(quoteNeedsReminder({ status: 'zaakceptowana', sent_at: '2026-12-01T09:00:00Z' }, now, '2026-12-10'), false);
assert.equal(quoteNeedsReminder({ status: 'wyslana', sent_at: '2026-12-01T09:00:00Z', valid_until: '2026-12-05' }, now, '2026-12-10'), false);
assert.equal(quoteEventLabel({ kind: 'sent', channel: 'sms', ok: false }), 'Wysłano — SMS: nie wysłano');

// ---------- 2. Atrapa bazy (pamięć) ----------
function makeDb(seed) {
  const db = structuredClone(seed);
  const calls = { rpc: [] };
  const client = {
    db, calls,
    rpc: async (name, args) => { calls.rpc.push({ name, args }); return { data: name === 'push_claim_delivery_v1268' ? true : null, error: null }; },
    from(table) {
      const st = { filters: [], head: false, single: false, op: 'select', patch: null, rows: null, returning: false };
      const match = (row) => st.filters.every((f) => f(row));
      const q = {
        select(_c, opts) { if (opts?.head) st.head = true; if (st.op !== 'select') st.returning = true; return q; },
        eq(k, v) { st.filters.push((r) => String(r[k] ?? '') === String(v ?? '')); return q; },
        is(k, v) { st.filters.push((r) => (r[k] ?? null) === v); return q; },
        gte(k, v) { st.filters.push((r) => String(r[k] || '') >= String(v)); return q; },
        in(k, vs) { st.filters.push((r) => vs.map(String).includes(String(r[k]))); return q; },
        order() { return q; }, limit() { return q; },
        maybeSingle() { st.single = true; return q; }, single() { st.single = true; return q; },
        insert(rows) { st.op = 'insert'; st.rows = Array.isArray(rows) ? rows : [rows]; return q; },
        update(patch) { st.op = 'update'; st.patch = patch; return q; },
        then(resolve) {
          db[table] ||= [];
          if (st.op === 'insert') {
            const added = st.rows.map((row, i) => ({ id: `${table}-${db[table].length + i + 1}`, created_at: new Date().toISOString(), ...row }));
            db[table].push(...added);
            return resolve({ data: st.single ? added[0] : added, error: null });
          }
          const rows = db[table].filter(match);
          if (st.op === 'update') {
            rows.forEach((row) => Object.assign(row, st.patch));
            return resolve({ data: st.single ? rows[0] || null : rows, error: null });
          }
          if (st.head) return resolve({ count: rows.length, error: null });
          return resolve({ data: st.single ? rows[0] || null : rows, error: null });
        },
      };
      return q;
    },
  };
  return client;
}
const SEED = {
  quotes: [
    { id: '11111111-1111-1111-1111-111111111111', number: 'W/12/2026/07', status: 'wyslana', public_token: TOKEN, client_name: 'Jan Kowalski',
      client_street: 'Leśna 1', client_city: 'Zawiercie', client_phone: '600100200', client_email: 'jan@example.pl', internal_note: 'TAJNA NOTATKA',
      issue_date: '2026-12-06', valid_until: '2999-12-20', vat_mode: 'oba', intro: 'Wstęp', scope: 'A\nB', discount_note: '', client_notes: '',
      opened_at: null, accepted_at: null, accept_note: '', total_net: 5800 },
  ],
  quote_items: [
    { quote_id: '11111111-1111-1111-1111-111111111111', position: 1, section_index: 0, section_title: '', name: 'Rotenso Ukura H 2,6 kW', quantity: 2, unit: 'szt.', price_net: 2150 },
    { quote_id: '11111111-1111-1111-1111-111111111111', position: 2, section_index: 0, section_title: '', name: 'Montaż', quantity: 1, unit: 'kpl.', price_net: 1500 },
  ],
  quote_events: [],
  sms_settings: [{ service_phone: '606553984', company_name: 'WaWis-Klima', sender_name: 'WaWis-Klima', is_enabled: true }],
  profiles: [{ id: 'admin-1', role: 'admin' }],
  push_subscriptions: [{ id: 's1', user_id: 'admin-1', endpoint: 'https://push.example/1', p256dh: 'k', auth: 'a', ownership_generation: 1, is_active: true }],
  push_delivery_log: [],
};
function makeWebpush() { const sent = []; return { sent, setVapidDetails() {}, async sendNotification(_s, payload) { sent.push(JSON.parse(payload)); } }; }
const baseContext = () => ({
  Response, Request, URL, URLSearchParams, Intl, Date, JSON, Math, Number, String, Array, Object, Promise, Error, Map, Set, console, crypto,
  TextEncoder, Uint8Array, AbortSignal, btoa, structuredClone,
});

function loadPublicHandler(adminClient, webpush) {
  const source = fs.readFileSync(new URL('../supabase/functions/quote-public/index.ts', import.meta.url), 'utf8').replace(/^import\s[\s\S]*?;\s*$/gm, '');
  let handler = null;
  const context = {
    ...baseContext(),
    Deno: { env: { get: (n) => (n === 'SUPABASE_URL' ? 'https://x.supabase.co' : `fixture-${n}`) }, serve: (fn) => { handler = fn; } },
    createClient: () => adminClient, webpush, ...pub, sendAdminPush: push.sendAdminPush,
  };
  vm.createContext(context);
  vm.runInContext(stripTypeScriptTypes(source), context);
  return handler;
}
const post = (body, headers = {}) => new Request('https://local.invalid/fn', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '1.2.3.4', ...headers }, body: JSON.stringify(body) });

// ---------- 3. quote-public ----------
{
  const admin = makeDb(SEED); const webpush = makeWebpush(); const handler = loadPublicHandler(admin, webpush);
  let res = await handler(post({ action: 'info', token: 'x'.repeat(10) })); assert.equal(res.status, 404);
  res = await handler(post({ action: 'info', token: TOKEN.replace('A', 'B') })); assert.equal(res.status, 404, 'nieznany kod');

  // Podgląd pracownika: bez zapisu otwarcia i bez PUSH.
  res = await handler(post({ action: 'info', token: TOKEN, preview: true }));
  let json = await res.json();
  assert.equal(res.status, 200); assert.equal(json.state, 'open');
  assert.equal(admin.db.quotes[0].opened_at, null); assert.equal(webpush.sent.length, 0);
  const text = JSON.stringify(json);
  assert.ok(!/TAJNA|600100200|jan@example\.pl|11111111/.test(text), `bez danych wewnętrznych: ${text}`);
  assert.equal(json.items.length, 2); assert.equal(json.company.phone, '606 553 984');

  // Pierwsze otwarcie przez klienta: data + zdarzenie + jedno PUSH; drugie — nic nowego.
  res = await handler(post({ action: 'info', token: TOKEN }));
  assert.equal(res.status, 200);
  assert.ok(admin.db.quotes[0].opened_at);
  assert.equal(admin.db.quote_events.filter((e) => e.kind === 'opened').length, 1);
  assert.equal(webpush.sent.length, 1); assert.equal(webpush.sent[0].title, 'Klient otworzył wycenę');
  assert.match(webpush.sent[0].body, /Jan Kowalski — W\/12\/2026\/07 \(5 800,00 zł netto\)/);
  await handler(post({ action: 'info', token: TOKEN }));
  assert.equal(admin.db.quote_events.filter((e) => e.kind === 'opened').length, 1); assert.equal(webpush.sent.length, 1);

  // Pytanie: walidacja, zapis, PUSH; limit dzienny.
  res = await handler(post({ action: 'question', token: TOKEN, text: 'a' })); assert.equal(res.status, 422);
  res = await handler(post({ action: 'question', token: TOKEN, text: 'Czy montaż na balkonie?', phone: '600 200 300' }));
  assert.equal(res.status, 200, await res.clone().text());
  const question = admin.db.quote_events.find((e) => e.kind === 'question');
  assert.equal(question.note, 'Czy montaż na balkonie?'); assert.equal(question.channel, 'tel:48600200300');
  assert.match(question.ip_hash, /^[0-9a-f]{64}$/); assert.ok(admin.db.quotes[0].question_at);
  assert.equal(webpush.sent.at(-1).title, 'Pytanie do wyceny');
  for (let i = 0; i < 4; i += 1) await handler(post({ action: 'question', token: TOKEN, text: `Pytanie ${i}` }));
  res = await handler(post({ action: 'question', token: TOKEN, text: 'Szóste pytanie' })); assert.equal(res.status, 429);

  // Akceptacja: robot odrzucony; zapis jednorazowy; ponowne kliknięcie nie dubluje.
  res = await handler(post({ action: 'accept', token: TOKEN, website: 'x' })); assert.equal(res.status, 400);
  assert.equal(admin.db.quotes[0].status, 'wyslana');
  res = await handler(post({ action: 'accept', token: TOKEN, note: ' Najlepiej po 15.12 ' }));
  json = await res.json();
  assert.equal(res.status, 200); assert.equal(json.ok, true);
  assert.equal(admin.db.quotes[0].status, 'zaakceptowana'); assert.equal(admin.db.quotes[0].accept_note, 'Najlepiej po 15.12');
  assert.equal(webpush.sent.at(-1).title, 'Wycena zaakceptowana'); assert.match(webpush.sent.at(-1).body, /Uwaga: Najlepiej po 15\.12/);
  const pushes = webpush.sent.length;
  res = await handler(post({ action: 'accept', token: TOKEN, note: 'drugi raz' }));
  json = await res.json();
  assert.equal(json.already, true); assert.equal(admin.db.quotes[0].accept_note, 'Najlepiej po 15.12');
  assert.equal(admin.db.quote_events.filter((e) => e.kind === 'accepted').length, 1); assert.equal(webpush.sent.length, pushes);
  res = await handler(post({ action: 'info', token: TOKEN })); json = await res.json(); assert.equal(json.state, 'accepted');
}
{ // Po terminie ważności: widać wycenę, ale akceptacja odrzucona.
  const seed = structuredClone(SEED); seed.quotes[0].valid_until = '2020-01-01';
  const admin = makeDb(seed); const handler = loadPublicHandler(admin, makeWebpush());
  let res = await handler(post({ action: 'info', token: TOKEN })); const json = await res.json(); assert.equal(json.state, 'expired');
  res = await handler(post({ action: 'accept', token: TOKEN })); assert.equal(res.status, 409); assert.equal(admin.db.quotes[0].status, 'wyslana');
}
{ // Szkic / odrzucona: brak treści wyceny.
  const seed = structuredClone(SEED); seed.quotes[0].status = 'odrzucona';
  const handler = loadPublicHandler(makeDb(seed), makeWebpush());
  const json = await (await handler(post({ action: 'info', token: TOKEN }))).json();
  assert.equal(json.state, 'inactive'); assert.equal(json.quote, null); assert.deepEqual(json.items, []);
}
{ // Błąd PUSH nie odbiera klientowi akceptacji.
  const admin = makeDb(SEED); const handler = loadPublicHandler(admin, { setVapidDetails() {}, async sendNotification() { throw new Error('push down'); } });
  const res = await handler(post({ action: 'accept', token: TOKEN })); assert.equal(res.status, 200); assert.equal(admin.db.quotes[0].status, 'zaakceptowana');
}

// ---------- 4. quote-send ----------
function loadSendHandler({ adminClient, isAdmin = true, fetchImpl }) {
  const source = fs.readFileSync(new URL('../supabase/functions/quote-send/index.ts', import.meta.url), 'utf8').replace(/^import\s[\s\S]*?;\s*$/gm, '');
  let handler = null;
  const userClient = { auth: { getUser: async () => ({ data: { user: { id: 'admin-1' } }, error: null }) }, rpc: async () => ({ data: isAdmin, error: null }) };
  const context = {
    ...baseContext(),
    Deno: { env: { get: (n) => (n === 'SUPABASE_URL' ? 'https://x.supabase.co' : `fixture-${n}`) }, serve: (fn) => { handler = fn; } },
    createClient: (_url, key) => (String(key).includes('ANON') ? userClient : adminClient), fetch: fetchImpl, ...send,
  };
  vm.createContext(context);
  vm.runInContext(stripTypeScriptTypes(source), context);
  return handler;
}
function makeFetch({ smsOk = true, mailOk = true } = {}) {
  const calls = [];
  const fn = async (url, init) => {
    calls.push({ url: String(url), init });
    if (String(url).includes('smsapi')) return new Response(JSON.stringify(smsOk ? { count: 1, list: [{ id: 'sms-1' }] } : { error: 13, message: 'bad' }), { status: smsOk ? 200 : 400 });
    return new Response(JSON.stringify(mailOk ? { id: 'mail-1' } : { message: 'x' }), { status: mailOk ? 200 : 422 });
  };
  fn.calls = calls;
  return fn;
}
const PDF = Buffer.from('%PDF-1.4 test').toString('base64');
{
  const seed = structuredClone(SEED); Object.assign(seed.quotes[0], { status: 'szkic', public_token: null, sent_at: null });
  const admin = makeDb(seed); const fetchImpl = makeFetch();
  let handler = loadSendHandler({ adminClient: admin, isAdmin: false, fetchImpl });
  let res = await handler(post({ quoteId: seed.quotes[0].id, channels: { sms: true } }));
  assert.equal(res.status, 403); assert.equal(fetchImpl.calls.length, 0);

  handler = loadSendHandler({ adminClient: admin, fetchImpl });
  res = await handler(post({ quoteId: seed.quotes[0].id, channels: {} })); assert.equal(res.status, 400);
  res = await handler(post({ quoteId: seed.quotes[0].id, channels: { email: true } })); assert.equal(res.status, 422, 'e-mail bez PDF');

  handler = loadSendHandler({ adminClient: admin, fetchImpl });
  res = await handler(post({ quoteId: seed.quotes[0].id, kind: 'send', channels: { sms: true, email: true }, pdfBase64: PDF, pdfFileName: 'wycena-w-12-2026-07.pdf' }));
  let json = await res.json();
  assert.equal(res.status, 200, JSON.stringify(json)); assert.deepEqual(json.results, { sms: { ok: true }, email: { ok: true } });
  const q = admin.db.quotes[0];
  assert.match(q.public_token, /^[A-Za-z0-9_-]{32}$/); assert.equal(q.status, 'wyslana'); assert.ok(q.sent_at); assert.equal(q.sent_channels, 'sms,email');
  assert.equal(json.link, `https://serwis.wawis.pl/?w=${q.public_token}`);
  const smsCall = fetchImpl.calls.find((c) => c.url.includes('smsapi'));
  const smsBody = new URLSearchParams(String(smsCall.init.body));
  assert.equal(smsBody.get('to'), '48600100200'); assert.equal(smsBody.get('from'), 'WaWis-Klima');
  assert.ok(smsBody.get('message').includes(q.public_token));
  const mailBody = JSON.parse(fetchImpl.calls.find((c) => c.url.includes('resend')).init.body);
  assert.deepEqual(mailBody.to, ['jan@example.pl']); assert.equal(mailBody.from, 'WAWIS Klimatyzacja <biuro@wawis.pl>');
  assert.equal(mailBody.attachments[0].content, PDF); assert.equal(mailBody.attachments[0].filename, 'wycena-w-12-2026-07.pdf');
  assert.equal(admin.db.quote_events.filter((e) => e.kind === 'sent' && e.ok).length, 2);

  // Zaraz potem — blokada podwójnego kliknięcia (30 s).
  handler = loadSendHandler({ adminClient: admin, fetchImpl });
  res = await handler(post({ quoteId: seed.quotes[0].id, kind: 'reminder', channels: { sms: true } })); assert.equal(res.status, 429);

  // Przypomnienie po czasie: ten sam link, data przypomnienia, stan bez zmian.
  admin.db.quote_events.forEach((e) => { e.created_at = '2026-01-01T00:00:00Z'; });
  const tokenBefore = q.public_token;
  handler = loadSendHandler({ adminClient: admin, fetchImpl });
  res = await handler(post({ quoteId: seed.quotes[0].id, kind: 'reminder', channels: { sms: true } }));
  json = await res.json();
  assert.equal(res.status, 200, JSON.stringify(json)); assert.equal(q.public_token, tokenBefore); assert.ok(q.last_reminder_at);
  assert.match(new URLSearchParams(String(fetchImpl.calls.at(-1).init.body)).get('message'), /przypominamy/);
}
{ // SMSAPI odrzuca: wynik z błędem, stan bez zmian, zdarzenie z błędem.
  const seed = structuredClone(SEED); Object.assign(seed.quotes[0], { status: 'szkic', public_token: null });
  const admin = makeDb(seed);
  const res = await loadSendHandler({ adminClient: admin, fetchImpl: makeFetch({ smsOk: false }) })(post({ quoteId: seed.quotes[0].id, channels: { sms: true } }));
  const json = await res.json();
  assert.equal(res.status, 502); assert.equal(json.results.sms.ok, false); assert.equal(admin.db.quotes[0].status, 'szkic');
  assert.equal(admin.db.quote_events[0].ok, false);
}
{ // Zaakceptowanej nie wysyłamy ponownie.
  const seed = structuredClone(SEED); seed.quotes[0].status = 'zaakceptowana';
  const res = await loadSendHandler({ adminClient: makeDb(seed), fetchImpl: makeFetch() })(post({ quoteId: seed.quotes[0].id, channels: { sms: true } }));
  assert.equal(res.status, 409);
}

// ---------- 5. Migracja i podpięcie ----------
const sql = fs.readFileSync(new URL('../supabase/migrations/20261206150000_quotes_public_v1507.sql', import.meta.url), 'utf8');
assert.ok(!/\b(alter|drop)\s+table\s+(?!if exists\s+)?public\.(jobs|contractors|profiles|devices)\b/i.test(sql));
assert.match(sql, /alter table public\.quote_events enable row level security/);
assert.match(sql, /revoke all on public\.quote_events from public, anon, authenticated/);
assert.match(sql, /create policy mfa_aal2_required_v1474 on public\.quote_events as restrictive/);
assert.match(sql, /public_token ~ '\^\[A-Za-z0-9_-\]\{32,64\}\$'/);
const main = fs.readFileSync(new URL('../src/main.jsx', import.meta.url), 'utf8');
assert.match(main, /if \(publicQuoteMode\) return bootPublicQuote\(\)/);
assert.match(main, /if \(!publicQrMode && !publicQuoteMode\) \{\n\s+registerOfflineWorker\(\)/, 'strona wyceny bez service workera');
const publicIndex = fs.readFileSync(new URL('../supabase/functions/quote-public/index.ts', import.meta.url), 'utf8');
assert.ok(!/internal_note|client_phone|client_email/.test(publicIndex.match(/const QUOTE_COLUMNS = "([^"]+)"/)[1]), 'strona klienta nie czyta danych wewnętrznych');
assert.match(publicIndex, /\.eq\("id", quote\.id\)\.eq\("status", "wyslana"\)/, 'akceptacja tylko z „wysłana” (bez wyścigu)');

// 15.08: rodzaj oferty trafia na stronę klienta (uproszczona — bez cen pozycji).
assert.equal(pub.publicQuoteView({ quote: { status: 'wyslana', layout: 'uproszczona' }, items: [], settings: null, today: '2026-12-06' }).quote.layout, 'uproszczona');
assert.equal(pub.publicQuoteView({ quote: { status: 'wyslana' }, items: [], settings: null, today: '2026-12-06' }).quote.layout, 'standard');
assert.match(publicIndex, /vat_mode, layout, intro/);
const publicPage = fs.readFileSync(new URL('../src/public-quote/PublicQuotePage.jsx', import.meta.url), 'utf8');
assert.match(publicPage, /simplified \? \(/);

console.log('smoke-quotes-public-v1507: OK');
