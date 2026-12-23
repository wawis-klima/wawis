// 14.22: Chrome i Edge na komputerze otwierają kalendarz tylko z ikonki, która w tym polu jest niewidoczna
// (pole systemowe jest przezroczyste nad czytelnym tekstem — układ dla Safari na iPhonie). Przy myszce
// otwieramy wybór daty/godziny kliknięciem w całe pole; na ekranie dotykowym bez zmian.
export function openNativePickerOnDesktop(event) {
  if (event.currentTarget.disabled) return;
  if (typeof window === 'undefined' || !window.matchMedia?.('(pointer: fine)').matches) return;
  try { event.currentTarget.showPicker?.(); } catch { /* przeglądarka bez showPicker — zostaje wpisywanie z klawiatury */ }
}
