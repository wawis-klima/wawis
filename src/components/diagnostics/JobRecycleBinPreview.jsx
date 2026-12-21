import React, { useEffect, useState } from 'react';
import AppModal from '../modals/AppModal.jsx';
import {
  loadRecycleBinEntry,
  loadRecycleBinPreviewUrls,
  photoKindLabel,
  recycleBinAddress,
  recycleBinJobName,
} from '../../modules/job-recycle-bin.js';

// WAWIS 15.42 — podgląd karty z kosza (prośba właściciela 21.12.2026), zanim ją przywrócisz albo usuniesz.
// Dane z kopii karty (baza, tylko odczyt); zdjęcia i protokoły przez linki z serwera ważne 10 minut.

function formatDate(value, withTime = false) {
  const date = new Date(value || '');
  if (!value || Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('pl-PL', {
    timeZone: 'Europe/Warsaw', day: '2-digit', month: '2-digit', year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(date);
}

function Row({ label, value }) {
  if (value == null || String(value).trim() === '') return null;
  return (<><dt>{label}</dt><dd>{value}</dd></>);
}

export default function JobRecycleBinPreview({ supabase, entry, busy = false, onClose, onRestore, onPurge }) {
  const [details, setDetails] = useState(null);
  const [urls, setUrls] = useState({});
  const [error, setError] = useState('');
  const [filesError, setFilesError] = useState('');
  const archiveId = entry?.archive_id || '';

  useEffect(() => {
    if (!supabase || !archiveId) return undefined;
    let active = true;
    setDetails(null);
    setUrls({});
    setError('');
    setFilesError('');
    loadRecycleBinEntry({ supabase, archiveId })
      .then((data) => { if (active) setDetails(data); })
      .catch((err) => { if (active) setError(err?.message || 'Nie udało się wczytać karty z kosza.'); });
    loadRecycleBinPreviewUrls({ supabase, archiveId })
      .then((data) => { if (active) setUrls(data); })
      .catch((err) => { if (active) setFilesError(err?.message || 'Nie udało się wczytać zdjęć.'); });
    return () => { active = false; };
  }, [supabase, archiveId]);

  const job = details?.job || {};
  const photos = Array.isArray(details?.photos) ? details.photos : [];
  const protocols = Array.isArray(details?.protocols) ? details.protocols : [];
  const devices = Array.isArray(details?.devices) ? details.devices : [];
  const comments = Array.isArray(details?.comments) ? details.comments : [];
  const technicians = Array.isArray(details?.technicians) ? details.technicians : [];

  return (
    <AppModal open={Boolean(entry)} onClose={busy ? undefined : onClose} closeOnOverlay={!busy} closeOnEscape={!busy}
      contentClassName="card jobRecycleBinPreview">
      <div className="jobRecycleBinPreviewHead" data-testid="job-recycle-bin-preview">
        <div>
          <h2>{recycleBinJobName(entry)}</h2>
          <div className="muted">Karta w koszu — podgląd z kopii zapisanej przy usunięciu.</div>
        </div>
        <button type="button" className="btn" onClick={onClose} disabled={busy}>Zamknij</button>
      </div>
      {error ? <div role="alert">{error}</div> : null}
      {!details && !error ? <div className="muted">Wczytuję kartę…</div> : null}
      {details ? (
        <>
          <dl data-testid="job-recycle-bin-preview-details">
            <Row label="Klient" value={job.client} />
            <Row label="Adres" value={recycleBinAddress(job)} />
            <Row label="Telefon" value={job.phone} />
            <Row label="E-mail" value={job.email} />
            <Row label="Status" value={job.status} />
            <Row label="Data montażu" value={formatDate(job.installation_date)} />
            <Row label="Utworzona" value={[formatDate(job.created_at, true), details.created_by_name].filter(Boolean).join(' · ')} />
            <Row label="Zakończona" value={formatDate(job.completed_at, true)} />
            <Row label="Monterzy" value={technicians.join(', ')} />
            <Row label="Następny przegląd" value={formatDate(job.service_due_date)} />
            <Row label="Usunięta" value={[formatDate(details.deleted_at, true), details.deleted_by_name].filter(Boolean).join(' · ')} />
            <Row label="Notatka" value={job.admin_note} />
            <Row label="Wysłane SMS" value={details.sms_count ? String(details.sms_count) : ''} />
          </dl>

          <section>
            <h3>Urządzenia ({devices.length || (job.device_model ? 1 : 0)})</h3>
            {devices.length ? (
              <ul>{devices.map((device, index) => (
                <li key={`${device.serial_number || ''}-${index}`}>
                  {device.model || 'Urządzenie'}{device.serial_number ? ` · nr ${device.serial_number}` : ''}
                </li>
              ))}</ul>
            ) : <div className="muted">{job.device_model ? `${job.device_model}${job.device_serial_number ? ` · nr ${job.device_serial_number}` : ''}` : 'Brak urządzeń.'}</div>}
          </section>

          <section data-testid="job-recycle-bin-preview-photos">
            <h3>Zdjęcia ({photos.length})</h3>
            {filesError ? <div role="alert">{filesError}</div> : null}
            {photos.length ? (
              <div className="jobRecycleBinPhotos">
                {photos.map((photo, index) => {
                  const url = urls[`job-photos/${photo.storage_path}`];
                  return (
                    <figure key={photo.id || index}>
                      {url ? (
                        <a href={url} target="_blank" rel="noreferrer">
                          <img src={url} alt={`${photoKindLabel(photo.photo_kind)} ${index + 1}`} loading="lazy" />
                        </a>
                      ) : <div className="muted">{filesError ? '' : 'Wczytuję…'}</div>}
                      <figcaption className="muted">{photoKindLabel(photo.photo_kind)} · {formatDate(photo.created_at)}</figcaption>
                    </figure>
                  );
                })}
              </div>
            ) : <div className="muted">Brak zdjęć.</div>}
          </section>

          <section>
            <h3>Protokoły ({protocols.length})</h3>
            {protocols.length ? (
              <ul>{protocols.map((protocol, index) => {
                const url = urls[`job-protocols/${protocol.storage_path}`];
                return (
                  <li key={protocol.id || index}>
                    {formatDate(protocol.created_at, true)}{protocol.signed_at ? ' · podpisany' : ' · bez podpisu'}
                    {url ? <> · <a href={url} target="_blank" rel="noreferrer">Otwórz PDF</a></> : null}
                  </li>
                );
              })}</ul>
            ) : <div className="muted">Brak protokołów.</div>}
          </section>

          {comments.length ? (
            <section>
              <h3>Komentarze ({comments.length})</h3>
              <ul>{comments.map((comment, index) => (
                <li key={`${comment.created_at || ''}-${index}`}>
                  {comment.text}{comment.author ? ` — ${comment.author}` : ''}{comment.created_at ? `, ${formatDate(comment.created_at, true)}` : ''}
                </li>
              ))}</ul>
            </section>
          ) : null}
        </>
      ) : null}
      <div className="diagnosticsActions">
        <button type="button" className="btn" disabled={busy || Boolean(entry?.purge_started_at)} onClick={() => onRestore(entry)}>Przywróć</button>
        <button type="button" className="btn deleteCardBtn" disabled={busy} onClick={() => onPurge(entry)}>Usuń na zawsze</button>
      </div>
    </AppModal>
  );
}
