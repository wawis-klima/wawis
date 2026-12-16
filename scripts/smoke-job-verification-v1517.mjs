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

// 1. Regresja podstawowa — każdy z trzech braków wykryty osobno, kompletny montaż pominięty.
{
  const jobs = [
    job('ok'),
    job('no-dev'),
    job('no-date', { installation_date: null }),
    job('no-prot'),
  ];
  const result = buildJobVerification({
    jobs,
    deviceJobIds: ['ok', 'no-date', 'no-prot'],
    protocolJobIds: ['ok', 'no-dev', 'no-date'],
    protocolsStartAt: '2026-09-02T05:57:17.328Z',
  });
  const byId = Object.fromEntries(result.items.map((item) => [item.job.id, item.reasons]));
  assert.equal(byId.ok, undefined, 'kompletny montaż nie trafia na listę');
  assert.deepEqual(byId['no-dev'], ['no_device']);
  assert.deepEqual(byId['no-date'], ['no_installation_date']);
  assert.deepEqual(byId['no-prot'], ['no_protocol']);
  assert.equal(result.total, 3);
  assert.deepEqual(result.counts, { no_device: 1, no_installation_date: 1, no_protocol: 1 });
  assert.deepEqual(VERIFICATION_REASONS.map((reason) => reason.key), ['no_device', 'no_installation_date', 'no_protocol']);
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
      // Zakończony przed pierwszym protokołem — bez protokołu jest w porządku.
      job('before', { completed_at: '2026-08-31T10:00:00.000Z' }),
      // Starszy montaż bez completed_at — liczy się data utworzenia (przed protokołami).
      job('legacy', { completed_at: null, created_at: '2026-07-01T08:00:00.000Z' }),
      // Bez completed_at, utworzony po protokołach — kontrolowany.
      job('legacy-late', { completed_at: null, created_at: '2026-11-01T08:00:00.000Z' }),
      // Pusty ciąg daty montażu to brak daty.
      job('blank-date', { installation_date: '   ' }),
      // Wszystkie trzy braki naraz.
      job('all-missing', { installation_date: null, completed_at: '2026-12-01T08:00:00.000Z' }),
    ],
    deviceJobIds: ['new', 'progress', 'failed', 'multi::1', ' multi::2 ', 'before', 'legacy', 'legacy-late', 'blank-date'],
    protocolJobIds: ['multi', 'blank-date'],
    protocolsStartAt: '2026-09-02T05:57:17.328Z',
  });
  const byId = Object.fromEntries(result.items.map((item) => [item.job.id, item.reasons]));
  for (const id of ['new', 'progress', 'failed', 'multi', 'before', 'legacy']) assert.equal(byId[id], undefined, `${id} nie powinien być na liście`);
  assert.deepEqual(byId['legacy-late'], ['no_protocol']);
  assert.deepEqual(byId['blank-date'], ['no_installation_date']);
  assert.deepEqual(byId['all-missing'], ['no_device', 'no_installation_date', 'no_protocol']);
  // Najnowsze na górze.
  assert.deepEqual(result.items.map((item) => item.job.id), ['all-missing', 'legacy-late', 'blank-date']);
  assert.equal(normalizeSourceJobId('abc::3'), 'abc');
  assert.equal(normalizeSourceJobId(null), '');
  assert.equal(getJobCompletionTime({ completed_at: 'zła data', created_at: '2026-01-01T00:00:00Z' }), Date.parse('2026-01-01T00:00:00Z'));
}

// 3. Brak protokołów w bazie — kontrola protokołów wyłączona (nie zgłaszamy wszystkich montaży).
{
  const result = buildJobVerification({ jobs: [job('a')], deviceJobIds: ['a'], protocolJobIds: [], protocolsStartAt: null });
  assert.equal(result.total, 0);
}

// 4. Granica: >1000 urządzeń i protokołów — odczyt stronicowany, żaden montaż z urządzeniem na 2. stronie
// nie może trafić na listę jako „bez urządzenia”.
{
  const devices = Array.from({ length: 2345 }, (_, i) => ({ id: `d${String(i).padStart(5, '0')}`, source_job_id: `job-${i}::${i % 3}` }));
  const protocols = Array.from({ length: 1500 }, (_, i) => ({
    id: `p${String(i).padStart(5, '0')}`, job_id: `job-${i}`, signed_at: i === 1234 ? '2026-09-02T05:57:17.328Z' : '2026-10-01T00:00:00.000Z', created_at: '2026-10-01T00:00:00.000Z',
  }));
  const tables = { devices, job_protocols: protocols };
  const requested = [];
  const supabase = {
    from(table) {
      const state = { table, orders: [] };
      const query = {
        select(fields) { state.fields = fields; return query; },
        order(column, opts) { state.orders.push([column, opts?.ascending]); return query; },
        async range(from, to) {
          requested.push([state.table, from, to]);
          const rows = [...tables[state.table]].sort((a, b) => String(a.id).localeCompare(String(b.id)));
          return { data: rows.slice(from, to + 1), error: null };
        },
      };
      return query;
    },
  };
  const sources = await loadJobVerificationSources({ supabase });
  assert.equal(sources.deviceJobIds.length, 2345);
  assert.equal(sources.protocolJobIds.length, 1500);
  assert.equal(sources.protocolsStartAt, '2026-09-02T05:57:17.328Z', 'najwcześniejszy protokół wyznacza początek kontroli');
  assert.ok(requested.filter(([table]) => table === 'devices').length >= 3, 'urządzenia czytane w wielu stronach');

  const jobs = [job('job-2000'), job('job-1499'), job('job-1600'), job('job-9999')];
  const result = buildJobVerification({ jobs, ...sources });
  const byId = Object.fromEntries(result.items.map((item) => [item.job.id, item.reasons]));
  assert.equal(byId['job-1499'], undefined, 'urządzenie i protokół z dalszych stron są widoczne');
  assert.deepEqual(byId['job-2000'], ['no_protocol']);
  assert.deepEqual(byId['job-1600'], ['no_protocol']);
  assert.deepEqual(byId['job-9999'], ['no_device', 'no_protocol']);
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

console.log('WAWIS 15.17 job verification smoke OK');
