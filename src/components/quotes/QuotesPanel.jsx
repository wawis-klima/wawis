import React, { useCallback, useEffect, useMemo, useState } from 'react';
import './quotes.css';
import {
  QUOTE_LAYOUTS, QUOTE_STATUSES, QUOTE_VAT_MODES, normalizeQuoteLayout, addDaysIso, deleteQuote, emptyQuoteDraft, formatPLN, formatQuoteDate, itemNet,
  loadPriceList, loadQuote, loadQuoteContractors, loadQuotes, quoteDisplayStatus, quoteStatusLabel, quoteTotals,
  saveQuote, setQuoteStatus, todayIso, validateQuoteDraft, QUOTE_VALID_DAYS,
  blobToBase64, formatQuoteDateTime, loadQuoteEvents, quoteEventLabel, quoteNeedsReminder, quotePdfFileName, quotePublicLink,
  sendQuoteToClient,
} from '../../modules/quotes.js';
import { createQuotePdfBlob, openQuotePdf } from '../../modules/quote-pdf.js';
import PriceListCard from './PriceListCard.jsx';

// WAWIS 15.05 — moduł „Wyceny”, etap 1 (zgoda właściciela 06.12.2026). Tylko administrator, tylko komputer.
// Lista wycen, edycja (klient, pozycje z cennika i własne, etapy, VAT 8%/23%), PDF na papierze firmowym,
// ręczne oznaczanie stanu (wysłana / zaakceptowana / odrzucona). Strona dla klienta i akceptacja linkiem — etap 2.

let keySeq = 0;
const newKey = () => `new-${Date.now()}-${keySeq += 1}`;

const LIST_FILTERS = [['active', 'Aktywne'], ['remind', 'Do przypomnienia'], ['zaakceptowana', 'Zaakceptowane'], ['closed', 'Odrzucone i wygasłe'], ['all', 'Wszystkie']];

function matchesFilter(quote, filter, today) {
  const status = quoteDisplayStatus(quote, today);
  if (filter === 'remind') return quoteNeedsReminder(quote);
  if (filter === 'active') return status === 'szkic' || status === 'wyslana';
  if (filter === 'zaakceptowana') return status === 'zaakceptowana';
  if (filter === 'closed') return status === 'odrzucona' || status === 'wygasla';
  return true;
}

