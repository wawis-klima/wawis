import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FOLLOWUP_LISTS, MIN_CLIENT_QUERY, bookedLabel, buildSmsFollowupLists, devicesLabel, loadSmsFollowups, mergeClientSearch,
  qrStickerSummary, saveSmsFollowup, searchServiceClients, smsAgeLabel, smsFollowupDoneLabel, smsFollowupState, smsFollowupTerm, smsFollowupTermLabel,
  todayKey, tomorrowKey, weekEndKey,
} from '../../modules/sms-followups.js';
import { formatServiceDate } from '../../modules/service-visits.js';
import { searchClientsWithoutDevice } from '../../modules/service-client-add.js';
import { openNativePickerOnDesktop } from '../../modules/native-picker.js';

// WAWIS 15.51 — „Przeglądy po SMS” (telefon i komputer, tylko administrator). Jedno kliknięcie zamiast protokołu:
// Umówiony (termin nieobowiązkowy) → Zrobiony. Protokół jest osobnym, dobrowolnym krokiem („Wystaw protokół”).
// 15.53 (uwaga właściciela 24.12.2026): jedno wyszukiwanie — pole na górze szuka wśród wszystkich klientów.
// 15.55: także tych bez urządzenia w katalogu; urządzenie i nowego klienta dodaje się od razu stąd.
const LIST_LABELS = Object.fromEntries([...FOLLOWUP_LISTS.map((list) => [list.key, list.label]), ['nie_chce', 'Nie chce']]);

function friendlyError(error) {
  const message = String(error?.message || error || '');
  if (/sms_followup|schema cache|PGRST202|does not exist/i.test(message)) return 'Lista po SMS nie jest jeszcze dostępna w bazie. Nic nie zapisano.';
  if (/failed to fetch|networkerror|load failed/i.test(message)) return 'Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie.';
  return message || 'Nie udało się pobrać listy.';
}

function TermPicker({ row, busy, onPick, onCancel }) {
  const current = smsFollowupTerm(row);
  const [customDate, setCustomDate] = useState(current.date && !current.week ? current.date : '');
  const tomorrow = tomorrowKey(), weekEnd = weekEndKey();
  return <div className="smsFollowupTerm" data-testid="sms-followup-term">
    <strong>Kiedy przegląd?</strong>
    <div className="smsFollowupTermButtons">
      <button type="button" className="btn" disabled={busy} onClick={() => onPick(tomorrow, false)}>Jutro</button>
      <button type="button" className="btn" disabled={busy} onClick={() => onPick(weekEnd, true)}>W tym tygodniu</button>
      <button type="button" className="btn" disabled={busy} onClick={() => onPick(null, false)}>Bez terminu</button>
    </div>
    <div className="smsFollowupTermDate">
      <span className="serviceAdminPickerSurface">
        <span className="serviceAdminPickerValue" aria-hidden="true">{customDate ? formatServiceDate(customDate) : 'Wybierz datę'}</span>
        <input type="date" className="serviceAdminNativePicker" aria-label="Wybierz datę" value={customDate} min={todayKey()} disabled={busy}
          onClick={openNativePickerOnDesktop} onChange={(event) => setCustomDate(event.target.value)}/>
      </span>
      <button type="button" className="btn primary" disabled={busy || !customDate} onClick={() => onPick(customDate, false)}>Zapisz datę</button>
    </div>
    <button type="button" className="btn smsFollowupQuiet" disabled={busy} onClick={onCancel}>Anuluj</button>
  </div>;
}

