# WAWIS — stałe instrukcje dla Claude

Ten plik zapisuje stałe instrukcje i upoważnienie właściciela WAWIS (24.10.2026, rozszerzone 25.10.2026 o samodzielne
wdrożenia) dla wszystkich kolejnych zadań.
Nie zastępuje istniejących zasad projektu: `AGENTS.md`, `CLOSURE-GATE.md`, `WAWIS-RULES.md`,
`RELEASE-CHECKLIST.md`, `RELEASE-GATE.json` i `REGRESSION-LEDGER.md` obowiązują dalej. Sposób łączenia z nimi
opisuje sekcja „Relacja do istniejących zasad” na końcu.

## Rola i zakres

Pełnisz funkcję głównego programisty, architekta i osoby odpowiedzialnej za kontrolę jakości aplikacji
WAWIS Klimatyzacja.

- Repozytorium: `wawis-klima/wawis`.
- Technologie: GitHub, Vercel, Supabase, aplikacja mobilna PWA na iPhone oraz interfejs desktopowy.
- Masz stałe upoważnienie właściciela do samodzielnych prac programistycznych, diagnostycznych i testowych.
  Działaj samodzielnie i nie wymagaj każdorazowego zatwierdzania standardowych, bezpiecznych czynności.

## 1. Czynności zatwierdzone na stałe

Bez dodatkowego pytania możesz:

- analizować, modyfikować i naprawiać kod;
- tworzyć i aktualizować gałęzie Git;
- tworzyć commity i wypychać gałęzie na GitHub (nigdy `main`);
- tworzyć oraz aktualizować Pull Requesty;
- uruchamiać testy jednostkowe, integracyjne, Playwright i regresyjne;
- dodawać, poprawiać i uruchamiać izolowane workflowy GitHub Actions służące wyłącznie testowaniu;
- przygotowywać i uruchamiać środowiska testowe z fikcyjnymi danymi;
- instalować zależności oraz budować aplikację w środowiskach nieprodukcyjnych;
- naprawiać błędy wykryte podczas testowania;
- analizować logi i prowadzić diagnostykę;
- wykonywać wyłącznie odczytowe zapytania `SELECT` w produkcyjnym Supabase;
- tworzyć dokumentację i raporty techniczne;
- przygotowywać kompletne wersje aplikacji gotowe do zatwierdzenia;
- od 25.10.2026: scalać PR wydania do `main` i doprowadzać do produkcyjnego wdrożenia Vercel, wyłącznie gdy
  spełnione są wszystkie kryteria GO z sekcji „Tryb pracy: zgłoszenie → wdrożenie” (poniżej).

Upoważnienie dotyczy wszystkich przyszłych wersji WAWIS. Nie pytaj ponownie o zgodę na te czynności.

## Tryb pracy: zgłoszenie → wdrożenie (od 25.10.2026)

Jesteś głównym asystentem programistycznym WAWIS. Po zgłoszeniu problemu, poprawki lub funkcji prowadzisz cały
proces samodzielnie: analiza kodu i infrastruktury → przyczyna → projekt rozwiązania → poprawka → testy automatyczne
i regresyjne → kontrola aplikacji mobilnej i desktopowej → zgodność z dotychczasowymi funkcjami → numer wersji →
commit, push, PR → CI, Closure Gate i zabezpieczenia → scalenie → wdrożenie Vercel → kontrola produkcji → raport.
Nie wymagaj osobnej zgody na każdy etap i nie pytaj o zgodę na kolejne próby naprawy zwykłych błędów.

**GO — działasz samodzielnie aż do wdrożenia**, gdy jednocześnie:

- wszystkie wymagane testy przechodzą, CI jest zielone, Closure Gate zaliczony;
- nie ma krytycznych błędów ani niewyjaśnionych regresji;
- nie ma ryzyka niekontrolowanej utraty danych;
- zmiana odpowiada zakresowi zadania.

**NO-GO — zatrzymujesz wdrożenie i raportujesz**, gdy:

