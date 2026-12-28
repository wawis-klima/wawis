// WAWIS 15.63 — iPad po zalogowaniu administratora (właściciel 28.12.2026: „tutaj mamy mieć tylko możliwość, żeby pracownik
// się odbił, więcej nam tu nie potrzeba”). Zamiast całej aplikacji jeden przycisk uruchamiający rejestrator.
// 15.64: bez wejścia do całej aplikacji („ma być tylko rejestrator, żeby nikt nie mógł nic pokombinować”).
import React, { useState } from 'react';
import { startTimeClock } from './start-time-clock.js';
import './time-clock-setup.css';

export default function TimeClockSetup({ supabase, onLogout }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const start = async () => {
    if (busy) return;
    setBusy(true); setError('');
    try { await startTimeClock({ supabase, onLogout }); } catch (failure) { setError(failure.message); setBusy(false); }
  };
  return (
    <main className="tcSetup" data-testid="time-clock-setup">
      <img src="/logo.png" alt="WAWIS" className="tcSetupLogo" />
      <h1>Rejestrator godzin</h1>
      <p>Po naciśnięciu ten iPad zostanie wylogowany i będzie pokazywać tylko ekran odbijania.</p>
      {/* Ikona na iPadzie ma osobną pamięć niż Safari — rejestrator uruchomiony w Safari nie zadziałałby z ikony. */}
      {navigator.standalone === false ? <p className="tcSetupHint">Najpierw dodaj WAWIS do ekranu początkowego (Udostępnij → Do ekranu początkowego) i otwórz go z ikony.</p> : null}
      {error ? <p className="tcSetupError" role="alert">{error}</p> : null}
      <button type="button" className="tcSetupStart" disabled={busy} onClick={start}>{busy ? 'Uruchamianie…' : 'Uruchom rejestrator'}</button>
      <div className="tcSetupLinks">
        <button type="button" disabled={busy} onClick={onLogout}>Wyloguj</button>
      </div>
    </main>
  );
}