export default function SmsFollowupsPanel({ supabase, list, onListChange, refreshKey = 0, disabled = false, query = '', onQueryChange, onScan,
  onOpenCustomer, onOpenVisit, onAssignSticker, onStartProtocol, onOpenProtocol, onAddDevice, onAddClient }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null); // { text, undo, protocol }
  const [savingId, setSavingId] = useState('');
  const [termFor, setTermFor] = useState('');
  const [found, setFound] = useState({ query: '', groups: [], partial: false });
  const [searchError, setSearchError] = useState('');
  const [showDeclined, setShowDeclined] = useState(false);

  const load = useCallback(async () => {
    try { setRows(await loadSmsFollowups({ supabase })); setError(''); }
    catch (err) { setError(friendlyError(err)); }
  }, [supabase]);
  useEffect(() => { void load(); }, [load, refreshKey]);

  const lists = useMemo(() => buildSmsFollowupLists(rows || []), [rows]);
  const active = FOLLOWUP_LISTS.find((item) => item.key === list) || FOLLOWUP_LISTS[0];
  const text = query.trim();
  const searching = Boolean(text);
  const ready = text.length >= MIN_CLIENT_QUERY;
  const loadingSearch = ready && found.query !== text && !searchError;
  useEffect(() => {
    setSearchError('');
    if (text.length < MIN_CLIENT_QUERY) return undefined;
    let live = true;
    const timer = window.setTimeout(() => {
      // Nieudane szukanie klientów bez urządzenia nie zabiera pozostałych wyników — mówimy o nim osobno.
      Promise.all([searchServiceClients({ supabase, query: text }), searchClientsWithoutDevice({ supabase, query: text }).catch(() => null)])
        .then(([groups, withoutDevice]) => { if (live) setFound({ query: text, groups: [...groups, ...(withoutDevice || [])], partial: withoutDevice === null }); })
        .catch((err) => { if (live) setSearchError(friendlyError(err)); });
    }, 300);
    return () => { live = false; window.clearTimeout(timer); };
  }, [supabase, text]);
  const visible = !searching ? lists[active.key]
    : ready ? mergeClientSearch({ groups: found.query === text ? found.groups : [], rows: rows || [], query: text }) : [];
  const busy = disabled || Boolean(savingId);

  async function mark(row, next, text, { undoable = true } = {}) {
    if (busy) return;
    const previous = { status: row.followup_status || 'otwarty', date: row.followup_date || null, week: Boolean(row.followup_week) };
    setSavingId(row.contractor_id); setError(''); setNotice(null);
    try {
      await saveSmsFollowup({ supabase, contractorId: row.contractor_id, ...next });
      const saved = {
        followup_status: next.status === 'otwarty' ? null : next.status,
        followup_date: next.date || null, followup_week: Boolean(next.week && next.date), followup_at: new Date().toISOString(),
      };
      const updated = { ...row, ...saved, outside: false };
      setRows((current) => ((current || []).some((item) => item.contractor_id === row.contractor_id)
        ? current.map((item) => (item.contractor_id === row.contractor_id ? { ...item, ...saved } : item)) : [...(current || []), updated]));
      if (row.outside) void load(); // klient spoza list: dociągnij jego wszystkie urządzenia i naklejki
      setTermFor('');
      setNotice({ text: `${row.contractor_name}: ${text}`, undo: undoable ? () => mark(updated, previous, 'cofnięto', { undoable: false }) : null,
        protocol: undoable && next.status === 'zrobiony' ? () => onStartProtocol(customerOf(row)) : null });
    } catch (err) { setError(friendlyError(err)); }
    finally { setSavingId(''); }
  }
  const customerOf = (row) => ({ id: row.contractor_id, name: row.contractor_name, phone: row.phone || '', city: row.city || '', street: row.street || '' });

  function renderCard(row) {
    const state = smsFollowupState(row);
    const stickers = qrStickerSummary(row.devices);
    const term = state === 'umowione' ? smsFollowupTermLabel(row) : null;
    const phone = String(row.phone || '').replace(/[^\d+]/g, '');
    const waiting = state === 'nieumowione' || state === 'swieze';
    const open = waiting || state === 'poza'; // można umówić: czeka po SMS-ie albo znaleziony w wyszukiwarce
    const client = customerOf(row);
    const noDevice = !(row.devices || []).length;
    const addDevice = <button type="button" className="btn" disabled={busy} onClick={() => onAddDevice(client)}>Dodaj urządzenie</button>;
    const addSticker = noDevice ? addDevice : stickers.missing.length ? <button type="button" className="btn" disabled={busy}
      onClick={() => (row.devices.length === 1 ? onAssignSticker(row.devices[0]) : onOpenCustomer(customerOf(row)))}>Dodaj naklejkę QR</button> : null;
    return <article className="smsFollowupCard" key={row.contractor_id} data-testid="sms-followup-card" aria-label={row.contractor_name}>
      <button type="button" className="smsFollowupClient" disabled={busy} onClick={() => onOpenCustomer(customerOf(row))}>
        <strong>{row.contractor_name}</strong>
        <span>{[row.street, row.city].filter(Boolean).join(', ') || 'Brak adresu'}{row.phone ? ` · tel. ${row.phone}` : ''}</span>
      </button>
      {searching && LIST_LABELS[state] ? <span className="smsFollowupState">{LIST_LABELS[state]}</span> : null}
      {term ? <span className={term.late ? 'smsFollowupTermText isLate' : 'smsFollowupTermText'}>{term.text}</span> : null}
      {state === 'zakonczone' ? <span className="smsFollowupTermText">{smsFollowupDoneLabel(row)}</span> : null}
      {noDevice ? <span className="smsFollowupMeta isMissing">Bez urządzenia w katalogu</span>
        : row.outside ? <span className="smsFollowupMeta">Bez SMS-a od listopada, nieoznaczony</span> : <>
        <span className="smsFollowupMeta">{smsAgeLabel(row)} · {devicesLabel(row.devices.length)}</span>
        <span className={stickers.complete ? 'smsFollowupMeta' : 'smsFollowupMeta isMissing'}>{stickers.text}</span>
      </>}
      {state === 'zakonczone' && row.visit_id && !row.visit_done_at ? <span className="smsFollowupMeta isMissing">Protokół zaczęty, niepodpisany</span> : null}
      {termFor === row.contractor_id && (open || state === 'umowione')
        ? <TermPicker row={row} busy={busy} onCancel={() => setTermFor('')}
            onPick={(date, week) => mark(row, { status: 'umowiony', date, week }, bookedLabel(date, week))}/>
        : <div className="smsFollowupActions">
            {phone && state !== 'zakonczone' ? <a className="btn" href={`tel:${phone}`}>Zadzwoń</a> : null}
            {open ? <button type="button" className="btn primary" disabled={busy} onClick={() => setTermFor(row.contractor_id)}>Umówiony</button> : null}
            {open || (state === 'umowione' && !row.visit_id)
              ? <button type="button" className={open ? 'btn' : 'btn primary'} disabled={busy} onClick={() => mark(row, { status: 'zrobiony' }, 'zrobiony, bez protokołu')}>Zrobiony</button>
              : null}
            {(state === 'umowione' || state === 'zakonczone') && !row.visit_done_at
              ? <button type="button" className={row.visit_id ? 'btn primary' : 'btn'} disabled={busy} onClick={() => onStartProtocol(client)}>Wystaw protokół</button>
              : null}
            {row.visit_done_at ? <button type="button" className="btn primary" disabled={busy} onClick={() => onOpenProtocol(client)}>Otwórz protokół</button> : null}
            {row.visit_id && state === 'umowione'
              ? <button type="button" className="btn" disabled={busy} onClick={() => onOpenVisit(row)}>Szczegóły wizyty</button>
              : null}
            {waiting ? <button type="button" className="btn" disabled={busy} onClick={() => mark(row, { status: 'nie_chce' }, 'nie chce — wróci na listę po SMS-ie w następnym roku')}>Nie chce</button> : null}
            {state === 'umowione' && !row.visit_id ? <button type="button" className="btn" disabled={busy} onClick={() => setTermFor(row.contractor_id)}>Zmień termin</button> : null}
            {state === 'umowione' || state === 'zakonczone' ? addSticker : noDevice ? addDevice : null}
            {(state === 'zakonczone' && !row.visit_done_at) || state === 'nie_chce' || (state === 'umowione' && !row.visit_id)
              ? <button type="button" className="btn smsFollowupQuiet" disabled={busy}
                  onClick={() => mark(row, { status: 'otwarty' }, 'oznaczenie cofnięte')}>{state === 'nie_chce' ? 'Przywróć na listę' : 'Cofnij'}</button>
              : null}
          </div>}
    </article>;
  }

  return <div className="smsFollowups" aria-label="Klienci do przeglądu">
    <div className="smsFollowupFind">
      <input id="service-device-search" className="input smsFollowupSearch" type="search" autoComplete="off" aria-label="Szukaj klienta"
        placeholder="Nazwisko, telefon, ulica" value={query} onChange={(event) => { onQueryChange(event.target.value); setTermFor(''); }}/>
      <button type="button" className="btn" disabled={busy} onClick={onScan}>Skanuj QR</button>
    </div>
    {searching ? null : <div className="smsFollowupTiles">
      {FOLLOWUP_LISTS.map((item) => <button type="button" key={item.key} aria-pressed={active.key === item.key}
        className={`smsFollowupTile is-${item.key}${active.key === item.key ? ' active' : ''}`}
        onClick={() => { onListChange(item.key); setTermFor(''); }}>
        <strong>{rows ? lists[item.key].length : '–'}</strong><span>{item.label}</span>
      </button>)}
    </div>}
    {error ? <div className="errorBox" role="alert">{error}{' '}
      <button type="button" className="btn" onClick={() => { setError(''); void load(); }}>Odśwież listę</button></div> : null}
    {notice ? <div className="serviceAdminNotice smsFollowupNotice" role="status"><span>{notice.text}</span>
      <span className="smsFollowupNoticeActions">
        {notice.protocol ? <button type="button" className="btn" disabled={busy} onClick={notice.protocol}>Wystaw protokół</button> : null}
        {notice.undo ? <button type="button" className="btn" disabled={busy} onClick={notice.undo}>Cofnij</button> : null}
      </span></div> : null}
    {searching ? <>
      {searchError ? <div className="errorBox" role="alert">{searchError}</div> : null}
      <p className="serviceAdminMuted" aria-live="polite">{!ready ? 'Wpisz przynajmniej dwa znaki.'
        : visible.length ? `Znaleziono: ${visible.length}${loadingSearch ? ' — szukam dalej…' : ''}`
        : loadingSearch ? 'Wyszukiwanie…' : searchError ? 'Nie udało się przeszukać wszystkich klientów.' : found.partial ? 'Nie udało się sprawdzić klientów bez urządzenia. Sprawdź internet i wpisz jeszcze raz.' : 'Nie ma takiego klienta w bazie.'}</p>
      {visible.length ? <div className="smsFollowupList">{visible.map(renderCard)}</div> : null}
      {ready && !loadingSearch ? <div className="smsFollowupAddClient">
        <span>{visible.length ? 'Nie ma go na liście?' : 'Klient dzwoni pierwszy raz?'}</span>
        <button type="button" className={visible.length ? 'btn' : 'btn primary'} disabled={busy} onClick={() => onAddClient(text)}>Dodaj nowego klienta</button>
      </div> : null}
      <button type="button" className="btn smsFollowupBack" onClick={() => { onQueryChange(''); setTermFor(''); }}>← Wróć do list</button>
    </> : rows === null ? (error ? null : <p className="serviceAdminMuted">Wczytuję listę…</p>) : <>
      <p className="serviceAdminMuted">{active.hint}</p>
      {visible.length ? <div className="smsFollowupList">{visible.map(renderCard)}</div>
        : <p className="serviceAdminMuted">{active.key === 'nieumowione' ? 'Nikt nie czeka na telefon.' : 'Ta lista jest pusta.'}</p>}
      {lists.nie_chce.length ? <div className="smsFollowupDeclined">
        <button type="button" className="btn smsFollowupQuiet" aria-expanded={showDeclined} onClick={() => setShowDeclined((value) => !value)}>
          Nie chcą przeglądu: {lists.nie_chce.length} — {showDeclined ? 'ukryj' : 'pokaż'}
        </button>
        {showDeclined ? <>
          <p className="serviceAdminMuted">SMS z przypomnieniem dostaną też za rok — wtedy wrócą na listę.</p>
          <div className="smsFollowupList">{lists.nie_chce.map(renderCard)}</div>
        </> : null}
      </div> : null}
      <p className="serviceAdminMuted">Listy obejmują klientów, którzy dostali SMS od 1 listopada 2026, i tych, których sam oznaczysz. Pozostałych znajdziesz w wyszukiwarce na górze — tam też dodasz nowego.</p>
    </>}
  </div>;
}