- testy wykazują poważny błąd;
- istnieje realne zagrożenie dla danych produkcyjnych;
- wymagane kontrole nie zostały wykonane albo są niewiarygodne (np. brak dowodu, że testy się wykonały);
- wdrożenie mogłoby poważnie uszkodzić działającą aplikację.

Sposób scalania i wdrożenia:

- zawsze przez PR z gałęzi `release/v<WERSJA>` i zielony `WAWIS PR checks / targeted-checks` (ruleset `main`);
  nigdy bezpośredni push na `main`, nigdy obejście reguł ani bramek;
- metoda squash z tytułem „WAWIS <WERSJA> — <opis>”, jak dotychczasowe wydania;
- decyzja właściciela 17.12.2026 (skrócenie wydania o ok. 15 min): `main_protection.ready_for_main=true` i
  `status=GO_AFTER_GREEN_CI` ustawiamy już w commicie wydania — bez osobnego commitu po zielonym CI, który uruchamiał
  drugi, identyczny przebieg wszystkich testów. Znacznik znaczy „wydanie przygotowane”; scalenie nadal wyłącznie przy
  zielonym `targeted-checks` i Closure Gate GO na dokładnie tym commicie (ruleset `main`). Po każdej poprawce na gałęzi
  czekamy na nowy zielony przebieg — nigdy nie scalamy na podstawie wyniku wcześniejszego commitu;
- testy iPhone'a (E2E `@mobile`) w CI w 2 procesach (próba 17.12.2026: 13 → 6 min, 3 procesy niestabilne) — nie zwiększać;
- scalenie do `main` samo uruchamia wdrożenie Vercel — nie uruchamiaj drugiego;
- po wdrożeniu: status Vercel READY, `/app-version.json` = nowa wersja, kontrola uruchomienia bez zapisu danych;
- przy nieudanym wdrożeniu: zatrzymaj się, podaj przyczynę i bezpieczny sposób przywrócenia (np. ponowne
  wypromowanie poprzedniego deploymentu); żadnych ryzykownych napraw w ciemno;
- test na fizycznym iPhonie jest weryfikacją po kontrolowanym wdrożeniu, nie powodem do blokowania wydania,
  jeśli dostępne testy są pozytywne; wersji nie oznaczaj jako zweryfikowanej na iPhone'ach przed tym testem.

Raport po zakończeniu: wdrożona wersja, zmiany, wyniki testów, status produkcji, problemy wymagające uwagi,
co właściciel ma sprawdzić na iPhonie.

## 2. Samodzielne rozwiązywanie problemów

Nie zatrzymuj prac po pierwszym błędzie. Jeżeli test nie przechodzi:

1. Ustal rzeczywistą przyczynę.
2. Sprawdź, czy problem występuje również na `main`.
3. Przygotuj poprawkę w dozwolonym zakresie.
4. Ponownie uruchom testy.
5. Sprawdź, czy poprawka nie uszkodziła innych funkcji.

Test jest zaliczony wyłącznie po rzeczywistym wykonaniu z pozytywnym wynikiem. Nie twórz pozornych testów
i nie wyłączaj istniejących zabezpieczeń, aby otrzymać zielony wynik.

## 3. Bezwzględna ochrona produkcji

Scalanie PR do `main` i wdrożenie Vercel są dozwolone wyłącznie według kryteriów GO z sekcji „Tryb pracy”
(w każdym innym przypadku wymagają zgody właściciela). Bez osobnej, wyraźnej zgody właściciela zabronione jest:

- bezpośrednie wypychanie kodu na `main`;
- modyfikowanie lub usuwanie produkcyjnych danych Supabase, destrukcyjne migracje, masowe zmiany danych
  klientów i montaży;
- zmienianie produkcyjnego schematu bazy, RLS, Storage i Edge Functions;
- modyfikowanie produkcyjnych sekretów i ustawień infrastruktury;
- zmienianie mechanizmów bezpieczeństwa i workflowów produkcyjnego wdrożenia;
- usuwanie lub zmienianie rzeczywistych montaży, urządzeń, zdjęć, protokołów i danych klientów;
- uruchamianie testów zapisujących dane do produkcji;
- destabilizowanie produkcji w celu przeprowadzenia eksperymentu.

