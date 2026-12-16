// WAWIS 15.17 — „Kontrola montaży” (komputer, administrator, tylko odczyt).
// Zakończone montaże, którym czegoś brakuje do pełnej obsługi po montażu:
//  - no_device: brak rekordu w module Urządzenia (devices.source_job_id) — kolejka SMS bierze klientów wyłącznie
//    z urządzeń, więc taki klient nigdy nie dostanie przypomnienia o przeglądzie;
//  - no_installation_date: brak daty montażu — bez niej urządzenie nie ma terminu przeglądu;
//  - no_protocol: brak podpisanego protokołu (job_protocols), liczone dopiero od pierwszego protokołu w bazie,
//    żeby starsze montaże sprzed wprowadzenia protokołów nie zasypywały listy.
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
  {
    key: 'no_protocol',
    label: 'Bez protokołu',
    title: 'Montaż bez podpisanego protokołu',
    hint: 'Zakończony po wprowadzeniu protokołów, a nie ma podpisanego protokołu PDF.',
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
 * @param {Iterable<string>} params.protocolJobIds — identyfikatory montaży z podpisanym protokołem.
 * @param {string|null} params.protocolsStartAt — data pierwszego protokołu w bazie (null = brak protokołów).
 */
export function buildJobVerification({ jobs = [], deviceJobIds = [], protocolJobIds = [], protocolsStartAt = null } = {}) {
  const withDevice = new Set([...deviceJobIds].map(normalizeSourceJobId).filter(Boolean));
  const withProtocol = new Set([...protocolJobIds].map(text).filter(Boolean));
  const protocolsStart = toTime(protocolsStartAt);

  const items = [];
  for (const job of Array.isArray(jobs) ? jobs : []) {
    const id = text(job?.id);
    if (!id || !isCompleted(job)) continue;
    const reasons = [];
    if (!withDevice.has(id)) reasons.push('no_device');
    if (!text(job.installation_date)) reasons.push('no_installation_date');
    const completedAt = getJobCompletionTime(job);
    if (protocolsStart != null && completedAt != null && completedAt >= protocolsStart && !withProtocol.has(id)) {
      reasons.push('no_protocol');
    }
    if (reasons.length) items.push({ job, reasons, completedAt });
  }

  // Najnowsze na górze — świeże braki najłatwiej jeszcze wyjaśnić z monterem.
  items.sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));

  const counts = Object.fromEntries(VERIFICATION_REASONS.map(({ key }) => [key, 0]));
  for (const item of items) for (const reason of item.reasons) counts[reason] += 1;
  return { items, counts, total: items.length };
}

/** Odczyt źródeł z bazy: urządzenia i protokoły (z paginacją — urządzeń jest blisko 1000). */
export async function loadJobVerificationSources({ supabase } = {}) {
  if (!supabase) throw new Error('Brak połączenia z bazą.');
  const [devicesResult, protocolsResult] = await Promise.all([
    fetchAllOrderedTableRows({ supabase, table: 'devices', fields: 'id, source_job_id', pageSize: 1000, orderBy: 'id', ascending: true }),
    fetchAllOrderedTableRows({ supabase, table: 'job_protocols', fields: 'id, job_id, signed_at, created_at', pageSize: 1000, orderBy: 'id', ascending: true }),
  ]);
  if (devicesResult.error) throw new Error(`Nie udało się wczytać urządzeń: ${devicesResult.error.message || devicesResult.error}`);
  if (protocolsResult.error) throw new Error(`Nie udało się wczytać protokołów: ${protocolsResult.error.message || protocolsResult.error}`);

  const deviceJobIds = (devicesResult.data || []).map((row) => normalizeSourceJobId(row.source_job_id)).filter(Boolean);
  const protocols = protocolsResult.data || [];
  const protocolJobIds = protocols.map((row) => text(row.job_id)).filter(Boolean);
  let protocolsStartAt = null;
  for (const row of protocols) {
    const value = text(row.signed_at) || text(row.created_at);
    const time = toTime(value);
    if (time != null && (protocolsStartAt == null || time < toTime(protocolsStartAt))) protocolsStartAt = value;
  }
  return { deviceJobIds, protocolJobIds, protocolsStartAt };
}