export default function QuotesPanel({ supabase }) {
  const [tab, setTab] = useState('quotes');
  const [quotes, setQuotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('active');
  const [editing, setEditing] = useState(null);
  const today = todayIso();

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setQuotes(await loadQuotes({ supabase }));
    } catch (loadError) {
      setError(loadError?.message || 'Nie udało się wczytać wycen.');
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => { void reload(); }, [reload]);

  const visible = useMemo(() => quotes.filter((quote) => matchesFilter(quote, filter, today)), [quotes, filter, today]);
  const remindCount = useMemo(() => quotes.filter((quote) => quoteNeedsReminder(quote)).length, [quotes]);

  async function openQuote(id) {
    setError('');
    try {
      setEditing(await loadQuote({ supabase, id }));
    } catch (openError) {
      setError(openError?.message || 'Nie udało się otworzyć wyceny.');
    }
  }

  if (editing) {
    return (
      <QuoteEditor
        supabase={supabase}
        initial={editing}
        onClose={() => { setEditing(null); void reload(); }}
      />
    );
  }

  return (
    <section className="card quotesPanel" data-testid="quotes-panel">
      <div className="quotesHead">
        <div>
          <h2>Wyceny</h2>
          <p className="quotesLead">Wyceny dla klientów na papierze firmowym. Wysyłasz PDF i oznaczasz, co klient odpowiedział.</p>
        </div>
        <div className="quotesTools">
          <button type="button" className="btn primary" data-testid="quote-new" onClick={() => setEditing(emptyQuoteDraft(today))}>+ Nowa wycena</button>
        </div>
      </div>
      <div className="quotesTabs" role="tablist" aria-label="Wyceny i cennik">
        {[['quotes', 'Wyceny'], ['prices', 'Cennik']].map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key}
            className={`quotesTab${tab === key ? ' active' : ''}`} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>
      {tab === 'prices' ? <PriceListCard supabase={supabase} /> : (
        <>
          <div className="quotesFilter" role="tablist" aria-label="Filtr wycen">
            {LIST_FILTERS.map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={filter === key}
                className={`quotesFilterTab${filter === key ? ' active' : ''}`} onClick={() => setFilter(key)}>
                {label}{key === 'remind' && remindCount ? <span className="quotesCount" data-testid="quotes-remind-count"> {remindCount}</span> : null}
              </button>
            ))}
          </div>
          {error ? <p className="quotesError" role="alert">{error}</p> : null}
          {loading ? <p className="quotesEmpty">Wczytuję…</p> : null}
          {!loading && !error && !visible.length ? (
            <p className="quotesEmpty">{filter === 'active' ? 'Brak aktywnych wycen. Nową utworzysz przyciskiem „+ Nowa wycena”.' : 'Brak wycen.'}</p>
          ) : null}
          {visible.length ? (
            <table className="quotesTable" data-testid="quotes-table">
              <thead>
                <tr><th>Numer</th><th>Klient</th><th>Data</th><th>Ważna do</th><th className="num">Netto</th><th>Stan</th></tr>
              </thead>
              <tbody>
                {visible.map((quote) => {
                  const status = quoteDisplayStatus(quote, today);
                  return (
                    <tr key={quote.id} data-testid="quote-row" onClick={() => void openQuote(quote.id)} tabIndex={0}
                      onKeyDown={(event) => { if (event.key === 'Enter') void openQuote(quote.id); }}>
                      <td className="quoteNumber">{quote.number}</td>
                      <td>{quote.client_name}{quote.client_city ? <span className="quotesMuted"> · {quote.client_city}</span> : null}</td>
                      <td>{formatQuoteDate(quote.issue_date)}</td>
                      <td>{formatQuoteDate(quote.valid_until) || '—'}</td>
                      <td className="num">{formatPLN(quote.total_net)}</td>
                      <td>
                        <span className={`quoteStatus ${status}`} data-quote-status={status}>{quoteStatusLabel(status)}</span>
                        {quote.question_at ? <span className="quoteFlag question" title={`Pytanie ${formatQuoteDateTime(quote.question_at)}`}>pytanie</span> : null}
                        {status === 'wyslana' && quote.opened_at ? <span className="quoteFlag" data-testid="quote-opened-flag">otwarta {formatQuoteDateTime(quote.opened_at)}</span> : null}
                        {status === 'wyslana' && !quote.opened_at && quote.sent_at ? <span className="quoteFlag muted">nieotwarta</span> : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : null}
        </>
      )}
    </section>
  );
}

function QuoteEditor({ supabase, initial, onClose }) {
  const [draft, setDraft] = useState(() => ({ ...initial, items: (initial.items || []).map((item) => ({ ...item, key: item.key || item.id || newKey() })) }));
  const [priceList, setPriceList] = useState([]);
  const [contractors, setContractors] = useState([]);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [dirty, setDirty] = useState(!initial.id);
  const [events, setEvents] = useState([]);
  // Kanały wysyłki: domyślnie te, dla których klient ma dane (także po wyborze klienta z Kontrahentów), dopóki nie zmienisz.
  const [sendChannelsChoice, setSendChannelsChoice] = useState(null);
  const [sendResult, setSendResult] = useState(null);

  useEffect(() => {
    if (!draft.id) return undefined;
    let alive = true;
    loadQuoteEvents({ supabase, quoteId: draft.id }).then((rows) => { if (alive) setEvents(rows); }).catch(() => {});
    return () => { alive = false; };
  }, [supabase, draft.id, draft.status, draft.sent_at, draft.last_reminder_at]);

  useEffect(() => {
    let alive = true;
    loadPriceList({ supabase }).then((rows) => { if (alive) setPriceList(rows); }).catch(() => {});
    loadQuoteContractors({ supabase }).then((rows) => { if (alive) setContractors(rows); }).catch(() => {});
    return () => { alive = false; };
  }, [supabase]);

  const totals = useMemo(() => quoteTotals(draft.items), [draft.items]);
  const sectionIndexes = useMemo(() => {
    const indexes = new Set(Object.keys(draft.sectionTitles || {}).map(Number));
    for (const item of draft.items) indexes.add(Number(item.section_index) || 0);
    if (!indexes.size) indexes.add(0);
    return [...indexes].sort((a, b) => a - b);
  }, [draft.items, draft.sectionTitles]);
  const priceGroups = useMemo(() => {
    const groups = [];
    for (const row of priceList) {
      const name = row.series || (row.kind === 'usluga' ? 'Usługi' : 'Inne');
      let group = groups.find((entry) => entry.name === name);
      if (!group) { group = { name, rows: [] }; groups.push(group); }
      group.rows.push(row);
    }
    return groups;
  }, [priceList]);

  const update = (patch) => { setDraft((prev) => ({ ...prev, ...patch })); setDirty(true); setNotice(''); };
  const updateItem = (key, patch) => update({ items: draft.items.map((item) => (item.key === key ? { ...item, ...patch } : item)) });
  const removeItem = (key) => update({ items: draft.items.filter((item) => item.key !== key) });
  const addItem = (sectionIndex, base = {}) => update({
    items: [...draft.items, { key: newKey(), section_index: sectionIndex, name: '', quantity: 1, unit: 'szt.', price_net: 0, ...base }],
  });
  const addFromPriceList = (sectionIndex, priceId) => {
    const row = priceList.find((entry) => String(entry.id) === String(priceId));
    if (!row) return;
    addItem(sectionIndex, { name: row.name, unit: row.unit || 'szt.', price_net: Number(row.price_net) || 0, price_list_id: row.id });
  };
  const addSection = () => {
    const next = Math.max(...sectionIndexes) + 1;
    const ordinal = ['I', 'II', 'III', 'IV', 'V', 'VI'][next] || String(next + 1);
    const titles = { ...(draft.sectionTitles || {}) };
    if (sectionIndexes.length === 1 && !titles[sectionIndexes[0]]) titles[sectionIndexes[0]] = 'ETAP I';
    titles[next] = `ETAP ${ordinal}`;
    update({ sectionTitles: titles });
  };
  // 15.08: rodzaj oferty. „Z etapami” od razu daje ETAP I i ETAP II; zwykła i uproszczona — jedna lista pozycji.
  const layout = normalizeQuoteLayout(draft.layout);
  const changeLayout = (next) => {
    if (next === 'etapy') {
      const titles = { ...(draft.sectionTitles || {}) };
      if (!titles[0]) titles[0] = 'ETAP I';
      if (sectionIndexes.length < 2) titles[Math.max(...sectionIndexes) + 1] = 'ETAP II';
      update({ layout: next, sectionTitles: titles });
      return;
    }
    update({ layout: next, sectionTitles: { 0: '' }, items: draft.items.map((item) => ({ ...item, section_index: 0 })) });
  };
  const removeSection = (index) => {
    const titles = { ...(draft.sectionTitles || {}) };
    delete titles[index];
    update({ sectionTitles: titles, items: draft.items.filter((item) => (Number(item.section_index) || 0) !== index) });
  };
  const pickContractor = (id) => {
    const row = contractors.find((entry) => String(entry.id) === String(id));
    if (!row) { update({ contractor_id: null }); return; }
    update({
      contractor_id: row.id,
      client_name: row.company_name || '',
      client_street: row.street || '',
      client_city: row.city || '',
      client_phone: row.phone || '',
      client_email: row.email || '',
      client_nip: row.nip || '',
    });
  };

  async function persist() {
    const problem = validateQuoteDraft(draft);
    if (problem) throw new Error(problem);
    const saved = await saveQuote({ supabase, draft });
    setDraft((prev) => ({ ...prev, id: saved.id, number: saved.number }));
    setDirty(false);
    return { ...draft, id: saved.id, number: saved.number };
  }

  async function run(label, action) {
    setBusy(label);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (actionError) {
      setError(actionError?.message || 'Coś poszło nie tak.');
    } finally {
      setBusy('');
    }
  }

  const handleSave = () => run('save', async () => { const saved = await persist(); setNotice(`Zapisano wycenę ${saved.number}.`); });
  const handlePdf = () => run('pdf', async () => {
    // Okno PDF otwierane w kliknięciu; zapis (gdy są zmiany) przed złożeniem PDF.
    await openQuotePdf(async () => (dirty || !draft.id ? persist() : draft));
  });
  const handleStatus = (status) => run(`status-${status}`, async () => {
    const saved = dirty || !draft.id ? await persist() : draft;
    await setQuoteStatus({ supabase, id: saved.id, status });
    setDraft((prev) => ({ ...prev, status }));
    setNotice(`Stan: ${quoteStatusLabel(status)}.`);
  });
  const hasPhone = Boolean(String(draft.client_phone || '').trim());
  const hasEmail = Boolean(String(draft.client_email || '').trim());
  const sendChannels = {
    sms: hasPhone && (sendChannelsChoice ? sendChannelsChoice.sms : true),
    email: hasEmail && (sendChannelsChoice ? sendChannelsChoice.email : true),
  };
  const setSendChannels = (update) => setSendChannelsChoice(update(sendChannels));
  const sendKind = draft.sent_at && draft.status === 'wyslana' ? 'reminder' : 'send';
  const handleSend = () => run('send', async () => {
    setSendResult(null);
    const channels = { sms: Boolean(sendChannels.sms), email: Boolean(sendChannels.email) };
    if (!channels.sms && !channels.email) throw new Error('Zaznacz SMS albo e-mail.');
    const saved = dirty || !draft.id ? await persist() : draft;
    let pdfBase64 = '';
    if (channels.email) {
      const { blob } = await createQuotePdfBlob(saved);
      pdfBase64 = await blobToBase64(blob);
    }
    const result = await sendQuoteToClient({
      supabase, quoteId: saved.id, kind: sendKind, channels, pdfBase64, pdfFileName: quotePdfFileName(saved),
    });
    setSendResult(result);
    const fresh = await loadQuote({ supabase, id: saved.id });
    setDraft((prev) => ({ ...prev, status: fresh.status, public_token: fresh.public_token, sent_at: fresh.sent_at,
      last_reminder_at: fresh.last_reminder_at, opened_at: fresh.opened_at }));
    const okChannels = Object.entries(result.results || {}).filter(([, value]) => value?.ok).map(([key]) => (key === 'sms' ? 'SMS' : 'e-mail'));
    if (okChannels.length) setNotice(`${sendKind === 'reminder' ? 'Przypomnienie wysłane' : 'Wycena wysłana'}: ${okChannels.join(' i ')}.`);
  });
  const publicLink = quotePublicLink(draft.public_token);
  const copyLink = () => run('copy', async () => {
    await navigator.clipboard.writeText(publicLink);
    setNotice('Skopiowano link do wyceny.');
  });

  const handleDelete = () => run('delete', async () => {
    if (draft.id) await deleteQuote({ supabase, id: draft.id });
    onClose();
  });

  const displayStatus = quoteDisplayStatus(draft);

  return (
    <section className="card quotesPanel quoteEditor" data-testid="quote-editor">
      <div className="quotesHead">
        <div>
          <button type="button" className="btn quoteBack" onClick={onClose}>← Wyceny</button>
          <h2>{draft.number ? `Wycena ${draft.number}` : 'Nowa wycena'}</h2>
          <span className={`quoteStatus ${displayStatus}`} data-testid="quote-editor-status">{quoteStatusLabel(displayStatus)}</span>
          {dirty && draft.id ? <span className="quotesMuted"> · niezapisane zmiany</span> : null}
        </div>
        <div className="quotesTools">
          <button type="button" className="btn primary" data-testid="quote-save" disabled={Boolean(busy)} onClick={() => void handleSave()}>
            {busy === 'save' ? 'Zapisuję…' : 'Zapisz'}
          </button>
          <button type="button" className="btn" data-testid="quote-pdf" disabled={Boolean(busy)} onClick={() => void handlePdf()}>
            {busy === 'pdf' ? 'Przygotowuję…' : 'PDF'}
          </button>
        </div>
      </div>
      {error ? <p className="quotesError" role="alert">{error}</p> : null}
      {notice ? <p className="quotesNotice" role="status">{notice}</p> : null}

      <div className="quoteGrid">
        <fieldset className="quoteBox">
          <legend>Klient</legend>
          <label className="quoteField wide">
            <span>Wybierz z Kontrahentów</span>
            <select className="input" data-testid="quote-contractor" value={draft.contractor_id || ''} onChange={(event) => pickContractor(event.target.value)}>
              <option value="">— nowy klient / wpisz ręcznie —</option>
              {contractors.map((row) => (
                <option key={row.id} value={row.id}>{row.company_name}{row.city ? ` · ${row.city}` : ''}</option>
              ))}
            </select>
          </label>
          <label className="quoteField wide"><span>Nazwa / imię i nazwisko</span>
            <input className="input" data-testid="quote-client-name" value={draft.client_name} onChange={(event) => update({ client_name: event.target.value })} /></label>
          <label className="quoteField"><span>Ulica</span>
            <input className="input" value={draft.client_street} onChange={(event) => update({ client_street: event.target.value })} /></label>
          <label className="quoteField"><span>Miejscowość</span>
            <input className="input" value={draft.client_city} onChange={(event) => update({ client_city: event.target.value })} /></label>
          <label className="quoteField"><span>Telefon</span>
            <input className="input" value={draft.client_phone} onChange={(event) => update({ client_phone: event.target.value })} /></label>
          <label className="quoteField"><span>E-mail</span>
            <input className="input" value={draft.client_email} onChange={(event) => update({ client_email: event.target.value })} /></label>
          <label className="quoteField"><span>NIP (firma)</span>
            <input className="input" value={draft.client_nip} onChange={(event) => update({ client_nip: event.target.value })} /></label>
        </fieldset>

        <fieldset className="quoteBox">
          <legend>Wycena</legend>
          <label className="quoteField"><span>Data</span>
            <input type="date" className="input" value={draft.issue_date}
              onChange={(event) => update({ issue_date: event.target.value, valid_until: addDaysIso(event.target.value, QUOTE_VALID_DAYS) || draft.valid_until })} /></label>
          <label className="quoteField"><span>Ważna do</span>
            <input type="date" className="input" value={draft.valid_until || ''} onChange={(event) => update({ valid_until: event.target.value })} /></label>
          <label className="quoteField wide"><span>Rodzaj oferty</span>
            <select className="input" data-testid="quote-layout" value={layout} onChange={(event) => changeLayout(event.target.value)}>
              {QUOTE_LAYOUTS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select></label>
          <label className="quoteField wide"><span>VAT</span>
            <select className="input" data-testid="quote-vat-mode" value={draft.vat_mode} onChange={(event) => update({ vat_mode: event.target.value })}>
              {QUOTE_VAT_MODES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select></label>
          <label className="quoteField wide"><span>Wstęp</span>
            <textarea className="input" rows={2} value={draft.intro} onChange={(event) => update({ intro: event.target.value })} /></label>
          <label className="quoteField wide"><span>Oferta obejmuje (jeden punkt w linii)</span>
            <textarea className="input" rows={6} value={draft.scope} onChange={(event) => update({ scope: event.target.value })} /></label>
        </fieldset>
      </div>

      {sectionIndexes.map((sectionIndex) => {
        const items = draft.items.filter((item) => (Number(item.section_index) || 0) === sectionIndex);
        const sectionNet = items.reduce((sum, item) => sum + itemNet(item), 0);
        return (
          <fieldset key={sectionIndex} className="quoteBox quoteSection" data-testid="quote-section">
            <legend>Pozycje</legend>
            {sectionIndexes.length > 1 || (draft.sectionTitles || {})[sectionIndex] ? (
              <div className="quoteSectionHead">
                <input className="input quoteSectionTitle" aria-label="Nazwa etapu" value={(draft.sectionTitles || {})[sectionIndex] || ''}
                  onChange={(event) => update({ sectionTitles: { ...(draft.sectionTitles || {}), [sectionIndex]: event.target.value } })} />
                {sectionIndexes.length > 1 ? <button type="button" className="btn small" onClick={() => removeSection(sectionIndex)}>Usuń etap</button> : null}
              </div>
            ) : null}
            <table className="quoteItems">
              <thead><tr><th>Nazwa</th><th className="num">Ilość</th><th>j.m.</th><th className="num">Cena netto</th><th className="num">Wartość</th><th /></tr></thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.key} data-testid="quote-item">
                    <td><input className="input" aria-label="Nazwa pozycji" value={item.name} onChange={(event) => updateItem(item.key, { name: event.target.value })} /></td>
                    <td className="num"><input className="input qty" inputMode="decimal" aria-label="Ilość" value={String(item.quantity ?? '')}
                      onChange={(event) => updateItem(item.key, { quantity: event.target.value })} /></td>
                    <td><input className="input unit" aria-label="Jednostka" value={item.unit || ''} onChange={(event) => updateItem(item.key, { unit: event.target.value })} /></td>
                    <td className="num"><input className="input price" inputMode="decimal" aria-label="Cena netto" value={String(item.price_net ?? '')}
                      onChange={(event) => updateItem(item.key, { price_net: event.target.value })} /></td>
                    <td className="num quoteItemValue" data-testid="quote-item-value">{formatPLN(itemNet(item))}</td>
                    <td><button type="button" className="btn small" aria-label="Usuń pozycję" onClick={() => removeItem(item.key)}>×</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="quoteAddRow">
              <select className="input" data-testid="quote-add-from-price-list" value="" onChange={(event) => addFromPriceList(sectionIndex, event.target.value)}>
                <option value="">+ Dodaj z cennika…</option>
                {priceGroups.map((group) => (
                  <optgroup key={group.name} label={group.name}>
                    {group.rows.map((row) => (
                      <option key={row.id} value={row.id}>{row.name}{row.area ? ` (${row.area})` : ''} — {formatPLN(row.price_net)}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <button type="button" className="btn" data-testid="quote-add-item" onClick={() => addItem(sectionIndex)}>+ Własna pozycja</button>
              {sectionIndexes.length > 1 ? <span className="quoteSectionSum" data-testid="quote-section-net">Razem etap: {formatPLN(sectionNet)} netto</span> : null}
            </div>
          </fieldset>
        );
      })}
      <div className="quoteAddRow">
        {layout === 'etapy' ? <button type="button" className="btn" data-testid="quote-add-section" onClick={addSection}>+ Dodaj etap</button> : null}
        {layout === 'uproszczona' ? (
          <span className="quotesMuted" data-testid="quote-layout-hint">Na ofercie uproszczonej pozycje są bez cen — klient widzi tylko jedną kwotę „urządzenia wraz z montażem”.</span>
        ) : null}
      </div>

      <div className="quoteGrid">
        <fieldset className="quoteBox">
          <legend>Uwagi</legend>
          <label className="quoteField wide"><span>Rabat (dopisek, np. „Rabat na urządzenia – 25%”)</span>
            <input className="input" value={draft.discount_note} onChange={(event) => update({ discount_note: event.target.value })} /></label>
          <label className="quoteField wide"><span>Uwagi dla klienta (na wycenie)</span>
            <textarea className="input" rows={3} value={draft.client_notes} onChange={(event) => update({ client_notes: event.target.value })} /></label>
          <label className="quoteField wide"><span>Notatka wewnętrzna (tylko dla Ciebie)</span>
            <textarea className="input" rows={2} value={draft.internal_note} onChange={(event) => update({ internal_note: event.target.value })} /></label>
        </fieldset>
        <fieldset className="quoteBox quoteTotals" data-testid="quote-totals">
          <legend>Podsumowanie</legend>
          <div className="quoteTotalRow main"><span>Razem netto</span><strong data-testid="quote-total-net">{formatPLN(totals.net)}</strong></div>
          {draft.vat_mode !== 'firma' ? (
            <div className="quoteTotalRow"><span>z VAT 8% (dom)</span><strong data-testid="quote-total-gross8">{formatPLN(totals.gross8)}</strong></div>
          ) : null}
          {draft.vat_mode !== 'dom' ? (
            <div className="quoteTotalRow"><span>z VAT 23% (firma)</span><strong data-testid="quote-total-gross23">{formatPLN(totals.gross23)}</strong></div>
          ) : null}
          <div className="quoteStatusActions">
            <span className="quotesMuted">Oznacz:</span>
            {QUOTE_STATUSES.filter(([key]) => key !== 'szkic').map(([key, label]) => (
              <button key={key} type="button" className={`btn small${draft.status === key ? ' active' : ''}`} data-testid={`quote-status-${key}`}
                disabled={Boolean(busy)} onClick={() => void handleStatus(key)}>{label}</button>
            ))}
          </div>
          <div className="quoteStatusActions">
            {confirmDelete ? (
              <>
                <span className="quotesError">Usunąć wycenę{draft.number ? ` ${draft.number}` : ''}?</span>
                <button type="button" className="btn small danger" data-testid="quote-delete-confirm" onClick={() => void handleDelete()}>Tak, usuń</button>
                <button type="button" className="btn small" onClick={() => setConfirmDelete(false)}>Nie</button>
              </>
            ) : (
              <button type="button" className="btn small" data-testid="quote-delete" onClick={() => setConfirmDelete(true)}>Usuń wycenę</button>
            )}
          </div>
        </fieldset>
      </div>

      <div className="quoteGrid">
        <fieldset className="quoteBox quoteSendBox" data-testid="quote-send-box">
          <legend>Wysyłka do klienta</legend>
          <label className="quoteCheck">
            <input type="checkbox" data-testid="quote-send-sms" checked={Boolean(sendChannels.sms)} disabled={!String(draft.client_phone || '').trim()}
              onChange={(event) => setSendChannels((prev) => ({ ...prev, sms: event.target.checked }))} />
            SMS z linkiem{draft.client_phone ? ` — ${draft.client_phone}` : ' (brak telefonu)'}
          </label>
          <label className="quoteCheck">
            <input type="checkbox" data-testid="quote-send-email" checked={Boolean(sendChannels.email)} disabled={!String(draft.client_email || '').trim()}
              onChange={(event) => setSendChannels((prev) => ({ ...prev, email: event.target.checked }))} />
            E-mail z linkiem i PDF{draft.client_email ? ` — ${draft.client_email}` : ' (brak e-maila)'}
          </label>
          <p className="quotesMuted quoteSendHint">
            {sendKind === 'reminder'
              ? 'Klient dostanie przypomnienie z tym samym linkiem do wyceny.'
              : 'Klient dostanie link do wyceny z przyciskiem „Akceptuję”. Wycena zmieni stan na „Wysłana”.'}
          </p>
          {draft.status === 'szkic' || draft.status === 'wyslana' ? (
            <button type="button" className="btn primary" data-testid="quote-send" disabled={Boolean(busy)} onClick={() => void handleSend()}>
              {busy === 'send' ? 'Wysyłam…' : sendKind === 'reminder' ? 'Przypomnij klientowi' : 'Wyślij klientowi'}
            </button>
          ) : <p className="quotesMuted">Wycena {quoteStatusLabel(draft.status).toLowerCase()} — wysyłka niedostępna.</p>}
          {sendResult?.results ? (
            <ul className="quoteSendResults" data-testid="quote-send-results">
              {Object.entries(sendResult.results).map(([key, value]) => (
                <li key={key} className={value?.ok ? 'ok' : 'fail'}>{key === 'sms' ? 'SMS' : 'E-mail'}: {value?.ok ? 'wysłano' : value?.error || 'nie wysłano'}</li>
              ))}
            </ul>
          ) : null}
          {publicLink ? (
            <div className="quoteLinkRow">
              <input className="input" readOnly aria-label="Link do wyceny" data-testid="quote-public-link" value={publicLink} />
              <button type="button" className="btn small" onClick={() => void copyLink()}>Kopiuj link</button>
              <a className="btn small" href={publicLink} target="_blank" rel="noopener noreferrer">Podgląd jak klient</a>
            </div>
          ) : null}
        </fieldset>
        <fieldset className="quoteBox quoteHistory" data-testid="quote-history">
          <legend>Historia</legend>
          {draft.status === 'zaakceptowana' && draft.accepted_at ? (
            <p className="quotesNotice" data-testid="quote-accepted-info">
              Zaakceptowana przez klienta {formatQuoteDateTime(draft.accepted_at)}{draft.accept_note ? ` — „${draft.accept_note}”` : ''}
            </p>
          ) : null}
          {events.length ? (
            <ul className="quoteEvents">
              {events.map((event) => (
                <li key={event.id} className={event.ok === false ? 'fail' : ''} data-testid="quote-event">
                  <span className="quotesMuted">{formatQuoteDateTime(event.created_at)}</span> {quoteEventLabel(event)}
                  {event.kind === 'question' && event.note ? <span className="quoteEventNote">: „{event.note}”{event.channel?.startsWith('tel:') ? ` · tel. ${event.channel.slice(6)}` : ''}</span> : null}
                  {event.kind === 'accepted' && event.note ? <span className="quoteEventNote">: „{event.note}”</span> : null}
                  {event.ok === false && event.note ? <span className="quoteEventNote"> ({event.note})</span> : null}
                </li>
              ))}
            </ul>
          ) : <p className="quotesMuted">Jeszcze nic się nie wydarzyło.</p>}
        </fieldset>
      </div>
    </section>
  );
}