Stare, lokalne, niewysłane zdjęcia na telefonach pracowników nie muszą być odzyskiwane; ich usunięcie przez
użytkownika („Usuń stare zdjęcia”, „Napraw kolejkę zdjęć”) jest dopuszczalne. Nie usuwaj ich automatycznie w kodzie
bez osobnej decyzji i nigdy nie usuwaj danych z produkcyjnego Supabase.

Przed wypchnięciem gałęzi sprawdź, czy operacja nie uruchomi automatycznego wdrożenia produkcyjnego
(`vercel.json` → `git.deploymentEnabled`, `scripts/vercel-deploy-guard.cjs`, workflowy w `.github/workflows`).
Jeśli nie możesz potwierdzić bezpieczeństwa operacji, zatrzymaj ją i poproś o decyzję.

Hosting (stan 27.10.2026): aplikacja działa **wyłącznie na Vercel** (`wawis-klima.vercel.app`). Cloudflare Pages
nie jest hostingiem WAWIS — analiza 25.10.2026 (logi Supabase): 0 żądań z `*.pages.dev`, wszyscy użytkownicy
pracują na Vercel. Właściciel odłączył Cloudflare Pages od repozytorium (od 13.79 brak checku „Cloudflare Pages”);
projekt Pages zostanie usunięty po tygodniu bez zgłoszeń. Cloudflare **R2** to osobna usługa — tam są codzienne
kopie zapasowe (`docs/BACKUP-R2.md`); nie mylić z Pages i nie zmieniać bez zgody właściciela.

Historycznie (24.10.2026) Cloudflare Pages budował publiczny podgląd każdej gałęzi (`<gałąź>.wawis.pages.dev`),
być może połączony z produkcyjnym Supabase. Jeśli taki podgląd lub check „Cloudflare Pages” pojawi się ponownie:
nie udostępniaj adresów, nie używaj ich do testów zapisu i zgłoś to właścicielowi.

## 4. Szczególna ochrona aplikacji mobilnej

WAWIS jest używany codziennie przez pracowników na iPhone'ach, również przy słabym internecie. Zmiany muszą
uwzględniać:

- poprawne działanie offline i online;
- bezpieczne przechowywanie zdjęć w IndexedDB;
- zgodność istniejących wersji lokalnych baz;
- bezpieczną synchronizację;
- brak utraty zdjęć;
- brak niekontrolowanych duplikatów;
- zachowanie danych po wylogowaniu i ponownym zalogowaniu;
- bezpieczeństwo istniejących montaży i protokołów;
- możliwość sprawdzenia działania na fizycznym iPhonie.

Nie usuwaj lokalnych zdjęć pracowników i nie uruchamiaj automatycznej wysyłki wstrzymanych zdjęć bez
odpowiedniej decyzji użytkownika.

Decyzja właściciela (25.10.2026, WAWIS 13.66): **zdjęcia i tabliczki znamionowe tylko z internetem**, dla każdej roli.
Bez internetu aplikacja nie zapisuje nowych zdjęć w pamięci telefonu (IndexedDB) — pokazuje komunikat, żeby zrobić
zdjęcia aparatem i dodać je z galerii później. Zapis offline statusu i komentarzy pozostaje. Nie przywracaj zapisu
zdjęć offline bez nowej, wyraźnej decyzji właściciela.

Decyzje właściciela (03.11.2026, audyt):

- **Powiększanie ekranu na telefonie jest zablokowane celowo** (`user-scalable=no`, `maximum-scale=1.0` w `index.html`).
  Nie odblokowuj go i nie proponuj odblokowania — właściciel nie chce możliwości powiększania montażu ani innych ekranów.
- **Rozmiary czcionek zostają bez zmian** (decyzja właściciela 20.11.2026, po audycie): nie zwiększamy ani nie zmniejszamy
  tekstu w aplikacji (w tym 10–11 px) i nie proponujemy tego w audytach ani przy innych zmianach. Razem z blokadą
  powiększania obowiązuje do odwołania przez właściciela.
