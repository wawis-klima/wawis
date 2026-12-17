# WAWIS — Release checklist 10.78+

Ta checklista dotyczy aktualnego uproszczonego procesu wydania. Historia zmian należy do `CHANGELOG.md`.

## 1. Start wersji

- [ ] Punktem startowym jest aktualny, poprawny `main`.
- [ ] Utworzono `release/v<WERSJA>`.
- [ ] Określono ścieżkę: standard albo `MICRO UI`.
- [ ] MICRO UI jest dozwolone wyłącznie wtedy, gdy wszystkie istotne zmiany to CSS pod `src/` albo `public/`.
- [ ] Na początku sprawdzono diagnostykę z ostatnich 24 h jako informacyjny baseline; diagnostyka nie blokuje wydania.

## 2. Praca nad zmianą

- [ ] Zmiany robocze pozostają na gałęzi release, nie na `main`.
- [ ] README pokazuje aktualną wersję i konkretny opis bez placeholdera.
- [ ] CHANGELOG ma konkretną sekcję aktualnej wersji.
- [ ] `RELEASE-GATE.json` wskazuje właściwą wersję i gałąź release.
- [ ] `scripts/release-impact.cjs` klasyfikuje zmianę jako `fast-ui`, `targeted` albo `critical`.
- [ ] Dla kandydata MICRO UI `scripts/micro-ui-policy.cjs` potwierdza CSS-only.
- [ ] Każdy naprawiony wcześniej błąd ma trwały test regresyjny odtwarzający jego mechanizm.
- [ ] Sprawdzono zależności zmienionego modułu: jego wejście, moduły konsumujące wynik i końcowy zapis/rezultat.
- [ ] Jeżeli zmieniono CSS, układ, karty, nawigację, menu, przyciski, okna lub grafikę UI: `release-impact.json.visual_surfaces` wskazuje odpowiedni mobile/desktop i CI wykonało te E2E.
- [ ] Dla ekranu dotkniętego zmianą sprawdzono geometrię/overflow oraz klikalność istotnych elementów (hit-test), nie tylko widoczność w DOM.
- [ ] `release-impact.json.interaction_flows` zawiera wymagane powiązane przepływy; jeśli brak nowej zależności w mapie, uzupełniono mapę i jej negatywne testy przed merge.
- [ ] Zmiany CSS/scroll/modal w przepływach krytycznych przeszły Playwright, łącznie z hit-testem klikalności i widoczności ponad innymi warstwami; nie zastosowano FAST/MICRO UI.
- [ ] Testy obejmują kontrprzykłady i granice istotne dla zmienianego kodu, a nie wyłącznie obecność fragmentów źródła.

## 3. Jedyna obowiązkowa bramka CI

- [ ] Otworzono PR z `release/v<WERSJA>` do `main`.
- [ ] PR uruchomił `WAWIS PR checks / targeted-checks`.
- [ ] Zakres testów został dobrany automatycznie do realnego ryzyka zmian.
- [ ] `FAST UI` uruchomił lekkie regresje UI.
- [ ] `TARGETED` uruchomił powiązane grupy domenowe i potrzebne E2E.
- [ ] `CRITICAL` uruchomił rozszerzone grupy krytyczne i wymagane E2E.
- [ ] `closure-evidence.json` potwierdza wykonanie wszystkich wybranych grup i komend testowych.
- [ ] Jeżeli wymagane było E2E, `closure-e2e-evidence.json` obejmuje wszystkie wymagane platformy.
- [ ] `closure-gate-result.json` ma status `GO`.
- [ ] Artefakt `wawis-closure-evidence` został zapisany przez workflow.
- [ ] `WAWIS PR checks / targeted-checks` jest zielony.
- [ ] Nie uruchamiamy drugiego obowiązkowego workflow powtarzającego te same kontrole.

## 4. Gotowość do `main`

- [ ] `main_protection.ready_for_main=true` — ustawione już w commicie wydania (decyzja właściciela 17.12.2026); scalenie i tak wyłącznie przy zielonym `WAWIS PR checks / targeted-checks` na tym samym commicie.
- [ ] `main_protection.source_branch` wskazuje `release/v<WERSJA>`.
- [ ] Nie wymagamy `final_release_run_id`, ZIP-a ani Google Drive.
- [ ] GitHub `main` + historia commitów są archiwum wersji.
- [ ] Merge do `main` wykonujemy jeden raz.

## 5. MICRO UI — szybka ścieżka

- [ ] Wszystkie istotne pliki są `.css` pod `src/` albo `public/`.
- [ ] Nie ma zmian JS/TS/JSX, Supabase, push, auth, storage ani konfiguracji runtime.
- [ ] Wersja, README/CHANGELOG i `RELEASE-GATE.json` są aktualne.
- [ ] `archive.blocking=false`.
- [ ] Wykonał się jeden zielony `WAWIS PR checks / targeted-checks`.
- [ ] Nie czekamy na ZIP, Drive ani osobny workflow archiwizujący.
- [ ] `micro-ui-deploy-gate.cjs` ponownie potwierdza CSS-only podczas produkcyjnego deployu.

## 6. Produkcja

- [ ] Vercel przed buildem uruchamia `vercel-deploy-guard.cjs` i `deploy-gate-router.sh`.
- [ ] Dla standardu router wybiera `release-policy-gate.cjs --deploy`.
- [ ] Dla MICRO UI router wybiera `micro-ui-deploy-gate.cjs`.
- [ ] Deployment Vercela dla commita `main` zakończył się sukcesem.

## 7. Po wdrożeniu

- [ ] Zielony deployment Vercela zamyka obowiązkową ścieżkę release.
- [ ] Opcjonalny szybki odczyt `/app-version.json` i Service Workera może potwierdzić wersję, ale nie tworzy osobnej bramki.
- [ ] Nie tworzymy per-wersja workflow/gałęzi do post-deploy checku.
- [ ] Diagnostyka pozostaje raportem informacyjnym.
