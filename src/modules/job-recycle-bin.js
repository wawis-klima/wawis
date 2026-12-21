// WAWIS 15.41 — Kosz zleceń (Diagnostyka na komputerze, tylko administrator; decyzja właściciela 21.12.2026).
// Usunięta karta montażu trafia do kosza razem ze zdjęciami i protokołami (pliki zostają, żeby dało się ją przywrócić).
// Stąd: przywrócenie (admin_restore_deleted_job), trwałe usunięcie karty z plikami i usunięcie plików bez żadnej karty
// (oba przez funkcję serwera job-recycle-bin-purge — przeglądarka nie ma prawa kasować plików w Storage).

export const JOB_RECYCLE_BIN_FUNCTION = 'job-recycle-bin-purge';

export async function loadJobRecycleBin({ supabase }) {
  const { data, error } = await supabase.rpc('admin_list_job_recycle_bin_v1541');
  if (error) throw new Error(error.message || 'Nie udało się wczytać kosza.');
  return Array.isArray(data) ? data : [];
}

export async function loadOrphanFilesSummary({ supabase }) {
  const { data, error } = await supabase.rpc('admin_job_orphan_files_summary_v1541');
  if (error) throw new Error(error.message || 'Nie udało się sprawdzić plików.');
  const row = Array.isArray(data) ? data[0] : data;
  return {
    files: Number(row?.files) || 0,
    bytes: Number(row?.bytes) || 0,
    deletedJobFiles: Number(row?.deleted_job_files) || 0,
    deletedPhotoFiles: Number(row?.deleted_photo_files) || 0,
  };
}

export async function restoreDeletedJob({ supabase, archiveId }) {
  if (!archiveId) throw new Error('Brak wpisu kosza.');
  const { data, error } = await supabase.rpc('admin_restore_deleted_job', { p_archive_id: archiveId });
  if (error) throw new Error(error.message || 'Nie udało się przywrócić karty.');
  return data;
}

// 15.42: podgląd karty z kosza — dane z kopii karty (baza) i linki do zdjęć/protokołów ważne 10 minut (funkcja serwera).
export async function loadRecycleBinEntry({ supabase, archiveId }) {
  if (!archiveId) throw new Error('Brak wpisu kosza.');
  const { data, error } = await supabase.rpc('admin_get_job_recycle_bin_entry_v1542', { p_archive_id: archiveId });
  if (error) throw new Error(error.message || 'Nie udało się wczytać karty z kosza.');
  return data || {};
}

export async function loadRecycleBinPreviewUrls({ supabase, archiveId }) {
  if (!archiveId) throw new Error('Brak wpisu kosza.');
  const data = await invokeRecycleBin(supabase, { action: 'preview', archiveId }, 'Nie udało się wczytać zdjęć.');
  return data.urls && typeof data.urls === 'object' ? data.urls : {};
}

async function invokePurge(supabase, body, fallback) {
  return invokeRecycleBin(supabase, { ...body, confirmation: 'PERMANENT_DELETE' }, fallback);
}

async function invokeRecycleBin(supabase, body, fallback) {
  const { data: session, error: authError } = await supabase.auth.getSession();
  if (authError || !session?.session?.access_token) throw new Error('Zaloguj się ponownie.');
  const { data, error } = await supabase.functions.invoke(JOB_RECYCLE_BIN_FUNCTION, { body });
  if (error) {
    let message = error.message || fallback;
    try {
      const result = await error.context?.json();
      if (result?.error) message = result.error;
    } catch (_) { /* odpowiedź bez treści JSON */ }
    throw new Error(message);
  }
  if (data?.ok !== true) throw new Error(data?.error || fallback);
  return data;
}

export async function purgeDeletedJob({ supabase, archiveId }) {
  if (!archiveId) throw new Error('Brak wpisu kosza.');
  const data = await invokePurge(supabase, { action: 'purge', archiveId }, 'Serwer nie potwierdził trwałego usunięcia.');
  if (data.deleted !== true) throw new Error('Serwer nie potwierdził trwałego usunięcia.');
  return { files: Number(data.files) || 0 };
}

export async function purgeOrphanFiles({ supabase }) {
  const data = await invokePurge(supabase, { action: 'orphans' }, 'Serwer nie potwierdził usunięcia plików.');
  return { files: Number(data.files) || 0 };
}

export function formatFileSize(bytes) {
  const value = Number(bytes) || 0;
  if (value < 1024 * 1024) return `${Math.max(0, Math.round(value / 1024))} KB`;
  return `${(value / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

export function countLabel(count, one, few, many) {
  const n = Math.abs(Number(count) || 0);
  if (n === 1) return `${n} ${one}`;
  const lastTwo = n % 100;
  const last = n % 10;
  return `${n} ${last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? few : many}`;
}

export function recycleBinJobName(entry) {
  return String(entry?.title || entry?.client || 'Karta bez nazwy').trim();
}

// W bazie są tylko zdjęcia montażu (photo_kind pusty) i tabliczki znamionowe ('nameplate').
export function photoKindLabel(kind) {
  return kind === 'nameplate' ? 'tabliczka znamionowa' : 'zdjęcie';
}

export function recycleBinAddress(job = {}) {
  return [job.street, job.city].map((part) => String(part || '').trim()).filter(Boolean).join(', ')
    || String(job.location || '').trim();
}
