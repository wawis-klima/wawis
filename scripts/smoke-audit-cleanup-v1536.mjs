// WAWIS 15.36 — porządki z audytu 17.12.2026: Centrum 360 bez stałego rysunku „trendu”, narzędzie podpisów zwinięte
// pod „Narzędzia”, informacyjne ostrzeżenie „dwa klienty sesji” poza Diagnostyką, atrapa Urządzeń jak produkcja.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { isIgnoredConsoleDiagnostic, getSafeDiagnosticDetails } from '../src/modules/diagnostic-error-codes.js';

const centrum = fs.readFileSync('src/components/dashboard/Centrum360Panel.jsx', 'utf8');
assert.doesNotMatch(centrum, /<Sparkline|function Sparkline/, 'kafelki bez stałego rysunku linii');

const backfill = fs.readFileSync('src/components/leak-tests/InstallerSignatureBackfillCard.jsx', 'utf8');
assert.match(backfill, /<details className="card protocolsExportCard protocolsToolsDetails"/);
assert.match(backfill, /<summary className="protocolsToolsSummary">/);
assert.match(backfill, /open=\{forceOpen \|\| undefined\}/, 'otwiera się samo przy pracy, wyniku i błędzie');
const panel = fs.readFileSync('src/components/leak-tests/LeakTestsPanel.jsx', 'utf8');
assert.ok(panel.indexOf('<InstallerSignatureBackfillCard') > panel.indexOf('data-testid="leak-tests-panel"'), 'narzędzie pod listą prób szczelności');

assert.equal(isIgnoredConsoleDiagnostic(['Multiple GoTrueClient instances detected in the same browser context. It is not an error, but this should be avoided']), true);
assert.equal(isIgnoredConsoleDiagnostic(['Nie udało się zsynchronizować subskrypcji push z Supabase:', 'x']), false);
assert.equal(isIgnoredConsoleDiagnostic([new Error('Multiple GoTrueClient instances detected')]), true);
assert.equal(isIgnoredConsoleDiagnostic([]), false);
// Kod nadal istnieje (stare zdarzenia w Diagnostyce mają opis).
assert.equal(getSafeDiagnosticDetails({ type: 'console.warn', payload: { args: ['Multiple GoTrueClient instances detected in the same browser context.'] } }).code, 'AUTH_MULTIPLE_CLIENTS');
for (const file of ['src/modules/diagnostics.js', 'src/mobile791/modules/diagnostics.js']) {
  const source = fs.readFileSync(file, 'utf8');
  assert.match(source, /if \(!isIgnoredConsoleDiagnostic\(args\)\) logDiagnostic\(`console\.\$\{methodName\}`, \{ args \}\);/, `${file}: filtr w przechwytywaniu konsoli`);
}

const mock = fs.readFileSync('src/lib/mockSupabaseClient.js', 'utf8');
assert.match(mock, /name === 'admin_list_devices_with_contractor_v2' && store\.mockDevicesRpcV2 !== false/, 'atrapa: lista urządzeń v2 domyślnie');

// Etykieta źródła: każde źródło „devices-rpc…” (odczyt v2/v1, stronicowany) to tabela urządzeń. RED na 15.35:
// porównanie z dokładnym „devices-rpc” pokazywało „Źródło awaryjne: montaże” także na produkcji.
for (const file of ['src/components/devices/DevicesPanel.jsx', 'src/mobile791/components/devices/DevicesPanel.jsx']) {
  const source = fs.readFileSync(file, 'utf8');
  assert.doesNotMatch(source, /sourceMode === 'devices-rpc'/, `${file}: etykieta bez dokładnego porównania`);
  assert.match(source, /\{hasWritableDevicesRpc \? 'Źródło: tabela devices' : 'Źródło awaryjne: montaże'\}/, file);
}

console.log('PASS WAWIS 15.36 — porządki z audytu: kafelki bez stałego „trendu”, narzędzie podpisów pod „Narzędzia”, bez szumu „dwa klienty sesji”, Urządzenia w atrapie jak na produkcji, etykieta źródła urządzeń.');
