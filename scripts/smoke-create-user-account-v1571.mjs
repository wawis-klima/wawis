// WAWIS 15.71 — „Załóż konto”: reguły funkcji serwera, jej zabezpieczenia i moduł aplikacji.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createAccount, describeCreateError, NEW_ACCOUNT_ROLE, parseAccountRequest } from '../supabase/functions/create-user-account/logic.ts';
import { createUserAccount, newAccountError } from '../src/modules/user-access.js';
import { PRODUCTION_EDGE_FUNCTIONS } from '../src/lib/supabaseProductionAccess.js';

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const PERSON = '00000000-0000-4000-8000-000000000001';

// ---------- Dane z formularza ----------
const parse = (body) => parseAccountRequest(JSON.stringify(body));
const good = { name: '  Nowy   Próbny ', email: ' Nowy@Example.test ', password: 'Klima-2027' };
assert.deepEqual(parse(good), { ok: true, input: { name: 'Nowy Próbny', email: 'nowy@example.test', password: 'Klima-2027', personId: null } });
assert.equal(parse({ ...good, personId: PERSON }).input.personId, PERSON);
for (const [change, message] of [[{ name: 'ab' }, /imię i nazwisko/], [{ name: 'x'.repeat(81) }, /imię i nazwisko/], [{ email: 'nowy' }, /adres e-mail/], [{ email: 'a@b' }, /adres e-mail/], [{ email: 'a b@c.pl' }, /adres e-mail/],
  [{ email: 'a@b.pl,c@d.pl' }, /adres e-mail/], [{ password: '1234567' }, /co najmniej 8/], [{ password: 'ma spacje w środku' }, /spacji/], [{ password: 'ż'.repeat(40) }, /za długie/], [{ password: 12345678 }, /co najmniej 8/], [{ personId: 'x' }, /Nie znaleziono/]]) {
  const result = parse({ ...good, ...change });
  assert.deepEqual([result.ok, result.status], [false, 422], JSON.stringify(change));
  assert.match(result.error, message);
  assert.ok(!result.error.includes('Klima-2027'));
}
assert.equal(parseAccountRequest('{').status, 400);
assert.equal(parse([]).status, 400);
assert.equal(parseAccountRequest('x'.repeat(3000)).status, 413);
assert.equal(parse({ ...good, role: 'Administrator' }).input.role, undefined, 'rola z żądania jest ignorowana');
assert.equal(NEW_ACCOUNT_ROLE, 'Pracownik');

assert.deepEqual([describeCreateError({ code: 'email_exists' }).status, describeCreateError({ message: 'A user with this email address has already been registered' }).status, describeCreateError({ code: 'weak_password' }).status, describeCreateError(null).status], [409, 409, 422, 503]);

// ---------- Kolejność kroków ----------
const world = (change = {}) => {
  const calls = [];
  const step = (name, value) => async (...args) => { calls.push([name, ...args]); return typeof value === 'function' ? value(...args) : value; };
  const steps = {
    listAccountNames: step('accounts', { names: ['Jan Próbny'], error: null }), listGuests: step('guests', { guests: [{ id: PERSON, name: 'Gość Bezkontowy' }], error: null }),
    createUser: step('create', { id: 'nowe', error: null }), approve: step('approve', { role: 'Pracownik', error: null }), removeUser: step('remove', { error: null }), linkGuest: step('link', { error: null }), ...change,
  };
  return { calls, steps, step, names: () => calls.map((call) => call[0]) };
};
const input = parse(good).input;
{
  const { calls, steps, names } = world();
  assert.deepEqual(await createAccount(input, steps), { status: 200, body: { ok: true, id: 'nowe', name: 'Nowy Próbny', email: 'nowy@example.test', linked: null } });
  assert.deepEqual(names(), ['accounts', 'guests', 'create', 'approve']);
  assert.deepEqual(calls[3], ['approve', 'nowe', 'Nowy Próbny']);
}
for (const [label, change] of [['wskazana osoba, także po poprawce nazwiska', { personId: PERSON, name: 'Gość Poprawiony' }], ['to samo nazwisko wpisane w Diagnostyce', { name: 'gość bezkontowy' }]]) {
  const { calls, steps } = world();
  assert.equal((await createAccount({ ...input, ...change }, steps)).body.linked, true, label);
  assert.deepEqual(calls.at(-1), ['link', PERSON, 'nowe']);
}
{ // godziny nie przeszły: konto zostaje, aplikacja mówi, co zrobić
  const { steps, names } = world({ linkGuest: async () => ({ error: { message: 'x' } }) });
  const outcome = await createAccount({ ...input, personId: PERSON }, steps);
  assert.deepEqual([outcome.status, outcome.body.ok, outcome.body.linked, names().includes('remove')], [200, true, false, false]);
}
for (const [change, steps, status, message] of [
  [{ name: 'JAN próbny' }, {}, 409, /ma już konto/], [{ personId: '00000000-0000-4000-8000-000000000009' }, {}, 404, /Odśwież/],
  [{}, { listAccountNames: async () => ({ names: [], error: { message: 'x' } }) }, 503, /Nie udało się sprawdzić/], [{}, { listGuests: async () => ({ guests: [], error: { message: 'x' } }) }, 503, /Nie udało się sprawdzić/],
]) {
  const current = world(steps);
  const outcome = await createAccount({ ...input, ...change }, current.steps);
  assert.equal(outcome.status, status);
  assert.match(outcome.body.error, message);
  assert.ok(!current.names().includes('create'), 'odmowa zawsze przed założeniem konta');
}
{
  const { steps, names } = world({ createUser: async () => ({ id: '', error: { code: 'email_exists' } }) });
  assert.equal((await createAccount(input, steps)).status, 409);
  assert.ok(!names().includes('approve') && !names().includes('remove'), 'cudzego konta nie dotykamy');
}
for (const approve of [async () => ({ role: '', error: { message: 'x' } }), async () => ({ role: 'Oczekujący', error: null })]) {
  const { calls, steps } = world({ approve });
  const outcome = await createAccount({ ...input, personId: PERSON }, steps);
  assert.deepEqual([outcome.status, calls.at(-1)], [503, ['remove', 'nowe']], 'niezatwierdzone konto jest wycofane, godziny nietknięte');
}
assert.match((await createAccount(input, world({ approve: async () => ({ role: '', error: { message: 'x' } }), removeUser: async () => ({ error: { message: 'x' } }) }).steps)).body.error, /nie jest zatwierdzone/);

