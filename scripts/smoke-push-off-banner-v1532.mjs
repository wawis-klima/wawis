// WAWIS 15.32 — pasek „Nie dostajesz powiadomień o nowych montażach” (telefon). Wykonuje prawdziwą funkcję decyzji
// dla wszystkich stanów PUSH oraz sprawdza podłączenie paska w aplikacji telefonu. Pełny przepływ: E2E
// tests/e2e/mobile-push-off-banner-v1532.spec.js.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getPushOffBanner } from '../src/mobile791/utils/pushOffBanner.js';
import { INITIAL_PUSH_STATE, isPushDisplayOn } from '../src/mobile791/utils/pushState.js';

const base = { ...INITIAL_PUSH_STATE, statusKnown: true, vapidConfigured: true, supported: true, permission: 'default', userEnabled: true, diagnostics: { standalone: true, reason: 'ok' } };
const state = (patch) => ({ ...base, ...patch, diagnostics: { ...base.diagnostics, ...(patch.diagnostics || {}) } });

// Sprawdzanie stanu — bez paska (nie migamy przy starcie).
assert.equal(getPushOffBanner(null), null);
assert.equal(getPushOffBanner({ ...INITIAL_PUSH_STATE }), null, 'stan nieznany → brak paska');
assert.equal(getPushOffBanner(state({ statusKnown: false })), null);

// Włączony PUSH — bez paska; także w trakcie naprawy subskrypcji (zgoda jest, subskrypcji jeszcze nie ma).
assert.equal(getPushOffBanner(state({ ready: true, permission: 'granted', subscribed: true })), null);
const repairing = state({ ready: false, permission: 'granted', subscribed: false });
assert.equal(isPushDisplayOn(repairing), true);
assert.equal(getPushOffBanner(repairing), null, 'naprawa w tle → przełącznik ON → brak paska');

// Przypadek Krystiana: telefon bez zgody i bez subskrypcji → pasek z przyciskiem „Włącz”.
const off = getPushOffBanner(state({ permission: 'default' }));
assert.equal(off?.kind, 'off');
assert.equal(off.canEnable, true);
assert.match(off.title, /Nie dostajesz powiadomień o nowych montażach/);

// Ręcznie wyłączony PUSH (przełącznik OFF, zgoda systemowa jest) → pasek, bo powiadomienia nie przychodzą.
const manualOff = getPushOffBanner(state({ permission: 'granted', userEnabled: false }));
assert.equal(manualOff?.kind, 'off');
assert.equal(manualOff.canEnable, true);

// Zablokowane w ustawieniach systemu → instrukcja, bez przycisku (prośba o zgodę nic by nie dała).
const denied = getPushOffBanner(state({ permission: 'denied' }));
assert.equal(denied?.kind, 'denied');
assert.equal(denied.canEnable, false);
assert.match(denied.text, /Ustawieniach telefonu/);
assert.match(denied.text, /Wawis klima/, 'nazwa aplikacji z manifestu (short_name)');
const manifest = JSON.parse(fs.readFileSync(new URL('../public/manifest.webmanifest', import.meta.url), 'utf8'));
assert.equal(manifest.short_name, 'Wawis klima', 'instrukcja wskazuje nazwę aplikacji na ekranie początkowym');

// Otwarte w Safari, nie z ekranu początkowego → instrukcja instalacji.
const install = getPushOffBanner(state({ supported: false, permission: 'default', diagnostics: { standalone: false, reason: 'Powiadomienia PUSH działają tylko w zainstalowanej aplikacji Wawis.' } }));
assert.equal(install?.kind, 'install');
assert.equal(install.canEnable, false);
assert.match(install.text, /ekranie początkowym/);
// W przeglądarce instrukcja instalacji ma pierwszeństwo także przy zgodzie „zablokowana” (zgoda karty przeglądarki
// nie dotyczy zainstalowanej aplikacji; Chromium bez okna zawsze zgłasza „denied” — CI 15.32).
const installDenied = getPushOffBanner(state({ supported: false, permission: 'denied', diagnostics: { standalone: false } }));
assert.equal(installDenied?.kind, 'install');

// Inny brak obsługi → komunikat diagnostyki, bez przycisku.
const unsupported = getPushOffBanner(state({ supported: false, diagnostics: { standalone: true, reason: 'Brak wsparcia Push API w tej przeglądarce.' } }));
assert.equal(unsupported?.kind, 'unsupported');
assert.equal(unsupported.text, 'Brak wsparcia Push API w tej przeglądarce.');

// Brak klucza PUSH w konfiguracji aplikacji (sprawa wdrożenia) → bez paska, także przy zablokowanej zgodzie.
assert.equal(getPushOffBanner(state({ vapidConfigured: false })), null);
assert.equal(getPushOffBanner(state({ vapidConfigured: false, permission: 'denied' })), null);

// Pasek zawsze odpowiada przełącznikowi: jest dokładnie wtedy, gdy przełącznik pokazuje OFF (przy znanym stanie i kluczu).
for (const permission of ['default', 'granted', 'denied']) {
  for (const supported of [true, false]) {
    for (const userEnabled of [true, false]) {
      for (const ready of [true, false]) {
        const s = state({ permission, supported, userEnabled, ready });
        assert.equal(Boolean(getPushOffBanner(s)), !isPushDisplayOn(s), JSON.stringify({ permission, supported, userEnabled, ready }));
      }
    }
  }
}

// Podłączenie: komponent w App telefonu (tylko układ telefonu), „Włącz” = togglePush, pasek pod paskiem narzędzi,
// style ładowane przed pierwszym renderem (CSS z komponentów App telefonu nie trafia do buildu — 14.30).
const app = fs.readFileSync(new URL('../src/mobile791/App.jsx', import.meta.url), 'utf8');
assert.match(app, /pushBanner=\{isMobile \? \(\s*<PushOffBanner pushState=\{pushState\} busy=\{pushBusy\} onEnable=\{togglePush\} \/>\s*\) : null\}/);
const layout = fs.readFileSync(new URL('../src/mobile791/components/jobs/MobileJobsLayout.jsx', import.meta.url), 'utf8');
assert.ok(layout.indexOf('{pushBanner}') > layout.indexOf('wawisOneLinePushSlot'), 'pasek pod paskiem narzędzi z przełącznikiem PUSH');
const main = fs.readFileSync(new URL('../src/main.jsx', import.meta.url), 'utf8');
assert.match(main, /await import\('\.\/mobile791\/v1532-push-off-banner\.css'\)/);

console.log('PASS WAWIS 15.32 — pasek „Nie dostajesz powiadomień”: stany PUSH, zgodność z przełącznikiem, podłączenie.');
