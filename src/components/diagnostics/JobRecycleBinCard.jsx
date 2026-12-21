import React, { useCallback, useEffect, useState } from 'react';
import CollapsibleCard from '../common/CollapsibleCard.jsx';
import {
  countLabel,
  formatFileSize,
  loadJobRecycleBin,
  loadOrphanFilesSummary,
  purgeDeletedJob,
  purgeOrphanFiles,
  recycleBinJobName,
  restoreDeletedJob,
} from '../../modules/job-recycle-bin.js';

// WAWIS 15.41 — Diagnostyka na komputerze: Kosz zleceń (tylko administrator; decyzja właściciela 21.12.2026).
// Usunięta karta czeka tu ze zdjęciami i protokołami: „Przywróć” albo „Usuń na zawsze” (razem z plikami).
// Osobno: pliki, do których nie prowadzi żadna karta (np. skasowane zdjęcia sprzed 20.09.2026).

function formatDate(value) {
  const date = new Date(value || '');
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('pl-PL', {
    timeZone: 'Europe/Warsaw', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(date);
}

export default function JobRecycleBinCard({ supabase, onJobsChanged }) {
  const [entries, setEntries] = useState([]);
  const [orphans, setOrphans] = useState({ files: 0, bytes: 0, deletedJobFiles: 0, deletedPhotoFiles: 0 });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const reload = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setError('');
    try {
      const [list, summary] = await Promise.all([loadJobRecycleBin({ supabase }), loadOrphanFilesSummary({ supabase })]);
      setEntries(list);
      setOrphans(summary);
    } catch (err) {
      setError(err?.message || 'Nie udało się wczytać kosza.');
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => { void reload(); }, [reload]);

  async function run(id, action, success) {
    setBusyId(id);
    setError('');
    setNotice('');
    try {
      const result = await action();
      setNotice(success(result));
      await reload();
      if (typeof onJobsChanged === 'function') await onJobsChanged();
    } catch (err) {
      setError(err?.message || 'Operacja nie powiodła się.');
      await reload();
    } finally {
      setBusyId('');
    }
  }

  function restore(entry) {
    const name = recycleBinJobName(entry);
    if (entry.purge_started_at) {
      setError(`Trwa trwałe usuwanie karty „${name}” — przywrócenie jest zablokowane. Ponów „Usuń na zawsze”.`);
      return;
    }
    if (!window.confirm(`Przywrócić kartę „${name}”?\n\nWróci na listę zleceń razem ze zdjęciami i protokołami.`)) return;
    void run(entry.archive_id, () => restoreDeletedJob({ supabase, archiveId: entry.archive_id }), () => `Przywrócono kartę „${name}”.`);
  }

  function purge(entry) {
    const name = recycleBinJobName(entry);
    const message = [
      `Usunąć na zawsze kartę „${name}”${entry.client && entry.title ? ` (${entry.client})` : ''}?`,
      '',
      `Zostaną skasowane: ${countLabel(entry.photos, 'zdjęcie', 'zdjęcia', 'zdjęć')}, ${countLabel(entry.protocols, 'protokół', 'protokoły', 'protokołów')}`
        + ` — razem ${countLabel(entry.files, 'plik', 'pliki', 'plików')} (${formatFileSize(entry.bytes)}).`,
      'Karty nie będzie można przywrócić w aplikacji. Zaszyfrowana kopia zapasowa (R2) zachowuje pliki.',
    ].join('\n');
    if (!window.confirm(message)) return;
    void run(entry.archive_id, () => purgeDeletedJob({ supabase, archiveId: entry.archive_id }),
      (result) => `Usunięto na zawsze kartę „${name}” (${countLabel(result.files, 'plik', 'pliki', 'plików')}).`);
  }

  function purgeOrphans() {
    const message = [
      `Usunąć ${countLabel(orphans.files, 'plik', 'pliki', 'plików')} bez żadnej karty (${formatFileSize(orphans.bytes)})?`,
      '',
      `• pliki kart usuniętych przed powstaniem kosza: ${orphans.deletedJobFiles}`,
      `• skasowane zdjęcia, których pliki zostały na serwerze: ${orphans.deletedPhotoFiles}`,
      '',
      'Żadna karta ani kosz nie korzysta z tych plików. Zaszyfrowana kopia zapasowa (R2) je zachowuje.',
    ].join('\n');
    if (!window.confirm(message)) return;
    void run('orphans', () => purgeOrphanFiles({ supabase }),
      (result) => `Usunięto ${countLabel(result.files, 'plik', 'pliki', 'plików')} bez karty.`);
  }

  const status = loading || error ? '' : `W koszu: ${entries.length}${orphans.files ? ` · pliki bez karty: ${orphans.files}` : ''}`;
  return (
    <CollapsibleCard testId="desktop-job-recycle-bin-card" title="Kosz zleceń" status={status}
      statusTestId="desktop-job-recycle-bin-status">
      <p className="muted">
        Usunięta karta montażu czeka tu razem ze zdjęciami i protokołami. Możesz ją przywrócić albo usunąć na zawsze.
      </p>
      {loading ? <div className="muted">Wczytuję…</div> : null}
      {error ? <div role="alert" data-testid="desktop-job-recycle-bin-error">{error}</div> : null}
      {notice ? <div role="status" className="diagnosticsOk" data-testid="desktop-job-recycle-bin-notice">{notice}</div> : null}
      {!loading && !entries.length ? <div className="muted" data-testid="desktop-job-recycle-bin-empty">Kosz jest pusty.</div> : null}
      {entries.length ? (
        <div className="diagnosticsSignatureGrid">
          {entries.map((entry) => (
            <div className="diagnosticsSignatureItem" key={entry.archive_id} data-testid="desktop-job-recycle-bin-row">
              <strong>{recycleBinJobName(entry)}</strong>
              {entry.client && entry.title ? <span>{entry.client}{entry.city ? `, ${entry.city}` : ''}</span> : null}
              <span>Usunięta {formatDate(entry.deleted_at)}{entry.deleted_by_name ? ` przez ${entry.deleted_by_name}` : ''}</span>
              <span data-testid="desktop-job-recycle-bin-files">
                {countLabel(entry.photos, 'zdjęcie', 'zdjęcia', 'zdjęć')}, {countLabel(entry.protocols, 'protokół', 'protokoły', 'protokołów')}
                {' · '}{countLabel(entry.files, 'plik', 'pliki', 'plików')} ({formatFileSize(entry.bytes)})
              </span>
              {entry.purge_started_at ? <span className="diagnosticsError">Usuwanie przerwane — ponów „Usuń na zawsze”.</span> : null}
              <div className="diagnosticsActions">
                <button type="button" className="btn" disabled={Boolean(busyId) || Boolean(entry.purge_started_at)}
                  onClick={() => restore(entry)}>Przywróć</button>
                <button type="button" className="btn deleteCardBtn" disabled={Boolean(busyId)}
                  onClick={() => purge(entry)}>{busyId === entry.archive_id ? 'Usuwam…' : 'Usuń na zawsze'}</button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
      <div className="diagnosticsActions">
        {orphans.files ? (
          <button type="button" className="btn deleteCardBtn" disabled={Boolean(busyId)} onClick={purgeOrphans}
            data-testid="desktop-job-recycle-bin-orphans">
            {busyId === 'orphans' ? 'Usuwam…' : `Usuń pliki bez karty (${orphans.files}, ${formatFileSize(orphans.bytes)})`}
          </button>
        ) : null}
        <button type="button" className="btn" disabled={Boolean(busyId)} onClick={() => void reload()}>Odśwież kosz</button>
      </div>
    </CollapsibleCard>
  );
}
