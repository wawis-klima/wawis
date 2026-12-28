// WAWIS 15.59 — numer telefonu skopiowany z iPhone'a (zgłoszenie właściciela 28.12.2026: „podaję poprawny numer, a nie
// mogę zapisać zlecenia”). Kontakty i wiadomości na iPhonie dokładają do kopiowanego numeru niewidoczne znaki kierunku
// tekstu (U+202A…U+202C, U+2066…U+2069), a strony www nietypowe spacje i myślniki. Numer wyglądał dobrze, ale
// sprawdzenie go odrzucało. Czyścimy go w jednym miejscu: przy wpisywaniu, przy sprawdzaniu i przy zapisie.

/** Tekst w polu telefonu: bez niewidocznych znaków. Nie przycina spacji, żeby nie przeszkadzać w pisaniu. */
export function cleanPhoneInput(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .replace(/\p{Cf}/gu, '')
    .replace(/[\p{Cc}\p{Zs}]/gu, ' ')
    .replace(/[\p{Pd}\u2212]/gu, '-')
    .replace(/^\s*tel(?:efon)?[.:\s]*(?=[+(\d])/i, '');
}

/** Numer do sprawdzenia i zapisu. */
export function cleanPhoneText(value) {
  return cleanPhoneInput(value).trim();
}

// 15.16: numer zagraniczny też przejdzie — co najmniej 9 cyfr i tylko znaki spotykane w numerach telefonu.
export function hasClientPhone(value) {
  const text = cleanPhoneText(value);
  return /^[0-9+()\s./-]+$/.test(text) && text.replace(/\D+/g, '').length >= 9;
}
