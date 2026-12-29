// WAWIS 15.62 — „Godziny”: czas pracy z rejestratora przy wejściu. Tylko administrator (telefon i komputer);
// pracownicy nie widzą tego ekranu, a baza odmawia im odczytu (sprawdza uprawnienia przy każdym wywołaniu).
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AppModal from '../../mobile791/components/modals/AppModal.jsx';
import {
  COUNT_NOTE, assignWorkTimeCard, buildEntryTimes, buildMonth, buildToday, cancelWorkTimeEntry, dayName, entryMinutes, formatDayLabel, formatMinutes, listPeople,
  loadWorkTime, monthLabel, monthOf, monthRange, revokeWorkTimeCard, revokeWorkTimeDevice, saveWorkTimeEntry, shiftDate, shiftMonth, showDate, showTime, warsawParts,
} from '../../modules/work-time.js';
import { printMonth } from '../../modules/work-time-print.js';
import { startTimeClock } from '../../time-clock/start-time-clock.js';
import './work-time.css';

const TABS = [['today', 'Dziś'], ['month', 'Miesiąc'], ['cards', 'Breloki i iPad']];
const REFRESH_MS = 60_000;
const range = (entry) => `${showTime(entry.from)}–${entry.to ? showTime(entry.to) : entry.open ? 'w pracy' : 'brak wyjścia'}${entry.nextDay ? ' (nast. dnia)' : ''}`;
const stamp = (value) => { const parts = warsawParts(value); return parts ? `${showDate(parts.date).slice(0, 5)} o ${showTime(parts.time)}` : ''; };
const clockOf = (value) => (value ? showTime(warsawParts(value)?.time) : 'brak');

function changeText(change) {
  const side = (entry) => (entry ? `${showDate(entry.work_date).slice(0, 5)} ${clockOf(entry.started_at)}–${clockOf(entry.ended_at)}` : '');
  if (change.action === 'add') return `dodano ${side(change.after)}`;
  return `było ${side(change.before)}, jest ${side(change.after)}`;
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
  // Nieruszona godzina zostaje taka, jak z breloka (z sekundami, liczona do kwadransa) — poprawka zapisuje tylko to, co zmieniono.
  const sameStart = Boolean(entry) && form.date === entry.work_date && form.from === entry.from;
  const sameEnd = sameStart && Boolean(entry.ended_at) && form.to === entry.to;
  const planned = times.error ? null : {
    started_at: sameStart ? entry.started_at : times.startedAt, start_source: sameStart ? entry.start_source : 'admin',
    ended_at: sameEnd ? entry.ended_at : times.endedAt, end_source: sameEnd ? entry.end_source : 'admin',
  };
  const set = (key) => (event) => { setError(''); setForm((current) => ({ ...current, [key]: event.target.value })); };

  async function run(kind, action) {
    if (busy) return;
    if (!entry && !form.profileId) { setError('Wybierz pracownika.'); return; }
    if (form.reason.trim().length < 3) { setError('Wpisz powód poprawki.'); return; }
    if (kind === 'save' && times.error) { setError(times.error); return; }
    setBusy(kind); setError('');
    try { await action(); await onSaved(); } catch (failure) { setError(failure.message); setBusy(''); }
  }
  const save = () => run('save', () => saveWorkTimeEntry({
    supabase, entryId: entry?.id || null, profileId: entry ? null : form.profileId, reason: form.reason.trim(),
    startedAt: planned.started_at, endedAt: planned.ended_at,
  }));

  return (
    <AppModal open onClose={busy ? undefined : onClose} contentClassName="card modal wtModal" closeOnOverlay={false}>
      <div data-testid="work-time-entry-modal">
        <h3 className="wtModalTitle">{entry ? `Popraw godziny: ${person.name}` : 'Dodaj godziny'}</h3>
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
        {entry ? (removing ? (
          <div className="wtRemove">
            <p>Usunąć ten wpis? Godziny nie będą liczone. Powód wpisz wyżej.</p>
            <div className="wtModalActions">
              <button type="button" className="btn" disabled={Boolean(busy)} onClick={() => setRemoving(false)}>Nie</button>
              <button type="button" className="btn danger" disabled={Boolean(busy)} onClick={() => run('remove', () => cancelWorkTimeEntry({ supabase, entryId: entry.id, reason: form.reason.trim() }))}>{busy === 'remove' ? 'Usuwanie…' : 'Tak, usuń'}</button>
            </div>
          </div>
        ) : <button type="button" className="wtLink" onClick={() => setRemoving(true)}>Usuń ten wpis</button>) : null}
      </div>
    </AppModal>
  );
}