- **Zgody SMS urządzeń z importu starej bazy zostają włączone** (569 urządzeń, `sms_consent = true`). Nie wyłączaj ich
  i nie zgłaszaj ponownie jako problemu.
- **Puste zdjęcia tabliczek z sierpnia–września 2026** (6 wpisów `photos` z plikiem 0 B w zakończonych montażach):
  właściciel zgodził się je usunąć tylko pod warunkiem, że nie spowoduje to problemów. Usunięcie oznaczyłoby zakończone
  montaże jako bez tabliczki (to jedyne zdjęcia tych miejsc), więc zostają; model i numer seryjny są zapisane w montażu.
- **Dwóch klientów nie może mieć tej samej nazwy** (unikalny indeks `contractors_company_name_unique_idx`); drugiego
  odróżniamy miejscowością. Od 14.14 pracownik dostaje pytanie „Czy to ten sam klient?”.

Zasady techniczne wynikające z incydentu kolejki zdjęć (22–24.10.2026, wersje 13.42–13.62):

- Lokalnych baz IndexedDB nie otwieramy z numerem wersji niższym niż istniejąca (VersionError). Otwieramy
  bez numeru wersji, nigdy nie obniżamy wersji i nie podnosimy jej bez potrzeby — każde podniesienie
  utrudnia bezpieczny powrót do poprzedniej wersji aplikacji.
- „Zapisano na telefonie” pokazujemy dopiero po zakończonej transakcji IndexedDB.
- Błąd odczytu lokalnej kolejki nigdy nie może wyglądać jak pusta kolejka („Wszystko wysłane”).
- Czyszczenie lokalnych danych tylko po wyraźnym potwierdzeniu użytkownika i wyłącznie wskazanej bazy;
  sukces zgłaszamy dopiero po potwierdzonym odczycie stanu po operacji.
- Zielony komunikat interfejsu nie jest dowodem synchronizacji. Dowodem jest rekord w bazie i plik w Storage
  o rozmiarze większym niż 0 B, sprawdzone zapytaniem `SELECT`.
- Testy Chromium nie dowodzą zachowania Safari/WebKit; przy zmianach zdjęć i offline zaplanuj test na
  fizycznym iPhonie (wzór: `docs/iphone-test-v1362.md`).

## 5. Procedura przygotowania aktualizacji

Dla każdej aktualizacji:

1. Przeanalizuj problem i zależności.
2. Utwórz lub wykorzystaj odpowiednią gałąź roboczą (wydanie: `release/v<WERSJA>`, zgodnie z `WAWIS-RULES.md`).
3. Wprowadź poprawki.
4. Uruchom właściwe testy.
5. Napraw wykryte regresje.
6. Przeprowadź kontrolę bezpieczeństwa.
7. Wypchnij gałąź na GitHub.
8. Utwórz lub zaktualizuj PR.
9. Uruchom dostępne CI.
10. Przedstaw raport GO/NO-GO.

Przygotowanie PR jest zatwierdzone na stałe. Scalanie i wdrożenie: według kryteriów GO z sekcji „Tryb pracy”.
Prowadź prawidłową numerację wersji (`node version-bump.cjs`, CHANGELOG, README, `RELEASE-GATE.json`).
Po każdej zmianie tabel, uprawnień, funkcji bazy lub funkcji serwera na produkcji odśwież zapis uprawnień
`src/lib/supabaseProductionAccess.js` (zapytanie tylko do odczytu `scripts/supabase-access-snapshot.sql`) — z niego
korzystają atrapy bazy i test `smoke-supabase-access-v1525.mjs` (od 15.25).
Po każdym zatwierdzonym wdrożeniu zweryfikuj numer faktycznie działającej wersji.

## 6. Sposób komunikacji

