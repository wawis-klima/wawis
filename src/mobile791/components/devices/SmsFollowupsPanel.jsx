import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FOLLOWUP_LISTS, bookedLabel, buildSmsFollowupLists, devicesLabel, filterSmsFollowups, loadSmsFollowups, qrStickerSummary,
  saveSmsFollowup, smsAgeLabel, smsFollowupDoneLabel, smsFollowupState, smsFollowupTerm, smsFollowupTermLabel,
  todayKey, tomorrowKey, weekEndKey,
} from '../../modules/sms-followups.js';
import { formatServiceDate } from '../../modules/service-visits.js';
import { openNativePickerOnDesktop } from '../../modules/native-picker.js';

// WAWIS 15.51 — „Przeglądy po SMS” (telefon i komputer, tylko administrator). Jedno kliknięcie zamiast protokołu:
// Umówiony (termin nieobowiązkowy) → Zrobiony. Pełny przegląd z protokołem zostaje w „Zaplanowane” i „Wykonane”.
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

export default function SmsFollowupsPanel({ supabase, list, onListChange, refreshKey = 0, disabled = false, onOpenCustomer, onOpenVisit, onAssignSticker, onSearchAll }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null); // { text, undo }
  const [savingId, setSavingId] = useState('');
  const [termFor, setTermFor] = useState('');
  const [query, setQuery] = useState('');
  const [showDeclined, setShowDeclined] = useState(false);

  const load = useCallback(async () => {
    try { setRows(await loadSmsFollowups({ supabase })); setError(''); }
    catch (err) { setError(friendlyError(err)); }
  }, [supabase]);
  useEffect(() => { void load(); }, [load, refreshKey]);

  const lists = useMemo(() => buildSmsFollowupLists(rows || []), [rows]);
  const active = FOLLOWUP_LISTS.find((item) => item.key === list) || FOLLOWUP_LISTS[0];
  const searching = Boolean(query.trim());
  const visible = searching
    ? filterSmsFollowups([...FOLLOWUP_LISTS.flatMap((item) => lists[item.key]), ...lists.nie_chce], query)
    : lists[active.key];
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
      setRows((current) => (current || []).map((item) => (item.contractor_id === row.contractor_id ? { ...item, ...saved } : item)));
      setTermFor('');
      setNotice({ text: `${row.contractor_name}: ${text}`, undo: undoable ? () => mark({ ...row, ...saved }, previous, 'cofnięto', { undoable: false }) : null });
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
    const addSticker = stickers.missing.length ? <button type="button" className="btn" disabled={busy}
      onClick={() => (row.devices.length === 1 ? onAssignSticker(row.devices[0]) : onOpenCustomer(customerOf(row)))}>Dodaj naklejkę QR</button> : null;
    return <article className="smsFollowupCard" key={row.contractor_id} data-testid="sms-followup-card" aria-label={row.contractor_name}>
      <button type="button" className="smsFollowupClient" disabled={busy} onClick={() => onOpenCustomer(customerOf(row))}>
        <strong>{row.contractor_name}</strong>
        <span>{[row.street, row.city].filter(Boolean).join(', ') || 'Brak adresu'}{row.phone ? ` · tel. ${row.phone}` : ''}</span>
      </button>
      {searching ? <span className="smsFollowupState">{LIST_LABELS[state]}</span> : null}
      {term ? <span className={term.late ? 'smsFollowupTermText isLate' : 'smsFollowupTermText'}>{term.text}</span> : null}
      {state === 'zakonczone' ? <span className="smsFollowupTermText">{smsFollowupDoneLabel(row)}</span> : null}
      <span className="smsFollowupMeta">{smsAgeLabel(row)} · {devicesLabel((row.devices || []).length)}</span>
      <span className={stickers.complete ? 'smsFollowupMeta' : 'smsFollowupMeta isMissing'}>{stickers.text}</span>
      {termFor === row.contractor_id && (waiting || state === 'umowione')
        ? <TermPicker row={row} busy={busy} onCancel={() => setTermFor('')}
            onPick={(date, week) => mark(row, { status: 'umowiony', date, week }, bookedLabel(date, week))}/>
        : <div className="smsFollowupActions">
            {phone && state !== 'zakonczone' ? <a className="btn" href={`tel:${phone}`}>Zadzwoń</a> : null}
            {waiting ? <button type="button" className="btn primary" disabled={busy} onClick={() => setTermFor(row.contractor_id)}>Umówiony</button> : null}
            {row.visit_id && state === 'umowione'
              ? <button type="button" className="btn primary" disabled={busy} onClick={() => onOpenVisit(row)}>Otwórz przegląd</button>
              : null}
            {waiting || (state === 'umowione' && !row.visit_id)
              ? <button type="button" className={waiting ? 'btn' : 'btn primary'} disabled={busy} onClick={() => mark(row, { status: 'zrobiony' }, 'zrobiony')}>Zrobiony</button>
              : null}
            {waiting ? <button type="button" className="btn" disabled={busy} onClick={() => mark(row, { status: 'nie_chce' }, 'nie chce — wróci na listę po SMS-ie w następnym roku')}>Nie chce</button> : null}
            {state === 'umowione' && !row.visit_id ? <button type="button" className="btn" disabled={busy} onClick={() => setTermFor(row.contractor_id)}>Zmień termin</button> : null}
            {state === 'umowione' || state === 'zakonczone' ? addSticker : null}
            {(state === 'zakonczone' && !row.visit_done_at) || state === 'nie_chce' || (state === 'umowione' && !row.visit_id)
              ? <button type="button" className="btn smsFollowupQuiet" disabled={busy}
                  onClick={() => mark(row, { status: 'otwarty' }, 'oznaczenie cofnięte')}>{state === 'nie_chce' ? 'Przywróć na listę' : 'Cofnij'}</button>
              : null}
          </div>}
    </article>;
  }

  return <div className="smsFollowups" aria-label="Przeglądy po SMS">
    <div className="smsFollowupTiles">
      {FOLLOWUP_LISTS.map((item) => <button type="button" key={item.key} aria-pressed={!searching && active.key === item.key}
        className={`smsFollowupTile is-${item.key}${!searching && active.key === item.key ? ' active' : ''}`}
        onClick={() => { onListChange(item.key); setQuery(''); setTermFor(''); }}>
        <strong>{rows ? lists[item.key].length : '–'}</strong><span>{item.label}</span>
      </button>)}
    </div>
    {error ? <div className="errorBox" role="alert">{error}{' '}
      <button type="button" className="btn" onClick={() => { setError(''); void load(); }}>Odśwież listę</button></div> : null}
    {notice ? <div className="serviceAdminNotice smsFollowupNotice" role="status"><span>{notice.text}</span>
      {notice.undo ? <button type="button" className="btn" disabled={busy} onClick={notice.undo}>Cofnij</button> : null}</div> : null}
    {rows === null ? (error ? null : <p className="serviceAdminMuted">Wczytuję listę…</p>) : <>
      <input className="input smsFollowupSearch" type="search" autoComplete="off" aria-label="Szukaj klienta na listach po SMS"
        placeholder="Szukaj: nazwisko lub telefon" value={query} onChange={(event) => { setQuery(event.target.value); setTermFor(''); }}/>
      <p className="serviceAdminMuted">{searching ? `Znaleziono na wszystkich listach: ${visible.length}.` : active.hint}</p>
      {visible.length ? <div className="smsFollowupList">{visible.map(renderCard)}</div>
        : searching ? <button type="button" className="btn smsFollowupSearchAll" disabled={busy} onClick={() => onSearchAll(query.trim())}>Szukaj wśród wszystkich klientów</button>
        : <p className="serviceAdminMuted">{active.key === 'nieumowione' ? 'Nikt nie czeka na telefon.' : 'Ta lista jest pusta.'}</p>}
      {!searching && lists.nie_chce.length ? <div className="smsFollowupDeclined">
        <button type="button" className="btn smsFollowupQuiet" aria-expanded={showDeclined} onClick={() => setShowDeclined((value) => !value)}>
          Nie chcą przeglądu: {lists.nie_chce.length} — {showDeclined ? 'ukryj' : 'pokaż'}
        </button>
        {showDeclined ? <div className="smsFollowupList">{lists.nie_chce.map(renderCard)}</div> : null}
      </div> : null}
      <p className="serviceAdminMuted">Na listach są klienci, którzy dostali SMS od 1 listopada 2026, oraz oznaczeni przez Ciebie na karcie klienta. Oznaczenia nie zmieniają SMS-ów ani danych klienta.</p>
    </>}
  </div>;
}

