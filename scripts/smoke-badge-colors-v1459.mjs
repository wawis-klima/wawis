// WAWIS 14.59 — kolory plakietek osób (inicjały).
// Sprawdza w obu kopiach jobHelpers (komputer i telefon), że:
//  - Piotr Wasik ma czerwony (14.93; wcześniej niebieski, nie zielony jak pierwszy pracownik),
//  - drugi pracownik niebieski (14.93),
//  - pozostałe obecne osoby mają dokładnie te same kolory co przed 14.59,
//  - obecny zespół nie ma żadnej powtórzonej barwy.
// 15.43: repozytorium jest publiczne — zespół opisany skrótami personNameHash() (SELECT profiles 23.11.2026),
// bez jawnych imion i nazwisk pracowników. Administrator (właściciel firmy) zostaje z nazwy.
import { readFileSync } from 'node:fs';

const FILES = ['src/utils/jobHelpers.jsx', 'src/mobile791/utils/jobHelpers.jsx'];

// Skrót → kolor przed 14.59/14.93 (wyliczony z nazwy) i oczekiwany teraz.
const TEAM = [
  { label: 'administrator (Piotr Wasik)', hash: '7dbe493f', before: 'badgeGreen', expected: 'badgeRed' },
  { label: 'pracownik 1', hash: '5567e933', before: 'badgeGreen', expected: 'badgeGreen' },
  { label: 'pracownik 2', hash: 'ce3de7f4', before: 'badgePink', expected: 'badgeBlue' },
  { label: 'pracownik 3', hash: 'afea786a', before: 'badgeAmber', expected: 'badgeAmber' },
  { label: 'pracownik 4', hash: '86c6f4d5', before: 'badgePurple', expected: 'badgePurple' },
  { label: 'pracownik 5 (15.72)', hash: '16665c9e', before: 'badgeAmber', expected: 'badgeSlate' },
];
const CLASSES = ['badgeBlue', 'badgeGreen', 'badgeAmber', 'badgePurple', 'badgePink', 'badgeSlate'];

function extract(src, re, label, file) {
  const match = src.match(re);
  if (!match) throw new Error(`${file}: nie znaleziono ${label}`);
  return match[0].replace(/^export /, '');
}

function load(file) {
  const src = readFileSync(file, 'utf8');
  const body = [
    extract(src, /export function personNameHash\(personKey\) \{[\s\S]*?\n\}/, 'personNameHash', file),
    extract(src, /const BADGE_COLOR_OVERRIDES_BY_HASH = \{[\s\S]*?\n\};/, 'BADGE_COLOR_OVERRIDES_BY_HASH', file),
    extract(src, /const BADGE_COLOR_CLASSES = \[[^\]]*\];/, 'BADGE_COLOR_CLASSES', file),
    extract(src, /export function getBadgeColorClassForHash\(nameHash\) \{[\s\S]*?\n\}/, 'getBadgeColorClassForHash', file),
    extract(src, /export function getBadgeColorClass\(personKey\) \{[\s\S]*?\n\}/, 'getBadgeColorClass', file),
    'return { personNameHash, getBadgeColorClassForHash, getBadgeColorClass, BADGE_COLOR_OVERRIDES_BY_HASH };',
  ].join('\n');
  return { src, ...new Function(body)() };
}

