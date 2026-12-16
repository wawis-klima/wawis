import React, { useCallback, useEffect, useMemo, useState } from 'react';
import './job-verification.css';
import { VERIFICATION_REASONS, buildJobVerification, loadJobVerificationSources } from '../../modules/job-verification.js';

// WAWIS 15.17 — „Kontrola montaży” (komputer, administrator). Tylko odczyt: lista zakończonych montaży bez urządzenia,
// albo bez daty montażu (15.18: bez zakładki protokołów — protokół tylko na iPhonie z podpisem klienta). Kliknięcie otwiera montaż w module Montaże, tam uzupełnia się braki.

const REASON_BY_KEY = Object.fromEntries(VERIFICATION_REASONS.map((reason) => [reason.key, reason]));

function formatDate(value) {
  const date = new Date(value || '');
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('pl-PL', { timeZone: 'Europe/Warsaw', day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
}

function firstLine(value) {
  return String(value || '').split('\n')[0].trim();
}

export default function JobVerificationPanel({ supabase, jobs = [], onOpenJob, onBack }) {
  const [sources, setSources] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [openError, setOpenError] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setSources(await loadJobVerificationSources({ supabase }));
    } catch (loadError) {
      setSources(null);
      setError(loadError?.message || 'Nie udało się wczytać danych do kontroli.');
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => { void reload(); }, [reload]);

  const result = useMemo(
    () => (sources ? buildJobVerification({ jobs, ...sources }) : { items: [], counts: {}, total: 0 }),
    [jobs, sources],
  );
  const visible = filter === 'all' ? result.items : result.items.filter((item) => item.reasons.includes(filter));

  function handleOpen(job) {
    setOpenError('');
    const opened = typeof onOpenJob === 'function' ? onOpenJob(job) : false;
    if (opened === false) setOpenError('Nie udało się otworzyć montażu — odśwież listę montaży i spróbuj ponownie.');
  }

  return (
    <section className="card jobVerificationPanel desktopModuleShell" data-testid="job-verification-panel">
      <div className="jobVerificationHead">
        <div>
          <h2>Kontrola montaży</h2>
          <p className="jobVerificationLead">
            Zakończone montaże, którym czegoś brakuje. Kliknij montaż, żeby go otworzyć i uzupełnić — pozycja zniknie z listy
            sama, gdy brak zostanie uzupełniony. Ta lista niczego nie zmienia w danych.
          </p>
        </div>
        <div className="jobVerificationTools">
          <span className="jobVerificationCount" data-testid="job-verification-total">Do sprawdzenia: {loading ? '…' : result.total}</span>
          {typeof onBack === 'function' ? <button type="button" className="btn" onClick={onBack}>‹ Centrum 360</button> : null}
          <button type="button" className="btn" onClick={() => void reload()} disabled={loading}>Odśwież</button>
        </div>
      </div>

      <div className="jobVerificationFilter" role="tablist" aria-label="Rodzaj braku">
        <button type="button" role="tab" aria-selected={filter === 'all'} className={`jobVerificationTab${filter === 'all' ? ' active' : ''}`} onClick={() => setFilter('all')}>
          Wszystkie <strong>{loading ? '…' : result.total}</strong>
        </button>
        {VERIFICATION_REASONS.map((reason) => (
          <button key={reason.key} type="button" role="tab" aria-selected={filter === reason.key} data-testid={`job-verification-tab-${reason.key}`}
            className={`jobVerificationTab${filter === reason.key ? ' active' : ''}`} onClick={() => setFilter(reason.key)} title={reason.hint}>
            {reason.label} <strong>{loading ? '…' : (result.counts[reason.key] || 0)}</strong>
          </button>
        ))}
      </div>

      {filter !== 'all' ? <p className="jobVerificationHint">{REASON_BY_KEY[filter]?.hint}</p> : null}
      {error ? <p className="jobVerificationError" role="alert">{error}</p> : null}
      {openError ? <p className="jobVerificationError" role="alert">{openError}</p> : null}
      {loading ? <p className="jobVerificationEmpty">Wczytuję…</p> : null}
      {!loading && !error && !visible.length ? (
        <p className="jobVerificationEmpty" data-testid="job-verification-empty">Brak montaży do sprawdzenia.</p>
      ) : null}

      {!loading && !error ? (
        <div className="jobVerificationList">
          {visible.map(({ job, reasons }) => (
            <button key={job.id} type="button" className="jobVerificationRow" data-testid="job-verification-row" onClick={() => handleOpen(job)}>
              <span className="jobVerificationInfo">
                <strong>{job.client || job.title || 'Klient'}</strong>
                <span>{[job.city, job.street].filter(Boolean).join(', ') || job.location || '—'}</span>
                <span className="jobVerificationMeta">
                  Montaż {formatDate(job.installation_date)} · zakończony {formatDate(job.completed_at || job.created_at)}
                  {firstLine(job.device_model) ? ` · ${firstLine(job.device_model)}` : ' · bez modelu w montażu'}
                </span>
              </span>
              <span className="jobVerificationReasons">
                {reasons.map((key) => (
                  <span key={key} className={`jobVerificationBadge reason-${key}`}>{REASON_BY_KEY[key]?.label || key}</span>
                ))}
              </span>
              <span className="jobVerificationOpen" aria-hidden="true">Otwórz ›</span>
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}
