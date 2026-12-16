import React, { useEffect, useMemo, useState } from 'react';
import './contractor-review.css';
import {
  CONTRACTOR_REVIEW_KINDS,
  dismissDuplicateGroup,
  deleteUnusedContractor,
  loadDeviceCountsByContractor,
  mergeContractors,
} from '../../modules/contractor-review.js';
import { normalizeDatabaseErrorMessage } from '../../modules/database-errors.js';

// WAWIS 15.19 — „Do poprawienia” (Kontrahenci, komputer, administrator). Prośba właściciela 16.12.2026:
// duplikaty i błędne dane w jednym miejscu. Poprawki robi istniejąca edycja kontrahenta; duplikaty można połączyć
// (urządzenia, montaże i wyceny przechodzą na kartę, która zostaje) albo oznaczyć „To nie duplikat”.
// 15.20: po połączeniu karta „Po połączeniu” z aktualnymi danymi klienta (prośba właściciela 16.12.2026).

const KIND_BY_KEY = Object.fromEntries(CONTRACTOR_REVIEW_KINDS.map((kind) => [kind.key, kind]));

function getLocalStorageSafe() {
  try { return window.localStorage; } catch { return null; }
}

function text(value) {
  return String(value ?? '').trim();
}

function describe(contractor) {
  return [contractor.phone, contractor.email, contractor.nip ? `NIP ${contractor.nip}` : '', [contractor.city, contractor.street].filter(Boolean).join(', ')]
    .map(text).filter(Boolean).join(' • ') || 'Brak danych kontaktowych';
}

function pluralize(count, one, few, many) {
  if (count === 1) return one;
  const mod10 = count % 10;
  const mod100 = count % 100;
  return mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? few : many;
}