const times = (count) => (count === 1 ? '1 raz' : `${count} razy`);
const CLOSE_NOTE = 'Mogli po prostu wejść razem. Zwróć uwagę, gdy ta sama para powtarza się często.';

// 15.65: spokojna informacja, nie alarm — bez licznika przy zegarze i bez wydruku.
function CloseToday({ pairs }) {
  if (!pairs.length) return null;
  return (
    <div className="wtClose" data-testid="work-time-close-today">
      <strong>Dwa breloki prawie jednocześnie</strong>
      {pairs.map((pair) => <p key={`${pair.key}-${pair.time}-${pair.seconds}`}>{showTime(pair.time)}: {pair.names} (odstęp {pair.seconds} s)</p>)}
      <p className="wtMuted">{CLOSE_NOTE}</p>
    </div>
  );
}

function CloseMonth({ groups }) {
  if (!groups.length) return null;
  const total = groups.reduce((sum, group) => sum + group.moments.length, 0);
  return (
    <details className="wtPerson" data-testid="work-time-close-month">
      <summary><strong>Dwa breloki prawie jednocześnie: {times(total)}</strong><span className="wtMuted">{CLOSE_NOTE}</span></summary>
      {groups.map((group) => (
        <div key={group.key} className="wtCloseGroup">
          <strong>{group.names}: {times(group.moments.length)}</strong>
          <span className="wtMuted">{group.moments.map((pair) => `${showDate(pair.date).slice(0, 5)} o ${showTime(pair.time)} (${pair.seconds} s)`).join(', ')}</span>
        </div>
      ))}
    </details>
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

function TodayTab({ overview, now, onEdit, onAdd }) {
  const today = buildToday(overview, now);
  return (
    <div className="wtToday">
      <div className="wtSummary">
        <div>
          <div className="wtSummaryDay">{formatDayLabel(today.date)}</div>
          <div className="wtSummaryBig" data-testid="work-time-at-work">W pracy: {today.atWork}{today.expected ? ` z ${today.expected}` : ''}</div>
        </div>
        <button type="button" className="btn" onClick={() => onAdd(today.date)}>Dodaj godziny</button>
      </div>
      <SilentDevice device={today.silentDevice} date={today.date} />
      {today.missing.map((entry) => {
        const person = listPeople(overview).find((item) => item.id === entry.profile_id) || { id: '', name: entry.person_name };
        return (
          <div key={entry.id} className="wtMissing" data-testid="work-time-missing">
            <span><strong>{person.name}</strong> nie odbił wyjścia: {showDate(entry.work_date)}, start {showTime(entry.from)}</span>
            <button type="button" className="btn" onClick={() => onEdit(person, entry)}>Uzupełnij</button>
          </div>
        );
      })}
      <ul className="wtList">
        {today.rows.map((row) => (
          <li key={row.person.id} className="wtRow" data-testid="work-time-today-row" data-state={row.state}>
            <div className="wtRowHead">
              <strong>{row.person.name}</strong>
              <span className={`wtState wtState--${row.state}`}>{row.state === 'work' ? 'W pracy' : row.state === 'done' ? 'Po pracy' : row.hasCard ? 'Nie odbił się' : 'Bez breloka'}</span>
            </div>
            {row.entries.length ? (
              <div className="wtRowBody">
                {row.entries.map((entry) => (
                  <button key={entry.id} type="button" className="wtTime" onClick={() => onEdit(row.person, entry)} aria-label={`Popraw godziny: ${row.person.name}, ${range(entry)}`}>
                    {entry.open ? `od ${showTime(entry.from)}` : range(entry)}{entry.corrected ? ' *' : ''}
                  </button>
                ))}
                <span className="wtMuted">{formatMinutes(row.minutes)}{countedLabel(row.entries)}</span>
                {row.late ? <span className="wtLate">Spóźnienie {row.late} min</span> : null}
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      <CloseToday pairs={today.close} />
      {today.rows.length ? null : <p className="wtMuted">Brak pracowników z brelokiem. Przypisz breloki w zakładce „Breloki i iPad”.</p>}
    </div>
  );
}

// 15.68: gdy policzony czas różni się od odbić, obok widać od–do, które się liczy (odbicia zostają prawdziwe).
const countedLabel = (entries) => (entries.some((entry) => entry.countedFrom !== entry.from || entry.countedTo !== entry.to)
  ? `, liczone ${entries.map((entry) => (entry.countedTo ? `${showTime(entry.countedFrom)}–${showTime(entry.countedTo)}` : `od ${showTime(entry.countedFrom)}`)).join(' i ')}` : '');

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
      {day.late ? <span className="wtLate">Spóźnienie {day.late} min</span> : null}
    </>
  );
}

const totals = (row) => [
  `${row.days.length} ${row.days.length === 1 ? 'dzień' : 'dni'}`,
  row.lateDays ? `spóźnienia: ${row.lateDays} (${row.lateMinutes} min)` : '',
  row.missing ? `brak wyjścia: ${row.missing}` : '',
].filter(Boolean).join(', ');

function MonthTab({ overview, month, setMonth, now, isMobile, loading, onEdit, onAdd }) {
  const report = buildMonth(overview, month, now);
  const { from, to } = monthRange(month);
  const dates = [];
  for (let date = from; date <= to; date = shiftDate(date, 1)) dates.push(date);
  const corrected = report.people.some((row) => row.days.some((day) => day.entries.some((entry) => entry.corrected)));
  return (
    <div className="wtMonth">
      <div className="wtMonthBar">
        <div className="wtMonthNav">
          <button type="button" className="btn" aria-label="Poprzedni miesiąc" onClick={() => setMonth(shiftMonth(month, -1))}>‹</button>
          <strong data-testid="work-time-month">{monthLabel(month)}</strong>
          <button type="button" className="btn" aria-label="Następny miesiąc" disabled={month >= monthOf(now)} onClick={() => setMonth(shiftMonth(month, 1))}>›</button>
        </div>
        <div className="wtMonthActions">
          <button type="button" className="btn" onClick={() => onAdd(month === monthOf(now) ? warsawParts(new Date(now)).date : from)}>Dodaj godziny</button>
          {isMobile ? null : <button type="button" className="btn primary" disabled={loading || !report.people.length} onClick={() => printMonth(report)}>Drukuj</button>}
        </div>
      </div>
      {!report.people.length ? <p className="wtMuted">{loading ? 'Ładowanie…' : 'Brak godzin w tym miesiącu.'}</p> : isMobile ? report.people.map((row) => (
        <details key={row.person.id} className="wtPerson" data-testid="work-time-month-person">
          <summary><span className="wtRowHead"><strong>{row.person.name}</strong><strong>{formatMinutes(row.minutes)}</strong></span><span className="wtMuted">{totals(row)}</span></summary>
          {row.days.map((day) => (
            <div key={day.date} className="wtDay">
              <span className="wtDayName">{showDate(day.date).slice(0, 5)} <small>{dayName(day.date).slice(0, 3)}.</small></span>
              <span className="wtDayBody"><DayCell day={day} person={row.person} onEdit={onEdit} /></span>
            </div>
          ))}
        </details>
      )) : (
        <div className="wtSheet" data-testid="work-time-sheet">
          <table className="wtTable">
            <thead><tr><th scope="col">Dzień</th>{report.people.map((row) => <th key={row.person.id} scope="col">{row.person.name}</th>)}</tr></thead>
            <tbody>
              {dates.map((date) => {
                const weekend = [0, 6].includes(new Date(`${date}T12:00:00Z`).getUTCDay());
                return (
                  <tr key={date} className={weekend ? 'wtWeekend' : ''}>
                    <th scope="row">{Number(date.slice(8))} <small>{dayName(date).slice(0, 3)}.</small></th>
                    {report.people.map((row) => {
                      const day = row.days.find((item) => item.date === date);
                      return <td key={row.person.id}>{day ? <DayCell day={day} person={row.person} onEdit={onEdit} /> : null}</td>;
                    })}
                  </tr>
                );
              })}
            </tbody>
            <tfoot><tr><th scope="row">Razem</th>{report.people.map((row) => (
              <td key={row.person.id}><strong>{formatMinutes(row.minutes)}</strong><span className="wtMuted">{row.days.length} {row.days.length === 1 ? 'dzień' : 'dni'}{row.missing ? `, brak wyjścia: ${row.missing}` : ''}</span>
                {row.lateDays ? <span className="wtLate">Spóźnienia: {row.lateDays} ({row.lateMinutes} min)</span> : null}</td>
            ))}</tr></tfoot>
          </table>
        </div>
      )}
      {report.people.length ? <p className="wtMuted" data-testid="work-time-count-note">{corrected ? '* godziny poprawione ręcznie. ' : ''}{COUNT_NOTE}</p> : null}
      <CloseMonth groups={report.close} />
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

function CardsTab({ supabase, overview, isMobile, reload, onLogout }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(null);
  const people = overview.people || [];
  const cards = people.flatMap((person) => (person.cards || []).map((card) => ({ ...card, person })));
  const touch = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1;

  async function run(action) {
    if (busy) return;
    setBusy(true); setError('');
    try { await action(); await reload(); } catch (failure) { setError(failure.message); }
    setBusy(false); setConfirm(null);
  }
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
        {overview.unknown_cards?.length ? overview.unknown_cards.map((card) => (
          <UnknownCard key={card.uid} card={card} people={people} busy={busy} onAssign={(profileId, uid) => run(() => assignWorkTimeCard({ supabase, profileId, card: uid }))} />
        )) : <p className="wtMuted">Przyłóż nowy brelok do czytnika przy iPadzie. Pojawi się tutaj i wybierzesz, czyj jest.</p>}
      </section>
      <section className="wtBox">
        <h3>Breloki pracowników</h3>
        {cards.length ? cards.map((card) => (
          <div key={card.id} className="wtLine" data-testid="work-time-card">
            <span><strong>{card.person.name}</strong> <span className="wtMuted">brelok …{card.tail}</span></span>
            <button type="button" className="btn" disabled={busy} onClick={() => setConfirm({ title: `Wycofać brelok …${card.tail}?`, text: `${card.person.name} nie odbije się już tym brelokiem. Zapisane godziny zostają.`, yes: 'Wycofaj', action: () => run(() => revokeWorkTimeCard({ supabase, cardId: card.id })) })}>Wycofaj</button>
          </div>
        )) : <p className="wtMuted">Nikt nie ma jeszcze breloka.</p>}
      </section>
      <section className="wtBox">
        <h3>iPad przy wejściu</h3>
        {(overview.devices || []).map((device) => (
          <div key={device.id} className="wtLine" data-testid="work-time-device">
            <span><strong>{device.name}</strong> <span className="wtMuted">{device.last_seen_at ? `ostatnio połączony ${stamp(device.last_seen_at)}` : 'jeszcze się nie połączył'}</span></span>
            <button type="button" className="btn" disabled={busy} onClick={() => setConfirm({ title: 'Odłączyć ten iPad?', text: 'Przestanie zapisywać odbicia, dopóki nie uruchomisz na nim rejestratora ponownie.', yes: 'Odłącz', action: () => run(() => revokeWorkTimeDevice({ supabase, deviceId: device.id })) })}>Odłącz</button>
          </div>
        ))}
        {/* Ikona na iPadzie ma osobną pamięć niż Safari — rejestrator uruchomiony w Safari nie zadziałałby z ikony. */}
        {!isMobile && touch && navigator.standalone === false ? <p className="wtMuted">Najpierw dodaj WAWIS do ekranu początkowego iPada (Udostępnij → Do ekranu początkowego) i otwórz go z ikony.</p> : null}
        {!isMobile && touch ? (
          <button type="button" className="btn primary wtStart" disabled={busy} onClick={() => setConfirm({ title: 'Uruchomić rejestrator na tym urządzeniu?', text: 'Zostaniesz tu wylogowany, a urządzenie będzie pokazywać tylko ekran odbijania. Wrócisz do logowania dopiero po odłączeniu go w „Godzinach” na telefonie lub komputerze.', yes: 'Uruchom', action: start })}>Uruchom rejestrator na tym urządzeniu</button>
        ) : <p className="wtMuted">Aby uruchomić rejestrator, zaloguj się na iPadzie i naciśnij „Uruchom rejestrator”. Jeśli iPad pokaże całą aplikację, przycisk jest w Godziny → Breloki i iPad.</p>}
      </section>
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
  const reload = async () => { await load({ silent: true }); onChanged?.(); };
  const edit = (person, entry) => setTarget({ person, entry });
  const add = (date) => setTarget({ person: null, entry: null, date });

  return (
    <section className={`card premiumCard wtPanel ${isMobile ? 'wtPanel--mobile' : ''}`} data-testid="work-time-panel">
      <h1 className="wtTitle">Godziny pracy</h1>
      <div className="wtTabs" role="tablist" aria-label="Godziny pracy">
        {TABS.map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={tab === key} className={`wtTab ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>{label}</button>)}
      </div>
      {error ? <div className="wtError" role="alert">{error} <button type="button" className="wtLink" onClick={() => load()}>Spróbuj ponownie</button></div> : null}
      {!overview ? (loading ? <p className="wtMuted">Ładowanie…</p> : null)
        : tab === 'today' ? <TodayTab overview={overview} now={now} onEdit={edit} onAdd={add} />
          : tab === 'month' ? <MonthTab overview={overview} month={month} setMonth={setMonth} now={now} isMobile={isMobile} loading={loading} onEdit={edit} onAdd={add} />
            : <CardsTab supabase={supabase} overview={overview} isMobile={isMobile} reload={reload} onLogout={onLogout} />}
      {target ? <EntryModal key={target.entry?.id || 'new'} supabase={supabase} target={target} people={people} onClose={() => setTarget(null)} onSaved={async () => { await reload(); setTarget(null); }} /> : null}
    </section>
  );
}
