// WAWIS 15.44 — Paliwo: kolor plakietki „Dodał” bez jawnych nazwisk w arkuszu.
// Przed 15.44 arkusz FuelPanelV1034.css kolorował plakietkę selektorem [title="Dodał: <imię i nazwisko>"].
// Repozytorium jest publiczne, więc kolor wybiera teraz FuelPanelBase (atrybut data-creator-tone) po skrócie
// personNameHash() z jobHelpers — te same skróty co stałe kolory plakietek (smoke-badge-colors-v1459).
// Sprawdza: skrót → ton dla obecnego zespołu, te same deklaracje kolorów co przed 15.44, brak selektorów po nazwisku.
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const helpers = read('src/utils/jobHelpers.jsx');
const panel = read('src/components/fuel/FuelPanelBase.jsx');
const css = read('src/components/fuel/FuelPanelV1034.css');

const pick = (src, re, label) => {
  const match = src.match(re);
  assert.ok(match, `nie znaleziono: ${label}`);
  return match[0].replace(/^export /, '');
};
const { personNameHash, fuelCreatorTone, FUEL_CREATOR_TONE_BY_HASH } = new Function([
  pick(helpers, /export function personNameHash\(personKey\) \{[\s\S]*?\n\}/, 'personNameHash'),
  pick(panel, /const FUEL_CREATOR_TONE_BY_HASH = \{[\s\S]*?\n\};/, 'FUEL_CREATOR_TONE_BY_HASH'),
  pick(panel, /function fuelCreatorTone\(fullName\) \{[\s\S]*?\n\}/, 'fuelCreatorTone'),
  'return { personNameHash, fuelCreatorTone, FUEL_CREATOR_TONE_BY_HASH };',
].join('\n'))();

// 1. Zespół (skróty jak w smoke-badge-colors-v1459) → kolory sprzed 15.44.
const TEAM = {
  '5567e933': 'green', // pracownik 1 (zielony)
  'ce3de7f4': 'pink', // pracownik 2 (różowy)
  'afea786a': 'amber', // pracownik 3 (bursztynowy)
  '86c6f4d5': 'purple', // pracownik 4 (fioletowy)
  '7dbe493f': 'admin-green', // administrator (Piotr Wasik) — zielony, osobna reguła jak przed 15.44
};
assert.deepEqual({ ...FUEL_CREATOR_TONE_BY_HASH }, TEAM, 'ton dla każdej osoby zespołu');
for (const variant of ['Piotr Wasik', '  piotr  WASIK ']) assert.equal(fuelCreatorTone(variant), 'admin-green', `administrator: "${variant}"`);
assert.equal(fuelCreatorTone('Jan Przykładowy'), undefined, 'inna osoba: domyślny kolor plakietki');
assert.equal(fuelCreatorTone(''), undefined);
assert.equal(fuelCreatorTone(null), undefined);
assert.equal(personNameHash('Piotr Wasik'), '7dbe493f');

// 2. Plakietka dostaje atrybut z funkcji (React pomija undefined — wtedy zostaje domyślny niebieski).
assert.match(panel, /<span className="fuelCreatorBadge" data-creator-tone=\{fuelCreatorTone\(entry\.creator\.full_name\)\} title=\{`Dodał: \$\{entry\.creator\.full_name\}`\}/,
  'plakietka „Dodał” ustawia data-creator-tone');
assert.match(panel, /import \{ personNameHash \} from '\.\.\/\.\.\/utils\/jobHelpers\.jsx';/);

// 3. Arkusz: te same deklaracje co przed 15.44, tylko selektor po tonie; żadnych selektorów po nazwisku.
const GREEN = 'background: var(--wr-bg-green-100) !important; border-color: var(--wr-line-green-300) !important; color: var(--wr-text-green-900) !important;';
const EXPECTED = {
  green: GREEN,
  pink: 'background: var(--wr-bg-c-fce7f3) !important; border-color: var(--wr-line-c-f9a8d4) !important; color: var(--wr-text-c-9d174d) !important;',
  amber: 'background: var(--wr-bg-amber-100) !important; border-color: var(--wr-line-amber-300) !important; color: var(--wr-text-amber-800) !important;',
  purple: 'background: var(--wr-bg-c-ede9fe) !important; border-color: var(--wr-line-c-c4b5fd) !important; color: var(--wr-text-c-5b21b6) !important;',
  'admin-green': GREEN,
};
for (const [tone, body] of Object.entries(EXPECTED)) {
  const rules = [...css.matchAll(new RegExp(`\\.fuelModuleCompactMobile \\.fuelCreatorBadge\\[data-creator-tone="${tone}"\\] \\{([^}]*)\\}`, 'g'))];
  assert.equal(rules.length, 1, `jedna reguła dla tonu ${tone}`);
  assert.equal(rules[0][1].replace(/\s+/g, ' ').trim(), body, `deklaracje tonu ${tone} jak przed 15.44`);
}
assert.ok(!/\[title=/.test(css), 'arkusz nie wybiera plakietki po treści title (nazwisku)');
assert.equal(new Set(Object.values(TEAM)).size, Object.keys(EXPECTED).length, 'każdy ton ma regułę');

console.log('PASS: WAWIS 15.44 Paliwo — kolor plakietki „Dodał” po skrócie nazwiska, kolory jak przed 15.44, arkusz bez nazwisk');
