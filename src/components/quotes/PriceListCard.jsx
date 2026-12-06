import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { formatPLN, loadPriceList, parseAmount, savePriceListItem } from '../../modules/quotes.js';

// WAWIS 15.05 — cennik do wycen (ceny netto po rabacie, samo urządzenie — decyzja właściciela 06.12.2026).
// Zmiana ceny nie zmienia wycen już zapisanych (wycena pamięta ceny z dnia wystawienia).

export default function PriceListCard({ supabase }) {
  const [rows, setRows] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [rowState, setRowState] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await loadPriceList({ supabase, includeInactive: true });
      setRows(list);
      setDrafts({});
    } catch (loadError) {
      setError(loadError?.message || 'Nie udało się wczytać cennika.');
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => { void reload(); }, [reload]);

  const groups = useMemo(() => {
    const result = [];
    for (const row of rows) {
      const name = row.series || (row.kind === 'usluga' ? 'Usługi' : 'Inne');
      let group = result.find((entry) => entry.name === name);
      if (!group) { group = { name, rows: [] }; result.push(group); }
      group.rows.push(row);
    }
    return result;
  }, [rows]);

  const draftOf = (row) => drafts[row.id] || { name: row.name, price_net: String(Number(row.price_net) || 0).replace('.', ','), active: row.active !== false };
  const setDraft = (row, patch) => setDrafts((prev) => ({ ...prev, [row.id]: { ...draftOf(row), ...patch } }));

  async function saveRow(row) {
    const draft = draftOf(row);
    setRowState((prev) => ({ ...prev, [row.id]: { busy: true } }));
    try {
      const saved = await savePriceListItem({ supabase, item: { ...row, ...draft, price_net: parseAmount(draft.price_net) } });
      setRows((prev) => prev.map((item) => (item.id === row.id ? { ...item, ...saved } : item)));
      setDrafts((prev) => { const next = { ...prev }; delete next[row.id]; return next; });
      setRowState((prev) => ({ ...prev, [row.id]: { saved: true } }));
    } catch (saveError) {
      setRowState((prev) => ({ ...prev, [row.id]: { error: saveError?.message || 'Nie udało się zapisać.' } }));
    }
  }

  async function saveNew() {
    setRowState((prev) => ({ ...prev, new: { busy: true } }));
    try {
      const maxSort = rows.reduce((max, row) => Math.max(max, Number(row.sort) || 0), 0);
      const saved = await savePriceListItem({ supabase, item: { ...adding, sort: maxSort + 10, price_net: parseAmount(adding.price_net) } });
      setRows((prev) => [...prev, saved]);
      setAdding(null);
      setRowState((prev) => ({ ...prev, new: {} }));
    } catch (saveError) {
      setRowState((prev) => ({ ...prev, new: { error: saveError?.message || 'Nie udało się dodać.' } }));
    }
  }

  return (
    <div className="priceListCard" data-testid="price-list">
      <div className="quotesHead">
        <p className="quotesLead">Ceny netto po rabacie, samo urządzenie. Montaż wyceniasz przy każdej wycenie. Zmiana ceny nie zmienia zapisanych wycen.</p>
        <div className="quotesTools">
          <button type="button" className="btn" data-testid="price-add" onClick={() => setAdding({ kind: 'urzadzenie', series: '', name: '', unit: 'szt.', price_net: '' })}>+ Pozycja</button>
        </div>
      </div>
      {error ? <p className="quotesError" role="alert">{error}</p> : null}
      {loading ? <p className="quotesEmpty">Wczytuję…</p> : null}
      {adding ? (
        <div className="priceRow priceRowNew" data-testid="price-new-row">
          <input className="input" aria-label="Grupa" placeholder="Grupa, np. Rotenso Ukura H" value={adding.series} onChange={(event) => setAdding({ ...adding, series: event.target.value })} />
          <input className="input" aria-label="Nazwa" placeholder="Nazwa na wycenie" value={adding.name} onChange={(event) => setAdding({ ...adding, name: event.target.value })} />
          <input className="input unit" aria-label="Jednostka" value={adding.unit} onChange={(event) => setAdding({ ...adding, unit: event.target.value })} />
          <input className="input price" aria-label="Cena netto" inputMode="decimal" placeholder="Cena netto" value={adding.price_net} onChange={(event) => setAdding({ ...adding, price_net: event.target.value })} />
          <button type="button" className="btn primary small" onClick={() => void saveNew()} disabled={rowState.new?.busy}>Dodaj</button>
          <button type="button" className="btn small" onClick={() => setAdding(null)}>Anuluj</button>
          {rowState.new?.error ? <p className="quotesError" role="alert">{rowState.new.error}</p> : null}
        </div>
      ) : null}
      {groups.map((group) => (
        <div key={group.name} className="priceGroup">
          <h3>{group.name}</h3>
          {group.rows.map((row) => {
            const draft = draftOf(row);
            const changed = Boolean(drafts[row.id]);
            const state = rowState[row.id] || {};
            return (
              <div key={row.id} className={`priceRow${draft.active ? '' : ' inactive'}`} data-testid="price-row">
                <input className="input" aria-label="Nazwa" value={draft.name} onChange={(event) => setDraft(row, { name: event.target.value })} />
                <span className="quotesMuted priceArea">{row.area || ''}</span>
                <span className="quotesMuted">{row.unit}</span>
                <input className="input price" aria-label="Cena netto" inputMode="decimal" value={draft.price_net} onChange={(event) => setDraft(row, { price_net: event.target.value })} />
                <label className="priceActive"><input type="checkbox" checked={draft.active} onChange={(event) => setDraft(row, { active: event.target.checked })} /> w użyciu</label>
                {changed ? (
                  <button type="button" className="btn primary small" disabled={state.busy} onClick={() => void saveRow(row)}>Zapisz</button>
                ) : (
                  <span className="quotesMuted priceNow">{state.saved ? 'Zapisano' : formatPLN(row.price_net)}</span>
                )}
                {state.error ? <p className="quotesError" role="alert">{state.error}</p> : null}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
