// WAWIS 15.62 — „Godziny”: czas pracy z rejestratora przy wejściu. Tylko administrator (telefon i komputer);
// pracownicy nie widzą tego ekranu, a baza odmawia im odczytu (sprawdza uprawnienia przy każdym wywołaniu).
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AppModal from '../../mobile791/components/modals/AppModal.jsx';
import CreateAccountModal from '../auth/CreateAccountModal.jsx';
import {
  WORK_START, ABSENCE_KINDS, COUNT_NOTE, NORM_NOTE, absenceLabel, absenceTotals, archiveWorkTimePerson, assignWorkTimeCard, balanceParts, balanceText, buildEntryTimes, buildLeave, buildMonth, buildToday, cancelWorkTimeAbsence, cancelWorkTimeEntry,
  countWorkdays, dayName, daysText, entryMinutes, formatDayLabel, formatHours, formatMinutes, holidayName, holidaysText, linkWorkTimePerson, listPeople, loadWorkTime, loadWorkTimeLeave, loadWorkTimePhotos, monthLabel, monthOf, monthRange, revokeWorkTimeCard, revokeWorkTimeDevice, saveWorkTimeAbsence, saveWorkTimeEntry, saveWorkTimeLeave, saveWorkTimePerson, setWorkTimePhotos, signedMinutes, shiftDate, shiftMonth, showDate, showTime, warsawParts,
} from '../../modules/work-time.js';
import { printCards, printMonth } from '../../modules/work-time-print.js';
import { startTimeClock } from '../../time-clock/start-time-clock.js';
import { PIN_LENGTH, newPin, pinFromTail, pinToCard, similarPins } from '../../time-clock/time-clock-pin.js';
import './work-time.css';

const TABS = [['today', 'Dziś'], ['month', 'Miesiąc'], ['leave', 'Urlopy'], ['cards', 'Breloki i iPad']];
const REFRESH_MS = 60_000;
const range = (entry) => `${showTime(entry.from)}–${entry.to ? showTime(entry.to) : entry.open ? 'w pracy' : 'brak wyjścia'}${entry.nextDay ? ' (nast. dnia)' : ''}`;
const stamp = (value) => { const parts = warsawParts(value); return parts ? `${showDate(parts.date).slice(0, 5)} o ${showTime(parts.time)}` : ''; };
const clockOf = (value) => (value ? showTime(warsawParts(value)?.time) : 'brak');

function changeText(change) {
  const side = (entry) => (entry ? `${showDate(entry.work_date).slice(0, 5)} ${clockOf(entry.started_at)}–${clockOf(entry.ended_at)}` : '');
  if (change.action === 'add') return `dodano ${side(change.after)}`;
  return `było ${side(change.before)}, jest ${side(change.after)}`;
}

