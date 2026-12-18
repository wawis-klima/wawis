import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { APP_VERSION } from '../../version.js';
import { buildTeamStatusRows, loadTeamStatus } from '../../modules/team-status.js';

// WAWIS 15.35 — karta „Zespół” w Centrum 360: jeden wiersz na osobę (wersja na telefonie, aktywność, powiadomienia,
// zdjęcia w kolejce, problemy z tabliczkami w 7 dni). Tylko odczyt. Błąd → komunikat i „Spróbuj ponownie”.
const COLUMNS = [
  { key: 'version', label: 'Wersja na telefonie' },
  { key: 'activity', label: 'Ostatnio aktywny' },
  { key: 'push', label: 'Powiadomienia' },
  { key: 'queue', label: 'Zdjęcia w kolejce' },
  { key: 'nameplates', label: 'Tabliczki (7 dni)' },
];

function StatusCell({ cell }) {
  return (
    <span className={`teamStatusChip teamStatusChip-${cell.tone}`} title={cell.detail} data-tone={cell.tone}>
      {cell.label}
    </span>
  );
}

export default function TeamStatusPanel({ supabase = null }) {
  const [state, setState] = useState({ status: 'loading', rows: [], error: '' });

  const refresh = useCallback(() => {
    if (!supabase) return undefined;
    let cancelled = false;
    setState((previous) => ({ ...previous, status: 'loading', error: '' }));
    loadTeamStatus({ supabase })
      .then(({ rows }) => { if (!cancelled) setState({ status: 'ready', rows, error: '' }); })
      .catch((error) => {
        if (!cancelled) setState({ status: 'error', rows: [], error: String(error?.message || 'Nie udało się odczytać danych.') });
      });
    return () => { cancelled = true; };
  }, [supabase]);

  useEffect(() => refresh(), [refresh]);

  const rows = useMemo(() => buildTeamStatusRows(state.rows, { currentVersion: APP_VERSION }), [state.rows]);
  const attentionCount = rows.filter((row) => row.attention).length;

  if (!supabase) return null;

  return (
    <div className="centrum360Panel centrum360TeamPanel" data-testid="center360-team">
      <div className="centrum360PanelHeader compact">
        <div>
          <h2>Zespół</h2>
          <p>
            {state.status === 'ready'
              ? (attentionCount ? `Do sprawdzenia: ${attentionCount} z ${rows.length}` : 'Wszystko w porządku')
              : 'Telefony pracowników: wersja, powiadomienia, zdjęcia'}
          </p>
        </div>
        <button type="button" className="centrum360TinyButton" onClick={refresh} disabled={state.status === 'loading'}>
          {state.status === 'loading' ? 'Odczytuję…' : 'Odśwież'}
        </button>
      </div>

      {state.status === 'error' ? (
        <div className="centrum360EmptyState teamStatusError" role="alert">
          Nie udało się odczytać stanu zespołu. {state.error}
        </div>
      ) : null}

      {state.status === 'ready' && !rows.length ? (
        <div className="centrum360EmptyState">Brak osób w zespole.</div>
      ) : null}

      {rows.length ? (
        <div className="teamStatusTableWrap">
          <table className="teamStatusTable">
            <thead>
              <tr>
                <th scope="col">Osoba</th>
                {COLUMNS.map((column) => <th scope="col" key={column.key}>{column.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className={row.critical ? 'teamStatusRowCritical' : undefined} data-testid="center360-team-row">
                  <th scope="row">
                    <span className="teamStatusName">{row.name}</span>
                    <span className="teamStatusRole">{row.role}</span>
                  </th>
                  {COLUMNS.map((column) => (
                    <td key={column.key} data-column={column.key}><StatusCell cell={row.cells[column.key]} /></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <p className="teamStatusNote">Wersja i kolejka zdjęć pochodzą z ostatniego zgłoszenia telefonu (aplikacja wysyła je przy ostrzeżeniach i błędach). Najedź na pole, aby zobaczyć wyjaśnienie.</p>
    </div>
  );
}