// ---------- Zabezpieczenia funkcji serwera ----------
const server = read('supabase/functions/create-user-account/index.ts');
const code = server.replace(/^\s*\/\/.*$/gm, '');
assert.ok(code.indexOf('current_user_is_admin') > 0 && code.indexOf('current_user_is_admin') < code.indexOf('request.text()'), 'najpierw uprawnienia, potem treść żądania');
assert.ok(code.indexOf('isAdmin !== true') < code.indexOf('createClient(supabaseUrl, serviceRoleKey'), 'klucz serwisowy dopiero po sprawdzeniu administratora');
assert.doesNotMatch(code, /Administrator["']/, 'nie nadaje roli administratora');
assert.equal((code.match(/password/g) || []).length, 2, 'hasło tylko w wywołaniu Supabase Auth');
for (const line of code.split('\n').filter((item) => item.includes('console.'))) assert.doesNotMatch(line, /password|email|parsed|input|message/, 'dziennik bez danych osobowych i hasła');
assert.doesNotMatch(read('supabase/functions/create-user-account/logic.ts'), /console\./);
assert.match(read('supabase/config.toml'), /\[functions\.create-user-account\]\nverify_jwt = true/);
assert.ok(PRODUCTION_EDGE_FUNCTIONS.includes('create-user-account'));

// ---------- Moduł aplikacji ----------
assert.equal(newAccountError(good), '');
for (const [change, message] of [[{ name: ' a ' }, /imię/], [{ email: 'x' }, /e-mail/], [{ password: 'krótkie' }, /co najmniej 8/], [{ password: 'a b c d e f' }, /spacji/]]) assert.match(newAccountError({ ...good, ...change }), message);
const client = (reply) => ({ functions: { invoke: async (...args) => { client.last = args; return reply; } } });
assert.deepEqual(await createUserAccount({ supabase: client({ data: { ok: true, id: 'nowe', name: 'Nowy Próbny', email: 'nowy@example.test', linked: true }, error: null }), ...good, personId: PERSON }), { id: 'nowe', name: 'Nowy Próbny', email: 'nowy@example.test', linked: true });
assert.deepEqual(client.last, ['create-user-account', { body: { name: 'Nowy   Próbny', email: 'Nowy@Example.test', password: 'Klima-2027', personId: PERSON } }]);
await assert.rejects(createUserAccount({ supabase: client({ data: null, error: { message: 'non-2xx', context: { json: async () => ({ error: 'Konto z tym adresem e-mail już istnieje.' }) } } }), ...good }), /już istnieje/);
await assert.rejects(createUserAccount({ supabase: client({ data: null, error: { message: 'Failed to fetch' } }), ...good }), /Sprawdź na liście kont/, 'brak odpowiedzi to nie to samo co odmowa');
await assert.rejects(createUserAccount({ supabase: client({ data: {}, error: null }), ...good }), /nie potwierdził/);
console.log('smoke-create-user-account-v1571: OK');