let failures = 0;
const fail = (message) => { failures += 1; console.error(`NIE: ${message}`); };
for (const file of FILES) {
  const { src, personNameHash, getBadgeColorClassForHash, getBadgeColorClass, BADGE_COLOR_OVERRIDES_BY_HASH } = load(file);
  // Kolor „przed” to dalej ten sam wzór (skrót % 6) — reszta zespołu bez zmian.
  for (const member of TEAM) {
    const computed = CLASSES[parseInt(member.hash, 16) % CLASSES.length];
    if (computed !== member.before) fail(`${file} ${member.label}: kolor wyliczony ${computed}, przed 14.59 był ${member.before}`);
    const got = getBadgeColorClassForHash(member.hash);
    if (got !== member.expected) fail(`${file} ${member.label} → ${got}, oczekiwano ${member.expected}`);
  }
  const used = TEAM.map((member) => getBadgeColorClassForHash(member.hash));
  if (new Set(used).size !== used.length) fail(`${file} powtórzony kolor w zespole: ${used.join(', ')}`);
  if (Object.keys(BADGE_COLOR_OVERRIDES_BY_HASH).length !== 3) fail(`${file}: stałe kolory tylko dla trzech osób (14.93, 15.72)`);
  // Nazwa → skrót: wielkość liter i spacje bez znaczenia; nazwisko administratora (firma) sprawdzane wprost.
  for (const variant of ['Piotr Wasik', 'piotr wasik', '  Piotr  Wasik ', 'PIOTR WASIK']) {
    if (personNameHash(variant) !== '7dbe493f') fail(`${file} skrót "${variant}" → ${personNameHash(variant)}`);
    if (getBadgeColorClass(variant) !== 'badgeRed') fail(`${file} wariant "${variant}" → ${getBadgeColorClass(variant)}`);
  }
  // Osoba spoza zespołu: kolor wyliczany, bez stałego koloru.
  const other = 'Jan Przykładowy';
  if (getBadgeColorClass(other) !== CLASSES[parseInt(personNameHash(other), 16) % CLASSES.length]) fail(`${file} kolor wyliczany dla innej osoby`);
  if (getBadgeColorClass('') !== 'badgeBlue' || getBadgeColorClass(null) !== 'badgeBlue' || getBadgeColorClass('   ') !== 'badgeBlue') fail(`${file} pusta nazwa`);
  // 15.43: żadnych jawnych imion i nazwisk pracowników w kluczach.
  if (/BADGE_COLOR_OVERRIDES\s*=|"[a-ząćęłńóśźż]+ [a-ząćęłńóśźż]+": "badge/u.test(src)) fail(`${file}: jawne nazwisko w stałych kolorach`);
}
const [a, b] = FILES.map((f) => readFileSync(f, 'utf8').match(/export function personNameHash[\s\S]*?export function getBadgeColorClass\(personKey\) \{[\s\S]*?\n\}/)[0]);
if (a !== b) fail('kopie komputer/telefon różnią się');

if (failures) { console.error(`smoke-badge-colors-v1459: ${failures} błędów`); process.exit(1); }
console.log('smoke-badge-colors-v1459: OK — Piotr czerwony, drugi pracownik niebieski, piąty szary, reszta bez zmian, brak powtórzeń');

// 14.93: czerwony istnieje w CSS (oba motywy przez role) i kółko w górnym pasku dostaje kolor osoby.
const css = readFileSync('src/styles/person-badge-colors-v1493.css', 'utf8');
const layout = readFileSync('src/mobile791/components/jobs/MobileJobsLayout.jsx', 'utf8');
const main = readFileSync('src/main.jsx', 'utf8');
const checks = [
  [/^\.badgeRed,\.initialBadge\.badgeRed\{background:var\(--wr-bg-red-100\)/m.test(css), 'klasa .badgeRed (silniejsza niż domyślne .initialBadge)'],
  [['badgeBlue', 'badgeGreen', 'badgeAmber', 'badgePurple', 'badgePink', 'badgeSlate', 'badgeRed'].every((c) => css.includes(`.wawisUserInitialsBadge.${c}{`)), 'kółko w pasku: wszystkie kolory'],
  [/className=\{`wawisUserInitialsBadge \$\{getBadgeColorClass\(profile\.full_name\)\}`\}/.test(layout), 'kółko w pasku: kolor osoby'],
  [/import '\.\/styles\/person-badge-colors-v1493\.css'/.test(main), 'CSS w punkcie wejścia'],
];
for (const [ok, label] of checks) if (!ok) { console.error(`NIE: ${label}`); process.exit(1); }
console.log('smoke-badge-colors-v1459: OK — 14.93 czerwony + kółko w pasku w kolorze osoby');
