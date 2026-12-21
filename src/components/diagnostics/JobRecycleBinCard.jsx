import React, { useCallback, useEffect, useMemo, useState } from 'react';
import CollapsibleCard from '../common/CollapsibleCard.jsx';
import JobRecycleBinPreview from './JobRecycleBinPreview.jsx';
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
import '../../styles/job-recycle-bin-v1542.css';

// WAWIS 15.41 — Diagnostyka na komputerze: Kosz zleceń (tylko administrator; decyzja właściciela 21.12.2026).
// Usunięta karta czeka tu ze zdjęciami i protokołami: „Przywróć” albo „Usuń na zawsze” (razem z plikami).
// Osobno: pliki, do których nie prowadzi żadna karta (np. skasowane zdjęcia sprzed 20.09.2026).
// 15.42: „Podgląd” karty przed decyzją i zaznaczanie wielu kart do usunięcia naraz.

function formatDate(value) {
  const date = new Date(value || '');
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('pl-PL', {
    timeZone: 'Europe/Warsaw', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(date);
}

const MAX_NAMES_IN_CONFIRM = 8;

export default function JobRecycleBinCard({ supabase, onJobsChanged }) {
  const [entries, setEntries] = useState([]);
  const [orphans, setOrphans] = useState({ files: 0, bytes: 0, deletedJobFiles: 0, deletedPhotoFiles: 0 });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState(() => new Set());
  const [previewEntry, setPreviewEntry] = useState(null);

  const reload = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setError('');
    try {
      const [list, summary] = await Promise.all([loadJobRecycleBin({ supabase }), loadOrphanFilesSummary({ supabase })]);
      setEntries(list);
      setOrphans(summary);
      const ids = new Set(list.map((entry) => entry.archive_id));
      setSelected((current) => new Set([...current].filter((id) => ids.has(id))));
    } catch (err) {
      setError(err?.message || 'Nie udało się wczytać kosza.');
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => { void reload(); }, [reload]);

  const selectedEntries = useMemo(() => entries.filter((entry) => selected.has(entry.archive_id)), [entries, selected]);
  const allSelected = entries.length > 0 && selectedEntries.length === entries.length;

  function toggle(archiveId) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(archiveId)) next.delete(archiveId);
      else next.add(archiveId);
      return next;
    });
  }

  function toggleAll() {
    setSelected(allSelected ? new Set() : new Set(entries.map((entry) => entry.archive_id)));
  }

  async function run(id, action, success) {
    setBusyId(id);
    setError('');
    setNotice('');
    try {
      const result = await action();
      setNotice(success(result));
      setPreviewEntry(null);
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

  // 15.42: kilka kart naraz — po kolei, każda osobno przez funkcję serwera (tak samo bezpiecznie jak pojedyncza).
  function purgeSelected() {
    const batch = selectedEntries.slice();
    if (!batch.length) return;
    const sum = (key) => batch.reduce((total, entry) => total + (Number(entry[key]) || 0), 0);
    const names = batch.slice(0, MAX_NAMES_IN_CONFIRM).map((entry) => `• ${recycleBinJobName(entry)}`);
    if (batch.length > MAX_NAMES_IN_CONFIRM) names.push(`• i ${batch.length - MAX_NAMES_IN_CONFIRM} innych`);
    const message = [
      `Usunąć na zawsze ${countLabel(batch.length, 'kartę', 'karty', 'kart')}?`,
      '',
      ...names,
      '',
      `Zostaną skasowane: ${countLabel(sum('photos'), 'zdjęcie', 'zdjęcia', 'zdjęć')}, ${countLabel(sum('protocols'), 'protokół', 'protokoły', 'protokołów')}`
        + ` — razem ${countLabel(sum('files'), 'plik', 'pliki', 'plików')} (${formatFileSize(sum('bytes'))}).`,
      'Tych kart nie będzie można przywrócić w aplikacji. Zaszyfrowana kopia zapasowa (R2) zachowuje pliki.',
    ].join('\n');
    if (!window.confirm(message)) return;
    void run('bulk', async () => {
      let done = 0;
      let files = 0;
      const failed = [];
      for (const entry of batch) {
        setNotice(`Usuwam ${done + failed.length + 1} z ${batch.length}…`);
        try {
          const result = await purgeDeletedJob({ supabase, archiveId: entry.archive_id });
          done += 1;
          files += result.files;
        } catch (err) {
          failed.push(`${recycleBinJobName(entry)}: ${err?.message || 'błąd'}`);
        }
      }
      setSelected(new Set());
      if (failed.length) {
        throw new Error(`Usunięto ${done} z ${batch.length}. Nie udało się: ${failed.join('; ')}`);
      }
      return { done, files };
    }, (result) => `Usunięto na zawsze ${countLabel(result.done, 'kartę', 'karty', 'kart')} (${countLabel(result.files, 'plik', 'pliki', 'plików')}).`);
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
        Usunięta karta montażu czeka tu razem ze zdjęciami i protokołami. Możesz ją obejrzeć, przywrócić albo usunąć na zawsze.
      </p>
      {loading ? <div className="muted">Wczytuję…</div> : null}
      {error ? <div role="alert" data-testid="desktop-job-recycle-bin-error">{error}</div> : null}
      {notice ? <div role="status" className="diagnosticsOk" data-testid="desktop-job-recycle-bin-notice">{notice}</div> : null}
      {!loading && !entries.length ? <div className="muted" data-testid="desktop-job-recycle-bin-empty">Kosz jest pusty.</div> : null}
      {entries.length ? (
        <div className="jobRecycleBinSelectRow">
          <label className="jobRecycleBinCheck">
            <input type="checkbox" checked={allSelected} onChange={toggleAll} disabled={Boolean(busyId)}
              data-testid="desktop-job-recycle-bin-select-all" />
            Zaznacz wszystkie ({entries.length})
          </label>
          <button type="button" className="btn deleteCardBtn" disabled={Boolean(busyId) || !selectedEntries.length}
            onClick={purgeSelected} data-testid="desktop-job-recycle-bin-delete-selected">
            {busyId === 'bulk' ? 'Usuwam…' : `Usuń zaznaczone (${selectedEntries.length})`}
          </button>
        </div>
      ) : null}
      {entries.length ? (
        <div className="diagnosticsSignatureGrid jobRecycleBinGrid">
          {entries.map((entry) => (
            <div className="diagnosticsSignatureItem" key={entry.archive_id} data-testid="desktop-job-recycle-bin-row">
              <label className="jobRecycleBinCheck">
                <input type="checkbox" checked={selected.has(entry.archive_id)} onChange={() => toggle(entry.archive_id)}
                  disabled={Boolean(busyId)} aria-label={`Zaznacz kartę ${recycleBinJobName(entry)}`} />
                <strong>{recycleBinJobName(entry)}</strong>
              </label>
              {entry.client && entry.title ? <span>{entry.client}{entry.city ? `, ${entry.city}` : ''}</span> : null}
              <span>Usunięta {formatDate(entry.deleted_at)}{entry.deleted_by_name ? ` przez ${entry.deleted_by_name}` : ''}</span>
              <span data-testid="desktop-job-recycle-bin-files">
                {countLabel(entry.photos, 'zdjęcie', 'zdjęcia', 'zdjęć')}, {countLabel(entry.protocols, 'protokół', 'protokoły', 'protokołów')}
                {' · '}{countLabel(entry.files, 'plik', 'pliki', 'plików')} ({formatFileSize(entry.bytes)})
              </span>
              {entry.purge_started_at ? <span className="diagnosticsError">Usuwanie przerwane — ponów „Usuń na zawsze”.</span> : null}
              <div className="diagnosticsActions">
                <button type="button" className="btn" disabled={Boolean(busyId)} onClick={() => setPreviewEntry(entry)}>Podgląd</button>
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
      {previewEntry ? (
        <JobRecycleBinPreview supabase={supabase} entry={previewEntry} busy={Boolean(busyId)}
          onClose={() => setPreviewEntry(null)} onRestore={restore} onPurge={purge} />
      ) : null}
    </CollapsibleCard>
  );
}
