// WAWIS 15.59 — numer skopiowany z kontaktów iPhone'a ma niewidoczne znaki; aplikacja odrzucała poprawny numer
// (właściciel 28.12.2026). Czyszczenie, sprawdzanie i zapis montażu oraz klienta — telefon i komputer.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cleanPhoneInput, cleanPhoneText, hasClientPhone } from '../src/modules/phone-text.js';
import { saveContractor } from '../src/modules/contractors-fetch.js';
import { saveContractor as saveMobileContractor } from '../src/mobile791/modules/contractors-fetch.js';
import { validateServiceClient } from '../src/mobile791/modules/service-client-add.js';

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const WANT = '+48 600 100 200';
const pasted = {
  'kontakty iPhone (U+202A…U+202C)': '\u202a+48 600 100 200\u202c',
  'kontakty (U+202D…U+202C)': '\u202d+48 600 100 200\u202c',
  'wiadomości (U+2068…U+2069)': '\u2068+48 600 100 200\u2069',
  'znak zerowej szerokości': '+48 600 100 200\u200b',
  BOM: '\ufeff+48 600 100 200',
  'spacje nierozdzielające': '+48\u00a0600\u00a0100\u00a0200',
  'wąskie spacje': '+48\u202f600\u2009100\u2009200',
  'cyfry pełnej szerokości': '\uff0b\uff14\uff18 600 100 200',
  'koniec wiersza': '+48 600 100 200\n',
  'link telefoniczny': 'tel:+48 600 100 200',
  'ze skrótem': 'Tel. +48 600 100 200',
};
for (const [name, value] of Object.entries(pasted)) {
  assert.equal(cleanPhoneText(value), WANT, name);
  assert.equal(hasClientPhone(value), true, name);
}
assert.equal(cleanPhoneText('600\u2011100\u2013200'), '600-100-200', 'nietypowe myślniki');

// Pisanie z klawiatury: nic się nie zmienia i kursor nie skacze (ten sam tekst wraca do pola).
for (const typed of ['', '6', '600 ', '600 100 ', '+48 600-100-200', '(32) 600.10.20', 'te', 'tel', 'brak']) assert.equal(cleanPhoneInput(typed), typed, `pisanie: „${typed}”`);

// Reguła z 15.16 bez zmian: puste, za krótkie i tekst nadal odpadają — także z niewidocznymi znakami.
for (const bad of ['', '   ', null, undefined, '12345', 'brak', '\u202a\u202c', '\u202a12345\u202c', '600 100 200 wew. 5', 'zadzwonić 600100200']) assert.equal(hasClientPhone(bad), false, String(bad));
assert.equal(hasClientPhone('+31612345670'), true, 'numer zagraniczny');

// Klient z katalogu: do bazy idzie czysty numer.
for (const [where, save] of [['komputer', saveContractor], ['telefon', saveMobileContractor]]) {
  const sent = [];
  const supabase = { rpc: async (name, payload) => { sent.push(payload); return { data: { id: 'x', company_name: payload.p_company_name }, error: null }; } };
  await save({ supabase, contractor: { company_name: 'Klient', phone: '\u202a+48 600 100 200\u202c' }, isAdmin: true });
  assert.equal(sent[0].p_phone, WANT, where);
  await assert.rejects(save({ supabase, contractor: { company_name: 'Klient', phone: '\u202a\u202c' }, isAdmin: true }), /Podaj numer telefonu klienta/);
  assert.equal(sent.length, 1);
}
assert.equal(validateServiceClient({ name: 'Klient', phone: '\u202a600 100 200\u202c', email: '' }), '', 'Serwisy: nowy klient');

// Jedno sprawdzenie w całej aplikacji i czyszczenie w każdym polu telefonu klienta.
for (const dir of ['src/modules', 'src/mobile791/modules']) {
  for (const file of ['jobs-form.js', 'contractors.js', 'contractors-fetch.js']) {
    const source = read(`${dir}/${file}`);
    assert.match(source, /from '\.\/phone-text\.js'/, `${dir}/${file}`);
    assert.doesNotMatch(source, /\[0-9\+\(\)\\s/, `${dir}/${file}: bez własnej kopii reguły`);
  }
  assert.match(read(`${dir}/jobs-form.js`), /return \{ \.\.\.form, phone: typed \}/, `${dir}: montaż zapisuje czysty numer`);
}
for (const file of ['src/components/modals/JobFormModal.jsx', 'src/mobile791/components/modals/JobFormModal.jsx', 'src/components/contractors/ContractorsPanel.jsx', 'src/mobile791/components/contractors/ContractorsPanel.jsx', 'src/mobile791/components/devices/ServiceClientDeviceForm.jsx']) {
  const source = read(file);
  assert.match(source, /cleanPhoneInput\((e|event)\.target\.value\)/, file);
  assert.doesNotMatch(source, /updateField\("phone", e\.target\.value\)|phone: event\.target\.value/, `${file}: żadne pole telefonu bez czyszczenia`);
}
console.log('OK: 15.59 numer telefonu wklejony z iPhone\'a przechodzi i trafia do bazy bez niewidocznych znaków.');
