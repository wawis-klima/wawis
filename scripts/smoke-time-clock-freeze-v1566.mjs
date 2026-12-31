// WAWIS 15.66 — iPad przy wejściu nie zmienia się przy zwykłych wydaniach (właściciel 29.12.2026).
// Odcisk plików rejestratora musi się zgadzać z zapisanym dla jego numeru. Kto zmieni ekran iPada, musi świadomie podnieść
// TIME_CLOCK_VERSION, public/time-clock-version.json i scripts/time-clock-fingerprint.json — inaczej wydanie nie przejdzie.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { checkTimeClockVersion } from '../src/time-clock/time-clock-updates.js';
import { TIME_CLOCK_VERSION } from '../src/time-clock/time-clock-version.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const FILES = ['TimeClockPage.jsx', 'time-clock.css', 'time-clock-api.js', 'time-clock-device.js', 'time-clock-format.js', 'time-clock-updates.js', 'time-clock-camera.js', 'time-clock-photos.js', 'time-clock-pin.js', 'time-clock-pin-pad.jsx'];
const sha256 = createHash('sha256').update(FILES.map((file) => `${file}\n${read(`src/time-clock/${file}`)}`).join('\n')).digest('hex');
const recorded = JSON.parse(read('scripts/time-clock-fingerprint.json'));
assert.equal(JSON.parse(read('public/time-clock-version.json')).version, TIME_CLOCK_VERSION, 'numer rejestratora w obu plikach taki sam');
assert.equal(recorded.version, TIME_CLOCK_VERSION, 'odcisk zapisany dla tego numeru rejestratora');
assert.equal(sha256, recorded.sha256, `Zmienił się ekran iPada przy wejściu. Podnieś TIME_CLOCK_VERSION i zapisz odcisk ${sha256}`);

// Ekran iPada nie korzysta z reszty aplikacji, więc zmiany w niej nie mogą go zmienić po cichu.
for (const file of FILES.filter((name) => name.endsWith('.js') || name.endsWith('.jsx'))) {
  for (const [, source] of read(`src/time-clock/${file}`).matchAll(/from '([^']+)'/g)) {
    assert.ok(source === 'react' || source === '../modules/update-reload-guard.js' || /^\.\/time-clock/.test(source), `${file}: niedozwolony import ${source}`);
  }
}
const main = read('src/main.jsx');
assert.match(main, /function installVersionResumeGuard\(\) \{\n[^\n]*\n  if \(typeof window === 'undefined' \|\| timeClockDevice\) return\n/, 'nowa wersja WAWIS nie przeładowuje iPada');
assert.match(main, /serviceWorker\.controller && !timeClockDevice\)/, 'nowy service worker też nie');
assert.doesNotMatch(read('version-bump.cjs'), /time-clock/, 'zwykłe podniesienie wersji nie rusza rejestratora');

// Sprawdzanie numeru: przeładowanie tylko przy nowym numerze, raz, nigdy z powodu błędu sieci lub strony zamiast pliku.
const memory = new Map();
const storage = { getItem: (key) => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) };
const reloads = [];
const check = (answer, now = 1_000_000) => checkTimeClockVersion({ fetchImpl: async () => answer, storage, reload: (reason) => reloads.push(reason), now });
const ok = (version) => ({ ok: true, json: async () => ({ version }) });
assert.equal(await check(ok(TIME_CLOCK_VERSION)), false);
assert.equal(await check(ok('')), false);
assert.equal(await check(ok('15.66')), false, 'numer WAWIS to nie numer rejestratora');
assert.equal(await check({ ok: false }), false);
assert.equal(await check({ ok: true, json: async () => { throw new Error('html'); } }), false);
assert.equal(await checkTimeClockVersion({ fetchImpl: async () => { throw new TypeError('offline'); }, storage, reload: () => reloads.push('x') }), false);
assert.deepEqual(reloads, []);
assert.equal(await check(ok('999')), true);
assert.equal(await check(ok('999'), 1_000_000 + 60_000), false, 'bez pętli przeładowań');
assert.equal(await check(ok('999'), 1_000_000 + 16 * 60_000), true);
assert.deepEqual(reloads, ['time-clock:999', 'time-clock:999']);
console.log('smoke-time-clock-freeze-v1566: OK');