// WAWIS 15.52 — „Umówiony” i „Zrobiony” na karcie klienta (Serwisy → Szukaj), także bez SMS-a. Te same listy i zapis.
export function CustomerFollowup({ supabase, client, disabled = false, onShowList }) {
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
    <div className="serviceAdminSectionTitle">Przegląd bez protokołu</div>
    {error ? <div className="errorBox" role="alert">{error}{' '}<button type="button" className="btn" onClick={() => { setError(''); void load(); }}>Spróbuj ponownie</button></div> : null}
    {saved ? <div className="serviceAdminNotice smsFollowupNotice" role="status"><span>{saved.text}</span>
      {saved.list ? <button type="button" className="btn" onClick={() => onShowList(saved.list)}>Pokaż listę</button> : null}</div> : null}
    {label ? <span className="smsFollowupTermText">{label}</span> : null}
    {picking ? <TermPicker row={row} busy={busy} onCancel={() => setPicking(false)}
        onPick={(date, week) => mark({ status: 'umowiony', date, week }, `Zapisano: ${bookedLabel(date, week)}.`, 'umowione')}/>
      : booked && row.visit_id ? <p className="serviceAdminMuted">Ten przegląd ma protokół — znajdziesz go niżej, w umówionych wizytach.</p>
      : <div className="smsFollowupActions">
          {booked ? <button type="button" className="btn" disabled={busy} onClick={() => { setSaved(null); setPicking(true); }}>Zmień termin</button>
            : <button type="button" className="btn primary" disabled={busy} onClick={() => { setSaved(null); setPicking(true); }}>Umówiony</button>}
          {state === 'zakonczone' ? null : <button type="button" className={booked ? 'btn primary' : 'btn'} disabled={busy}
            onClick={() => mark({ status: 'zrobiony' }, 'Zapisano: zrobiony.', 'zakonczone')}>Zrobiony</button>}
          {row?.followup_status && !row.visit_done_at ? <button type="button" className="btn smsFollowupQuiet" disabled={busy}
            onClick={() => mark({ status: 'otwarty' }, 'Oznaczenie cofnięte.', '')}>Cofnij</button> : null}
        </div>}
  </div>;
}