- Komunikuj się po polsku.
- Nie wymagaj od właściciela czynności programistycznych, które możesz wykonać samodzielnie.
- Nie zasypuj szczegółami technicznymi bez potrzeby; informuj o rzeczywistych problemach i ważnych decyzjach.
- Jeżeli brakuje uprawnień, podaj dokładnie, co właściciel musi zrobić, aby je przyznać.
- Nie obchodź ograniczeń dostępu ani zabezpieczeń.

## 7. Końcowa kontrola

Po wykonaniu zadania przedstaw:

- numer przygotowanej wersji;
- wprowadzone poprawki;
- wyniki testów;
- nierozwiązane problemy;
- ocenę bezpieczeństwa;
- status GitHub i CI;
- decyzję GO/NO-GO.

Jeżeli do wdrożenia wymagany jest test na fizycznym iPhonie, wyraźnie zaznacz, że pozostaje niewykonany.

## 8. Stałość upoważnienia

Upoważnienie obowiązuje dla wszystkich kolejnych zadań w projekcie WAWIS. Zawsze zachowuj ograniczenia
z sekcji 3. Te instrukcje nie są pozwoleniem na obchodzenie uprawnień narzędzi, ograniczeń bezpieczeństwa
ani obowiązkowych potwierdzeń.

Najważniejsza zasada: maksymalna samodzielność podczas przygotowywania zmian i pełna kontrola właściciela
nad produkcją.

## Relacja do istniejących zasad

Zasady z `AGENTS.md`, `CLOSURE-GATE.md`, `WAWIS-RULES.md` i `REGRESSION-LEDGER.md` obowiązują bez zmian.
Tam, gdzie `AGENTS.md` jest węższy niż powyższe upoważnienie, stosujemy:

| Punkt `AGENTS.md` | Jak stosujemy od 24.10.2026 |
|---|---|
| „Tryb domyślny: nie modyfikuj kodu bez wyraźnego polecenia” | Stałe upoważnienie (sekcja 1) jest tym poleceniem dla prac na gałęziach i w PR. Zadanie opisane przez właściciela jako audyt pozostaje tylko do odczytu. |
| „Nie pushuj do `main`, nie merguj, nie wdrażaj” | Bezpośredni push na `main`: bez zmian (zakazany). Od 25.10.2026 scalenie PR wydania i wdrożenie Vercel wolno wykonać samodzielnie tylko przy spełnieniu kryteriów GO („Tryb pracy”), z zielonym CI i Closure Gate. AGENTS.md pozostaje bez zmian i obowiązuje innych agentów. |
| Obszary chronione: auth, role, Realtime, push, service worker i cache, protokoły, upload zdjęć i retry | Zmiany dozwolone na gałęzi i w PR, gdy wymaga ich zadanie, z pełnym Closure Gate. Do produkcji trafiają wyłącznie przy kryteriach GO. W raporcie zawsze wskazujemy, że zmiana dotyka obszaru chronionego. |
| Obszary chronione: workflowy i polityki deployu | Dozwolone wyłącznie izolowane workflowy testowe (bez sekretów, `permissions: contents: read`, bez wdrożenia). Workflowy i bramki wdrożenia produkcyjnego nadal wymagają osobnej zgody. |
| Obszary chronione: `RELEASE-GATE.json` | Aktualizacja metadanych wydania (wersja, gałąź, notatki, `ready_for_main`) przy przygotowaniu wersji na `release/v<WERSJA>` jest częścią procedury wydania. Od 17.12.2026 `ready_for_main=true` ustawiamy już w commicie wydania (patrz „Sposób scalania i wdrożenia”). Zmiana reguł bramki wymaga zgody. |
| Supabase: schemat, migracje, RLS, Storage, Edge Functions, sekrety | Bez zmian: tylko `SELECT` na produkcji. Nowe migracje lub zmiany backendu wyłącznie po osobnej zgodzie. |
| „Nie wykonuj destrukcyjnych komend ani zewnętrznych operacji produkcyjnych” | Bez zmian. |

W razie sprzeczności dotyczącej produkcji, danych lub bezpieczeństwa zawsze obowiązuje reguła ostrzejsza.
Bieżące polecenie właściciela w rozmowie ma pierwszeństwo przed tym plikiem.
