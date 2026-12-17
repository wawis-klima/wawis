import { isPushDisplayOn } from "./pushState.js";

// WAWIS 15.32 (audyt 17.12.2026, decyzja właściciela): pasek „Nie dostajesz powiadomień o nowych montażach”.
// Powód: telefon, na którym pracownik pracuje, może nie mieć subskrypcji PUSH (u Krystiana od 8.10 serwer wysłał
// 34 powiadomienia na stary telefon i żadne się nie wyświetliło), a mały przełącznik „PUSH OFF” łatwo przeoczyć.
// Pasek pokazujemy tylko, gdy stan jest znany i przełącznik jest wyłączony — dokładnie wtedy, gdy przełącznik
// pokazuje OFF. Przy włączonym PUSH (także w trakcie naprawy subskrypcji w tle) i w trakcie sprawdzania: nic.
// Brak klucza PUSH w konfiguracji aplikacji to sprawa wdrożenia, nie pracownika — wtedy też nic.
export function getPushOffBanner(pushState) {
  if (!pushState || pushState.statusKnown !== true) return null;
  if (isPushDisplayOn(pushState)) return null;
  if (!pushState.vapidConfigured) return null;

  // Otwarte w przeglądarce, nie z ikony na ekranie początkowym: PUSH i tak nie zadziała (wymagana zainstalowana
  // aplikacja), a zainstalowana aplikacja na iPhonie ma własną zgodę — dlatego najpierw instrukcja instalacji,
  // nawet gdy przeglądarka zgłasza zgodę „zablokowana”.
  if (!pushState.supported && pushState.diagnostics?.standalone === false) {
    return {
      kind: "install",
      canEnable: false,
      title: "Nie dostajesz powiadomień o nowych montażach",
      text: "Powiadomienia działają tylko w aplikacji otwartej z ikony na ekranie początkowym (Udostępnij → Do ekranu początkowego).",
    };
  }

  if (pushState.permission === "denied") {
    return {
      kind: "denied",
      canEnable: false,
      title: "Powiadomienia są zablokowane",
      text: "Nie dostajesz powiadomień o nowych montażach. Włącz je w Ustawieniach telefonu: Powiadomienia → Wawis klima.",
    };
  }

  if (!pushState.supported) {
    return {
      kind: "unsupported",
      canEnable: false,
      title: "Nie dostajesz powiadomień o nowych montażach",
      text: String(pushState.diagnostics?.reason || "Ten telefon nie obsługuje powiadomień."),
    };
  }

  return {
    kind: "off",
    canEnable: true,
    title: "Nie dostajesz powiadomień o nowych montażach",
    text: "Włącz je, żeby od razu wiedzieć o przypisanym montażu.",
  };
}