// WAWIS 15.52 — „Umówiony” i „Zrobiony” na karcie klienta, także bez SMS-a. Te same listy i zapis co wyżej.
export function CustomerFollowup({ supabase, client, disabled = false, onShowList, onStartProtocol }) {
  const [row, setRow] = useState(undefined); // undefined = wczytywanie, null = klienta nie ma na listach
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(null); // { text, list }
  const [saving, setSaving] = useState(false);
  const [picking, setPicking] = useState(false);

  const load = useCallback(async () => {
    try { setRow((await loadSmsFollowups({ supabase })).find((item) => item.contractor_id === client.id) || null); setError(''); }
    catch (err) { setError(friendlyError(err)); }
  }, [supabase, client.id]);
  useEffect(() => { void load(); }, [load]);

  async function mark(next, text, list) {
    if (disabled || saving) return;
    setSaving(true); setError(''); setSaved(null);
    try {
      await saveSmsFollowup({ supabase, contractorId: client.id, ...next });
      setPicking(false); setSaved({ text, list });
      await load();
    } catch (err) { setError(friendlyError(err)); }
    finally { setSaving(false); }
  }

  const busy = disabled || saving || row === undefined;
  const state = row ? smsFollowupState(row) : 'poza';
  const booked = state === 'umowione';
  const label = booked ? smsFollowupTermLabel(row).text : state === 'zakonczone' ? smsFollowupDoneLabel(row) : LIST_LABELS[state] || '';
  return <div className="smsFollowupCustomer" data-testid="customer-followup">
    <div className="serviceAdminSectionTitle">Przegląd</div>
    {error ? <div className="errorBox" role="alert">{error}{' '}<button type="button" className="btn" onClick={() => { setError(''); void load(); }}>Spróbuj ponownie</button></div> : null}
    {saved ? <div className="serviceAdminNotice smsFollowupNotice" role="status"><span>{saved.text}</span>
      {saved.list ? <button type="button" className="btn" onClick={() => onShowList(saved.list)}>Pokaż listę</button> : null}</div> : null}
    {label ? <span className="smsFollowupTermText">{label}</span> : null}
    {picking ? <TermPicker row={row} busy={busy} onCancel={() => setPicking(false)}
        onPick={(date, week) => mark({ status: 'umowiony', date, week }, `Zapisano: ${bookedLabel(date, week)}.`, 'umowione')}/>
      : booked && row.visit_id ? <>
          <div className="smsFollowupActions"><button type="button" className="btn primary" disabled={busy} onClick={onStartProtocol}>Wystaw protokół</button></div>
          <p className="serviceAdminMuted">Termin i przydział zmienisz niżej, w umówionych wizytach.</p>
        </>
      : <div className="smsFollowupActions">
          {booked ? <button type="button" className="btn" disabled={busy} onClick={() => { setSaved(null); setPicking(true); }}>Zmień termin</button>
            : <button type="button" className="btn primary" disabled={busy} onClick={() => { setSaved(null); setPicking(true); }}>Umówiony</button>}
          {state === 'zakonczone' ? null : <button type="button" className={booked ? 'btn primary' : 'btn'} disabled={busy}
            onClick={() => mark({ status: 'zrobiony' }, 'Zapisano: zrobiony.', 'zakonczone')}>Zrobiony</button>}
          {row?.visit_done_at ? null : <button type="button" className="btn" disabled={busy} onClick={onStartProtocol}>Wystaw protokół</button>}
          {row?.followup_status && !row.visit_done_at ? <button type="button" className="btn smsFollowupQuiet" disabled={busy}
            onClick={() => mark({ status: 'otwarty' }, 'Oznaczenie cofnięte.', '')}>Cofnij</button> : null}
        </div>}
  </div>;
}