// 15.75: zdjęcia zrobione przez iPada przy tym odbiciu. Podpis to godzina odbicia, także gdy godziny później poprawiono.
function EntryPhotos({ supabase, photos }) {
  const [loaded, setLoaded] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    loadWorkTimePhotos({ supabase, photos }).then((items) => { if (active) setLoaded(items); }, (failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [supabase, photos]);
  return (
    <div className="wtPhotos" data-testid="work-time-photos">
      {error ? <p className="wtMuted">{error}</p> : (loaded || photos).map((photo) => {
        const label = `${photo.kind === 'end' ? 'Koniec' : 'Start'} ${clockOf(photo.at)}`;
        return (
          <figure key={photo.path}>
            {photo.url ? <img src={photo.url} alt={`Zdjęcie przy odbiciu: ${label}`} onError={() => setLoaded((items) => items.map((item) => (item.path === photo.path ? { ...item, url: '' } : item)))} /> : <span className="wtPhotoEmpty">{loaded ? 'Brak zdjęcia' : 'Ładowanie…'}</span>}
            <figcaption>{label}</figcaption>
          </figure>
        );
      })}
    </div>
  );
}

// 15.84: małe zdjęcia od razu w „Dziś” — zdjęcie chroni przed odbijaniem za kolegę tylko wtedy, gdy ktoś na nie spojrzy.
function usePhotoUrls(supabase, photos) {
  const [urls, setUrls] = useState({});
  const key = photos.map((photo) => photo.path).join('|');
  useEffect(() => {
    if (!key) return undefined;
    let active = true;
    // Bez miniatury (brak internetu) zostaje dotychczasowa droga: zdjęcie we wpisie, tam widać też błąd.
    loadWorkTimePhotos({ supabase, photos: key.split('|').map((path) => ({ path })) })
      .then((items) => { if (active) setUrls(Object.fromEntries(items.map((item) => [item.path, item.url]))); }, () => {});
    return () => { active = false; };
  }, [supabase, key]);
  return urls;
}

// 15.78: usuwanie to osobne pytanie, bez pól i bez „Zapisz” obok — właściciel zapisał pustą poprawkę, myśląc, że usuwa wpis.
function RemoveQuestion({ title, who, detail, note, error, busy, onBack, onRemove, children }) {
  return (
    <>
      <h3 className="wtModalTitle">{title}</h3>
      <p><strong>{who}</strong>, {detail}</p>
      <p className="wtMuted">{note}</p>
      {children}
      {error ? <p className="wtError" role="alert">{error}</p> : null}
      <div className="wtModalActions">
        <button type="button" className="btn" disabled={busy} onClick={onBack}>Nie</button>
        <button type="button" className="btn danger" disabled={busy} onClick={onRemove}>{busy ? 'Usuwanie…' : 'Tak, usuń'}</button>
      </div>
    </>
  );
}

function EntryModal({ supabase, target, people, onClose, onSaved }) {
  const { entry, person } = target;
  const [form, setForm] = useState(() => ({
    profileId: person?.id || '', date: entry?.work_date || target.date || '', from: entry?.from || '07:00', to: entry ? entry.to : '15:00', reason: '',
  }));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [removing, setRemoving] = useState(false);
  const times = buildEntryTimes(form);
  // Nieruszona godzina zostaje taka, jak z breloka (z sekundami i zasadą liczenia przyjścia) — poprawka zapisuje tylko to, co zmieniono.
  const sameStart = Boolean(entry) && form.date === entry.work_date && form.from === entry.from;
  const sameEnd = sameStart && Boolean(entry.ended_at) && form.to === entry.to;
  const unchanged = sameStart && (form.to || '') === (entry.to || '');
  const planned = times.error ? null : {
    started_at: sameStart ? entry.started_at : times.startedAt, start_source: sameStart ? entry.start_source : 'admin',
    ended_at: sameEnd ? entry.ended_at : times.endedAt, end_source: sameEnd ? entry.end_source : 'admin',
  };
  const set = (key) => (event) => { setError(''); setForm((current) => ({ ...current, [key]: event.target.value })); };
  // 15.80: poprawka jednym dotknięciem. Zapomniane rano: to jedyne odbicie było wyjściem, więc wpis od 7:00 do tej godziny.
  const hint = entry ? entryHint(entry) : '';
  const fix = entry?.noMorning ? { from: WORK_START, to: entry.to || entry.from, reason: 'Brak odbicia rano' } : { from: entry?.from, to: entry?.againTime, reason: 'Pomyłkowe odbicie w ciągu dnia' };

  async function run(kind, action) {
    if (busy) return;
    if (kind === 'save') {
      if (!entry && !form.profileId) { setError('Wybierz pracownika.'); return; }
      if (unchanged) { setError(entry.ended_at ? 'Nic nie zmieniono. Żeby usunąć ten wpis, naciśnij „Usuń ten wpis”.' : 'Wpisz godzinę wyjścia albo usuń ten wpis.'); return; }
      if (form.reason.trim().length < 3) { setError('Wpisz powód poprawki.'); return; }
      if (times.error) { setError(times.error); return; }
    }
    setBusy(kind); setError('');
    try { await action(); await onSaved(); } catch (failure) { setError(failure.message); setBusy(''); }
  }
  const save = () => run('save', () => saveWorkTimeEntry({
    supabase, entryId: entry?.id || null, profileId: entry ? null : form.profileId, reason: form.reason.trim(),
    startedAt: planned.started_at, endedAt: planned.ended_at,
  }));
  const remove = () => {
    const reason = form.reason.trim(); // baza wymaga co najmniej 3 znaków, a powód usunięcia nie jest obowiązkowy
    return run('remove', () => cancelWorkTimeEntry({ supabase, entryId: entry.id, reason: reason.length >= 3 ? reason : reason ? `Usunięty: ${reason}` : 'Usunięty bez podania powodu' }));
  };

  if (removing) {
    return (
      <AppModal open onClose={busy ? undefined : onClose} contentClassName="card modal wtModal" closeOnOverlay={false}>
        <div data-testid="work-time-entry-modal">
          <RemoveQuestion title="Usunąć ten wpis?" who={person.name} detail={`${showDate(entry.work_date)}, ${range(entry)}`} note="Godziny znikną z listy i nie będą liczone."
            error={error} busy={Boolean(busy)} onBack={() => { setError(''); setRemoving(false); }} onRemove={remove}>
            <label className="wtField">Powód (niewymagany)<input className="input" type="text" maxLength={280} value={form.reason} onChange={set('reason')} /></label>
          </RemoveQuestion>
        </div>
      </AppModal>
    );
  }
  return (
    <AppModal open onClose={busy ? undefined : onClose} contentClassName="card modal wtModal" closeOnOverlay={false}>
      <div data-testid="work-time-entry-modal">
        <h3 className="wtModalTitle">{entry ? `Popraw godziny: ${person.name}` : 'Dodaj godziny'}</h3>
        {entry && pinText(entry) ? <p className="wtMuted">{pinText(entry)}</p> : null}
        {entry?.photos?.length ? <EntryPhotos supabase={supabase} photos={entry.photos} /> : null}
        {hint ? (
          <div className="wtMissing" data-testid="work-time-entry-hint">
            <span>{hint}</span>
            <button type="button" className="btn" disabled={Boolean(busy)} onClick={() => { setError(''); setForm((current) => ({ ...current, ...fix, reason: current.reason.trim() ? current.reason : fix.reason })); }}>{`Ustaw ${showTime(fix.from)}–${showTime(fix.to)}`}</button>
          </div>
        ) : null}
        {entry ? null : (
          <label className="wtField">Pracownik
            <select className="input" value={form.profileId} onChange={set('profileId')}>
              <option value="">Wybierz…</option>
              {people.filter((item) => !item.removed).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
        )}
        <label className="wtField">Dzień<input className="input" type="date" value={form.date} onChange={set('date')} /></label>
        <div className="wtFieldRow">
          <label className="wtField">Od<input className="input" type="time" value={form.from} onChange={set('from')} /></label>
          <label className="wtField">Do<input className="input" type="time" value={form.to} onChange={set('to')} /></label>
        </div>
        <p className="wtMuted" data-testid="work-time-entry-total">{times.error ? '' : times.endedAt ? `Razem ${formatMinutes(entryMinutes(planned))}${times.nextDay ? ', koniec następnego dnia' : ''}` : 'Bez godziny wyjścia'}</p>
        <label className="wtField">Powód poprawki<input className="input" type="text" maxLength={300} value={form.reason} placeholder="Np. zapomniał się odbić" onChange={set('reason')} /></label>
        {entry?.changes?.length ? (
          <div className="wtHistory">
            <strong>Wcześniejsze poprawki</strong>
            {entry.changes.map((change) => <p key={`${change.at}-${change.action}`}>{stamp(change.at)}, {change.by}: {changeText(change)}. Powód: {change.reason}</p>)}
          </div>
        ) : null}
        {error ? <p className="wtError" role="alert">{error}</p> : null}
        <div className="wtModalActions">
          <button type="button" className="btn" disabled={Boolean(busy)} onClick={onClose}>Anuluj</button>
          <button type="button" className="btn primary" disabled={Boolean(busy)} onClick={save}>{busy === 'save' ? 'Zapisywanie…' : 'Zapisz'}</button>
        </div>
        {entry ? <button type="button" className="btn wtDelete" disabled={Boolean(busy)} onClick={() => { setError(''); setRemoving(true); }}>Usuń ten wpis</button> : null}
      </div>
    </AppModal>
  );
}

// 15.69: urlop, L4 i inne wolne — cały dzień, od–do. Poprawka zostawia w bazie ślad poprzedniego wpisu.
function AbsenceModal({ supabase, target, people, onClose, onSaved, onHours }) {
  const { absence, person } = target;
  const [form, setForm] = useState(() => ({
    profileId: person?.id || '', kind: absence?.kind || 'vacation', from: absence?.date_from || target.date || '', to: absence?.date_to || target.date || '', note: absence?.note || '',
  }));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [removing, setRemoving] = useState(false);
  const set = (key) => (event) => {
    const { value } = event.target;
    setError('');
    // Przesunięcie pierwszego dnia za ostatni przesuwa też ostatni, żeby nie trzeba było poprawiać obu.
    setForm((current) => ({ ...current, [key]: value, ...(key === 'from' && value && (!current.to || current.to < value) ? { to: value } : {}) }));
  };
  const valid = form.from && form.to && form.from <= form.to && form.to <= shiftDate(form.from, 366);
  const unchanged = Boolean(absence) && form.kind === absence.kind && form.from === absence.date_from && form.to === absence.date_to && form.note.trim() === (absence.note || '').trim();

  async function run(kind, action) {
    if (busy) return;
    if (kind === 'save') {
      if (!absence && !form.profileId) { setError('Wybierz pracownika.'); return; }
      if (unchanged) { setError('Nic nie zmieniono. Żeby usunąć to wolne, naciśnij „Usuń to wolne”.'); return; }
      if (!form.from || !form.to) { setError('Podaj pierwszy i ostatni dzień.'); return; }
      if (form.to < form.from) { setError('Ostatni dzień nie może być przed pierwszym.'); return; }
      if (form.kind === 'other' && form.note.trim().length < 3) { setError('Wpisz, co to za nieobecność.'); return; }
    }
    setBusy(kind); setError('');
    try { await action(); await onSaved(); } catch (failure) { setError(failure.message); setBusy(''); }
  }
  const save = () => run('save', () => saveWorkTimeAbsence({ supabase, absenceId: absence?.id || null, profileId: absence ? null : form.profileId, kind: form.kind, from: form.from, to: form.to, note: form.note.trim() }));

  if (removing) {
    const dates = absence.date_to > absence.date_from ? `${showDate(absence.date_from)}–${showDate(absence.date_to)}` : showDate(absence.date_from);
    return (
      <AppModal open onClose={busy ? undefined : onClose} contentClassName="card modal wtModal" closeOnOverlay={false}>
        <div data-testid="work-time-absence-modal">
          <RemoveQuestion title="Usunąć to wolne?" who={person.name} detail={`${absenceLabel(absence)}, ${dates}`} note="Te dni wrócą do normy."
            error={error} busy={Boolean(busy)} onBack={() => { setError(''); setRemoving(false); }} onRemove={() => run('remove', () => cancelWorkTimeAbsence({ supabase, absenceId: absence.id }))} />
        </div>
      </AppModal>
    );
  }
  return (
    <AppModal open onClose={busy ? undefined : onClose} contentClassName="card modal wtModal" closeOnOverlay={false}>
      <div data-testid="work-time-absence-modal">
        <h3 className="wtModalTitle">{absence ? `Popraw wolne: ${person.name}` : 'Dodaj wolne'}</h3>
        {absence ? null : (
          <label className="wtField">Pracownik
            <select className="input" value={form.profileId} onChange={set('profileId')}>
              <option value="">Wybierz…</option>
              {people.filter((item) => !item.removed).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
        )}
        <label className="wtField">Rodzaj
          <select className="input" value={form.kind} onChange={set('kind')}>{ABSENCE_KINDS.map(([kind, label]) => <option key={kind} value={kind}>{label}</option>)}</select>
        </label>
        <div className="wtFieldRow">
          <label className="wtField">Pierwszy dzień<input className="input" type="date" value={form.from} onChange={set('from')} /></label>
          <label className="wtField">Ostatni dzień<input className="input" type="date" value={form.to} min={form.from || undefined} onChange={set('to')} /></label>
        </div>
        <p className="wtMuted" data-testid="work-time-absence-days">{valid ? `Dni robocze: ${countWorkdays(form.from, form.to)}` : ''}</p>
        <label className="wtField">{form.kind === 'other' ? 'Co to za nieobecność' : 'Uwagi (niewymagane)'}<input className="input" type="text" maxLength={300} value={form.note} onChange={set('note')} /></label>
        {error ? <p className="wtError" role="alert">{error}</p> : null}
        <div className="wtModalActions">
          <button type="button" className="btn" disabled={Boolean(busy)} onClick={onClose}>Anuluj</button>
          <button type="button" className="btn primary" disabled={Boolean(busy)} onClick={save}>{busy === 'save' ? 'Zapisywanie…' : 'Zapisz'}</button>
        </div>
        {target.blank ? <button type="button" className="wtLink" onClick={() => onHours(person, target.date)}>Był w pracy? Wpisz godziny</button> : null}
        {absence ? <button type="button" className="btn wtDelete" disabled={Boolean(busy)} onClick={() => { setError(''); setRemoving(true); }}>Usuń to wolne</button> : null}
      </div>
    </AppModal>
  );
}

// 15.67: iPad milczy ponad 15 minut (rozładowany, bez Wi-Fi albo zamknięty) — bez tego nikt by tego nie zauważył.
function SilentDevice({ device, date }) {
  if (!device) return null;
  const seen = device.lastSeenAt ? warsawParts(device.lastSeenAt) : null;
  const since = seen ? `nie łączy się od ${seen.date === date ? '' : `${showDate(seen.date).slice(0, 5)}, `}${showTime(seen.time)}` : 'jeszcze się nie połączył';
  return (
    <div className="wtMissing" role="status" data-testid="work-time-device-silent">
      <span><strong>{device.name} {since}.</strong> Lista może być niepełna. Sprawdź ładowarkę i Wi-Fi. Odbicia zapisane na iPadzie wyślą się same.</span>
    </div>
  );
}

// 15.80: iPad działa, ale nikt się jeszcze nie odbił. Najczęściej wypięta ładowarka: czytnik piszczy, a iPad go nie słyszy.
function NobodyYet({ show }) {
  if (!show) return null;
  return (
    <div className="wtMissing" role="status" data-testid="work-time-nobody">
      <span><strong>Dziś jeszcze nikt się nie odbił.</strong> Sprawdź ładowarkę iPada i czytnik. Bez ładowarki czytnik piszczy, ale odbicia się nie zapisują.</span>
    </div>
  );
}

// 15.80: podpowiedzi o pomyłkach przy odbijaniu. Same niczego nie zmieniają — godziny poprawia administrator.
const entryHint = (entry) => (entry.noMorning ? `Pierwsze odbicie dopiero o ${showTime(entry.from)}. Brak odbicia rano?` : entry.againTime ? `Brelok przyłożony jeszcze o ${showTime(entry.againTime)}` : '');
const EntryHints = ({ entries }) => entries.map((entry) => { const text = entryHint(entry); return text ? <span key={entry.id} className="wtLate wtHint" data-testid="work-time-hint">{text}</span> : null; });

// 15.83: kto odbił się PIN-em zamiast brelokiem. Przy PIN-ie warto spojrzeć na zdjęcie, bo PIN można komuś podać.
const pinText = (entry) => (entry.pinFrom && entry.pinTo ? 'PIN: przyjście i wyjście' : entry.pinFrom ? 'PIN: przyjście' : entry.pinTo ? 'PIN: wyjście' : '');
const PinNotes = ({ entries }) => entries.map((entry) => { const text = pinText(entry); return text ? <span key={entry.id} className="wtMuted" data-testid="work-time-pin-note">{text}</span> : null; });

function stateLabel(row) {
  if (row.state === 'work') return 'W pracy';
  if (row.state === 'done') return 'Po pracy';
  if (row.state === 'off') return absenceLabel(row.absence);
  if (!row.hasCard) return 'Bez breloka';
  return row.state === 'free' ? 'Wolne' : 'Nie odbił się';
}

function TodayTab({ supabase, overview, now, onEdit, onAdd, onAbsence }) {
  const today = buildToday(overview, now);
  const photoUrls = usePhotoUrls(supabase, today.rows.flatMap((row) => row.entries).flatMap((entry) => entry.photos || []));
  return (
    <div className="wtToday">
      <div className="wtSummary">
        <div>
          <div className="wtSummaryDay">{formatDayLabel(today.date)}{today.holiday ? `, ${today.holiday}` : ''}</div>
          <div className="wtSummaryBig" data-testid="work-time-at-work">W pracy: {today.atWork}{today.expected ? ` z ${today.expected}` : ''}</div>
        </div>
        <div className="wtSummaryActions">
          <button type="button" className="btn" onClick={() => onAdd(today.date)}>Dodaj godziny</button>
          <button type="button" className="btn" onClick={() => onAbsence({ date: today.date })}>Dodaj wolne</button>
        </div>
      </div>
      <SilentDevice device={today.silentDevice} date={today.date} />
      <NobodyYet show={today.nobodyYet} />
      {today.missing.map((entry) => {
        const person = listPeople(overview).find((item) => item.id === entry.profile_id) || { id: '', name: entry.person_name };
        return (
          <div key={entry.id} className="wtMissing" data-testid="work-time-missing">
            <span><strong>{person.name}</strong> nie odbił wyjścia: {showDate(entry.work_date)}, start {showTime(entry.from)}</span>
            <button type="button" className="btn" onClick={() => onEdit(person, entry)}>Uzupełnij</button>
          </div>
        );
      })}
      {today.lostPins.map((punch) => {
        const at = warsawParts(punch.at);
        const person = listPeople(overview).find((item) => item.id === punch.profile_id) || { id: '', name: punch.person_name };
        const entry = today.rows.flatMap((row) => row.entries).concat(today.missing).find((item) => item.profile_id === punch.profile_id && item.work_date === at.date);
        return (
          <div key={punch.id} className="wtMissing" data-testid="work-time-lost-pin">
            <span><strong>{person.name}</strong>: odbicie starym PIN-em {stamp(punch.at)} nie zapisało się. iPad nie miał wtedy internetu.</span>
            <button type="button" className="btn" onClick={() => (entry ? onEdit(person, entry) : onAdd(at.date, person.id ? person : null))}>Uzupełnij</button>
          </div>
        );
      })}
      <ul className="wtList">
        {today.rows.map((row) => (
          <li key={row.person.id} className="wtRow" data-testid="work-time-today-row" data-state={row.state}>
            <div className="wtRowHead">
              <strong>{row.person.name}</strong>
              <span className={`wtState wtState--${row.state}`}>{stateLabel(row)}</span>
            </div>
            {row.absence ? (
              <div className="wtRowBody"><button type="button" className="wtTime" onClick={() => onAbsence({ absence: row.absence, person: row.person })}>{absenceLabel(row.absence)}{row.absence.date_to > today.date ? ` do ${showDate(row.absence.date_to).slice(0, 5)}` : ', dziś'}</button></div>
            ) : null}
            {row.entries.length ? (
              <div className="wtRowBody">
                {row.entries.map((entry) => (
                  <button key={entry.id} type="button" className="wtTime" onClick={() => onEdit(row.person, entry)} aria-label={`Popraw godziny: ${row.person.name}, ${range(entry)}`}>
                    {entry.open ? `od ${showTime(entry.from)}` : range(entry)}{entry.corrected ? ' *' : ''}
                  </button>
                ))}
                <span className="wtMuted">{formatMinutes(row.minutes)}{countedLabel(row.entries)}</span>
                <PinNotes entries={row.entries} />
                <EntryHints entries={row.entries} />
                <div className="wtThumbs">{row.entries.flatMap((entry) => (entry.photos || []).filter((photo) => photoUrls[photo.path]).map((photo) => (
                  <button key={photo.path} type="button" className="wtThumb" data-testid="work-time-thumb" onClick={() => onEdit(row.person, entry)} aria-label={`Zdjęcie: ${row.person.name}, ${photo.kind === 'end' ? 'koniec' : 'start'} ${clockOf(photo.at)}`}><img src={photoUrls[photo.path]} alt="" /></button>
                )))}</div>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      {today.rows.length ? null : <p className="wtMuted">Brak pracowników z brelokiem. Przypisz breloki w zakładce „Breloki i iPad”.</p>}
    </div>
  );
}

// Gdy czas liczy się od pełnej godziny, a nie od przyjścia (6:50 → 7:00), obok widać od której (odbicie zostaje prawdziwe).
const countedLabel = (entries) => entries.filter((entry) => entry.countedFrom !== entry.from).map((entry) => `, liczone od ${showTime(entry.countedFrom)}`).join('');

function DayCell({ day, person, onEdit }) {
  return (
    <>
      {day.entries.map((entry) => (
        <button key={entry.id} type="button" className={`wtTime ${entry.missingEnd ? 'wtTime--missing' : ''}`} onClick={() => onEdit(person, entry)}
          aria-label={`Popraw godziny: ${person.name}, ${showDate(day.date)}, ${range(entry)}`}>
          {range(entry)}{entry.corrected ? ' *' : ''}
        </button>
      ))}
      {day.minutes ? <span className="wtDayTotal">{formatMinutes(day.minutes)}</span> : null}
      <PinNotes entries={day.entries} />
      <EntryHints entries={day.entries} />
    </>
  );
}

function AbsenceChip({ absence, person, onAbsence, long = false }) {
  return (
    <button type="button" className="wtTime wtTime--off" data-testid="work-time-absence" onClick={() => onAbsence({ absence, person })} aria-label={`Popraw wolne: ${person.name}, ${absence.label}, ${showDate(absence.date_from)}–${showDate(absence.date_to)}`}>
      {absence.label}{long && absence.to > absence.from ? ` do ${showDate(absence.to).slice(0, 5)}` : ''}
    </button>
  );
}

// Dzień roboczy bez odbicia i bez wolnego: jedno dotknięcie i wybór, czy to było wolne, czy brakujące godziny.
function BlankChip({ date, person, onAbsence }) {
  return <button type="button" className="wtTime wtTime--missing" data-testid="work-time-blank" onClick={() => onAbsence({ person, date, blank: true })} aria-label={`Uzupełnij: ${person.name}, ${showDate(date)}`}>Bez wpisu</button>;
}

const totals = (row) => [
  `${row.days.length} ${row.days.length === 1 ? 'dzień' : 'dni'}`,
  ...absenceTotals(row.absences),
  row.missing ? `brak wyjścia: ${row.missing}` : '',
  row.balance?.blank.length ? `bez wpisu: ${row.balance.blank.length}` : '',
].filter(Boolean).join(', ');

function PersonDays({ row, onEdit, onAbsence }) {
  const items = [
    ...row.days.map((day) => ({ key: `d-${day.date}`, date: day.date, body: <DayCell day={day} person={row.person} onEdit={onEdit} /> })),
    ...row.absences.map((absence) => ({ key: absence.id, date: absence.from, body: <><AbsenceChip absence={absence} person={row.person} onAbsence={onAbsence} long /><span className="wtDayTotal">dni robocze: {absence.workdays}</span></> })),
    ...(row.balance?.blank || []).map((date) => ({ key: `b-${date}`, date, body: <BlankChip date={date} person={row.person} onAbsence={onAbsence} /> })),
  ].sort((left, right) => left.date.localeCompare(right.date));
  return items.map((item) => (
    <div key={item.key} className="wtDay">
      <span className="wtDayName">{showDate(item.date).slice(0, 5)} <small>{dayName(item.date).slice(0, 3)}.</small></span>
      <span className="wtDayBody">{item.body}</span>
    </div>
  ));
}

// 15.85: na koniec miesiąca właściciel widzi od razu, kto ma nadgodziny, a komu brakuje, i sam decyduje, co z tym zrobić.
function MonthSummary({ people }) {
  const rows = people.filter((row) => row.balance);
  if (!rows.length) return null;
  return (
    <section className="wtBox" data-testid="work-time-month-summary">
      <h3>Podsumowanie</h3>
      {rows.map(({ person, balance, missing }) => (
        <div key={person.id} className="wtLine wtSummaryRow" data-testid="work-time-summary-row">
          <span><strong>{person.name}</strong> <span className="wtMuted">{[balanceParts(balance) || 'zgodnie z normą', balance.blank.length ? `dni bez wpisu: ${balance.blank.length}` : '', missing ? `brak wyjścia: ${missing}` : ''].filter(Boolean).join(', ')}</span></span>
          <strong className={`wtSigned ${balance.difference > 0 ? 'wtPlus' : balance.difference < 0 ? 'wtMinus' : ''}`}>{signedMinutes(balance.difference)}</strong>
        </div>
      ))}
    </section>
  );
}

function MonthTab({ overview, month, setMonth, now, isMobile, loading, onEdit, onAdd, onAbsence }) {
  const report = buildMonth(overview, month, now);
  const { from, to } = monthRange(month);
  const dates = [];
  for (let date = from; date <= to; date = shiftDate(date, 1)) dates.push(date);
  const startDate = month === monthOf(now) ? warsawParts(new Date(now)).date : from;
  const corrected = report.people.some((row) => row.days.some((day) => day.entries.some((entry) => entry.corrected)));
  return (
    <div className="wtMonth">
      <div className="wtMonthBar">
        <div className="wtMonthNav">
          <button type="button" className="btn" aria-label="Poprzedni miesiąc" onClick={() => setMonth(shiftMonth(month, -1))}>‹</button>
          <strong data-testid="work-time-month">{monthLabel(month)}</strong>
          <button type="button" className="btn" aria-label="Następny miesiąc" disabled={month >= shiftMonth(monthOf(now), 12)} onClick={() => setMonth(shiftMonth(month, 1))}>›</button>
        </div>
        <div className="wtMonthActions">
          <button type="button" className="btn" onClick={() => onAdd(startDate)}>Dodaj godziny</button>
          <button type="button" className="btn" onClick={() => onAbsence({ date: startDate })}>Dodaj wolne</button>
          {isMobile ? null : <button type="button" className="btn primary" disabled={loading || !report.people.length} onClick={() => printCards(report)}>Drukuj karty</button>}
          {isMobile ? null : <button type="button" className="btn" disabled={loading || !report.people.length} onClick={() => printMonth(report)}>Drukuj zestawienie</button>}
        </div>
      </div>
      <p className="wtMuted" data-testid="work-time-norm">Norma miesiąca: {formatHours(report.norm.minutes)} ({report.norm.days} dni po 8 h).{report.norm.holidays.length ? ` Święta: ${holidaysText(report.norm)}.` : ''}</p>
      <MonthSummary people={report.people} />
      {!report.people.length ? <p className="wtMuted">{loading ? 'Ładowanie…' : 'Brak godzin w tym miesiącu.'}</p> : isMobile ? report.people.map((row) => (
        <details key={row.person.id} className="wtPerson" data-testid="work-time-month-person">
          <summary><span className="wtRowHead"><strong>{row.person.name}</strong><strong>{formatMinutes(row.minutes)}</strong></span><span className="wtMuted">{totals(row)}</span>
            {row.balance ? <span className="wtBalance" data-testid="work-time-balance">{balanceText(row.balance)}</span> : null}</summary>
          <PersonDays row={row} onEdit={onEdit} onAbsence={onAbsence} />
        </details>
      )) : (
        <div className="wtSheet" data-testid="work-time-sheet">
          <table className="wtTable">
            <thead><tr><th scope="col">Dzień</th>{report.people.map((row) => <th key={row.person.id} scope="col">{row.person.name} <button type="button" className="wtLink wtCardLink" disabled={loading} aria-label={`Drukuj kartę: ${row.person.name}`} onClick={() => printCards(report, [row])}>Karta</button></th>)}</tr></thead>
            <tbody>
              {dates.map((date) => {
                const weekend = [0, 6].includes(new Date(`${date}T12:00:00Z`).getUTCDay());
                const holiday = holidayName(date);
                return (
                  <tr key={date} className={weekend || holiday ? 'wtWeekend' : ''}>
                    <th scope="row">{Number(date.slice(8))} <small>{dayName(date).slice(0, 3)}.</small></th>
                    {report.people.map((row) => {
                      const day = row.days.find((item) => item.date === date);
                      const absence = weekend || holiday ? null : row.absences.find((item) => item.from <= date && item.to >= date);
                      return (
                        <td key={row.person.id}>
                          {day ? <DayCell day={day} person={row.person} onEdit={onEdit} /> : null}
                          {absence ? <AbsenceChip absence={absence} person={row.person} onAbsence={onAbsence} /> : null}
                          {row.balance?.blank.includes(date) ? <BlankChip date={date} person={row.person} onAbsence={onAbsence} /> : null}
                          {holiday && !day ? <span className="wtMuted">Święto</span> : null}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
            <tfoot><tr><th scope="row">Razem</th>{report.people.map((row) => (
              <td key={row.person.id}><strong>{formatMinutes(row.minutes)}</strong><span className="wtMuted">{row.days.length} {row.days.length === 1 ? 'dzień' : 'dni'}{row.missing ? `, brak wyjścia: ${row.missing}` : ''}{row.balance?.blank.length ? `, bez wpisu: ${row.balance.blank.length}` : ''}</span>
                {row.absences.length ? <span className="wtMuted">{absenceTotals(row.absences).join(', ')}</span> : null}
                {row.balance ? <span className="wtBalance" data-testid="work-time-balance">{balanceText(row.balance)}</span> : null}</td>
            ))}</tr></tfoot>
          </table>
        </div>
      )}
      {report.people.length ? <p className="wtMuted" data-testid="work-time-count-note">{corrected ? '* godziny poprawione ręcznie. ' : ''}{COUNT_NOTE} {NORM_NOTE}</p> : null}
    </div>
  );
}

// 15.69: ile urlopu ma każdy na rok, ile wykorzystał i ile zostało.
function LimitModal({ supabase, target, onClose, onSaved }) {
  const { person, year, limit, suggested } = target;
  const [form, setForm] = useState(() => ({ carried: String(limit?.carried ?? suggested.carried ?? ''), days: String(limit?.days ?? suggested.days ?? '') }));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key) => (event) => { const value = event.target.value.replace(/\D/g, '').slice(0, 2); setError(''); setForm((current) => ({ ...current, [key]: value })); };
  async function save() {
    if (busy) return;
    if (form.days === '') { setError(`Wpisz, ile dni urlopu ma na ${year}. Zwykle 20 albo 26.`); return; }
    setBusy(true); setError('');
    try { await saveWorkTimeLeave({ supabase, profileId: person.id, year, carried: Number(form.carried || 0), days: Number(form.days) }); await onSaved(); } catch (failure) { setError(failure.message); setBusy(false); }
  }
  return (
    <AppModal open onClose={busy ? undefined : onClose} contentClassName="card modal wtModal" closeOnOverlay={false}>
      <div data-testid="work-time-limit-modal">
        <h3 className="wtModalTitle">Urlop {year}: {person.name}</h3>
        <div className="wtFieldRow">
          <label className="wtField">Zostało z {year - 1}<input className="input" type="text" inputMode="numeric" value={form.carried} placeholder="0" onChange={set('carried')} /></label>
          <label className="wtField">Na rok {year}<input className="input" type="text" inputMode="numeric" value={form.days} placeholder="np. 26" onChange={set('days')} /></label>
        </div>
        {!limit && suggested.carried !== null ? <p className="wtMuted">Podpowiedź z {year - 1}. Sprawdź i zapisz.</p> : null}
        {error ? <p className="wtError" role="alert">{error}</p> : null}
        <div className="wtModalActions">
          <button type="button" className="btn" disabled={busy} onClick={onClose}>Anuluj</button>
          <button type="button" className="btn primary" disabled={busy} onClick={save}>{busy ? 'Zapisywanie…' : 'Zapisz'}</button>
        </div>
      </div>
    </AppModal>
  );
}

function LeaveTab({ supabase, overview, now, revision, onAbsence, onLimit }) {
  const thisYear = Number(warsawParts(new Date(now)).date.slice(0, 4));
  const [year, setYear] = useState(thisYear);
  const [leave, setLeave] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    loadWorkTimeLeave({ supabase, year }).then((data) => { if (active) { setLeave(data); setError(''); } }, (failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [supabase, year, revision]);
  const ready = leave?.year === year;
  const rows = ready ? buildLeave(overview.people || [], leave, now) : [];
  return (
    <div className="wtMonth">
      <div className="wtMonthBar">
        <div className="wtMonthNav">
          <button type="button" className="btn" aria-label="Poprzedni rok" onClick={() => setYear(year - 1)}>‹</button>
          <strong data-testid="work-time-leave-year">Urlopy {year}</strong>
          <button type="button" className="btn" aria-label="Następny rok" disabled={year > thisYear} onClick={() => setYear(year + 1)}>›</button>
        </div>
      </div>
      {error ? <p className="wtError" role="alert">{error}</p> : !ready ? <p className="wtMuted">Ładowanie…</p> : null}
      {rows.map((row) => (
        <section key={row.person.id} className="wtBox" data-testid="work-time-leave-person">
          <div className="wtRowHead">
            <h3>{row.person.name}</h3>
            {row.limit ? <strong className={row.left < 0 ? 'wtOver' : ''} data-testid="work-time-leave-left">{row.left < 0 ? `przekroczony o ${daysText(-row.left)}` : `zostało ${daysText(row.left)}`}</strong> : null}
          </div>
          {row.limit ? <p className="wtMuted">Na {year}: {row.limit.days}, z {year - 1}: {row.limit.carried}. Wykorzystane: {row.taken}, zaplanowane: {row.planned}.</p>
            : <p className="wtMuted">Wpisz, ile urlopu zostało z {year - 1} i ile jest na {year}.{row.taken + row.planned ? ` Zaznaczone: ${daysText(row.taken + row.planned)}.` : ''}</p>}
          {row.overdue ? <p className="wtLate">{`Z ${year - 1} zostało ${daysText(row.overdue)}. Termin: 30.09.${year}.`}</p> : null}
          {row.vacations.length ? (
            <div className="wtRowBody">{row.vacations.map((absence) => (
              <button key={absence.id} type="button" className="wtTime wtTime--off" onClick={() => onAbsence({ absence, person: row.person })} aria-label={`Popraw urlop: ${row.person.name}, ${showDate(absence.date_from)}–${showDate(absence.date_to)}`}>
                {showDate(absence.from).slice(0, 5)}{absence.to > absence.from ? `–${showDate(absence.to).slice(0, 5)}` : ''} ({daysText(absence.workdays)})
              </button>
            ))}</div>
          ) : null}
          {row.others.length ? <p className="wtMuted">{absenceTotals(row.others).join(', ')}</p> : null}
          <div className="wtSummaryActions">
            <button type="button" className={`btn ${row.limit ? '' : 'primary'}`} onClick={() => onLimit({ person: row.person, year, limit: row.limit, suggested: row.suggested })}>{row.limit ? 'Zmień limit' : 'Wpisz limit'}</button>
            <button type="button" className="btn" onClick={() => onAbsence({ person: row.person, date: '' })}>Dodaj wolne</button>
          </div>
        </section>
      ))}
      {ready && !rows.length ? <p className="wtMuted">Brak pracowników.</p> : null}
      {ready ? <p className="wtMuted">Liczą się tylko dni robocze oznaczone jako „Urlop”. L4 i inne wolne nie zmniejszają urlopu.</p> : null}
    </div>
  );
}

function UnknownCard({ card, people, busy, onAssign }) {
  const [profileId, setProfileId] = useState('');
  return (
    <div className="wtUnknown" data-testid="work-time-unknown-card">
      <span>Brelok <strong>…{card.tail}</strong><br /><span className="wtMuted">przyłożony {stamp(card.at)}</span></span>
      <select className="input" aria-label={`Pracownik dla breloka ${card.tail}`} value={profileId} onChange={(event) => setProfileId(event.target.value)}>
        <option value="">Wybierz osobę…</option>
        {people.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
      </select>
      <button type="button" className="btn primary" disabled={busy || !profileId} onClick={() => onAssign(profileId, card.uid)}>Przypisz</button>
    </div>
  );
}

// 15.70: osoba, która tylko odbija godziny — samo imię i nazwisko, bez konta i bez dostępu do aplikacji.
function PersonModal({ supabase, person, onClose, onSaved }) {
  const [name, setName] = useState(person?.name || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function save(event) {
    event.preventDefault();
    if (busy) return;
    if (name.trim().length < 3) { setError('Wpisz imię i nazwisko.'); return; }
    setBusy(true); setError('');
    try { await saveWorkTimePerson({ supabase, personId: person?.id || null, name: name.trim() }); await onSaved(); } catch (failure) { setError(failure.message); setBusy(false); }
  }
  return (
    <AppModal open onClose={busy ? undefined : onClose} contentClassName="card modal wtModal" closeOnOverlay={false}>
      <form data-testid="work-time-person-modal" onSubmit={save}>
        <h3 className="wtModalTitle">{person ? 'Popraw nazwisko' : 'Dodaj osobę bez konta'}</h3>
        <label className="wtField">Imię i nazwisko<input className="input" type="text" autoComplete="off" maxLength={80} value={name} onChange={(event) => { setError(''); setName(event.target.value); }} /></label>
        {person ? null : <p className="wtMuted">Będzie tylko odbijać godziny. Nie zaloguje się do WAWIS i nie pojawi się przy montażach.</p>}
        {error ? <p className="wtError" role="alert">{error}</p> : null}
        <div className="wtModalActions">
          <button type="button" className="btn" disabled={busy} onClick={onClose}>Anuluj</button>
          <button type="submit" className="btn primary" disabled={busy}>{busy ? 'Zapisywanie…' : 'Zapisz'}</button>
        </div>
      </form>
    </AppModal>
  );
}

// Osoba bez konta dostała konto w WAWIS: brelok, godziny, wolne i limit urlopu przechodzą na to konto.
function LinkModal({ supabase, person, accounts, onClose, onSaved }) {
  const same = (value) => String(value || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('pl');
  const [accountId, setAccountId] = useState(() => accounts.find((account) => same(account.name) === same(person.name))?.id || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function save(event) {
    event.preventDefault();
    if (busy) return;
    if (!accountId) { setError('Wybierz konto.'); return; }
    setBusy(true); setError('');
    try { await linkWorkTimePerson({ supabase, personId: person.id, profileId: accountId }); await onSaved(); } catch (failure) { setError(failure.message); setBusy(false); }
  }
  return (
    <AppModal open onClose={busy ? undefined : onClose} contentClassName="card modal wtModal" closeOnOverlay={false}>
      <form data-testid="work-time-link-modal" onSubmit={save}>
        <h3 className="wtModalTitle">Połącz z kontem</h3>
        <label className="wtField">Konto w WAWIS<select className="input" value={accountId} onChange={(event) => { setError(''); setAccountId(event.target.value); }}>
          <option value="">Wybierz konto…</option>
          {accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
        </select></label>
        <p className="wtMuted">Brelok, godziny, dni wolne i limit urlopu osoby {person.name} przejdą na to konto. Tego nie da się cofnąć.</p>
        {error ? <p className="wtError" role="alert">{error}</p> : null}
        <div className="wtModalActions">
          <button type="button" className="btn" disabled={busy} onClick={onClose}>Anuluj</button>
          <button type="submit" className="btn primary" disabled={busy}>{busy ? 'Łączenie…' : 'Połącz'}</button>
        </div>
      </form>
    </AppModal>
  );
}

// 15.81: awaryjny PIN, gdy czytnik się zawiesi. W bazie to drugi numer tej samej osoby, tylko zapisany literami (time-clock-pin.js).
const pinsOf = (person) => (person.cards || []).map((card) => ({ ...card, pin: pinFromTail(card.tail) })).filter((card) => card.pin);

// 15.82: PIN wybiera sobie pracownik, a wpisuje go administrator (właściciel 31.12.2026: „żeby każdy mógł zapamiętać”).
function PinModal({ supabase, person, people, onClose, onSaved }) {
  const old = pinsOf(person);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const taken = people.filter((other) => other.id !== person.id).flatMap((other) => pinsOf(other).map((card) => ({ pin: card.pin, name: other.name })));
  const change = (value) => { setError(''); setPin(value.replace(/\D/g, '').slice(0, PIN_LENGTH)); };
  async function save(event) {
    event.preventDefault();
    if (busy) return;
    if (pin.length !== PIN_LENGTH) { setError('Wpisz 4 cyfry.'); return; }
    if (old.some((card) => card.pin === pin)) { onClose(); return; }
    const same = taken.find((other) => other.pin === pin);
    if (same) { setError(`Ten PIN ma już: ${same.name}. Wpisz inny.`); return; }
    const near = taken.find((other) => similarPins(other.pin, pin));
    if (near) { setError(`Za bardzo podobny do PIN-u: ${near.name}. Jedna pomyłka odbiłaby tę osobę. Wpisz inny.`); return; }
    setBusy(true); setError('');
    try {
      // Najpierw nowy PIN, potem wycofanie starego — przerwane połączenie nie zostawi nikogo bez PIN-u.
      await assignWorkTimeCard({ supabase, profileId: person.id, card: pinToCard(pin) });
      for (const card of old) await revokeWorkTimeCard({ supabase, cardId: card.id });
      await onSaved();
    } catch (failure) { setError(failure.message.replace('Ten brelok', 'Ten PIN')); setBusy(false); }
  }
  return (
    <AppModal open onClose={busy ? undefined : onClose} contentClassName="card modal wtModal" closeOnOverlay={false}>
      <form data-testid="work-time-pin-modal" onSubmit={save}>
        <h3 className="wtModalTitle">PIN: {person.name}</h3>
        <label className="wtField">4 cyfry<input className="input" type="text" inputMode="numeric" autoComplete="off" value={pin} onChange={(event) => change(event.target.value)} /></label>
        <p className="wtMuted">Taki, który ta osoba zapamięta, a koledzy nie zgadną: nie rok urodzenia i nie 1234.</p>
        <button type="button" className="btn" disabled={busy} onClick={() => change(newPin([...taken, ...old].map((card) => card.pin)))}>Wylosuj</button>
        {error ? <p className="wtError" role="alert">{error}</p> : null}
        <div className="wtModalActions">
          <button type="button" className="btn" disabled={busy} onClick={onClose}>Anuluj</button>
          <button type="submit" className="btn primary" disabled={busy}>{busy ? 'Zapisywanie…' : 'Zapisz'}</button>
        </div>
      </form>
    </AppModal>
  );
}

function CardsTab({ supabase, overview, isMobile, reload, onLogout }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [edited, setEdited] = useState(null);
  const people = overview.people || [];
  const guests = people.filter((person) => person.account === false);
  const accounts = people.filter((person) => person.account !== false);
  const [linked, setLinked] = useState(null);
  const [promoted, setPromoted] = useState(null);
  const [pinFor, setPinFor] = useState(null);
  const cards = people.flatMap((person) => (person.cards || []).filter((card) => !pinFromTail(card.tail)).map((card) => ({ ...card, person })));
  const unknown = (overview.unknown_cards || []).filter((card) => !pinFromTail(card.tail));
  const touch = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1;

  async function run(action) {
    if (busy) return;
    setBusy(true); setError('');
    try { await action(); await reload(); } catch (failure) { setError(failure.message); }
    setBusy(false); setConfirm(null);
  }
  const dropPins = async (pins) => { for (const card of pins) await revokeWorkTimeCard({ supabase, cardId: card.id }); };
  async function start() {
    if (busy) return;
    setBusy(true); setError('');
    try { await startTimeClock({ supabase, onLogout }); } catch (failure) { setError(failure.message); setBusy(false); setConfirm(null); }
  }

  return (
    <div className="wtCards">
      {error ? <p className="wtError" role="alert">{error}</p> : null}
      <section className="wtBox">
        <h3>Nowe breloki</h3>
        {unknown.length ? unknown.map((card) => (
          <UnknownCard key={card.uid} card={card} people={people} busy={busy} onAssign={(profileId, uid) => run(() => assignWorkTimeCard({ supabase, profileId, card: uid }))} />
        )) : <p className="wtMuted">Przyłóż nowy brelok do czytnika przy iPadzie. Pojawi się tutaj i wybierzesz, czyj jest.</p>}
      </section>
      <section className="wtBox">
        <h3>Breloki pracowników</h3>
        {cards.length ? cards.map((card) => (
          <div key={card.id} className="wtLine" data-testid="work-time-card">
            <span><strong>{card.person.name}</strong> <span className="wtMuted">brelok …{card.tail}</span></span>
            <button type="button" className="btn" disabled={busy} onClick={() => setConfirm({ title: `Wycofać brelok …${card.tail}?`, text: `${card.person.name} nie odbije się już tym brelokiem.${pinsOf(card.person).length ? ' PIN tej osoby działa dalej.' : ''} Zapisane godziny zostają.`, yes: 'Wycofaj', action: () => run(() => revokeWorkTimeCard({ supabase, cardId: card.id })) })}>Wycofaj</button>
          </div>
        )) : <p className="wtMuted">Nikt nie ma jeszcze breloka.</p>}
      </section>
      <section className="wtBox">
        <h3>PIN, gdy czytnik nie działa</h3>
        <p className="wtMuted">Na iPadzie: „Nie piknęło? Wpisz PIN” i 4 cyfry. Zdjęcie robi się tak samo jak przy breloku.</p>
        {people.map((person) => {
          const pins = pinsOf(person);
          return (
            <div key={person.id} className="wtLine wtLine--wrap" data-testid="work-time-pin">
              <span><strong>{person.name}</strong> <span className="wtMuted">{pins.length ? `PIN ${pins.map((card) => card.pin).join(', ')}` : 'bez PIN-u'}</span></span>
              <span className="wtLineActions">
                <button type="button" className="btn" disabled={busy} aria-label={`${pins.length ? 'Zmień' : 'Nadaj'} PIN: ${person.name}`} onClick={() => setPinFor(person)}>{pins.length ? 'Zmień' : 'Nadaj PIN'}</button>
                {pins.length ? <button type="button" className="btn" disabled={busy} aria-label={`Usuń PIN: ${person.name}`} onClick={() => run(() => dropPins(pins))}>Usuń</button> : null}
              </span>
            </div>
          );
        })}
      </section>
      <section className="wtBox">
        <h3>Osoby bez konta</h3>
        {guests.length ? guests.map((person) => (
          <div key={person.id} className="wtLine wtLine--wrap" data-testid="work-time-guest">
            <span><strong>{person.name}</strong> <span className="wtMuted">{person.cards?.length ? 'tylko odbija godziny' : 'nie ma jeszcze breloka'}</span></span>
            <span className="wtLineActions">
              <button type="button" className="btn" disabled={busy} aria-label={`Zmień nazwisko: ${person.name}`} onClick={() => setEdited({ person })}>Zmień</button>
              <button type="button" className="btn" disabled={busy} aria-label={`Załóż konto: ${person.name}`} onClick={() => setPromoted(person)}>Załóż konto</button>
              <button type="button" className="btn" disabled={busy} aria-label={`Ma już konto: ${person.name}`} onClick={() => setLinked(person)}>Ma już konto</button>
              <button type="button" className="btn" disabled={busy} aria-label={`Usuń z listy: ${person.name}`} onClick={() => setConfirm({ title: `Usunąć z listy: ${person.name}?`, text: 'Brelok i PIN przestaną działać. Zapisane godziny i dni wolne zostają, ale nie da się ich już poprawić. Jeśli ta osoba ma dostać konto w WAWIS, wybierz „Załóż konto”.', yes: 'Usuń', action: () => run(() => archiveWorkTimePerson({ supabase, personId: person.id })) })}>Usuń</button>
            </span>
          </div>
        )) : <p className="wtMuted">Dla kogoś, kto odbija godziny, ale nie korzysta z WAWIS.</p>}
        <button type="button" className="btn" disabled={busy} onClick={() => setEdited({ person: null })}>Dodaj osobę bez konta</button>
      </section>
      <section className="wtBox">
        <h3>iPad przy wejściu</h3>
        {(overview.devices || []).map((device) => (
          <div key={device.id} className="wtLine" data-testid="work-time-device">
            <span><strong>{device.name}</strong> <span className="wtMuted">{device.last_seen_at ? `ostatnio połączony ${stamp(device.last_seen_at)}` : 'jeszcze się nie połączył'}</span></span>
            <button type="button" className="btn" disabled={busy} onClick={() => setConfirm({ title: 'Odłączyć ten iPad?', text: 'Przestanie zapisywać odbicia, dopóki nie uruchomisz na nim rejestratora ponownie.', yes: 'Odłącz', action: () => run(() => revokeWorkTimeDevice({ supabase, deviceId: device.id })) })}>Odłącz</button>
          </div>
        ))}
        {(overview.devices || []).map((device) => (
          <div key={`photos-${device.id}`} className="wtLine" data-testid="work-time-device-photos">
            <span><strong>Zdjęcia przy odbiciu</strong> <span className="wtMuted">{device.photos ? 'włączone, kasują się po 30 dniach' : 'wyłączone'}</span></span>
            <button type="button" className="btn" disabled={busy} onClick={() => setConfirm(device.photos
              ? { title: 'Wyłączyć zdjęcia przy odbiciu?', text: 'iPad przestanie robić zdjęcia w ciągu 5 minut. Zrobione wcześniej skasują się po 30 dniach.', yes: 'Wyłącz', action: () => run(() => setWorkTimePhotos({ supabase, deviceId: device.id, enabled: false })) }
              : { title: 'Włączyć zdjęcia przy odbiciu?', text: 'iPad zrobi zdjęcie przy każdym starcie i końcu. Zobaczysz je tylko Ty: małe od razu w „Dziś”, duże po naciśnięciu godzin. Pracownicy muszą wiedzieć o tym na piśmie co najmniej 2 tygodnie wcześniej. Na ekranie iPada nie ma napisu o zdjęciu, więc obok powinno wisieć oznaczenie.', yes: 'Włącz', action: () => run(() => setWorkTimePhotos({ supabase, deviceId: device.id, enabled: true })) })}>{device.photos ? 'Wyłącz' : 'Włącz'}</button>
          </div>
        ))}
        {/* Ikona na iPadzie ma osobną pamięć niż Safari — rejestrator uruchomiony w Safari nie zadziałałby z ikony. */}
        {!isMobile && touch && navigator.standalone === false ? <p className="wtMuted">Najpierw dodaj WAWIS do ekranu początkowego iPada (Udostępnij → Do ekranu początkowego) i otwórz go z ikony.</p> : null}
        {!isMobile && touch ? (
          <button type="button" className="btn primary wtStart" disabled={busy} onClick={() => setConfirm({ title: 'Uruchomić rejestrator na tym urządzeniu?', text: 'Zostaniesz tu wylogowany, a urządzenie będzie pokazywać tylko ekran odbijania. Wrócisz do logowania dopiero po odłączeniu go w „Godzinach” na telefonie lub komputerze.', yes: 'Uruchom', action: start })}>Uruchom rejestrator na tym urządzeniu</button>
        ) : <p className="wtMuted">Aby uruchomić rejestrator, zaloguj się na iPadzie i naciśnij „Uruchom rejestrator”. Jeśli iPad pokaże całą aplikację, przycisk jest w Godziny → Breloki i iPad.</p>}
      </section>
      {edited ? <PersonModal supabase={supabase} person={edited.person} onClose={() => setEdited(null)} onSaved={async () => { await reload(); setEdited(null); }} /> : null}
      {pinFor ? <PinModal supabase={supabase} person={pinFor} people={people} onClose={() => setPinFor(null)} onSaved={async () => { await reload(); setPinFor(null); }} /> : null}
      {promoted ? <CreateAccountModal supabase={supabase} person={promoted} onClose={() => setPromoted(null)} onCreated={reload} /> : null}
      {linked ? <LinkModal supabase={supabase} person={linked} accounts={accounts} onClose={() => setLinked(null)} onSaved={async () => { await reload(); setLinked(null); }} /> : null}
      {confirm ? (
        <AppModal open onClose={busy ? undefined : () => setConfirm(null)} contentClassName="card modal wtModal" closeOnOverlay={false}>
          <h3 className="wtModalTitle">{confirm.title}</h3>
          <p>{confirm.text}</p>
          <div className="wtModalActions">
            <button type="button" className="btn" disabled={busy} onClick={() => setConfirm(null)}>Anuluj</button>
            <button type="button" className="btn primary" disabled={busy} onClick={confirm.action}>{busy ? 'Chwila…' : confirm.yes}</button>
          </div>
        </AppModal>
      ) : null}
    </div>
  );
}

export default function WorkTimePanel({ supabase, isMobile = false, onLogout = null, onChanged = null }) {
  const [tab, setTab] = useState('today');
  const [month, setMonth] = useState(() => monthOf());
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [now, setNow] = useState(() => Date.now());
  const [target, setTarget] = useState(null);
  const [revision, setRevision] = useState(0);
  const requestRef = useRef(0);

  const load = useCallback(async ({ silent = false } = {}) => {
    const request = (requestRef.current += 1);
    if (!silent) setLoading(true);
    const today = warsawParts(new Date()).date;
    const dates = tab === 'month' ? monthRange(month) : { from: shiftDate(today, -1), to: today };
    try {
      const data = await loadWorkTime({ supabase, ...dates });
      if (request !== requestRef.current) return;
      setOverview(data); setError(''); setNow(Date.now());
    } catch (failure) {
      if (request === requestRef.current) setError(failure.message);
    } finally {
      if (request === requestRef.current) setLoading(false);
    }
  }, [month, supabase, tab]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === 'visible') void load({ silent: true }); };
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', refresh); };
  }, [load]);

  const people = useMemo(() => (overview ? (overview.people || []).slice().sort((left, right) => left.name.localeCompare(right.name, 'pl')) : []), [overview]);
  const reload = async () => { await load({ silent: true }); setRevision((value) => value + 1); onChanged?.(); };
  const edit = (person, entry) => setTarget({ person, entry });
  const add = (date, person = null) => setTarget({ person, entry: null, date });
  const absence = (value) => setTarget({ type: 'absence', ...value });

  return (
    <section className={`card premiumCard wtPanel ${isMobile ? 'wtPanel--mobile' : ''}`} data-testid="work-time-panel">
      <h1 className="wtTitle">Godziny pracy</h1>
      <div className="wtTabs" role="tablist" aria-label="Godziny pracy">
        {TABS.map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={tab === key} className={`wtTab ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>{label}</button>)}
      </div>
      {error ? <div className="wtError" role="alert">{error} <button type="button" className="wtLink" onClick={() => load()}>Spróbuj ponownie</button></div> : null}
      {!overview ? (loading ? <p className="wtMuted">Ładowanie…</p> : null)
        : tab === 'today' ? <TodayTab supabase={supabase} overview={overview} now={now} onEdit={edit} onAdd={add} onAbsence={absence} />
          : tab === 'month' ? <MonthTab overview={overview} month={month} setMonth={setMonth} now={now} isMobile={isMobile} loading={loading} onEdit={edit} onAdd={add} onAbsence={absence} />
            : tab === 'leave' ? <LeaveTab supabase={supabase} overview={overview} now={now} revision={revision} onAbsence={absence} onLimit={(value) => setTarget({ type: 'limit', ...value })} />
              : <CardsTab supabase={supabase} overview={overview} isMobile={isMobile} reload={reload} onLogout={onLogout} />}
      {target?.type === 'absence' ? <AbsenceModal key={target.absence?.id || `new-${target.date}`} supabase={supabase} target={target} people={people} onClose={() => setTarget(null)}
        onSaved={async () => { await reload(); setTarget(null); }} onHours={(person, date) => setTarget({ person, entry: null, date })} /> : null}
      {target?.type === 'limit' ? <LimitModal key={`${target.person.id}-${target.year}`} supabase={supabase} target={target} onClose={() => setTarget(null)} onSaved={async () => { await reload(); setTarget(null); }} /> : null}
      {target && !target.type ? <EntryModal key={target.entry?.id || 'new'} supabase={supabase} target={target} people={people} onClose={() => setTarget(null)} onSaved={async () => { await reload(); setTarget(null); }} /> : null}
    </section>
  );
}
