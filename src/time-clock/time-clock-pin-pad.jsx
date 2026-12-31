// WAWIS 15.81 — klawiatura PIN-u na iPadzie, gdy czytnik nie reaguje na brelok.
import React, { useEffect, useState } from 'react';
import { PIN_LENGTH } from './time-clock-pin.js';

const IDLE_MS = 20_000; // porzucone wpisywanie samo wraca do zegara

/** onPin(pin) → true, gdy to czyjś PIN (dalej pokazuje się wynik odbicia), false przy błędnym. */
export default function TimeClockPinPad({ locked, onPin, onClose }) {
  const [digits, setDigits] = useState('');
  const [wrong, setWrong] = useState(false);
  const checking = digits.length === PIN_LENGTH;

  useEffect(() => {
    if (checking) return undefined;
    const timer = setTimeout(onClose, IDLE_MS);
    return () => clearTimeout(timer);
  }, [checking, digits, locked, onClose]);

  async function press(digit) {
    if (checking || locked) return;
    const next = digits + digit;
    setDigits(next); setWrong(false);
    if (next.length === PIN_LENGTH && !(await onPin(next))) { setDigits(''); setWrong(true); }
  }

  const message = locked ? 'Za dużo prób. Poczekaj minutę.' : checking ? 'Sprawdzam…' : wrong ? 'Zły PIN. Wpisz jeszcze raz.' : '';
  return (
    // Naciśnięcie klawisza nie może odznaczyć pola czytnika — iPad przestałby słuchać breloków.
    <div className="tcPin" data-testid="time-clock-pin" onMouseDown={(event) => event.preventDefault()}>
      <p className="tcPinTitle">Wpisz swój PIN</p>
      <p className="tcPinDots" data-testid="time-clock-pin-dots" aria-label={`Wpisane cyfry: ${digits.length}`}>
        {Array.from({ length: PIN_LENGTH }, (_, index) => <span key={index} className={index < digits.length ? 'tcPinDot tcPinDot--on' : 'tcPinDot'} />)}
      </p>
      <p className="tcPinMessage" role="status" data-testid="time-clock-pin-message">{message}</p>
      <div className="tcPinKeys">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => <button key={digit} type="button" className="tcPinKey" disabled={locked} onClick={() => press(digit)}>{digit}</button>)}
        <button type="button" className="tcPinKey tcPinKey--word" onClick={onClose}>Anuluj</button>
        <button type="button" className="tcPinKey" disabled={locked} onClick={() => press('0')}>0</button>
        <button type="button" className="tcPinKey tcPinKey--word" disabled={locked || checking} onClick={() => setDigits(digits.slice(0, -1))}>Cofnij</button>
      </div>
    </div>
  );
}
