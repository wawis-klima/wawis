// WAWIS 15.17 — „Kontrola montaży” (komputer, administrator, tylko odczyt).
// Zakończone montaże, którym czegoś brakuje do pełnej obsługi po montażu:
//  - no_device: brak rekordu w module Urządzenia (devices.source_job_id) — kolejka SMS bierze klientów wyłącznie
//    z urządzeń, więc taki klient nigdy nie dostanie przypomnienia o przeglądzie;
//  - no_installation_date: brak daty montażu — bez niej urządzenie nie ma terminu przeglądu.
// 15.18 (decyzja właściciela 16.12.2026): bez „Bez protokołu” — protokół wystawia się wyłącznie na iPhonie z podpisem
// klienta, więc z komputera nie da się tego braku uzupełnić.
// Moduł niczego nie zapisuje. Pozycja znika sama, gdy brak zostanie uzupełniony w montażu.

import { fetchAllOrderedTableRows } from './paginated-read.js';
import { normalizeStatus } from '../utils/jobPermissions.js';

export const VERIFICATION_REASONS = [
  {
    key: 'no_device',
    label: 'Bez urządzenia',
    title: 'Montaż bez urządzenia w module Urządzenia',
    hint: 'Klient nie dostanie przypomnienia SMS o przeglądzie. Uzupełnij model i numer seryjny w montażu.',
  },
  {
    key: 'no_installation_date',
    label: 'Bez daty montażu',
    title: 'Montaż bez daty montażu',
    hint: 'Bez daty nie da się wyliczyć terminu przeglądu ani wysłać przypomnienia SMS.',
  },
];

function text(value) {
  return String(value ?? '').trim();
}

/** devices.source_job_id może mieć postać „<uuid>::<indeks>” — liczy się sam montaż. */
export function normalizeSourceJobId(value) {
  return text(String(value ?? '').split('::')[0]);
}

function toTime(value) {
  const time = Date.parse(text(value));
  return Number.isFinite(time) ? time : null;
}

function isCompleted(job) {
  return normalizeStatus(job?.status) === 'Zakończone';
}

/** Kiedy montaż się zakończył; starsze montaże nie mają completed_at — wtedy data utworzenia. */
export function getJobCompletionTime(job = {}) {
  return toTime(job.completed_at) ?? toTime(job.created_at);
}

/**
 * Buduje listę montaży do weryfikacji.
 * @param {object} params
 * @param {Array} params.jobs — wszystkie montaże (jak w module Montaże).
 * @param {Iterable<string>} params.deviceJobIds — identyfikatory montaży, które mają urządzenie.
 */
export function buildJobVerification({ jobs = [], deviceJobIds = [] } = {}) {
  const withDevice = new Set([...deviceJobIds].map(normalizeSourceJobId).filter(Boolean));

  const items = [];
  for (const job of Array.isArray(jobs) ? jobs : []) {
    const id = text(job?.id);
    if (!id || !isCompleted(job)) continue;
    const reasons = [];
    if (!withDevice.has(id)) reasons.push('no_device');
    if (!text(job.installation_date)) reasons.push('no_installation_date');
    if (reasons.length) items.push({ job, reasons, completedAt: getJobCompletionTime(job) });
  }

  // Najnowsze na górze — świeże braki najłatwiej jeszcze wyjaśnić z monterem.
  items.sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));

  const counts = Object.fromEntries(VERIFICATION_REASONS.map(({ key }) => [key, 0]));
  for (const item of items) for (const reason of item.reasons) counts[reason] += 1;
  return { items, counts, total: items.length };
}

/** Odczyt źródeł z bazy: urządzenia (z paginacją — urządzeń jest blisko 1000). */
export async function loadJobVerificationSources({ supabase } = {}) {
  if (!supabase) throw new Error('Brak połączenia z bazą.');
  const devicesResult = await fetchAllOrderedTableRows({ supabase, table: 'devices', fields: 'id, source_job_id', pageSize: 1000, orderBy: 'id', ascending: true });
  if (devicesResult.error) throw new Error(`Nie udało się wczytać urządzeń: ${devicesResult.error.message || devicesResult.error}`);
  const deviceJobIds = (devicesResult.data || []).map((row) => normalizeSourceJobId(row.source_job_id)).filter(Boolean);
  return { deviceJobIds };
}
