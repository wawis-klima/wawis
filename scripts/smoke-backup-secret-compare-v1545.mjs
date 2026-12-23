// WAWIS 15.45 — jednorazowy workflow porównujący znaleziony ciąg z sekretami kopii zapasowej.
// Sprawdza na fikcyjnych wartościach prawdziwy skrypt z workflow (wycięty z pliku YAML i uruchomiony):
//  - zgodność z hasłem szyfrowania, kluczami i hasłem ukrytym w BACKUP_DB_URL (także zakodowanym w adresie),
//  - zgodność po usunięciu spacji lub nowej linii na końcu,
//  - w wyniku NIGDY nie ma wartości sekretów ani ich fragmentów,
//  - brak kandydatów = błąd z jasnym komunikatem.
// Oraz bezpieczeństwo samego workflow: tylko ręczne uruchomienie, tylko odczyt, bez checkout, bez wypisywania zmiennych.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const file = new URL('../.github/workflows/backup-secret-compare.yml', import.meta.url);
const yml = fs.readFileSync(file, 'utf8');

// 1. Workflow: wyzwalacz, uprawnienia, środowisko, brak niebezpiecznych kroków.
assert.match(yml, /\non:\n  workflow_dispatch:\n\npermissions:\n  contents: read\n\njobs:/, 'tylko ręczne uruchomienie i tylko odczyt repozytorium');
assert.doesNotMatch(yml, /\n  (push|pull_request|pull_request_target|schedule|workflow_run):/, 'żadnych automatycznych wyzwalaczy');
assert.match(yml, /\n    environment: wawis-backup\n/, 'sekrety kopii tylko ze środowiska wawis-backup');
assert.doesNotMatch(yml, /uses:/, 'bez zewnętrznych akcji i bez checkout');
assert.doesNotMatch(yml, /set -x|printenv|\benv\b\s*$|echo\s+"?\$|toJSON\(secrets\)/m, 'bez wypisywania zmiennych i sekretów');
const usedSecrets = [...yml.matchAll(/secrets\.([A-Z0-9_]+)/g)].map((m) => m[1]).sort();
assert.deepEqual(usedSecrets, [
  'BACKUP_DB_URL', 'BACKUP_ENCRYPTION_PASSPHRASE', 'KANDYDAT_1', 'KANDYDAT_2', 'KANDYDAT_3',
  'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'SUPABASE_S3_ACCESS_KEY_ID', 'SUPABASE_S3_SECRET_ACCESS_KEY',
], 'tylko sekrety kopii i kandydaci');

// 2. Wycięty skrypt porównujący.
const block = yml.match(/python3 - <<'PY'\n([\s\S]*?)\n\s*PY\n/);
assert.ok(block, 'skrypt w heredoc PY');
const script = block[1].split('\n').map((line) => line.replace(/^ {10}/, '')).join('\n');
assert.match(script, /hmac\.compare_digest/, 'porównanie w stałym czasie');

const FAKE = {
  BACKUP_ENCRYPTION_PASSPHRASE: 'FikcyjneHasloSzyfrowania2026abcdXYZ',
  BACKUP_DB_URL: 'postgresql://wawis_backup.projektfikcyjny:Fikcyjne%2BHasloBazy99@aws-0-eu-central-1.pooler.supabase.com:5432/postgres',
  R2_ACCESS_KEY_ID: '0123456789abcdef0123456789abcdef',
  R2_SECRET_ACCESS_KEY: 'a'.repeat(32) + 'b'.repeat(32),
  SUPABASE_S3_ACCESS_KEY_ID: 'fedcba9876543210fedcba9876543210',
  SUPABASE_S3_SECRET_ACCESS_KEY: 'c'.repeat(64),
};
const run = (candidates, secrets = FAKE) => {
  const env = { PATH: process.env.PATH, ...secrets, ...candidates };
  const result = spawnSync('python3', ['-'], { input: script, env, encoding: 'utf8' });
  const output = `${result.stdout}${result.stderr}`;
  for (const value of [...Object.values(secrets), ...Object.values(candidates), 'Fikcyjne+HasloBazy99']) {
    const probe = String(value).trim();
    if (probe.length >= 8) {
      assert.ok(!output.includes(probe.slice(0, 8)), `wynik nie zawiera wartości ani jej początku (${probe.slice(0, 3)}…)`);
      assert.ok(!output.includes(probe.slice(-8)), 'wynik nie zawiera końcówki wartości');
    }
  }
  return { status: result.status, output };
};

let r = run({ KANDYDAT_1: FAKE.BACKUP_ENCRYPTION_PASSPHRASE });
assert.equal(r.status, 0);
assert.match(r.output, /KANDYDAT_1: ZGADZA SIĘ z: BACKUP_ENCRYPTION_PASSPHRASE/);
assert.match(r.output, /KANDYDAT_2: nie ustawiony/);
assert.match(r.output, /- BACKUP_ENCRYPTION_PASSPHRASE: ustawiony/);

r = run({ KANDYDAT_1: 'Fikcyjne+HasloBazy99', KANDYDAT_2: FAKE.R2_SECRET_ACCESS_KEY, KANDYDAT_3: 'zupelnieInnyCiagZnakow123456' });
assert.match(r.output, /KANDYDAT_1: ZGADZA SIĘ z: hasło konta bazy wawis_backup \(z BACKUP_DB_URL\)/, 'hasło zakodowane w adresie (%2B) porównane po odkodowaniu');
assert.match(r.output, /KANDYDAT_2: ZGADZA SIĘ z: R2_SECRET_ACCESS_KEY/);
assert.match(r.output, /KANDYDAT_3: nie pasuje do żadnego sekretu kopii/);

r = run({ KANDYDAT_1: `${FAKE.BACKUP_ENCRYPTION_PASSPHRASE}\n` });
assert.match(r.output, /KANDYDAT_1: zgadza się po usunięciu spacji lub nowych linii na końcach z: BACKUP_ENCRYPTION_PASSPHRASE/);

r = run({ KANDYDAT_1: FAKE.BACKUP_DB_URL });
assert.match(r.output, /KANDYDAT_1: ZGADZA SIĘ z: BACKUP_DB_URL/, 'cały adres też rozpoznany');

r = run({}, { ...FAKE, BACKUP_ENCRYPTION_PASSPHRASE: '' });
assert.equal(r.status, 1, 'bez kandydatów workflow kończy się błędem');
assert.match(r.output, /Nie ustawiono żadnego sekretu KANDYDAT_1\.\.KANDYDAT_3/);
assert.match(r.output, /- BACKUP_ENCRYPTION_PASSPHRASE: BRAK/, 'pokazuje brak sekretu w środowisku');

console.log('PASS: WAWIS 15.45 porównanie kandydata hasła kopii — tylko nazwy w wyniku, ręczne uruchomienie, tylko odczyt');