export default function ContractorReviewPanel({ supabase, review, contractors = [], jobs = [], loading = false, onEdit, onOpenInList, onChanged, onDismissed, onError, removeContractorRecord }) {
  const [kind, setKind] = useState('duplicate');
  const [deviceCounts, setDeviceCounts] = useState(null);
  const [deviceCountsError, setDeviceCountsError] = useState('');
  const [busyKey, setBusyKey] = useState('');
  // 15.20: wynik ostatniego łączenia — karta, która została, pokazywana z aktualnymi danymi z bazy.
  const [mergeResult, setMergeResult] = useState(null);
  const [countsVersion, setCountsVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (!supabase) return undefined;
    loadDeviceCountsByContractor({ supabase })
      .then((counts) => { if (!cancelled) { setDeviceCounts(counts); setDeviceCountsError(''); } })
      .catch((error) => { if (!cancelled) setDeviceCountsError(error?.message || 'Nie udało się policzyć urządzeń.'); });
    return () => { cancelled = true; };
  }, [supabase, review.total, countsVersion]);

  const jobCounts = useMemo(() => {
    const counts = new Map();
    for (const job of Array.isArray(jobs) ? jobs : []) {
      const id = text(job?.contractor_id);
      if (id) counts.set(id, (counts.get(id) || 0) + 1);
    }
    return counts;
  }, [jobs]);

  function usageLabel(contractor) {
    const jobsCount = jobCounts.get(text(contractor.id)) || 0;
    const devicesCount = deviceCounts ? deviceCounts.get(text(contractor.id)) || 0 : null;
    const parts = [`${jobsCount} ${pluralize(jobsCount, 'montaż', 'montaże', 'montaży')}`];
    parts.push(devicesCount == null ? 'urządzenia: …' : `${devicesCount} ${pluralize(devicesCount, 'urządzenie', 'urządzenia', 'urządzeń')}`);
    return parts.join(' • ');
  }

  async function handleMerge(group, keep) {
    const others = group.members.filter((member) => member.id !== keep.id);
    const names = others.map((member) => `„${member.company_name}”`).join(', ');
    const confirmed = window.confirm(
      `Zostaje karta „${keep.company_name}”.\n\nZ ${names} przejdą na nią urządzenia, montaże i wyceny, adresy zostaną dopisane jako dodatkowe adresy klienta, `
      + 'puste pola (telefon, e-mail, NIP) zostaną uzupełnione, a potem duplikat zostanie usunięty.\n\nPołączyć?',
    );
    if (!confirmed) return;
    setBusyKey(group.key);
    setMergeResult(null);
    let mergedCount = 0;
    const moved = { devices: 0, jobs: 0, quotes: 0 };
    const filled = new Set();
    let addedAddresses = 0;
    try {
      let current = keep;
      for (const remove of others) {
        const result = await mergeContractors({ supabase, keep: current, remove, removeContractor: removeContractorRecord });
        for (const [table, count] of Object.entries(result.moved || {})) moved[table] = (moved[table] || 0) + count;
        for (const field of result.filled || []) filled.add(field);
        addedAddresses += result.addedAddresses || 0;
        // 15.21: kolejny duplikat łączony z kartą już uzupełnioną (adresy, telefon, notatka) z poprzedniego kroku.
        current = result.mergedKeep || current;
        mergedCount += 1;
      }
      setMergeResult({ keepId: keep.id, keepName: keep.company_name, mergedNames: names, moved, filled: [...filled], addedAddresses });
      setCountsVersion((value) => value + 1);
      await onChanged?.(`Połączono z kartą „${keep.company_name}”: ${names}.`);
    } catch (error) {
      const message = normalizeDatabaseErrorMessage(error, 'Nie udało się połączyć kontrahentów.');
      onError?.(`${mergedCount ? `Połączono ${mergedCount} z ${others.length}. ` : ''}${message || 'Nie udało się połączyć kontrahentów.'}`);
      if (mergedCount) {
        setMergeResult({ keepId: keep.id, keepName: keep.company_name, mergedNames: names, moved, filled: [...filled], addedAddresses, partial: true });
        setCountsVersion((value) => value + 1);
        await onChanged?.('');
      }
    } finally {
      setBusyKey('');
    }
  }

  // 15.20 (prośba właściciela): „Usuń” jednej z kart w grupie — tylko pustej.
  async function handleDelete(group, member) {
    const confirmed = window.confirm(`Usunąć kartę „${member.company_name}”? Pozostałe karty z tej grupy zostają bez zmian.`);
    if (!confirmed) return;
    setBusyKey(group.key);
    setMergeResult(null);
    try {
      await deleteUnusedContractor({ supabase, contractor: member, removeContractor: removeContractorRecord });
      setCountsVersion((value) => value + 1);
      await onChanged?.(`Usunięto kartę „${member.company_name}”.`);
    } catch (error) {
      onError?.(normalizeDatabaseErrorMessage(error, 'Nie udało się usunąć karty.'));
    } finally {
      setBusyKey('');
    }
  }

  function isMemberUsed(member) {
    const jobsCount = jobCounts.get(text(member.id)) || 0;
    const devicesCount = deviceCounts ? deviceCounts.get(text(member.id)) || 0 : null;
    return devicesCount == null ? null : jobsCount + devicesCount > 0;
  }

  function handleDismiss(group) {
    const confirmed = window.confirm('Oznaczyć jako „To nie duplikat”? Ta grupa zniknie z listy na tym komputerze.');
    if (!confirmed) return;
    onDismissed?.(dismissDuplicateGroup(getLocalStorageSafe(), group.members));
  }

  const counts = review?.counts || {};
  const activeKind = KIND_BY_KEY[kind];
  const rows = kind === 'duplicate' ? [] : review?.[kind] || [];

  return (
    <section className="card contractorReviewPanel" data-testid="contractor-review-panel">
      <div className="contractorReviewHead">
        <div>
          <h2>Do poprawienia</h2>
          <p className="contractorReviewLead">
            Duplikaty i błędne dane kontrahentów. Pozycja znika z listy sama, gdy zostanie poprawiona.
          </p>
        </div>
        <span className="contractorReviewTotal" data-testid="contractor-review-total">Razem: {loading ? '…' : review.total}</span>
      </div>

      {mergeResult ? (() => {
        const kept = contractors.find((item) => text(item.id) === text(mergeResult.keepId)) || null;
        const filledLabels = { phone: 'telefon', email: 'e-mail', nip: 'NIP', contact_person: 'osoba kontaktowa' };
        const addresses = Array.isArray(kept?.addresses) ? kept.addresses : [];
        const addressLines = addresses.length
          ? addresses.map((address) => [address.label, [address.city, address.street].filter(Boolean).join(', ')].filter(Boolean).join(': '))
          : [[kept?.city, kept?.street].filter(Boolean).join(', ')].filter(Boolean);
        return (
          <div className="contractorReviewMergeResult" data-testid="contractor-review-merge-result" role="status">
            <div className="contractorReviewMergeResultHead">
              <div>
                <span className="contractorReviewMergeResultPill">{mergeResult.partial ? 'Połączono częściowo' : 'Po połączeniu'}</span>
                <h3>{kept?.company_name || mergeResult.keepName}</h3>
                <span className="contractorReviewMeta">Dołączono: {mergeResult.mergedNames}</span>
              </div>
              <button type="button" className="btn ghostBtn" onClick={() => setMergeResult(null)}>Zamknij</button>
            </div>
            {kept ? (
              <dl className="contractorReviewMergeResultGrid">
                <div><dt>Telefon</dt><dd>{kept.phone || '—'}</dd></div>
                <div><dt>E-mail</dt><dd>{kept.email || '—'}</dd></div>
                <div><dt>NIP</dt><dd>{kept.nip || '—'}</dd></div>
                <div><dt>Osoba kontaktowa</dt><dd>{kept.contact_person || '—'}</dd></div>
                <div className="wide"><dt>{addressLines.length > 1 ? 'Adresy' : 'Adres'}</dt><dd>{addressLines.length ? addressLines.map((line) => <span key={line}>{line}</span>) : '—'}</dd></div>
                <div className="wide"><dt>Teraz przy tej karcie</dt><dd>{usageLabel(kept)}</dd></div>
                <div className="wide"><dt>Przeniesiono</dt><dd>
                  {`${mergeResult.moved.devices} ${pluralize(mergeResult.moved.devices, 'urządzenie', 'urządzenia', 'urządzeń')}, `}
                  {`${mergeResult.moved.jobs} ${pluralize(mergeResult.moved.jobs, 'montaż', 'montaże', 'montaży')}, `}
                  {`${mergeResult.moved.quotes} ${pluralize(mergeResult.moved.quotes, 'wycena', 'wyceny', 'wycen')}`}
                  {mergeResult.addedAddresses ? ` • dopisano ${mergeResult.addedAddresses} ${pluralize(mergeResult.addedAddresses, 'adres', 'adresy', 'adresów')}` : ''}
                  {mergeResult.filled.length ? ` • uzupełniono: ${mergeResult.filled.map((field) => filledLabels[field] || field).join(', ')}` : ''}
                </dd></div>
              </dl>
            ) : <p className="contractorReviewEmpty">Wczytuję aktualne dane karty…</p>}
            {kept ? (
              <div className="contractorReviewActions">
                <button type="button" className="btn" onClick={() => onEdit?.(kept)}>Edytuj</button>
                {typeof onOpenInList === 'function' ? <button type="button" className="btn primary" onClick={() => onOpenInList(kept)}>Pokaż kartę klienta</button> : null}
              </div>
            ) : null}
          </div>
        );
      })() : null}

      <div className="contractorReviewTabs" role="tablist" aria-label="Rodzaj poprawki">
        {CONTRACTOR_REVIEW_KINDS.map((item) => (
          <button key={item.key} type="button" role="tab" aria-selected={kind === item.key} data-testid={`contractor-review-tab-${item.key}`}
            className={`contractorReviewTab${kind === item.key ? ' active' : ''}`} onClick={() => setKind(item.key)}>
            {item.label} <strong>{loading ? '…' : counts[item.key] || 0}</strong>
          </button>
        ))}
      </div>
      <p className="contractorReviewHint">{activeKind?.hint}</p>
      {deviceCountsError && kind === 'duplicate' ? <p className="contractorReviewWarn" role="alert">{deviceCountsError}</p> : null}

      {loading ? <p className="contractorReviewEmpty">Wczytuję…</p> : null}

      {!loading && kind === 'duplicate' ? (
        review.duplicates.length ? (
          <div className="contractorReviewList">
            {review.duplicates.map((group) => (
              <div key={group.key} className="contractorReviewGroup" data-testid="contractor-review-group">
                <div className="contractorReviewGroupReason">Wspólne: {group.reasons.join(', ')}</div>
                {group.members.map((member) => (
                  <div key={member.id} className="contractorReviewMember">
                    <div className="contractorReviewInfo">
                      <strong>{member.company_name || 'Bez nazwy'}</strong>
                      <span>{describe(member)}</span>
                      <span className="contractorReviewMeta">{usageLabel(member)}</span>
                    </div>
                    <div className="contractorReviewActions">
                      <button type="button" className="btn" onClick={() => onEdit?.(member)} disabled={Boolean(busyKey)}>Edytuj</button>
                      <button type="button" className="btn primary" onClick={() => void handleMerge(group, member)} disabled={Boolean(busyKey) || deviceCounts == null}
                        title="Ta karta zostaje, pozostałe zostaną do niej dołączone">
                        {busyKey === group.key ? 'Łączę…' : 'Zostaw tę, połącz resztę'}
                      </button>
                      <button type="button" className="btn dangerGhostBtn" data-testid="contractor-review-delete"
                        onClick={() => void handleDelete(group, member)}
                        disabled={Boolean(busyKey) || isMemberUsed(member) !== false}
                        title={isMemberUsed(member) ? 'Karta ma montaże albo urządzenia — użyj „Zostaw tę, połącz resztę” na karcie, która ma zostać.' : 'Usuń tę pustą kartę'}>
                        Usuń
                      </button>
                    </div>
                  </div>
                ))}
                <div className="contractorReviewGroupFooter">
                  <button type="button" className="btn ghostBtn" onClick={() => handleDismiss(group)} disabled={Boolean(busyKey)}>To nie duplikat</button>
                </div>
              </div>
            ))}
          </div>
        ) : <p className="contractorReviewEmpty" data-testid="contractor-review-empty">Brak duplikatów.</p>
      ) : null}

      {!loading && kind !== 'duplicate' ? (
        rows.length ? (
          <div className="contractorReviewList">
            {rows.map(({ contractor, detail }) => (
              <div key={contractor.id} className="contractorReviewMember single" data-testid="contractor-review-row">
                <div className="contractorReviewInfo">
                  <strong>{contractor.company_name || 'Bez nazwy'}</strong>
                  <span className="contractorReviewDetail">
                    {kind === 'missing_phone' ? `Numer w montażu: ${detail}` : kind === 'name_is_address' ? `Ulica: ${detail}` : detail}
                  </span>
                  <span className="contractorReviewMeta">{describe(contractor)}</span>
                </div>
                <div className="contractorReviewActions">
                  <button type="button" className="btn primary" onClick={() => onEdit?.(contractor)}>Edytuj</button>
                </div>
              </div>
            ))}
          </div>
        ) : <p className="contractorReviewEmpty" data-testid="contractor-review-empty">Nic do poprawienia.</p>
      ) : null}
    </section>
  );
}
