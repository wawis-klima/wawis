import { addJobComment } from './jobs-comments.js';
import { saveJobContactPatch, saveJobDeviceFieldsPatch } from './jobs-form.js';
import { assignQrStickerToJobDevice, describeQrAssignFailure, notifyQrStickersChanged } from '../../modules/qr-stickers.js';
import { loadJobNameplatePhotosData } from './jobs-fetch.js';
import { getJobNameplateCompletion } from './nameplate-requirements.js';
import { isTransientSupabaseError } from './supabase-errors.js';
import {
  deleteOfflineJobOperation,
  claimOfflineJobOperation,
  listOfflineJobOperations,
  recoverStaleOfflineJobOperations,
  updateOfflineJobOperation,
} from './job-offline-store.js';

let activeSyncPromise = null;
const OPERATION_LEASE_MS = 2 * 60 * 1000;
const MAX_RETRY_DELAY_MS = 30 * 60 * 1000;

export class OfflineConflictError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'OfflineConflictError';
    this.code = 'OFFLINE_CONFLICT';
    this.serverState = details?.serverState || null;
  }
}

function normalizeText(value) {
  return String(value || '').trim();
}

async function readJobForConflictCheck(supabase, jobId) {
  const { data, error } = await supabase
    .from('jobs')
    .select('id, status, device_model, device_serial_number')
    .eq('id', jobId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new OfflineConflictError('Montażu nie ma już w systemie. Lokalna zmiana nie została wysłana.');
  return data;
}

// 14.97 (decyzja właściciela 24.11.2026): modele i numery seryjne wpisane bez internetu wysyłają się same.
// Ta sama funkcja serwera co zapis online (save_job_concurrent_v1168 + scalanie niekolidujących wierszy);
// prawdziwa równoległa zmiana tych samych danych → konflikt, niczego nie nadpisujemy.
async function syncDeviceOperation({ supabase, operation }) {
  const desired = operation.payload?.device_fields || {};
  const base = operation.base || {};
  const fields = {};
  const expected = {};
  for (const key of ['device_model', 'device_serial_number']) {
    if (!Object.prototype.hasOwnProperty.call(desired, key)) continue;
    const next = normalizeText(desired[key]) || null;
    if (next === (normalizeText(base[key]) || null)) continue;
    fields[key] = next;
    expected[key] = base[key] ?? null;
  }
  if (!Object.keys(fields).length) return;
  try {
    await saveJobDeviceFieldsPatch({ supabase, jobId: operation.job_id, fields, expected });
  } catch (error) {
    if (/JOB_EDIT_CONFLICT:/i.test(String(error?.message || ''))) {
      let latestServerState = null;
      try {
        latestServerState = await readJobForConflictCheck(supabase, operation.job_id);
      } catch {
        // Brak ponownego odczytu nie zmienia konfliktu w sukces.
      }
      throw new OfflineConflictError('Dane urządzenia zostały w międzyczasie zmienione w systemie. Niczego nie nadpisano.', { serverState: latestServerState });
    }
    throw error;
  }
}

async function syncStatusOperation({ supabase, operation, jobs, sendCompletionPush, onJobCompleted }) {
  const current = await readJobForConflictCheck(supabase, operation.job_id);
  const desiredStatus = normalizeText(operation.payload?.status);
  const expectedStatus = normalizeText(operation.base?.status);
  const currentStatus = normalizeText(current.status);
  if (currentStatus === desiredStatus) {
    // 15.61: zmiana mogła dotrzeć przy zerwanym połączeniu. Dziennik serwera rozstrzyga, czy mail już poszedł.
    if (desiredStatus === 'Zakończone') onJobCompleted?.(operation.job_id);
    return;
  }
  if (currentStatus !== expectedStatus) {
    throw new OfflineConflictError(
      `Status w systemie to „${currentStatus || 'brak'}”, a na telefonie zmieniano „${expectedStatus || 'brak'}”. Niczego nie nadpisano.`,
      { serverState: current },
    );
  }

  if (desiredStatus === 'Zakończone') {
    const localJob = (jobs || []).find((job) => String(job.id) === String(operation.job_id)) || {};
    const verification = await loadJobNameplatePhotosData({ supabase, jobId: operation.job_id });
    const completion = getJobNameplateCompletion({ ...localJob, ...current, photos: verification.photos || [] });
    if (!completion.isComplete) {
      const error = new Error('Zakończenie czeka, aż wszystkie tabliczki zostaną zapisane w systemie.');
      error.code = 'OFFLINE_DEPENDENCY_WAITING';
      throw error;
    }
  }

  const statusUpdate = await supabase
    .from('jobs')
    .update({ status: desiredStatus })
    .eq('id', operation.job_id)
    .eq('status', current.status)
    .select('id')
    .maybeSingle();
  if (statusUpdate.error) throw statusUpdate.error;
  if (!statusUpdate.data) {
    let latestServerState = null;
    try {
      latestServerState = await readJobForConflictCheck(supabase, operation.job_id);
    } catch {
      // Sam brak ponownego odczytu nie może zamienić wykrytego konfliktu w pozorny sukces.
    }
    throw new OfflineConflictError(
      'Status zmienił się podczas synchronizacji. Niczego nie nadpisano.',
      { serverState: latestServerState },
    );
  }
  if (desiredStatus === 'Zakończone') {
    onJobCompleted?.(operation.job_id);
    try {
      await sendCompletionPush?.({ jobId: operation.job_id });
    } catch (error) {
      console.warn('Status zsynchronizowano, ale push do administratora nie został wysłany.', error?.message || error);
    }
  }
}

async function syncCommentOperation({
  supabase,
  operation,
  profile,
  jobs,
  profiles,
  createNotification,
}) {
  await addJobComment({
    supabase,
    profile,
    jobs,
    profiles,
    jobId: operation.job_id,
    type: operation.payload?.type || 'Komentarz',
    text: operation.payload?.text || '',
    commentId: operation.payload?.comment_id || operation.id.replace(/^comment-/, ''),
    createNotification,
    sideEffectsBestEffort: true,
  });
}

// 14.96: dane kontaktowe klienta zapisane bez internetu. Serwer sprawdza wartości bazowe —
// jeśli ktoś w międzyczasie zmienił to samo pole, niczego nie nadpisujemy (konflikt do decyzji użytkownika).
async function syncContactOperation({ supabase, operation }) {
  const fields = operation.payload?.fields || {};
  const expected = operation.payload?.expected || {};
  if (!Object.keys(fields).length) return;
  try {
    await saveJobContactPatch({ supabase, jobId: operation.job_id, fields, expected });
  } catch (error) {
    if (/JOB_EDIT_CONFLICT:/i.test(String(error?.message || ''))) {
      let latestServerState = null;
      try {
        latestServerState = await readJobForConflictCheck(supabase, operation.job_id);
      } catch {
        // Brak ponownego odczytu nie zmienia konfliktu w sukces.
      }
      throw new OfflineConflictError(
        'Te dane montażu zmieniono w systemie, zanim telefon je wysłał. Niczego nie nadpisano.',
        { serverState: latestServerState },
      );
    }
    throw error;
  }
}

// 14.99 (decyzja właściciela 24.11.2026): naklejka QR zeskanowana bez internetu. Serwer sprawdza naklejkę
// (czy istnieje, czy nie jest przypisana gdzie indziej, czy urządzenie nie ma już naklejki) — odmowa = konflikt,
// niczego nie przepisujemy (przepisanie/wymiana tylko przez administratora, z internetem).
async function syncQrOperation({ supabase, operation }) {
  const code = String(operation.payload?.code || '');
  const deviceIndex = Number(operation.payload?.device_index);
  if (!code || !Number.isInteger(deviceIndex) || deviceIndex < 1) return;
  const result = await assignQrStickerToJobDevice({ supabase, code, jobId: operation.job_id, deviceIndex });
  if (result?.ok) {
    notifyQrStickersChanged(operation.job_id);
    return;
  }
  throw new OfflineConflictError(`Naklejka QR (Urządzenie ${deviceIndex}): ${describeQrAssignFailure({ ...(result || {}), code })}`, { serverState: null });
}

async function syncSingleOperation(options) {
  const { operation } = options;
  if (operation.type === 'device') return syncDeviceOperation(options);
  if (operation.type === 'status') return syncStatusOperation(options);
  if (operation.type === 'comment') return syncCommentOperation(options);
  if (operation.type === 'contact') return syncContactOperation(options);
  if (operation.type === 'qr') return syncQrOperation(options);
  throw new Error(`Nieznany typ zmiany offline: ${operation.type}`);
}

function operationPriority(operation = {}) {
  if (operation.type === 'device') return 1;
  // 14.99: naklejka po zapisie urządzeń (wiersz urządzenia musi istnieć), przed zakończeniem montażu.
  if (operation.type === 'qr') return 1.5;
  if (operation.type === 'comment') return 2;
  if (operation.type === 'contact') return 2;
  if (operation.type === 'status') return 3;
  return 9;
}

function isMissingReceiptsInfrastructure(error) {
  return /(mobile_sync_receipts|does not exist|schema cache|relation.*not found|permission denied)/i.test(String(error?.message || error || ''));
}

function retryDelayMs(retryCount) {
  const exponent = Math.max(0, Math.min(Number(retryCount || 1) - 1, 8));
  const base = Math.min(MAX_RETRY_DELAY_MS, 3000 * (2 ** exponent));
  return Math.round(base * (0.85 + Math.random() * 0.3));
}

function operationIsDue(operation, nowMs = Date.now()) {
  const nextAttempt = Date.parse(operation?.next_attempt_at || '');
  return !Number.isFinite(nextAttempt) || nextAttempt <= nowMs;
}

async function operationAlreadyAcknowledged({ supabase, operation }) {
  const { data, error } = await supabase
    .from('mobile_sync_receipts')
    .select('operation_id')
    .eq('operation_id', operation.id)
    .eq('user_id', operation.user_id)
    .maybeSingle();
  if (error) {
    if (isMissingReceiptsInfrastructure(error)) return false;
    throw error;
  }
  return Boolean(data?.operation_id);
}

async function acknowledgeOperation({ supabase, operation }) {
  const { error } = await supabase.from('mobile_sync_receipts').insert({
    operation_id: operation.id,
    user_id: operation.user_id,
    job_id: operation.job_id,
    operation_type: operation.type,
  });
  if (!error || /duplicate|unique|23505/i.test(String(error?.message || error?.code || ''))) return true;
  if (isMissingReceiptsInfrastructure(error)) return false;
  throw error;
}

async function runSync(options = {}) {
  const { profile } = options;
  const userId = String(profile?.id || '').trim();
  if (!userId || !options.supabase || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    return { processed: 0, synced: 0, conflicts: 0, errors: 0, changedJobIds: [], conflictJobIds: [] };
  }

  await recoverStaleOfflineJobOperations(userId);
  const operations = (await listOfflineJobOperations(userId))
    .filter((item) => item.status !== 'conflict')
    .filter((item) => operationIsDue(item))
    .sort((left, right) => operationPriority(left) - operationPriority(right)
      || String(left.created_at || '').localeCompare(String(right.created_at || '')));
  const result = { processed: 0, synced: 0, conflicts: 0, errors: 0, changedJobIds: [], conflictJobIds: [] };

  for (const queuedOperation of operations) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) break;
    const operation = await claimOfflineJobOperation(queuedOperation.id, OPERATION_LEASE_MS);
    if (!operation) continue;
    result.processed += 1;
    const attemptCount = Number(operation.retry_count || 1);
    try {
      const acknowledged = await operationAlreadyAcknowledged({ supabase: options.supabase, operation });
      if (!acknowledged) {
        await syncSingleOperation({ ...options, operation });
        await acknowledgeOperation({ supabase: options.supabase, operation });
      }
      await deleteOfflineJobOperation(operation.id);
      result.synced += 1;
      if (!result.changedJobIds.includes(operation.job_id)) result.changedJobIds.push(operation.job_id);
    } catch (error) {
      if (error instanceof OfflineConflictError || error?.code === 'OFFLINE_CONFLICT') {
        await updateOfflineJobOperation(operation.id, {
          status: 'conflict',
          error: error.message,
          lease_until: '',
          next_attempt_at: '',
          server_state: error?.serverState || null,
        });
        result.conflicts += 1;
        if (!result.conflictJobIds.includes(operation.job_id)) result.conflictJobIds.push(operation.job_id);
        if (!result.changedJobIds.includes(operation.job_id)) result.changedJobIds.push(operation.job_id);
        continue;
      }
      const waiting = isTransientSupabaseError(error) || error?.code === 'OFFLINE_DEPENDENCY_WAITING';
      await updateOfflineJobOperation(operation.id, {
        status: waiting ? 'pending' : 'error',
        error: error?.message || 'Nie udało się wysłać lokalnej zmiany.',
        lease_until: '',
        next_attempt_at: waiting
          ? new Date(Date.now() + retryDelayMs(attemptCount)).toISOString()
          : '',
      });
      result.errors += 1;
      // Przy awarii połączenia następne operacje również zaczekają. Błąd jednej
      // konkretnej operacji nie blokuje pozostałych zleceń.
      if (isTransientSupabaseError(error)) break;
    }
  }

  return result;
}

export function syncOfflineJobOperations(options = {}) {
  if (activeSyncPromise) return activeSyncPromise;
  activeSyncPromise = runSync(options).finally(() => {
    activeSyncPromise = null;
  });
  return activeSyncPromise;
}
