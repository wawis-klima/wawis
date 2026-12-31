// WAWIS 15.81 — awaryjny PIN (właściciel 31.12.2026: czytnik się zawiesił i nikt by się nie odbił). PIN to drugi „brelok” tej
// samej osoby: baza, kolejka i zdjęcie działają tak samo. Cyfry zapisujemy literami G–P, bo „Godziny” dostają z bazy tylko cztery
// ostatnie znaki numeru, a prawdziwy brelok ma tam zawsze cyfry albo A–F. Dzięki temu PIN odróżnia się bez zmian w bazie.
const LETTERS = 'GHIJKLMNOP';

export const PIN_LENGTH = 4;
export const pinToCard = (pin) => `PIN${[...String(pin)].map((digit) => LETTERS[Number(digit)]).join('')}`;
/** Cztery ostatnie znaki numeru → PIN albo '' (zwykły brelok). */
export const pinFromTail = (tail) => (/^[G-P]{4}$/.test(String(tail || '')) ? [...tail].map((letter) => LETTERS.indexOf(letter)).join('') : '');

/** 15.83: ten sam PIN albo o jedną pomyłkę palca od niego (inna jedna cyfra, dwie sąsiednie zamienione) — odbiłby kolegę. */
export function similarPins(left, right) {
  const different = [...left].map((digit, index) => (digit === right[index] ? -1 : index)).filter((index) => index >= 0);
  if (different.length < 2) return true;
  const [first, second] = different;
  return different.length === 2 && second === first + 1 && left[first] === right[second] && left[second] === right[first];
}

/** Losowy PIN: niczyj, niepodobny do cudzego i nie do zgadnięcia od razu (1111, 1234…). */
export function newPin(taken = [], random = () => crypto.getRandomValues(new Uint32Array(1))[0]) {
  const easy = (pin) => /^(\d)\1{3}$/.test(pin) || '01234567890'.includes(pin) || '09876543210'.includes(pin);
  for (;;) {
    const pin = String(random() % 10_000).padStart(PIN_LENGTH, '0');
    if (!easy(pin) && !taken.some((other) => similarPins(other, pin))) return pin;
  }
}
