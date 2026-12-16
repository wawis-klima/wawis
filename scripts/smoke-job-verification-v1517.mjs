// WAWIS 15.17 — „Kontrola montaży”: wykonuje prawdziwy kod modułu (bez regexów po źródle).
// Regresja: audyt 16.12.2026 — 18 zakończonych montaży bez urządzenia (klient bez przypomnienia SMS),
// montaż zakończony bez daty montażu, montaż zakończony po wprowadzeniu protokołów bez protokołu.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  VERIFICATION_REASONS, buildJobVerification, getJobCompletionTime, loadJobVerificationSources, normalizeSourceJobId,
} from '../src/modules/job-verification.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const job = (id, patch = {}) => ({
  id, client: `Klient ${id}`, status: 'Zakończone', installation_date: '2026-09-01',
  created_at: '2026-09-01T08:00:00.000Z', completed_at: '2026-09-10T12:00:00.000Z', ...patch,
});

// 1. Regresja podstawowa — oba braki wykryte osobno, kompletny montaż pominięty.
// 15.18 (decyzja właściciela 16.12.2026): bez kontroli protokołów — protokół tylko na iPhonie z podpisem klienta.
{
  const jobs = [
    job('ok'),
    job('no-dev'),
    job('no-date', { installation_date: null }),
  ];
  const result = buildJobVerification({ jobs, deviceJobIds: ['ok', 'no-date'] });
  const byId = Object.fromEntries(result.items.map((item) => [item.job.id, item.reasons]));
  assert.equal(byId.ok, undefined, 'kompletny montaż nie trafia na listę');
  assert.deepEqual(byId['no-dev'], ['no_device']);
  assert.deepEqual(byId['no-date'], ['no_installation_date']);
  assert.equal(result.total, 2);
  assert.deepEqual(result.counts, { no_device: 1, no_installation_date: 1 });
  assert.deepEqual(VERIFICATION_REASONS.map((reason) => reason.key), ['no_device', 'no_installation_date']);
}

// 2. Kontrprzykłady.
{
  const result = buildJobVerification({
    jobs: [
      // Montaże niezakończone nie są kontrolowane, nawet gdy niczego nie mają.
      job('new', { status: 'Nowe', installation_date: null }),
      job('progress', { status: 'W trakcie' }),
      job('failed', { status: 'Niezrealizowane', installation_date: '' }),
      // Urządzenie z wieloma jednostkami: source_job_id „<id>::1” należy do montażu.
      job('multi'),
      // 15.18: montaż bez protokołu, ale z urządzeniem i datą — nie trafia na listę.
      job('no-protocol-only', { completed_at: '2026-11-30T10:00:00.000Z' }),
      // Pusty ciąg daty montażu to brak daty.
      job('blank-date', { installation_date: '   ', completed_at: '2026-10-01T08:00:00.000Z' }),
      // Oba braki naraz; bez completed_at liczy się data utworzenia (sortowanie).
      job('all-missing', { installation_date: null, completed_at: null, created_at: '2026-12-01T08:00:00.000Z' }),
    ],
    deviceJobIds: ['new', 'progress', 'failed', 'multi::1', ' multi::2 ', 'no-protocol-only', 'blank-date'],
  });
  const byId = Object.fromEntries(result.items.map((item) => [item.job.id, item.reasons]));
  for (const id of ['new', 'progress', 'failed', 'multi', 'no-protocol-only']) assert.equal(byId[id], undefined, `${id} nie powinien być na liście`);
  assert.deepEqual(byId['blank-date'], ['no_installation_date']);
  assert.deepEqual(byId['all-missing'], ['no_device', 'no_installation_date']);
  // Najnowsze na górze.
  assert.deepEqual(result.items.map((item) => item.job.id), ['all-missing', 'blank-date']);
  assert.equal(normalizeSourceJobId('abc::3'), 'abc');
  assert.equal(normalizeSourceJobId(null), '');
  assert.equal(getJobCompletionTime({ completed_at: 'zła data', created_at: '2026-01-01T00:00:00Z' }), Date.parse('2026-01-01T00:00:00Z'));
}

// 3. 15.18: odczyt nie sięga już po protokoły.
{
  const tables = [];
  const supabase = {
    from(table) {
      tables.push(table);
      const query = { select: () => query, order: () => query, range: async () => ({ data: [], error: null }) };
      return query;
    },
  };
  const sources = await loadJobVerificationSources({ supabase });
  assert.deepEqual(Object.keys(sources), ['deviceJobIds']);
  assert.deepEqual([...new Set(tables)], ['devices']);
}

// 4. Granica: >1000 urządzeń — odczyt stronicowany, żaden montaż z urządzeniem na dalszej stronie
// nie może trafić na listę jako „bez urządzenia”.
{
  const devices = Array.from({ length: 2345 }, (_, i) => ({ id: `d${String(i).padStart(5, '0')}`, source_job_id: `job-${i}::${i % 3}` }));
  const requested = [];
  const supabase = {
    from(table) {
      const query = {
        select() { return query; },
        order() { return query; },
        async range(from, to) {
          requested.push([table, from, to]);
          return { data: devices.slice(from, to + 1), error: null };
        },
      };
      return query;
    },
  };
  const sources = await loadJobVerificationSources({ supabase });
  assert.equal(sources.deviceJobIds.length, 2345);
  assert.ok(requested.length >= 3, 'urządzenia czytane w wielu stronach');

  const result = buildJobVerification({ jobs: [job('job-2000'), job('job-1499'), job('job-9999')], ...sources });
  const byId = Object.fromEntries(result.items.map((item) => [item.job.id, item.reasons]));
  assert.equal(byId['job-2000'], undefined, 'urządzenie z dalszej strony jest widoczne');
  assert.equal(byId['job-1499'], undefined);
  assert.deepEqual(byId['job-9999'], ['no_device']);
}

// 5. Błąd odczytu nie może wyglądać jak „brak montaży do sprawdzenia”.
{
  const failing = {
    from() {
      const query = { select: () => query, order: () => query, range: async () => ({ data: null, error: { message: 'permission denied' } }) };
      return query;
    },
  };
  await assert.rejects(() => loadJobVerificationSources({ supabase: failing }), /Nie udało się wczytać urządzeń: permission denied/);
  await assert.rejects(() => loadJobVerificationSources({}), /Brak połączenia/);
}

// 6. Moduł tylko do odczytu i tylko na komputerze administratora.
{
  const moduleSource = fs.readFileSync(path.join(root, 'src/modules/job-verification.js'), 'utf8');
  const panelSource = fs.readFileSync(path.join(root, 'src/components/verification/JobVerificationPanel.jsx'), 'utf8');
  for (const source of [moduleSource, panelSource]) {
    assert.doesNotMatch(source, /\.(insert|update|upsert|delete|rpc)\(/, 'kontrola montaży niczego nie zapisuje');
  }
  const mobileDir = path.join(root, 'src/mobile791');
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => (
    entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]));
  for (const file of walk(mobileDir)) {
    assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /job-verification|JobVerificationPanel/, `mobile bez kontroli montaży: ${file}`);
  }
}

console.log('WAWIS 15.17/15.18 job verification smoke OK');
