# WAWIS — Regression Ledger

## 15.85 — czas co do minuty zamiast kwadransów (01.01.2027)

- Kwadranse dawało się wykorzystać: przyjście o 7:07 i wyjście o 15:08 liczyło się jako 7:00–15:15, czyli do 5 godzin w miesiącu więcej. Nie przywracać zaokrąglania bez decyzji właściciela.
- Spóźnień nie pokazujemy i nie liczymy (właściciel: pracownik może zostać dłużej). Nie dodawać ich z powrotem ani na ekranie, ani na wydruku.
- Zasada „tuż przed pełną godziną” jest w dwóch miejscach: `countedStart` w `work-time.js` i `private.work_time_counted_minutes_v1568` (nazwa z 15.68, treść z 15.85). Zgodność dla każdej minuty doby pilnuje `smoke-work-time-db-v1562`.
- Zmiana działa też na wcześniejsze odbicia, bo czas zawsze liczy się z prawdziwych godzin odbicia, a nie jest zapisany.

## 15.84 — rejestrator milczał, gdy coś nie działało (01.01.2027)

- Ostrzeżenia o ciszy iPada i braku odbić były tylko w „Godzinach”, więc działały dopiero po wejściu w ten ekran. Powiadomienie nie opiera się na PIN-ie (właściciel: ktoś może po prostu woleć PIN), tylko na tym, czy rano cokolwiek się zapisało.
- pg_cron liczy w UTC: zadanie rusza o 5:15 i 6:15 UTC, a działa to, które w Polsce jest o 7:15. Nie zmieniać na jedną godzinę UTC, bo latem i zimą byłaby inna.
- Święta są w dwóch miejscach: `src/modules/polish-holidays.js` i `supabase/functions/work-time-alert/alert.ts`; zgodność na 20 lat pilnuje `smoke-work-time-alert-v1584`.
- Odbicia starsze niż 7 dni serwer odrzucał, a iPad kasował je z kolejki bez śladu. Limit jest teraz 31 dni; odrzucenie z `retry: false` zawsze oznacza utratę odbicia.

## 15.83 — dziury w awaryjnym PIN-ie znalezione w audycie (31.12.2026)

- 15.81 zerowała licznik błędów po każdym dobrym PIN-ie, więc zgadujący wpisywał pomiędzy swój własny i nigdy nie trafiał na blokadę. Licznik dotyczy iPada, nie osoby: zdejmuje go tylko upływ 5 minut.
- 15.81 chowała w „Godzinach” nieznane numery będące PIN-ami. Przez to odbicie zapisane bez internetu PIN-em, który tymczasem zmieniono, znikało bez śladu. Teraz oddaje je `lost_pins` (tylko odbicia bez internetu; z internetem iPad sam mówi, że PIN nie działa).
- Odbicie starym PIN-em należy do osoby, która miała ten PIN w chwili odbicia, a nie do obecnego właściciela.
- Wzór `^PIN[G-P]{4}$` jest w bazie i w `time-clock-pin.js`; zmiana kodowania wymaga zmiany w obu miejscach.

## 15.82 — PIN wybiera pracownik, wpisuje administrator (31.12.2026)

- Losowy PIN z 15.81 trudno zapamiętać. PIN dalej nadaje tylko administrator w „Godzinach”: na iPadzie jest wyłącznie odbijanie, a w telefonie pracownika nie ma nic o godzinach.
- Przy zmianie najpierw zapisuje się nowy PIN, potem znika stary, więc przerwane połączenie nie zostawia nikogo bez PIN-u.

## 15.81 — czytnik breloków może się zawiesić, odbijanie nie (31.12.2026)

- Między 9:42 a 16:15 czytnik USB przestał reagować (lampka stale czerwona, bez piknięcia), a iPad cały czas był połączony. Pomogło wyjęcie i włożenie jego wtyczki. Strona nie potrafi tego wykryć ani odciąć mu prądu: czytnik jest dla iPada zwykłą klawiaturą. Dlatego na ekranie zawsze jest droga bez czytnika (PIN).
- PIN zapisany jest w `work_time_cards` jako `PIN` i cztery litery G–P (0 = G … 9 = P). „Godziny” dostają z bazy tylko cztery ostatnie znaki numeru, a brelok ma tam cyfry albo A–F, więc PIN się z nim nie myli. Nie zmieniać tego kodowania bez przepisania nadanych PIN-ów (`src/time-clock/time-clock-pin.js`).
- Klawisze PIN-u nie mogą odznaczyć pola czytnika (`onMouseDown` z `preventDefault`): na iPadOS 15 iPad przestaje wtedy słuchać breloków.
- Bez powiadomienia o użyciu PIN-u (właściciel: ktoś może po prostu woleć PIN).

## 15.80 — wnioski z audytu „Godzin” (właściciel 31.12.2026: „zróbmy te punkty od 1 do 6”)

- Podpowiedzi nigdy same nie zmieniają godzin. `again` (odczyt) = ostatnie `repeat` z `previous: 'end'` co najmniej 30 minut po zapisanym końcu; po poprawce końca znika samo. `no_morning` (odbicie) = pierwsze wejście z breloka w dzień powszedni od 12:00.
- Spóźnienie od 7:08, bo do 7:07 kwadrans i tak zaokrągla się do 7:00. Zmiana zaokrąglania wymaga zmiany `LATE_FROM_MINUTES`.
- „Dwa breloki prawie jednocześnie” (15.65) usunięte na życzenie właściciela. Nie przywracać: przy jednym czytniku kolejka rano zawsze daje takie pary.
- „Odszedł” = pracownik, który miał godziny lub wolne, a nie ma breloka. Znika z „Dziś”, z miesięcy bez godzin i z lat bez limitu; jego godziny zostają. Nowa osoba bez breloka jest nadal widoczna w „Dziś”.
- Karta ewidencji jest osobna dla każdego pracownika (rozporządzenie o dokumentacji pracowniczej). Pora nocna przyjęta 22:00–6:00; gdy księgowa poda inną, zmienić `NIGHT`.
- Wydruk zestawienia sprawdzony dla 5, 6 i 7 osób na jednej stronie A4. Przy 5 osobach pionowo dni po 10 godzin łamały się na dwie linie i wychodziły dwie strony.
- Sprawdzenie zasad: symulacja całego 2027 roku (6 osób, 3246 odbić) z osobno napisanymi zasadami — zero różnic, także po 15.80.

## 15.79 — podpowiedź o dotknięciu ekranu iPada (próba właściciela 31.12.2026)

- Po nocy i po wczytaniu nowej wersji czytnik zadziałał bez dotknięcia, choć ekran prosił „Dotknij raz ekranu”. 30.12.2026 po otwarciu ekranu dotknięcie było potrzebne. iPad nie pozwala tego sprawdzić z góry, więc duży napis zawsze mówi, co robić z brelokiem, a dotknięcie jest tylko podpowiedzią. Nie wracać do samego „Dotknij raz ekranu”: pracownik pomyśli, że nie może się odbić.
- Próba całonocna zaliczona: czytnik HDWR z przejściówką Apple pod ładowarką, odbicie i zdjęcie rano bez dotykania.

## 15.78 — usuwanie w „Godzinach” i wąski telefon (właściciel 30.12.2026)

- „Czemu jak coś usunąłem, to nie ma tego, tylko zostaje.” W bazie była pusta poprawka: powód wpisany, naciśnięte „Zapisz”. Usuwanie musi być osobnym widokiem (`RemoveQuestion`), bez pól poprawki i bez „Zapisz”. Zapis bez zmiany godzin jest blokowany.
- Telefon właściciela ma ekran 320 px (powiększony widok iPhone'a). Test szerokości strony (`documentElement.scrollWidth`) tego nie wykrywa, bo karta przycina zawartość; sprawdzać krawędzie elementów względem `.wtPanel` przy 320 px.
- Siatki w „Godzinach” mają `minmax(0, 1fr)`. Bez tego jeden szeroki rząd rozpycha cały ekran.

## 15.77 — ekran iPada bez napisu o zdjęciu (właściciel 30.12.2026)

- „Pracownicy RODO podpisywali … wyłącz napis na ekranie, że zdjęcie będzie zrobione.” „Obejmuje, bo jest o rejestracji na terenie firmy.” Napis usunięty; oznaczenie miejsca (tabliczka przy iPadzie) i treść informacji dla pracowników są po stronie właściciela.
- Zostaje komunikat o niedziałającej kamerze i przypomnienie w okienku włączania zdjęć. Nie usuwać przypomnienia: to jedyne miejsce w aplikacji, które mówi o obowiązku poinformowania.

## 15.76 — jedno przyjście i jedno wyjście dziennie (właściciel 30.12.2026)

- „Dlaczego ma mieć możliwość odbicia się drugi raz, na przykład o 20? Nie ma mieć możliwości takiej.” Po zakończonym wpisie z tego dnia odbicie to zawsze `repeat` z `previous: 'end'` (`work_time_punch_v1562`, migracja v1576). Brelok nie tworzy drugiego wpisu; może go dodać tylko administrator.
- Zastępuje zasadę z 15.67 „powrót o 15:00 i wyjście o 15:30 to normalny wpis” — to było założenie wykonawcy, nie decyzja właściciela. Nie przywracać.
- Dzień liczy się po dacie wpisu, a po wyjściu po północy jeszcze przez 3 godziny. Nie używać tu granicy 5:00: kto przyjdzie o 4:45, musi móc zacząć nowy dzień.
- Pomyłkowe „Do widzenia” w ciągu dnia (po 90 minutach od startu) zostaje jako koniec, dopóki administrator nie poprawi godziny.
- Sprzęt: czytnik działa tylko z ładowarką wpiętą w przejściówkę. Bez niej iPad pokazuje „Cannot Use Accessory … requires too much power”, czytnik dalej piszczy, ale nic nie wysyła. WAWIS tego nie widzi (sprawdzone 30.12.2026).
- Sprawdzone na iPadzie 30.12.2026: „Do widzenia” i zdjęcia przy odbiciu działają, a czytnik po zdjęciu nadal czyta.

## 15.75 — zdjęcie przy odbiciu (właściciel 30.12.2026)

- Zmienia decyzję z 15.65 („wersja bez kamery”): zwykłe zdjęcie tak, porównywanie twarzy, wzory i odciski dalej nie (dane biometryczne).
- Domyślnie wyłączone (`work_time_devices.photos`). Nie włączać za właściciela ani w migracji. Przed włączeniem dla pracowników: informacja na piśmie co najmniej 2 tygodnie wcześniej, po stronie właściciela.
- 30 dni to górna granica obiecana właścicielowi. Pilnują jej trzy rzeczy: ekran nie pokazuje starszych, nocne zadanie kasuje pliki, a miejsce `work-time-photos` nie jest w kopiach R2. Nie dopisywać go do `backup-storage.sh`.
- Miejsce pliku wpisujemy do bazy przed wysłaniem, żeby nie został plik bez wpisu, którego nikt nie skasuje.
- Kamera jest dodatkiem: `take()` nigdy nie rzuca błędu, a odbicie na nią nie czeka. Przy braku zgody nie ponawiamy przy każdym breloku, bo okienko „Pozwól” odcina czytnik; ponowienie tylko po dotknięciu ekranu.
- iPadOS 15: zgoda z ikony działa na stałe tylko przy Ustawienia → Safari → Aparat → Pozwalaj (sprawdzone na iPadzie właściciela).
- Ogólne reguły `.modal img` ze `styles.css` zmniejszają każdy obrazek w okienku; nowe okienko ze zdjęciem musi je przebić.

## 15.74 — próba kamery na iPadzie (właściciel 30.12.2026)

- Decyzja właściciela: przy odbiciu ma powstawać zwykłe zdjęcie, bez porównywania twarzy, z kasowaniem po 30 dniach i wyłącznikiem (na początku wyłączony). Warunek: iPad nie może pytać „Pozwól”. Zgoda na zmiany serwera jest, ale dopiero po udanej próbie.
- Aplikacja z ikony na iPadOS 15 nie pamięta zgody na kamerę między uruchomieniami (WebKit 215884). Jedyne znane obejście to zgoda dla wszystkich stron w ustawieniach Safari. Próba sprawdza je na iPadzie właściciela.
- `public/proba-kamery.html` i `public/proba-kamery.js` usunąć po próbie, niezależnie od wyniku.
- Przed uruchomieniem dla pracowników: informacja na piśmie co najmniej 2 tygodnie wcześniej i potwierdzenie podstawy prawnej — po stronie właściciela.

## 15.73 — iPad słucha czytnika dopiero po dotknięciu ekranu (próba z prawdziwym sprzętem 30.12.2026)

- Sprzęt potwierdzony: HDWR HD-RD20XC + przejściówka Apple Lightning–USB 3 z zasilaniem + iPad mini na iPadOS 15. Czytnik wysyła 10 cyfr, odczyt trafia do bazy od razu.
- Na iPadOS 15 `focus()` wywołane przez stronę zaznacza pole, ale nie łączy go z klawiaturą (czytnikiem). Robi to dopiero dotknięcie. Testy Chromium i WebKit tego nie pokażą — tam klawisze docierają od razu.
- Każde przeładowanie ekranu iPada (nowy numer rejestratora, restart, awaria zasilania) oznacza jedno dotknięcie. Dlatego numer rejestratora podnosimy tylko wtedy, gdy trzeba, i mówimy o tym właścicielowi.
- Strona sama nie odznacza pola czytnika (`blur()`), bo nie umie go połączyć z powrotem bez dotknięcia.

## 15.72 — kolor kółka nowego pracownika (30.12.2026)

- Kolor osoby wyliczamy z sześciu możliwych, więc przy każdym nowym koncie może się powtórzyć. Po dodaniu pracownika sprawdź kolory całego zespołu i w razie powtórki wpisz stały kolor pod skrótem `personNameHash` w obu plikach `jobHelpers.jsx` (nigdy jawne nazwisko — repozytorium jest publiczne) oraz w `smoke-badge-colors-v1459.mjs`.
- Różowy odpada przy czerwonym administratorze (decyzja właściciela 14.93). Wszystkie rozróżnialne kolory są już zajęte: następna osoba wymaga nowego koloru.

## 15.71 — zakładanie kont przez administratora (właściciel 30.12.2026)

- Konto zakłada wyłącznie funkcja serwera `create-user-account` (`verify_jwt = true`, potem `current_user_is_admin` z kodem z telefonu, dopiero potem klucz serwisowy). Rola jest stałą „Pracownik” w kodzie; rola z żądania i z danych konta jest ignorowana.
- Samodzielna rejestracja („Nowe konto” na ekranie logowania) bez zmian: rola „Oczekujący”, bez dostępu do danych. W aplikacji nadal nie ma zatwierdzania takich kont.
- Hasło przechodzi tylko do Supabase Auth: nie trafia do dziennika, odpowiedzi ani bazy. W oknie jest widoczne celowo, bo administrator przekazuje je pracownikowi, a aplikacja nie ma zmiany hasła.
- Odmowy (e-mail zajęty, nazwisko ma już konto, brak osoby) zawsze przed założeniem konta. Konto, którego nie udało się zatwierdzić, jest od razu wycofywane. Gdy same godziny nie przejdą, konto zostaje, a ekran kieruje do „Ma już konto”.
- Atrapa korzysta z tego samego pliku reguł co serwer (`logic.ts`).

## 15.70 — osoby bez konta w „Godzinach” (właściciel 30.12.2026)

- „Osoba” w „Godzinach” to konto (`profile_id`) albo osoba bez konta (`person_id` → `work_time_people`), nigdy oba naraz (constraint `one_person_v1570`). Funkcje oddają zawsze jedno pole `profile_id` z właściwym numerem, więc ekran nie rozróżnia tych osób. Nowe zapytania muszą używać `coalesce(profile_id, person_id)`.
- Osoba bez konta istnieje wyłącznie w „Godzinach”. Nie dodawać jej do list monterów, przypisań, SMS-ów ani PUSH i nie tworzyć jej konta w tle.
- Gdy taka osoba dostanie konto, `admin_work_time_link_person_v1570` przepisuje wszystko na konto (`person_id` → `profile_id`) i zdejmuje ją z listy. Każda nowa tabela „Godzin” z `person_id` musi zostać dopisana do tej funkcji. Połączenia nie da się cofnąć, dlatego nakładające się godziny lub wolne na koncie je zatrzymują.
- Kolejność blokad: najpierw brelok, potem osoba — tak samo przy odbiciu i przy łączeniu.
- Godziny osoby spoza listy (usunięte konto, odebrany dostęp, zdjęta z listy) pokazujemy pod nazwiskiem z wpisu. Do 15.69 godziny konta z odebranym dostępem znikały z „Miesiąca”.
- Repozytorium jest publiczne: prawdziwych nazwisk pracowników nie wpisujemy do kodu, testów ani opisów. Osobę dodaje właściciel w aplikacji.

## 15.69 — dni wolne, święta, nadgodziny i limit urlopu (właściciel 29.12.2026)

- Zakres wybrał właściciel: dni wolne, święta, nadgodziny i limit urlopu. Powiadomienia o odbiciach, wysyłka do księgowej mailem i koszt montażu odrzucone („uciążliwe albo niepotrzebne”) — nie proponować ponownie bez pytania z jego strony.
- Norma: pełny etat, 8 h w każdy dzień roboczy, minus 8 h za święto w sobotę (art. 130 § 2 KP). Zgodność z opublikowaną tabelą na 2027 (2008 h) sprawdza `smoke-work-time-v1562`. Święta liczy `src/modules/polish-holidays.js`; przy zmianie ustawy zmienić tylko ten plik.
- Urlop, L4, urlop bezpłatny i inna nieobecność zmniejszają normę. „Wolne za nadgodziny lub święto” nie, bo zużywa już przepracowane godziny. Normę liczymy od pierwszego dnia z godzinami lub wolnym (`since`) do wczoraj; dziś dopiero po wyjściu. Dni z brakiem wyjścia pomijamy do czasu uzupełnienia.
- Limit urlopu zmniejsza tylko rodzaj „Urlop”, tylko w dni robocze, osobno w każdym roku (urlop na przełomie lat się dzieli).
- Dni wolne to dane o zdrowiu (L4): widzi je wyłącznie administrator, tabele bez dostępu wprost, nic nie trafia na iPada ani do pracowników. Poprawka zamyka stary wpis (`cancelled_at`) i dodaje nowy.

## 15.68 — liczenie czasu pracy do kwadransa (właściciel 29.12.2026)

- „Zaokrąglamy.” „Może być sytuacja, że ktoś przychodzi na 6 albo 6:30 … jak najbardziej. Ale jeżeli jest to 10–15 do 20 minut, no to nie.” Odbicie z breloka: najbliższy kwadrans; wejście, które wypada na 6:45, liczy się od 7:00 (czyli odbicia 6:38–7:07), a 6:30 i wcześniej od przyjścia.
- Zaokrąglamy tylko liczenie. W bazie i na ekranie zostają prawdziwe godziny odbić; spóźnienia co do minuty. Godziny wpisane ręcznie (`start_source`/`end_source` = `admin`) liczą się dokładnie.
- Zasada jest w dwóch miejscach i musi być taka sama: `countedSpan` w `src/modules/work-time.js` oraz `private.work_time_counted_minutes_v1568` (suma na iPadzie). Zgodność sprawdza `smoke-work-time-db-v1562` na 8640 przypadkach.

## 15.67 — pomyłkowe przyłożenie, czytnik i cisza iPada (audyt i decyzje właściciela 29.12.2026)

- „Przyłożenie po 3 minutach czy godzinie … trzeba napisać, że już odbite.” Przez 90 minut od pierwszego wejścia dnia drugie przyłożenie to `repeat` z `early: true`, nie `end` (`work_time_punch_v1562`, migracja v1567). (Dalsza część zasady, o powrocie tego samego dnia, zmieniona w 15.76.) Nie skracać bez decyzji właściciela.
- Skutek uboczny jest zamierzony: kto zapomni odbić się rano i przyłoży brelok o 15:00 i 15:30, zostaje z „brak wyjścia” do uzupełnienia, zamiast po cichu dostać 30 minut pracy.
- Próba na żywo: „Do widzenia” w 90 minut od startu można zobaczyć tylko po poprawieniu godziny startu w „Godzinach”.
- Pole czytnika zajmuje cały ekran iPada (przezroczyste). Nie zmniejszać go do 1 px: dotknięcie obok pola zabiera mu fokus, a na iPadOS 15 programowe ustawienie fokusu nie zawsze łączy pole z klawiaturą. Bez `preventDefault()` na `touchstart` — w WebKit blokuje to klawiaturę sprzętową. Przyciski na tym ekranie muszą mieć `z-index` wyższy niż pole.
- „Dziś” ostrzega na podstawie `last_seen_at` i czasu serwera z tej samej odpowiedzi. Liczy się ostatnio używane urządzenie, więc stary nieodłączony wpis nie straszy.

## 15.66 — iPad przy wejściu bez zbędnych aktualizacji (właściciel 29.12.2026)

- „Przy zwykłych aktualizacjach nie aktualizować niepotrzebnie, żeby nam się tam nic nie zmieniało.” iPad z kluczem rejestratora nie używa `installVersionResumeGuard` ani przeładowania po `controllerchange`; sprawdza tylko `/time-clock-version.json`.
- Zmiana ekranu iPada (`src/time-clock/`: strona, style, api, device, format, updates) wymaga podniesienia `TIME_CLOCK_VERSION`, `public/time-clock-version.json` i `scripts/time-clock-fingerprint.json`. Pilnuje `smoke-time-clock-freeze-v1566`. Nie podnosić numeru bez potrzeby i zawsze powiedzieć o tym właścicielowi.
- Ekran iPada nie importuje nic z reszty aplikacji poza `update-reload-guard.js`. Wspólne napisy czasu są w `time-clock-format.js`, a `work-time.js` bierze je stamtąd.
- iPad może tygodniami działać na starej stronie, więc funkcja serwera `time-clock` musi przyjmować także starsze zapytania. Zmiana jej odpowiedzi wymaga nowego numeru rejestratora.
- Test „15.64: na iPadzie mini…” miał wyścig także na `main` (4 z 14 prób): po „Wyloguj” aplikacja celowo wczytuje stronę od nowa, a test otwierał ją w tej samej chwili. Test czeka teraz na to wczytanie.

## 15.65 — dwa breloki prawie jednocześnie (właściciel 29.12.2026)

- Właściciel wybrał wersję bez kamery. Odcisk palca, wzór twarzy i porównywanie twarzy odpadają: to dane biometryczne, a UODO wyklucza je przy ewidencji czasu pracy. Zwykłe zdjęcie przy odbiciu tylko po osobnej decyzji właściciela i po sprawdzeniu prawnym.
- Informacja jest neutralna („mogli wejść razem”) i tylko dla administratora w „Godzinach” — nie na iPadzie, nie przy zegarze, nie na wydruku.
- Liczone na ekranie z istniejących wpisów (`findClosePunches`, 5 s, tylko źródło `card`), bez zmian w bazie.

## 15.64 — iPad przy wejściu tylko do odbijania (właściciel 28.12.2026)

- „Ma być tylko rejestrator, żeby nikt nie mógł nic pokombinować.” Na iPadzie z podpisem „iPad” administrator nie ma wejścia do całej aplikacji. Nie przywracać przycisku z 15.63.
- Klucz uruchomionego rejestratora (`wawis-time-clock-device-v1562`) musi przetrwać każdą aktualizację — iPad wisi przy wejściu i nikt go na co dzień nie loguje.

## 15.63 — iPad mini podaje się za telefon (zdjęcie właściciela 28.12.2026)

- iPad mini ma w podpisie przeglądarki „iPad … Mobile”, więc `main.jsx` uruchamiał aplikację telefonu na szerokim ekranie: stare menu, rozjechane „Montaże” i brak „Godzin”. Większe iPady podają się za komputer Mac.
- Testy 15.62 ustawiały tylko rozmiar ekranu. Test dla konkretnego urządzenia musi mieć jego prawdziwy podpis przeglądarki (`time-clock-v1562.spec.js`, iPadOS 15.8.8).
- Na iPadzie z takim podpisem administrator po zalogowaniu widzi tylko „Uruchom rejestrator” (`TimeClockSetup`); cała aplikacja jest pod osobnym przyciskiem i ma układ komputera.
- iPad właściciela ma iPadOS 15.8 (ostatni dla mini 4): kod ekranu odbijania nie może wymagać nowszego Safari.

## 15.62 — godziny pracy z rejestratora przy wejściu (właściciel 28.12.2026)

- „Dostęp mam tylko ja, jako administrator. Pracownicy, u nich się nic nie zmienia.” Zegar, menu pod inicjałami i „Godziny” są tylko przy `isAdmin`; pracownik ma księżyc i wylogowanie jednym dotknięciem. Pilnuje tego E2E `mobile-work-time-v1562`.
- Bez przycisku odbijania w telefonie („odpada na pewno”) i bez odcisku palca. Spóźnienie (po 7:00, dni robocze) widać tylko u administratora na ekranie, nie na iPadzie i nie na wydruku.
- Tabele `work_time_*` nie mają żadnego dostępu wprost. Administrator: funkcje `admin_work_time_*_v1562` (sprawdzają `current_user_is_admin()` z drugim składnikiem). iPad: tylko funkcja serwera `time-clock` z kluczem urządzenia; w bazie jest skrót klucza.
- Dzień zamyka się o 5:00 następnego ranka (baza `work_time_open_until_v1562`, ekran `DAY_CLOSES_AT` — muszą być takie same). Limit w godzinach odwracałby „start” i „koniec” po zapomnianym porannym odbiciu.
- Drugie przyłożenie w 2 minuty to pomyłka, nie wyjście. Przy połączeniu liczy się zegar serwera, godzina z iPada tylko dla odbić zapisanych bez internetu.
- iPad zapisuje odbicie w pamięci przed wysłaniem i kasuje je dopiero po odpowiedzi serwera; ta sama próba ma ten sam `clientId`. Tylko odpowiedź 401 z `retry: false` oznacza odłączenie — inny błąd nigdy nie może zgubić odbicia.
- Klucz `wawis-time-clock-device-v1562` w pamięci urządzenia uruchamia ekran odbijania zamiast aplikacji. Zmiana nazwy klucza = iPad przy wejściu wróci do logowania.
- Poprawki nigdy nie kasują: usunięcie = `cancelled_at`, każda zmiana ma powód i ślad w `work_time_changes`.
- Wydruk idzie przez osobny dokument w ramce. `window.print()` na całej aplikacji zwęża stronę do kartki i przełącza komputer na układ telefonu.
- Dowód: `smoke-work-time-db-v1562`, `smoke-work-time-v1562`, E2E `mobile-work-time-v1562`, `desktop-work-time-v1562`, `time-clock-v1562`. Niesprawdzone przed wdrożeniem: prawdziwy iPad z czytnikiem.

## 15.61 — automatyczny mail z protokołem po zakończeniu montażu (właściciel 28.12.2026)

- Zastępuje zasadę z 15.60 „aplikacja tylko pyta”. Mail wychodzi sam dopiero, gdy baza potwierdzi „Zakończone”; nigdy po samym podpisie.
- Samo wychodzi tylko pierwsze wysłanie. Klient z wcześniejszą wersją → pytanie; niepotwierdzona wysyłka → nic; starsze protokoły → nic.
- Każda droga zakończenia montażu musi wywołać `onJobCompleted` (telefon, komputer, „Edytuj”, synchronizacja bez internetu). Nowa droga bez tego wywołania = klient bez maila.
- Kolejka (`useProtocolEmailQueue`) jest zapisana w telefonie osobno dla użytkownika. O tym, czy wysłać, decyduje zawsze dziennik serwera, nie kolejka.
- `ProtocolEmailWindow` jest w głównym pliku aplikacji (nie `lazy`) — nieudane pobranie nie może zgubić maila. Okno czeka, aż ekran będzie wolny, żeby nie przerwać podpisu.
- „Wyślij ponownie” używa nowego klucza próby (`forceNewAttempt`) i wymaga potwierdzenia. Zerwane połączenie zachowuje klucz.
- Przed zakończeniem w oknie protokołu nie ma wysyłki, tylko „Drukuj”.
- Dowód: `smoke-protocol-email-auto-v1561`, E2E `mobile-protocol-email-auto-v1561`, `mobile-protocol-email-offline-v1561`, `desktop-protocol-email-status-v1561`.

## 15.60 — pytanie o wysłanie protokołu i status wysyłki (właściciel 28.12.2026)

- (Zastąpione w 15.61: mail wychodzi sam po zakończeniu.) W 15.60 aplikacja tylko pytała.
- Pytanie żyje w `App.jsx`, nie w karcie montażu — po „Zakończ” karta znika z listy „W trakcie” razem ze wszystkim, co w niej jest.
- Serwer przyjmuje wysyłkę tylko dla montażu „Zakończone”, dlatego pytanie jest po zakończeniu, a nie po samym podpisie. Zakończenie zapisane tylko na telefonie (bez internetu) nie pyta.
- Źródłem statusu jest `job_protocol_email_log`. Nieudany odczyt = brak napisu, nigdy „niewysłany”. Niepotwierdzona wysyłka (`sending`) nie wywołuje pytania.
- Próba jednoznacznie odrzucona dostaje nowy klucz przy następnym kliknięciu; niepotwierdzona zachowuje klucz, żeby mail nie poszedł dwa razy.
- Nowe style w osobnych plikach (`protocol-email-status.css`), bo `styles.css` ma zamrożony wygląd (`smoke-css-tokens-v1451`).
- Dowód: testy przeniesione do 15.61.

## 15.59 — numer telefonu z niewidocznymi znakami (zgłoszenie właściciela z iPhone'a 28.12.2026)

- Kontakty iPhone'a kopiują numer z U+202A…U+202C (także U+2066…U+2069, U+200B, U+2011). Na ekranie numer wygląda poprawnie, więc sam wzorzec znaków odrzucał dobry numer.
- Jedyne miejsce reguły numeru klienta: `src/modules/phone-text.js`. Nie kopiować wzorca do innych plików; każde pole telefonu klienta czyści wartość przez `cleanPhoneInput`.
- `cleanPhoneInput` nie przycina spacji i zwraca zwykły tekst bez zmian — inaczej kursor skacze podczas pisania.
- Test wpisujący numer z klawiatury tego nie wykryje. Dowód: `smoke-phone-text-v1559`, E2E `mobile-phone-paste-v1559` (wklejenie ze schowka).

## 15.58 — przesuwanie elementów rysunku (zgłoszenie właściciela z iPhone'a 28.12.2026)

- Dotknięcie istniejącej jednostki/agregatu zawsze ją chwyta, nigdy nie stawia drugiej na niej. Po postawieniu elementu narzędzie przechodzi w „Przesuń”.
- Narzędzia linii nie chwytają niczego (rura zaczyna się na jednostce). Otwór wolno postawić na jednostce.
- Przeciągnięcie przy stawianiu NIE ustala rozmiaru ramki — to robiło przypadkowe, wąskie ramki. Rozmiar zmienia tylko uchwyt w rogu.
- Zaznaczenie i uchwyt (`paintSelection`) tylko na ekranie; `createDrawingFile` ich nie maluje.
- Dowód: `smoke-photo-draw-move-v1558`, E2E `mobile-photo-draw-move-v1558`.

## 15.57 — rysowanie po zdjęciu montażu (właściciel 27.12.2026)

- Rysunek to zawsze NOWE zdjęcie zapisane przez `handlePhotoUpload`. Ekran rysowania nie zapisuje niczego sam i nie rusza oryginału.
- Podgląd i plik rysuje ta sama funkcja (`paintDrawing`), a kształty mają współrzędne 0–1. Nie dodawać rysowania „tylko na ekranie”.
- Zaplanowana klatka musi rysować aktualny stan (`redrawRef`), nie stan z chwili dotknięcia — inaczej po szybkim dotknięciu znak znika z ekranu, choć jest w pliku.
- „Rysuj” tylko przy zwykłym zdjęciu z serwera i tylko gdy `canModifyJobPhotos` pozwala dodawać zdjęcia. Tabliczki znamionowe wykluczone.
- Pole napisu dostaje fokus w trakcie dotknięcia (`flushSync`), bo inaczej iPhone nie otworzy klawiatury.
- Dowód: `smoke-photo-draw-v1557`, E2E `mobile-photo-draw-v1557`, `mobile-photo-draw-edges-v1557`, `desktop-photo-draw-v1557`.

## 15.56 — SMS-y urządzeń spoza montaży na wybór administratora (właściciel 26.12.2026)

- Domyślnie bez SMS-ów. Włącza je tylko administrator, na 1–5 lat, przy konkretnym urządzeniu (`source_kind='manual'`, bez montażu). Zgód starej bazy (`manual_import`) i montaży ten wybór nie dotyka.
- Plan liczy się od ostatniego serwisu, nie od daty montażu. Po zmianie daty numer pierwszego SMS-a rośnie (`sms_plan_first_cycle`) — inaczej trafiłby na SMS już wysłany albo pojawiłby się drugi raz w kolejce.
- Terminy liczą cztery miejsca: baza (`private.device_sms_plan_due_date_v1556`), kolejka (`generate-service-sms-queue`), moduł SMS (`src/modules/sms.js`) i ekran (`device-sms-plan.js`). Zmieniać razem; test porównuje je ze sobą.
- Treść bez słowa o gwarancji jest w trzech miejscach (obie funkcje serwera i `EXTERNAL_DEVICE_TEMPLATE`) i musi być identyczna.
- Dowód: `smoke-device-sms-plan-v1556`, E2E `mobile-device-sms-plan-v1556`, `desktop-device-sms-plan-v1556`.

## 15.55 — klient i urządzenie spoza montaży (właściciel 25.12.2026)

- Urządzenie dodane w „Serwisach” zapisujemy jednym zapisem z jawnym `sms_consent=false` i `sms_reminder_enabled=false`. Baza domyślnie włącza obie zgody, a `admin_upsert_device` ich nie przyjmuje — nie używać go do tego formularza. Bez nowej decyzji właściciela nie włączać im SMS-ów (treść mówi o gwarancji i liczy się od daty montażu).
- Identyfikator urządzenia nadaje ekran i nie zmienia go przy ponownej próbie — zerwane połączenie nie tworzy drugiego urządzenia.
- Numer seryjny sprawdzamy przed zapisem klienta (także każdy z numerów „JW: … | JZ: …”). Duplikat klienta nigdy nie tworzy nowego wpisu, tylko wskazuje istniejący.
- Nadal dokładnie jedno pole wyszukiwania. Błąd szukania klientów bez urządzenia nie zabiera pozostałych wyników i nie wygląda jak „nie ma takiego klienta”.
- Dowód: `smoke-service-client-add-v1555`, E2E `mobile-service-client-add-v1555`, `desktop-service-client-add-v1555`.

## 15.54 — „Nie chce” do SMS-a za następny rok (24.12.2026)

- Przyczyna: stała liczba dni od kliknięcia (300) zamiast rocznego cyklu przypomnień. SMS-y potrafią wyjść z dużym opóźnieniem, więc odstęp do następnego bywa krótszy niż 300 dni.
- Zasada: „Nie chce” kończy się, gdy urządzenie, które dostało już przypomnienie, dostanie następne (późniejszy `reminder_due_date`). Ponowiona wysyłka tego samego przypomnienia i pierwszy SMS dla innego urządzenia nie otwierają sprawy.
- Dowód: `smoke-sms-followups-declined-v1554`.

## 15.53 — jedno wyszukiwanie i dobrowolny protokół (decyzje właściciela 24.12.2026)

- W „Serwisach” jest dokładnie jedno pole wyszukiwania i obejmuje wszystkich klientów z urządzeniem. Nie dodawać drugiego.
- „Zrobiony” to jedno kliknięcie bez protokołu; protokół jest osobnym, dobrowolnym krokiem i można go wystawić później.
- „Wystaw protokół” nie tworzy drugiej wizyty, gdy klient ma niezakończoną. Samo wejście w wybór urządzeń niczego nie zapisuje.
- Protokół wysyłamy tylko na adres zapisany u klienta; adres wpisany przy wysyłce zapisujemy po potwierdzeniu (tylko pole `email`).
- Dowód: `smoke-service-one-search-v1553`, E2E `mobile-one-search-protocol-v1553`.

## 15.52 — oznaczenia klienta bez SMS-a (prośba właściciela 24.12.2026)

- Klient bez SMS-a jest na listach tylko dzięki oznaczeniu (`last_sms_at` puste). Bez oznaczenia nie należy do żadnej listy — nigdy do „Nieumówionych”.
- Takie oznaczenie jest widoczne 300 dni; gdy klient dostanie SMS, obowiązują zasady z 15.51.
- Wcześniejszy wykonany przegląd z protokołem nie zamyka późniejszego umówienia.
- Dowód: `smoke-sms-followups-any-client-v1552`, E2E `mobile-customer-followup-v1552`.

## 15.51 — „Serwisy” i lista „Po SMS” (decyzje właściciela 23.12.2026)

- Moduł `devices` ma nazwę „Serwisy” (telefon i komputer) i otwiera się na liście „Po SMS”. Katalog urządzeń na komputerze to zakładka (pozycja nawigacji `devices_catalog`) — wyszukiwarka i Centrum 360 muszą tam prowadzić, inaczej otworzą przeglądy zamiast urządzenia.
- „Nieumówione” wynika z daty SMS-a (14 dni kalendarzowych), nie jest zapisywane. „Zrobiony” obejmuje SMS-y do 60 dni po oznaczeniu, „Nie chce” i „Umówiony” do 300 dni; późniejszy SMS zaczyna sprawę od nowa.
- Lista liczy SMS-y od 1.11.2026. Nie cofać tej daty: wcześniejsze przeglądy nie były odnotowywane i cała lista byłaby fałszywie „nieumówiona”.
- Oznaczenia nie zmieniają kolejki SMS ani dat przypomnień.
- Dowód: `smoke-sms-followups-v1551` (prawdziwy SQL), E2E `mobile-sms-followups-v1551` i `desktop-sms-followups-v1551`.

## 15.50 — Faktura nie wiąże się sama po zmianie opisu pozycji (zgłoszenie właściciela 23.12.2026, faktura 23/12/2026)

- Mechanizm: `tryAutoMatchPreparedInvoice` (`supabase/functions/fakturownia-client/index.ts`) od 13.60 wymagał pozycji identycznej z przygotowaną. Właściciel potwierdził, że zmienił „klimatyzatora” na „klimatyzatory”.
- Zmiana (decyzja właściciela): opis pozycji nie jest sprawdzany; przy innym opisie wymagana ta sama kartoteka i ten sam nabywca. Nie przywracać porównywania opisu bez nowej decyzji właściciela.
- Dowód: `smoke-fakturownia-auto-v1280` — 9 przypadków zmienionego opisu RED na 15.49, GREEN na 15.50; 10 kontrprzykładów nadal nie wiąże.

## 15.49 — Lista obok otwartego montażu: trzeci monter w drugiej linii, licznik tabliczek wyżej niż kropka (zgłoszenia właściciela 23.12.2026)

- Mechanizm 1: w 15.48 wiersz kółek miał stałe 65 px (dwa kółka) i zawijanie. Teraz bez zawijania, a szerokość kolumny zależy od najliczniejszej ekipy.
- Mechanizm 2: `align-items: center` wyrównuje pudełko wiersza, a nie cyfry. Bahnschrift (Windows) nie rozkłada miejsca równo nad i pod cyframi; testy w CI używają innej czcionki, więc tego nie pokazywały. Teraz `text-box: trim-both cap alphabetic` (starsze przeglądarki: jak dotąd).
- Dowód: E2E `desktop-split-installers-one-line-v1549` z podstawioną metryką czcionki — RED na 15.48.

## 15.49 — „Wystaw fakturę” na drugim komputerze: znowu link zamiast otwartego formularza (zgłoszenie właściciela 23.12.2026)

- Mechanizm: Adblock Plus blokuje `window.open`; wyjątek dla WAWIS trzeba było ustawić osobno na każdym komputerze. Na pierwszym komputerze właściciel potwierdził, że po wyłączeniu ABP dla WAWIS okno się otwiera, a przy włączonym ABP link działał po kliknięciu.
- Zmiana: przy zablokowanym oknie formularz otwiera zwykły link uruchomiony przez aplikację; link na ekranie zostaje.
- Dowód: E2E `desktop-invoice-blocked-window-v1546` (RED na 15.48). Poza zakresem testu: prawdziwy Adblock Plus — do sprawdzenia przez właściciela.

## 15.48 — Lista Montaży obok otwartego montażu: nachodzące kółka i nierówne kolumny (zgłoszenie właściciela 23.12.2026)

- Mechanizm: w widoku podzielonym (15.31) kolumna Monter miała 72 px z marginesami 8 px, czyli 56 px na dwa kółka po 30 px z odstępem 5 px (65 px), a wiersz kółek miał stałe 100 px — drugie kółko wchodziło na Tabliczki. Zawartość kolumn była wyrównana do lewej.
- Zmiana: status jako kropka 14 px (kolumna 72 px zamiast 128 px), Monter 88 px, Tabliczki 96 px, wspólny środek nagłówka i zawartości.
- Dowód: E2E `desktop-split-status-dot-v1548` — geometria każdej komórki, RED na 15.47.

## 15.47 — Ponowne „Wystaw fakturę” po wyjściu z Fakturowni (zgłoszenie właściciela 23.12.2026)

- Objaw: pierwsze przygotowanie faktury udane (12:31:34), następne dla tego samego montażu i kontrahenta odrzucone (12:31:49 i 12:31:58) z komunikatem o NIP powiązanym z innym kontrahentem. Potwierdzone w logach produkcji.
- Mechanizm w WAWIS: kartoteka nie została znaleziona po `external_id`, a znaleziona po NIP miała inny `external_id` niż oczekiwany; funkcja nie sprawdzała, że sama przed chwilą użyła tej kartoteki dla tego kontrahenta. Dlaczego Fakturownia zwraca inny `external_id`, nie potwierdzono (brak dostępu do jej API z diagnostyki).
- Zmiana: zapis serwera `fakturownia_invoice_attempts` (kartoteka + kontrahent lub montaż + NIP) potwierdza kartotekę; kartoteka nie jest nadpisywana.
- Dowód: `smoke-fakturownia-reopen-v1547` — RED na 15.46, GREEN na 15.47; pięć kontrprzykładów nadal zablokowanych, bez zapisu w Fakturowni.
- Poza zakresem testu: prawdziwa Fakturownia — do sprawdzenia przez właściciela po wdrożeniu funkcji.

## 15.46 — „Wystaw fakturę” przy zablokowanym nowym oknie (zgłoszenie właściciela 23.12.2026)

- Objaw: komunikat „Przeglądarka zablokowała nowe okno”, okno się nie otwiera, choć zezwolenie na wyskakujące okna jest włączone.
- Mechanizm w WAWIS: `handleOpenFakturowniaInvoice` (`src/components/JobDetailsPanel.jsx`) przerywał pracę, gdy `window.open` nie zwrócił okna — bez innej drogi do formularza. Dlaczego przeglądarka właściciela blokuje okno, nie potwierdzono (podejrzenie: rozszerzenie).
- Zmiana: bez okna faktura jest przygotowywana normalnie, a formularz otwiera zwykły link.
- Dowód: E2E `desktop-invoice-blocked-window-v1546` — RED na 15.45 dla trzech wariantów blokady, GREEN na 15.46; okno niezablokowane bez zmian.
- Poza zakresem testu: prawdziwa Fakturownia i konkretne rozszerzenie przeglądarki — do sprawdzenia przez właściciela na komputerze.

## 15.45 — Porównanie kandydata hasła kopii (zgoda właściciela 23.12.2026)

- Stan: przed przeniesieniem repozytorium trzeba ustalić, czy właściciel ma hasło szyfrowania kopii (`BACKUP_ENCRYPTION_PASSPHRASE`); GitHub nie pozwala odczytać sekretów. Właściciel znalazł w notatkach `BACKUP_DB_URL` i „Secret Access Key”.
- Zmiana: workflow `backup-secret-compare.yml` (tylko `workflow_dispatch`, `contents: read`, środowisko `wawis-backup`, bez `uses:`), porównanie `hmac.compare_digest`, wynik wyłącznie nazwami. Aplikacja bez zmian.
- Dowód: `smoke-backup-secret-compare-v1545` — prawdziwy skrypt z YAML na fikcyjnych sekretach (zgodność dokładna, po obcięciu spacji, hasło zakodowane w adresie, brak kandydatów = błąd), w wyniku brak wartości i fragmentów 8+ znaków.
- Ryzyko: workflow ma dostęp do sekretów kopii — tylko ręczne uruchomienie przez właściciela; usunięcie w następnej wersji.

## 15.44 — Paliwo: plakietka „Dodał” bez nazwisk w arkuszu (decyzja właściciela 21.12.2026)

- Stan wyjściowy (15.43): jedyny wyjątek strażnika danych osobowych — `FuelPanelV1034.css` wybierał kolor plakietki selektorem `[title="Dodał: <imię i nazwisko>"]` (4 pracowników + administrator); plik zamrożony bramką wyglądu.
- Zmiana: `FuelPanelBase` ustawia `data-creator-tone` z `FUEL_CREATOR_TONE_BY_HASH[personNameHash(nazwa)]`; arkusz ma te same 5 reguł z tymi samymi deklaracjami, inny tylko selektor. `css-token-registry.json`: nowy `original_sha256` tylko dla tego pliku (za zgodą właściciela), liczba i wartości kolorów bez zmian; odtworzenie potwierdzone na starym pliku (stary skrót).
- Dowód: `smoke-fuel-creator-tone-v1544`, `smoke-css-*` (5), E2E `css-tokens-equivalence-v1451`, `fuel-module-v1014`, `desktop-fuel-savings-v1397` zielone; w przeglądarce (iPhone 14) styl obliczony tonów = kolory sprzed zmiany, bez tonu = domyślny niebieski. Strażnik `smoke-public-repo-personal-data-v1543` bez wyjątków.

## 15.43 — Publiczne repozytorium bez danych osobowych (decyzja właściciela 21.12.2026, wariant B)

- Stan wyjściowy: repozytorium publiczne; w testach, CHANGELOG, README, REGRESSION-LEDGER i komentarzach były prawdziwe dane z produkcji — imiona i nazwiska klientów i pracowników, telefony, e-maile, NIP-y, adresy (zgłoszenia właściciela odtwarzane w testach 1:1). Spis porównany z produkcją zapytaniami `SELECT` (nazwy jako skróty MD5 w zapytaniu, bez kopiowania danych do repozytorium).
- Zmiana: 60 plików — wartości z produkcji zastąpione fikcyjnymi z zachowaniem tego, co test sprawdza (kolejność słów w nazwie, literówka o jedną literę, „00” przed polskim numerem, numer zagraniczny, NIP z poprawną sumą kontrolną). Kod aplikacji: tylko komentarze oraz klucze stałych kolorów plakietek (`personNameHash`, kolory bez zmian).
- Wyjątek (do decyzji właściciela): `src/components/fuel/FuelPanelV1034.css` — selektory `[title="Dodał: …"]` z czterema pracownikami; plik zamrożony bramką `smoke-css-tokens` (oryginał po skrócie), zmiany nie wykonano.
- Strażnik: `smoke-public-repo-personal-data-v1543.mjs` (frazy 1–5 słów, telefony, e-maile, NIP-y; skróty SHA-256 z solą; próba kontrolna wykrywacza) — zielony; pełny przebieg smoke i E2E zmienionych testów zielone.
- Poza zakresem: historia Git (bez przepisywania), kopie forków/klonów zrobione wcześniej.

## 15.42 — Kosz zleceń: podgląd i zaznaczanie wielu kart (prośba właściciela 21.12.2026)

- 15.41 w użyciu (produkcja 21.12, `SELECT`): właściciel usunął na zawsze 4 karty (2 + 10 + 4 + 4 plików), w Storage 0 plików tych kart, 0 wpisów kosza, 4 wpisy w `private.job_purge_audit_v1541`; w koszu 17 kart, przerwanych usunięć 0. 15.41 ZAMKNIĘTE.
- Podgląd: `admin_get_job_recycle_bin_entry_v1542` (administrator, tylko odczyt kopii — wybrane pola karty, monterzy z `installer_ids` + `main_technician_id`, urządzenia, komentarze z autorem, zdjęcia, protokoły, liczba SMS; uszkodzona kopia → puste listy). Pliki: przeglądarka nie widzi Storage usuniętej karty (polityki SELECT wymagają karty) — funkcja Edge `preview` robi `createSignedUrls` na 600 s wyłącznie dla `job-photos`/`job-protocols` z listy `job_recycle_bin_preview_files_v1542` (service_role; bez `purge_started_at`, bez kasowania; karta istniejąca → odmowa). Akcja „preview” przed sprawdzeniem `PERMANENT_DELETE`, ale po sesji, kodzie z telefonu i roli Administrator.
- Zaznaczanie: usuwanie wielu kart = pętla po `purgeDeletedJob` (ta sama funkcja serwera i kroki prepare → Storage → finalize dla każdej karty), bez nowej ścieżki kasowania; częściowy błąd → komunikat „Usunięto X z N” z listą.
- Strażnicy: `smoke-job-recycle-bin-preview-v1542.mjs` (PGlite z SQL 15.41 + 15.42), E2E `job-recycle-bin-preview-v1542.spec.js` (2) + 15.41 (3) zielone; produkcja przed scaleniem (za zgodą właściciela): migracja `20261221180000`, funkcja v2, uprawnienia (`authenticated` 105 → 106).

## 15.41 — Kosz zleceń w Diagnostyce (decyzja właściciela 21.12.2026)

- Stan wyjściowy (produkcja 21.12, `SELECT`): 21 wpisów w `private.job_recycle_bin` (nieprzywrócone), brak ekranu i trwałego usuwania — pliki kart z kosza leżą bez końca. Pojedyncze kasowanie zdjęcia działa: od 20.09.2026 100/100 plików usuniętych; 31.07–19.09 zostało 8 plików w 4 kartach. Pliki bez karty: 5 (karta `1bf4c5fe…` usunięta 20.08, przed koszem) + 8 = 13 (ok. 3,3 MB). Okno usuwania mówiło „Usuń na stałe”, choć karta trafia do kosza — właściciel sądził, że zdjęcia znikają.
- Przeglądarka nie może kasować plików usuniętej karty: polityki SELECT `storage.objects` wymagają istniejącej karty, a `job-protocol-signatures` nie ma polityki DELETE — celowo bez zmian. Kasuje funkcja Edge `job-recycle-bin-purge` (service role) według listy z bazy: `job_purge_prepare_v1541` (ustawia `purge_started_at`; wstrzymuje, gdy karta istnieje, ma 2 wpisy w koszu albo plik jest używany przez inną kartę) → Storage API → ponowne prepare = 0 → `job_purge_finalize_v1541` (usuwa wpis kosza tylko bez plików, rejestr `private.job_purge_audit_v1541`). Wyzwalacz `job_recycle_bin_restore_guard_v1541` blokuje przywrócenie w trakcie kasowania (funkcja przywracania bez zmian; próba odtworzenia bazy: usuwanie/przywracanie PASS).
- Pliki bez karty (`private.job_orphan_files_v1541`): (a) folder z numerem karty, której nie ma ani w aplikacji, ani w koszu; (b) zdjęcie istniejącej karty bez wiersza `photos`, bez wpisu w koszu, z wpisem `photo_deleted` w `photo_audit_log`; oba > 24 h. Produkcja przed wydaniem: dokładnie 13 plików (5 + 8), nic więcej.
- Strażnicy: `smoke-job-recycle-bin-v1541.mjs` (PGlite z prawdziwym SQL: uprawnienia, lista, pliki bez karty — 9 przypadków wykluczeń, prepare/finalize, blokada przywracania, rejestr; kolejność kroków w funkcji Edge), `smoke-mfa-edge-v1475` (+ nowa funkcja), E2E `job-recycle-bin-v1541.spec.js` (3), `smoke-job-delete` / `smoke-auth-refresh` („Usuń do kosza”). Atrapa Storage w próbie odtworzenia bazy: + `created_at`. Zapis uprawnień produkcji 21.12: + 2 funkcje dla administratora, + funkcja serwera.
- Produkcja (za zgodą właściciela 21.12): migracja `20261221150000` i funkcja `job-recycle-bin-purge` v1 (verify_jwt) wdrożone przed scaleniem; nic nie zostało usunięte — kasuje właściciel przyciskiem po potwierdzeniu. Status: OPEN do pierwszego użycia (sprawdzenie `SELECT` rejestru i Storage).

## 15.40 — aktualizacja narzędzi (npm audit) i zamknięcie 15.39

- `npm audit fix` (bez `--force`): 10 → 2 ostrzeżenia. Zmiana wyłącznie w `package-lock.json` (narzędzia dev + DOMPurify 3.5.2, opcjonalna zależność jsPDF). Dowód: build 15.39 przed i po, porównanie treści z pominięciem skrótów w nazwach plików — 146/146 plików, różnice tylko `purify.es-*.js` (wersja biblioteki) i `precache-*.json` (data, rozmiar, kolejność). Pozostałe: Vite 5.4.21 i esbuild (serwer deweloperski) — poprawka tylko w Vite 8, nie w tym wydaniu.
- Dependabot: zapis ustawień repozytorium przez API niedostępny z sesji (403 „Repository settings writes are not permitted through this proxy”) — właściciel włącza alerty w Settings → Advanced Security.
- Zdjęcia usuniętych zleceń (audyt 19.12: „34 pliki bez zlecenia”) — KOREKTA: 29 z 34 należy do 12 zleceń w `private.job_recycle_bin` (nieprzywrócone, możliwe przywrócenie przez `admin_restore_deleted_job`); polityka `retained_job_files_delete` / `job_file_can_be_deleted` celowo chroni te pliki. Bez powiązań: 5 plików zlecenia `1bf4c5fe…` (14.04.2026, ok. 2,9 MB). Nic nie usunięto bez decyzji właściciela.
- 15.39 ZAMKNIĘTE: wiersz `ec_oil_bulletin`/`polska` zapisany 19.12 (ręczne uruchomienie za zgodą) i 20.12 15:23 UTC przez codzienne zadanie (`SELECT`), 6,76 zł/l z cen 14.12. zapaliwo.pl bez ceny dla śląskiego od 19.12.

## 15.39 — średnia krajowa z biuletynu KE jako zapas ceny na stacji (decyzja właściciela 19.12.2026)

- Produkcja 19.12.2026: AutoCentrum bez średnich ON dla śląskiego od 26.11 („ON -”), zapaliwo.pl 19.12 „nie znaleziono ceny ON dla śląskiego” (wcześniej luka 2.12–12.12) — w takie dni zakładka liczyła z urzędowej ceny maksymalnej. Przegląd źródeł 19.12: średnie wojewódzkie tylko płatne/po zalogowaniu (e-petrol, BM Reflex); bezpłatne z prawem ponownego użycia — biuletyn KE (CC BY 4.0), ale tylko dla całego kraju i co tydzień. 30.10.2026 właściciel nie chciał go jako głównego źródła; 19.12 zgoda na zapas przed ceną urzędową.
- `parse.js`: własny czytnik xlsx (ZIP przez `DecompressionStream('deflate-raw')`, limit 4 MB po rozpakowaniu liczony przy rozpakowaniu, pliki do 1 MB) — bez `npm:xlsx` (znane podatności). Każda niezgodność układu (waluta ≠ „in EUR”, jednostka ≠ „1000 l”, brak/2 kolumny oleju napędowego, brak „Poland”, cena poza 300–5000 €) = brak ceny, nie zgadujemy. Kurs: tabela A NBP z dnia cen lub do 7 dni wcześniej. Fixture: oczyszczona kopia prawdziwego pliku z 12.10.2026 (bez komentarzy i danych pracownika KE) — Polska 1794,69 € → 7,87 zł/l przy kursie KE 4,3850 (AutoCentrum Śląsk w tym tygodniu 7,80).
- Funkcja Edge: zapis KE osobnym `upsert` po zapisie Śląska; błąd → lista błędów. Migracja `20261219180000`: CHECK `source` + `ec_oil_bulletin`, `region` + `polska`, `fuel_market_prices_ec_region_v1539` (KE ⇔ polska). Kolejność wdrożenia: najpierw migracja, potem funkcja (inaczej wiersz KE odrzucony — ale Śląsk zapisany). Wycofanie: `docs/fuel-ec-bulletin-rollback-v1539.sql`.
- Strażnicy: `smoke-fuel-ec-bulletin-v1539.mjs` (plik KE, zmiany układu, ZIP, NBP, kolejność źródeł, PGlite z prawdziwym SQL migracji i wycofania), E2E `fuel-ec-bulletin-v1539.spec.js` (RED na 15.38: 1 z 2). Status: OPEN do pierwszego zapisu KE na produkcji (sprawdzenie `SELECT`).
- CI 15.39 (pierwszy przebieg): NO-GO — `smoke-audit-fixes-v1538` porównywał cały obiekt `getMarketSourceStatus` (`deepEqual`), a 15.39 dodaje `ecLast`/`ecStale`. Zmiana zamierzona: oczekiwany wynik uzupełniony; reszta przebiegu (w tym próba odtworzenia bazy z migracją 20261219180000, 2×) bez błędów.

## 15.38 — poprawki z audytu 19.12.2026 (laptop, ceny paliw, podwójne PUSH)

- Diagnostyka: `.diagnosticsActionsCard` `minmax(0,1fr) auto` — kolumna `auto` = szerokość 4 przycisków w jednym rzędzie (ok. 920 px), więc przy 1280–1366 px kolumna tytułu 0 px. Teraz `minmax(240px,1fr) minmax(0,max-content)`; nagłówek tytuł nad opisem. Urządzenia: kolumna statusu 9% < znaczek 100 px → stałe 136 px w widoku listy (`max()`/`calc()` z % Chrome w tabeli `fixed` traktuje jak auto — sprawdzone). Centrum 360: zapytanie kontenera ≤ 399 px (koło 112 px). Reguły w `src/styles/desktop-laptop-fit-v1538.css` z rodzicem w selektorze — `styles.css` ładuje się później (dynamiczny import w `main.jsx`) i wygrywał przy tej samej wadze. Strażnicy: E2E `desktop-laptop-fit-v1538.spec.js` (RED na 15.37: 9 z 11), `smoke-audit-fixes-v1538.mjs`. Status: CLOSED po zielonym Closure Gate.
- Ceny paliw: produkcja — `fuel_market_prices` AutoCentrum ostatni tydzień od 23.11, log funkcji „nie znaleziono wykresu średnich dla śląskiego” (strona pokazuje „ON -”). Nie da się przywrócić po naszej stronie; `getMarketSourceStatus` (informacja w „Z czego to wynika”) i `buildWeeklyMarketSeries` (linia wykresu: tygodnie AutoCentrum + średnie tygodniowe zapaliwo.pl). Funkcja serwera bez zmian — gdy AutoCentrum wróci, dane wejdą same.
- PUSH: produkcja — Michał 2 aktywne subskrypcje „iPhone / pl-PL” (7.12 widziana 11.12; 13.12), job_assigned 2× 14.12 i 17.12; sprzątanie 7 dni wyłączyło starą 19.12 02:41. Nowa reguła `private.deactivate_replaced_push_subscriptions_v1538(12)` co 10 min (ta sama etykieta urządzenia + nowsza subskrypcja utworzona po ostatnim sygnale starej + 12 h ciszy, minimum 6 h). Przed włączeniem na produkcji: 0 subskrypcji do wyłączenia. Strażnik: `smoke-push-replaced-v1538.mjs` (PGlite, 12 przypadków). Obszar chroniony: PUSH / Supabase — zgoda właściciela 19.12.2026.
- CI 15.38 (pierwszy przebieg): `installer-signature-backfill-v1439` NO-GO 2/2 — wyścig w teście: kliknięcie „Protokoły” zanim moduł Diagnostyka (ładowany osobno) się otworzył, więc karta nie była montowana od nowa i pokazywała wynik poprzedniej operacji (lokalnie 2/3 nieudane; ten sam test raz nieudany w pełnym przebiegu 15.37). Test czeka teraz na `.diagnosticsPage`; lokalnie 5/5. Zachowanie aplikacji bez zmian.

## 15.37 — strażnik kopii w bazie, kod dla cen paliw, atrapa urządzeń v2 (decyzja właściciela 19.12.2026)

- Atrapa: `admin_list_devices_with_contractor_v2` domyślnie (`store.mockDevicesRpcV2 !== false`), jak produkcja. Zamyka OPEN z 15.36: 5 testów `desktop-sms-ended-v1512.spec.js` ustawia daty także w urządzeniu z montażu (jak `admin_sync_devices_from_jobs`), test 15.14 dostaje UUID urządzenia (produkcja zapisuje „Usuń” po id urządzenia tylko dla UUID — inaczej po montażu); `service-requests-v1421.spec.js` liczy przy „SMS” klienta z terminem i wpisem `pending_approval` dla urządzenia (14.78: licznik = lista modułu SMS), po wysłaniu znacznik znika. Pełny zestaw lokalnie 336/344 (7 pominiętych; `installer-signature-backfill-v1439` raz niestabilny pod obciążeniem, osobno 3/3). Status: CLOSED po zielonym Closure Gate.
- Ceny paliw: tryb `x-wawis-snapshot` bez kodu → 403 bez pobierania stron (RED na 15.36: 200 i zapis). `claim_fuel_snapshot_v1537` tylko `service_role`, 15 min, jednorazowo; zadanie `wawis-fuel-market-prices-daily` → `private.run_fuel_snapshot_v1537()`. Kolejność wdrożenia: najpierw baza (stara funkcja ignoruje treść), potem funkcja. Strażnicy: `smoke-edge-auth-v1412.mjs`, `smoke-fuel-price-sources.mjs`, `smoke-backup-watchdog-db-v1537.mjs`. Do sprawdzenia: pierwsze zadanie 19.12 15:23.
- Strażnik kopii w bazie: `wawis-backup-watchdog-v1537` (`29 * * * *`, 7–20 Warszawa) → funkcja `backup-watchdog` (kod jednorazowy) → publiczne API GitHuba → PUSH od 26 h, klucz `backup_stale:<ostatnia udana kopia>` (`push_claim_delivery_v1268`) = jeden PUSH na przerwę; błąd GitHuba = bez alarmu, zapisany w `private.backup_watchdog_runs_v1537.result`. Strażnik: `smoke-backup-watchdog-db-v1537.mjs` (prawdziwy handler w vm). Produkcja 19.12 10:25: `stale=false, ageHours=4`. Strażnik GitHuba bez zmian. Status: CLOSED.

## 15.36 — porządki z audytu i etykieta źródła Urządzeń

- Urządzenia: `sourceMode === 'devices-rpc'` przy źródłach `devices-rpc-v2-paged` (komputer) / `devices-rpc-v2` (telefon) dawało „Źródło awaryjne: montaże” na produkcji. Ukryte, bo atrapa bazy domyślnie nie ma listy v2 (testy widziały prawdziwy tryb awaryjny). Teraz etykieta = `hasWritableDevicesRpc` (startsWith). Strażnicy: `smoke-audit-cleanup-v1536.mjs`, E2E `desktop-audit-cleanup-v1536.spec.js` z listą v2 włączoną w teście (RED: „Źródło awaryjne”). Próba włączenia v2 domyślnie w atrapie: 6 testów (SMS „Po okresie przypomnień”, licznik zgłoszeń) przygotowuje dane tylko w montażach — OPEN, do osobnego wydania (uzupełnić ich dane o katalog urządzeń).
- Centrum 360 bez `Sparkline`; narzędzie podpisów w `<details>`; filtr `isIgnoredConsoleDiagnostic` (tylko „Multiple GoTrueClient instances”) w obu przechwytywaniach konsoli. Status: CLOSED po zielonym Closure Gate.

## 15.35 — karta „Zespół” (decyzja właściciela 18.12.2026)

- Problem z audytu: PUSH Krystiana trafiał na stary telefon (0 wyświetlonych od 8.10) i nikt tego nie widział. Karta w Centrum 360 z funkcji `admin_team_status_v1535` (SECURITY DEFINER, `search_path=''`, `current_user_is_admin()`, `revoke … from public, anon`; tylko SELECT). Strażnicy: `smoke-team-status-v1535.mjs` (m.in. brak insert/update/delete/drop w migracji, brak pól e-mail/endpoint/treści, błąd bazy ≠ pusta lista), E2E `desktop-team-status-v1535.spec.js` (RED na 15.34: brak karty). `smoke-supabase-access-v1525` — funkcja w zapisie produkcji i w atrapie. Status: CLOSED po zielonym Closure Gate.

## 15.34 — CSP wymuszana (decyzja właściciela 18.12.2026)

- Polityka z 14.49 przełączona z Report-Only na wymuszaną (jeden nagłówek z `frame-ancestors 'self'`). Ryzyko przed włączeniem: `public/404.html` ma skrypt inline (przekierowanie `/u/<KOD>` → `/?qr=<KOD>`, adres z naklejki QR na `serwis.wawis.pl`) bez skrótu w `script-src`; obserwacja go nie pokazała, bo diagnostyka działa tylko po zalogowaniu. Skrót dodany. Strażnicy: `smoke-csp-report-only-v1449.mjs` (każdy skrypt inline w index.html i public/*.html ma skrót; brak zbędnych skrótów; brak atrybutów zdarzeń), E2E `csp-enforced-v1534.spec.js` w `playwright.built.config.js` i `playwright.webkit-built.config.js` (RED bez skrótu 404.html: zostaje `/u/UYE8EYCQ`). Workery (OCR, czytnik kodów) dostają politykę z nagłówka własnej odpowiedzi — test nakłada nagłówek na wszystkie odpowiedzi serwera, jak Vercel. Status: CLOSED po zielonym Closure Gate; po wdrożeniu kontrola: naklejka QR aparatem iPhone'a, odczyt tabliczki, zgłoszenia `app.csp.*` w diagnostyce.

## 15.33 — czytnik kodów z własnego serwera, szczegóły montażu w wąskim panelu, CSP (audyt 17.12.2026)

- Czytnik kodów: `desktop-nameplate-barcode.js` ładował `ponyfill.min.js` z fastly.jsdelivr.net, a biblioteka pobierała `zxing_reader.wasm` z jsDelivr (domyślny `locateFile`). Bez SRI; awaria lub blokada CDN = brak odczytu SN i naklejek QR na iPhonie (lokalnie w audycie 4 testy tabliczek NO-GO z tego powodu). Teraz `/ocr/barcode-detector-3.2.1/ponyfill.js` i `/ocr/zxing-wasm-3.1.1/zxing_reader.wasm` (1:1 z npm, sumy przypięte w smoke), `prepareZXingModule({ overrides: { locateFile } })` — fail-closed bez tej opcji. Gotowość offline (`inspectNameplateReaderCache`) rozpoznaje tylko nowe ścieżki: stare wpisy z jsDelivr w cache telefonu nie mogą udawać gotowości (inaczej po aktualizacji odczyt offline by nie działał przy statusie „gotowe”). Strażnicy: `smoke-barcode-reader-self-hosted-v1533.mjs`, E2E na zbudowanej aplikacji `mobile-barcode-reader-self-hosted-v1533.spec.js` (RED na 15.32: SN pusty, 1 żądanie do jsDelivr, 0 do /ocr/), `smoke-csp-report-only-v1449.mjs` (brak CDN w kodzie, SW i CSP). Status: CLOSED po zielonym Closure Gate; obszar chroniony — test skanera QR i tabliczki na iPhonie po wdrożeniu.
- Szczegóły montażu obok listy: `.jobDetailsStickyIdentity` (grid bez szablonu) brał szerokość od rzędu faktury z `white-space:nowrap` (ok. 580 px) przy panelu do 540 px — „Wystaw fakturę” poza panelem (ucięty przez `overflow:hidden`) przy każdej szerokości ekranu, tytuł pod „Edytuj / Zamknij”; protokół 3 równe kolumny `nowrap`. Teraz `minmax(0,1fr)`, zawijanie rzędu faktury, zapytanie kontenera (pasek < 820 px: tytuł + przyciski, statusy pod spodem; protokół < 520 px: zawijanie). Karta urządzenia: układ wiersza według szerokości karty (kontener < 640 px), nie okna (`@media max-width:1250px`). Kontenery tylko na pasku, sekcji protokołu i karcie urządzenia — okna (OCR, podgląd PDF) otwierają się przez portal do `<body>`. Strażnik: `desktop-details-fit-v1533.spec.js` (RED 6/7 na 15.32). Status: CLOSED po zielonym Closure Gate.
- CSP: 3 zgłoszenia `script-src-elem` inline od jednego konta administratora (komputer), ostatnie 11.12; w kodzie jedyny skrypt inline z poprawnym skrótem (źródło i build). Diagnostyka: rodzaj `extension`, gdy `sourceFile` to adres rozszerzenia. Polityka bez zmian trybu (Report-Only).

## 15.32 — pasek o wyłączonych powiadomieniach, lżejsza aktualizacja, strażnik kopii (audyt 17.12.2026)

- Powiadomienia: u Krystiana jedyna aktywna subskrypcja to stary Android (od 8.10: 34 wysłane, 33 odebrane, 0 wyświetlonych); na telefonie, którego używa, przełącznik „PUSH” wyłączony i niezauważony. Teraz pasek nad listą, dokładnie wtedy, gdy przełącznik jest OFF (`getPushOffBanner` = `!isPushDisplayOn` przy znanym stanie i kluczu). Strażnik: `smoke-push-off-banner-v1532.mjs` (macierz 24 stanów), E2E `mobile-push-off-banner-v1532.spec.js`. Pierwszy przebieg CI: 4 testy E2E NO-GO, bo Chromium bez okna (headless shell) zawsze zgłasza zgodę „denied”, także po `grantPermissions` — test zależał od przeglądarki. Teraz każdy test ustawia stan zgody sam; przy okazji w przeglądarce (nie z ekranu początkowego) instrukcja instalacji ma pierwszeństwo przed „zablokowane” (nowy przypadek w smoke i E2E). Status: CLOSED po zielonym Closure Gate; skuteczność u Krystiana do potwierdzenia na jego telefonie.
- Aktualizacja: `precacheUrls` pobierało każdy plik z serwera (`cache: reload`), także niezmienione pliki `/assets/` — ok. 3,3 MB na wersję. Teraz kopia z poprzedniego `wawis-app-shell-v…` dla nazw `/assets/<nazwa>-<8 znaków>.<rozszerzenie>`. Strażnik: `smoke-sw-precache-reuse-v1532.cjs` (RED na 15.31: z serwera wszystkie pliki), E2E na zbudowanej aplikacji `mobile-precache-reuse-v1532.spec.js` (RED na 15.31: plik ze znacznikiem serwera; Chromium lokalnie, WebKit w webkit-built-e2e). Status: CLOSED po zielonym Closure Gate; obszar chroniony — test na iPhonie po wdrożeniu.
- CI (bez wpływu na aplikację): drugi przebieg 15.32 przerwał się w teście bazy 13.99 — „the database system is shutting down”. Kontrola gotowości przez gniazdo trafiała w tymczasowy serwer inicjalizacji obrazu postgres. `service-visit-sql-v1399.sh` i `qr-stickers-sql-v1408.sh` dostały ten sam wzorzec co skrypty od 14.23: gotowość przez TCP (127.0.0.1), 60 prób. Status: CLOSED po zielonym CI.
- Kopie: GitHub uruchamiał kopię 6–21 h po czasie, przerwa do 32 h. Drugi cron + `backup-watchdog.yml` (26 h). Strażnik: `smoke-backup-watchdog-v1532.mjs`. Pierwsze uruchomienia na `main` do sprawdzenia po wdrożeniu.

## 15.31 — poprawki z audytu 17.12.2026 (komputer, testy)

- Szczegóły montażu: `.desktopJobDevicesHeadingRow` (flex bez zawijania) — przycisk „Dodaj / edytuj urządzenia i tabliczki” (`nowrap`, `flex:0 0 auto`, `justify-content:flex-end`) wychodził w lewo na tytuł; pomiar 1536×715: tytuł 998–1120 px, przycisk od 1095 px. Teraz wiersz się zawija, tytuł `nowrap`.
- Lista obok otwartego montażu: tabela `min-width:720px`, suma kolumn 770 px, lista 579 px (1536×715) — Tabliczki/FV/Data ucięte, filtr 131 px. Teraz w widoku podzielonym: klient `auto`, Monter 72 px, Tabliczki 84 px (kropka + licznik), Data 84 px, filtr w osobnym wierszu; zapytanie kontenera na `.tableWrap` chowa FV i Datę poniżej 560 px oraz Montera w widoku faktur poniżej 700 px.
- Centrum 360: `index === 0 ? 'active'` — podświetlenie za pozycją słupka, nie datą. Teraz `isToday` z porównania z dzisiejszą datą (+ `aria-current="date"`).
- Strażnik: E2E `desktop-audit-fixes-v1531.spec.js` — geometria i `elementFromPoint` tytułu i przycisku (1536 jasny/ciemny, 1440), kolumny w liście (1536, 1440, Zakończone), lista bez montażu bez zmian, Centrum 360 z zegarem ustawionym na czwartek, poniedziałek i niedzielę. RED bez poprawki: 8/9 padają. Status: CLOSED po zielonym Closure Gate.
- Testy `ui-fast-mobile`: `smoke-leak-tests-v1428.mjs` oczekiwał końca listy modułów na „quotes” (od 15.17 jest „verification”); `smoke-admin-mobile-edit-compact-v1298.cjs` dzielił CSS po „WAWIS 13.01”, który występuje dwa razy. RED na 15.30: oba padają (uruchomienie wszystkich 314 testów kontrolnych w audycie); GREEN po poprawce. Status: CLOSED po zielonym Closure Gate.

## 15.30 — Montaże z otwartym montażem do dołu okna; menu boczne bez przewijania

- Zgłoszenie (zdjęcia z laptopa, 17.12.2026): po otwarciu montażu dół listy ucięty; menu boczne się przewija.
- Montaże: `.desktopJobsSplitScroll` miało `calc(100dvh - 124px)` (9.24) — 124 px liczone z górnym paskiem wyszukiwania (`DESKTOP_GLOBAL_SEARCH_ENABLED = false`). Pomiar 1536×730: obszar roboczy kończył się na 666 px, lista na 634 px. Teraz `100dvh - 60px` (odstępy obszaru roboczego 28 + 32); przy włączonym pasku dawna wartość (`:has(> .adminDesktopTopbar)`).
- Menu: 14.92 sprawdzało 1536×760, a okno przeglądarki właściciela ma ok. 710 px; treść menu 765 px. Blok logo miał 0 px (`min-height:0`), logo nachodziło na „Centrum 360”. Dla `max-height:860px`: odstępy, wiersze 36 px, pole ikony 30 px (ikona 28 px bez zmian), logo 40 px, awatar 40 px; litery 17 px bez zmian. Menu mieści się do ok. 650 px.
- Strażnik: E2E `desktop-layout-laptop-v1530.spec.js` (RED: 3/3 padają bez poprawki) — dół listy i szczegółów, brak przewijania strony, ostatni wiersz po przewinięciu kółkiem, menu bez przewijania przy 710 i 680 px, logo nad menu, litery 17 px. Status: CLOSED po zielonym Closure Gate.

## 15.29 — kolejka zdjęć: przerwany przebieg zwalnia zdjęcie

- Objaw: niestabilny `mobile-resilience` „serwerowa tabliczka…” (CI 15.26; lokalnie 2/10 bez zmian 15.28). Dowód z IndexedDB w nieudanym przebiegu: rekord `upload_status: uploading`, `lease_until` +3 min.
- Przyczyna: `runPersistedPhotoUploads` przejmuje zdjęcie (`claimPhotoQueueItem`, blokada 3 min); zmiana zależności efektu w `App.jsx` (liczba montaży, licznik kolejki) kończy przebieg (`isSessionCurrent` = false) i pętla wychodzi bez oddania zdjęcia. Nowy przebieg: `restorePersistedJobPhotos` widzi status po `hydratePhotoQueueItem` („uploading” → „local”), więc `findLegacyServerNameplate` odrzuca tabliczkę; wznowienie nie może przejąć zdjęcia do końca blokady. Samo naprawiało się po 3–4 min.
- Poprawka: `releasePhotoQueueItemClaim` (tylko własne przejęcie: status „uploading” i ten sam `lease_until`, powrót do poprzedniego „error”/„local”) przy każdym przerwaniu po przejęciu; odtworzenie kolejki porównuje tabliczkę według statusu zapisanego w kolejce. Bez zmiany wersji bazy telefonu, bez usuwania, bez nowej automatycznej wysyłki.
- Strażnicy: E2E `mobile-photo-queue-claim-release-v1529.spec.js` (RED: 2/3 padają bez poprawki), `smoke-mobile-photo-idempotency.cjs` (kontrakt w kodzie), `mobile-resilience` 12/12. Test na fizycznym iPhonie po wdrożeniu (zachowanie IndexedDB w Safari). Status: CLOSED po zielonym Closure Gate.

## 15.28 — pozostałe funkcje bazy w atrapach

- Luka (15.25): 12 funkcji bazy bez atrapy (usuwanie urządzenia / jednostki wewnętrznej z montażu, FV, tabliczki, historia SMS, push, `get_mobile_change_head/batch`). Wspólna obsługa `src/lib/mockSharedRpc.js` w obu atrapach, zasady z definicji produkcji; synchronizacja przyrostowa tylko po włączeniu `store.mockIncrementalSync` (domyślnie jak dawniej: PGRST202 → pełne odświeżanie), rejestr zmian montaży przy każdym zapisie atrapy iPhone'a.
- Strażnicy: `smoke-mock-shared-rpc-v1528.mjs` (RED: złamana zasada FV → test pada), `desktop-job-device-vat-v1528.spec.js`, `mobile-incremental-sync-v1528.spec.js` (RED: synchronizacja wyłączona → test pada), `smoke-supabase-access-v1525.mjs` (lista wyjątków pusta).
- Diagnoza niestabilnego `mobile-resilience` „serwerowa tabliczka…” (CI 15.26): odtworzone lokalnie (2/10 bez zmian 15.28, 4/10 z nimi). Przyczyna w aplikacji iPhone'a: kolejka przejmuje zdjęcie (status „wysyłanie”, blokada 3 min), zmiana licznika kolejki przerywa przebieg, zdjęcie czeka do końca blokady. Samo się naprawia po ok. 3–4 min; aplikacja iPhone'a bez zmian do decyzji właściciela. Status: CLOSED po zielonym Closure Gate.

## 15.27 — wizyty serwisowe w atrapie i E2E

- Luka (15.25): 11 funkcji wizyt serwisowych nieznanych atrapom — panel „Przeglądy serwisowe” sprawdzany tylko testami logiki. Atrapa odwzorowuje definicje produkcji (odczyt 17.12.2026); `.not()`, dołączanie relacji z uprawnieniami produkcji, Storage (bajty, `createSignedUrls`).
- Pułapka złapana testami: zapis `alias:tabela!klucz_fkey(...)` (paliwo) brany za nazwę tabeli → 6 testów Tankowań na czerwono; relacje dołączane tylko przy pewnym rozpoznaniu klucza, inaczej jak dotąd.
- Strażnicy: E2E `desktop-service-visits-v1527.spec.js` (RED: zepsuta funkcja wyszukiwania → test pada), `smoke-supabase-access-v1525.mjs` (wyjątki usunięte; każe usunąć zbędne). Status: CLOSED po zielonym Closure Gate.

## 15.26 — lista na całą szerokość; bez dostępu anon do funkcji bazy

- Wykryte testem list 15.25: na laptopie (1536×730) Montaże i Urządzenia miały listę ok. 590 px obok panelu szczegółów (w Montażach siatka rezerwowała miejsce także bez wybranego montażu; w Urządzeniach pusty panel „Wybierz urządzenie”). Kolumny Tabliczki/FV/Data montażu poza widokiem, klient i model ucięte. Wariant A: `isDesktopJobsListOnly` → `singleModuleColumn`; Urządzenia — panel tylko przy wybranym urządzeniu, `.devicesSplitWorkspace.isListOnly`.
- Strażnik: `desktop-lists-laptop-v1525.spec.js` bez `knownProblems`; dodatkowo kliknięcie otwiera szczegóły, „Zamknij” (Urządzenia) przywraca pełną listę.
- Zapis uprawnień 15.25 pokazał 3 funkcje z EXECUTE dla `anon` (2 także przez PUBLIC). Polityki RLS wołają `current_user_mfa_ok` tylko dla `authenticated`. Migracja odbiera `public, anon`, potwierdza `authenticated, service_role`; po zastosowaniu SELECT: 0 funkcji dla `anon`. Strażnik: `smoke-supabase-access-v1525.mjs` (pusta lista anon). Status: CLOSED po zielonym Closure Gate.

## 15.25 — testy bliżej produkcji

- Lekcje: 15.19 (`permission denied for table service_requests` — atrapa pozwalała na odczyt), 15.22 (atrapa nie znała `admin_list_devices_with_contractor_v2`; lista Kontrahentów nie przewijała się od 8.27 — testy na dużym ekranie i kilku rekordach).
- Atrapy: `productionTableAccessError` z `src/lib/supabaseProductionAccess.js` (zapis z produkcji 17.12.2026, SELECT) w obu atrapach — odczyt/dodanie/zmiana/usunięcie jak na produkcji, kolumny `service_visits` jak na produkcji, tabela nieistniejąca = PGRST205. Zastępuje ręczne wyjątki z 15.20.
- `smoke-supabase-access-v1525.mjs`: skan wywołań bazy w `src` (rpc, tabele z operacją, upsert z ignoreDuplicates = INSERT, Storage, funkcje serwera) vs produkcja i atrapy. RED: wstawiony odczyt `service_requests` i nieistniejąca funkcja → NO-GO. Wyjątki z powodem: `mobile_sync_receipts`, `get_storage_backup_overview` (brak na produkcji, kod to obsługuje), 23 funkcje bez atrapy (stan wyjściowy).
- `desktop-lists-laptop-v1525.spec.js`: 5 list × jasny/ciemny, przewijanie kółkiem (nie programowo — scrollIntoView ukryłby błąd 15.22). Wykrył: Urządzenia — `overscroll-behavior:contain` (15.22) blokował dojście do ostatnich wierszy → usunięte; Montaże i Urządzenia — kolumny poza widokiem na laptopie → `knownProblems` do decyzji właściciela (test każe usunąć wpis po naprawie).
- Poprawiony test 15.22: motyw ciemny przełączany przyciskiem (zapis w pamięci po starcie aplikacji nie działał). Status: CLOSED po zielonym Closure Gate.

## 15.24 — szybsze wydawanie

- Analiza 15.23 (17.12.2026): PR → produkcja 35 min = CI 15,6 min + drugi, identyczny przebieg CI po samej zmianie `ready_for_main` 15,4 min + wdrożenie 3 min. W CI 12 min to E2E, z tego ok. 10,5 min testy iPhone'a uruchamiane w 1 procesie (`--workers 1`), przy 4 rdzeniach maszyny GitHub.
- Próba (izolowany workflow, 9 przebiegów po 213 testów): 1 proces 13,1–13,5 min; 2 procesy 5,7–6,1 min, 3× zielone bez ponowień; 3 procesy 2× nieudane (`mobile-resilience` — test zależny od czasu, `mobile-v1309-inline-card`). Wybrano 2 z twardą górną granicą w `run-playwright-mobile.cjs`.
- `ready_for_main=true` w commicie wydania (decyzja właściciela): bramka PR go nie sprawdza, chroni ruleset `main` (zielony `targeted-checks` na tym samym commicie); bramka wdrożenia Vercel (`release-policy-gate.cjs --deploy`) bez zmian.
- Strażnik: `scripts/smoke-e2e-mobile.cjs` (2 procesy i górna granica 2). Status: CLOSED po zielonym Closure Gate.

## 15.23 — „Po okresie przypomnień”: jeden wiersz i jeden SMS na klienta

- Objaw (produkcja, 17.12.2026, zdjęcie właściciela): ROBERT TESTOWIAK z dwoma urządzeniami (Rotenso Nieznany105/106, montaż 15.11.2021) — dwa wiersze, każdy z „Przedłuż i wyślij SMS teraz”.
- Odczyt produkcji (SELECT): zwykłe przypomnienia są grupowane po numerze i dacie (`ensure_sms_reminder_group_for_member`) — SMS z 16.10.2026 objął oba urządzenia. Lista 15.12 liczyła jednak urządzenia. Drugie „teraz” tworzyło wpis w tej samej grupie, a `claim_service_sms_not_sent_retry` blokował go (`group_already_sent`) → czerwony komunikat i zbędna pozycja w „Niewysłanych”. Podwójnego SMS-a nie było.
- Naprawa: `groupEndedReminderRows` (po numerze telefonu, bez numeru po kontrahencie), `extendEndedGroup` (wszystkie urządzenia do przedłużenia; `p_send_now` tylko dla pierwszego udanego — przy odrzuceniu przechodzi na następne), `dismissEndedGroup`. Urządzenia nie do przedłużenia wypisane w wierszu, nie przemilczane.
- Strażnicy: `scripts/smoke-sms-ended-group-v1523.mjs` (grupowanie przy różnym zapisie numeru, częściowa zgoda, bez numeru, jedno `p_send_now`, przejście na drugie urządzenie, „Usuń” klienta), E2E `desktop-sms-ended-v1512.spec.js` (dwa urządzenia → jeden wiersz, oba przedłużone, jeden SMS, bez błędu). Zaktualizowany `smoke-sms-ended-v1512.mjs` (przedłużenie przez klienta). Status: CLOSED po zielonym Closure Gate.

## 15.22 — przewijanie list Kontrahentów i Urządzeń (komputer)

- Objaw (produkcja, 16.12.2026, zrzut właściciela z laptopa, tryb ciemny, 1380 kontrahentów): listy kontrahentów nie da się przewijać, „Edytuj” ucięty. Odtworzone także na 15.18 — błąd sprzed modułu „Do poprawienia”.
- Przyczyna: `.contractorsTableCard/.devicesTableCard{overflow:hidden !important}` (8.27) nadpisywało `overflow:auto` panelu listy (8.22), a wewnętrzny kontener tabeli nie przewijał — brak jakiegokolwiek przewijania. Tabela kontrahentów miała `min-width:920px` przy liście ok. 590 px obok panelu szczegółów: kolumna akcji leżała pod panelem „Wybierz kontrahenta z tabeli”. W Urządzeniach stos przycisków miał stałe 96 px, „HISTORIA SMS” potrzebuje 98 px.
- Naprawa (`src/styles/desktop-split-list-scroll-v1522.css`, tylko ≥701 px): karta listy jako kolumna flex, przewija się kontener tabeli; tabela kontrahentów bez minimalnej szerokości, przyciski jeden nad drugim, nazwa i adres zawijane; stos przycisków urządzeń na całą kolumnę. Rozmiar liter bez zmian.
- Strażnik: `tests/e2e/desktop-split-list-scroll-v1522.spec.js` (1536×730, jasny i ciemny, 1200 kontrahentów / 300 urządzeń): przewijanie kółkiem, ostatni wiersz widoczny, tabela w granicach listy, przyciski w całości i klikalne (nie zasłonięte), nazwa nieucięta. Atrapa: `admin_list_devices_with_contractor_v2` tylko na życzenie testu (`store.mockDevicesRpcV2`) — bez wpływu na pozostałe testy (np. SMS 15.12–15.15). Status: CLOSED po zielonym Closure Gate.

## 15.21 — łączenie kontrahentów z adresami

- Prośba właściciela 16.12.2026: duplikaty różniące się adresem (i nazwą) pod jednym numerem — po połączeniu jeden klient z kilkoma adresami. `mergeContractorAddresses` (bez dublowania, adres główny bez zmian, nowy identyfikator przy kolizji).
- Pułapka pokryta testem: montaże wskazują adres przez `contractor_address_id`; po przeniesieniu wskazywałyby adres, którego nie ma na karcie, albo — przy kolizji identyfikatorów (`address-primary`, zamiana A↔B) — zły adres. Przepinanie w dwóch krokach przez identyfikator tymczasowy przed przeniesieniem montaży.
- Strażnicy: `scripts/smoke-contractor-review-v1519.mjs` (scalanie adresów, karta bez listy adresów, zamiana A↔B na montażach, notatka), E2E `desktop-contractor-review-v1519.spec.js` (dwa adresy na karcie „Po połączeniu” i w atrapie). Status: CLOSED po zielonym Closure Gate.

## 15.20 — łączenie kontrahentów: uprawnienia do zgłoszeń

- Objaw (produkcja, 16.12.2026, zrzut właściciela): każde „Zostaw tę, połącz resztę” → „Nie udało się sprawdzić zgłoszeń: permission denied for table service_requests”. Bez zmian w danych (kontrola była pierwszym krokiem).
- Przyczyna: 15.19 czytało `service_requests` wprost; konto `authenticated` nie ma uprawnień do tej tabeli (zgłoszenia tylko przez `service_requests_list_v1420`). Atrapa testowa przepuszczała odczyt, więc testy 15.19 tego nie wykryły. Dodatkowo `service_visits` nie ma prawa UPDATE dla `authenticated` — przy wizytach łączenie też by się wysypało w połowie.
- Naprawa: zgłoszenia przez `service_requests_list_v1420` (blokada także przy przepełnieniu listy), wizyty tylko odczytem z blokadą; kontrola przed zmianami i tuż przed usunięciem. Atrapa odwzorowuje uprawnienia produkcji.
- „Usuń” w grupie duplikatów (prośba właściciela): `deleteUnusedContractor` usuwa tylko kartę bez urządzeń, montaży, wycen, wizyt i zgłoszeń; test: pusta usunięta, każda z powiązaniem odrzucona bez usunięcia, E2E — przycisk zablokowany przy karcie z urządzeniem.
- Dowód RED/GREEN: `scripts/smoke-contractor-review-v1519.mjs` na kodzie 15.19 kończy się dokładnie błędem ze zrzutu, na 15.20 przechodzi; E2E `desktop-contractor-review-v1519.spec.js` (łączenie przy atrapie z uprawnieniami produkcji, karta „Po połączeniu”, „Pokaż kartę klienta”). Status: CLOSED po zielonym Closure Gate.

## 15.19 — Kontrahenci „Do poprawienia”

- Audyt kontrahentów 16.12.2026 (produkcja, SELECT): duplikaty tej samej osoby (telefon/nazwa w innej kolejności), 3 błędne e-maile, numery nie do SMS (dwa numery w polu, „00” przed polskim numerem), kontrahent o nazwie „Przykładowa 3”, 5 kart bez numeru przy montażu z numerem. Braki widoczne tylko zapytaniem do bazy. Poprawione za zgodą właściciela: 5 numerów, „Pierogi”, e-mail jednego klienta, pusty duplikat „Lipa, paulina próbka”.
- Ryzyko znalezione przy projektowaniu: `admin_delete_contractor` usuwa kartę, a `devices.contractor_id` ma `ON DELETE SET NULL` — usunięcie duplikatu z urządzeniami ze starej bazy wyłączało im przypomnienia SMS (kolejka pomija urządzenia bez kontrahenta). „Połącz” najpierw przenosi powiązania (devices, jobs, quotes, service_visits), sprawdza, że nic nie zostało, i dopiero wtedy usuwa; przy `service_requests` blokuje.
- Strażnicy: `scripts/smoke-contractor-review-v1519.mjs` (reguły pól, grupy przechodnie, „To nie duplikat” z uszkodzoną pamięcią przeglądarki, łączenie: kolejność, kontrprzykłady bez usunięcia, powtórzenie po przerwie, >1000 urządzeń), `tests/e2e/desktop-contractor-review-v1519.spec.js` (brak importu, licznik, edycja z powrotem, „To nie duplikat”, łączenie w atrapie). Zaktualizowane: `smoke-auth-refresh.cjs`, `smoke-contractors-stage4-v1177.mjs` (asercje usuniętego importu). Status: CLOSED po zielonym Closure Gate.

## 15.18 — „Kontrola montaży” bez protokołów

- Uwaga właściciela 16.12.2026 po wdrożeniu 15.17: zakładki „Bez protokołu” nie da się obsłużyć z komputera — protokół powstaje wyłącznie na iPhonie z podpisem klienta (`ProtocolTestModal`). Decyzja: usunąć zakładkę. `buildJobVerification` nie przyjmuje już protokołów, `loadJobVerificationSources` czyta tylko `devices`.
- Strażnicy (zaktualizowani): `scripts/smoke-job-verification-v1517.mjs` (montaż tylko bez protokołu nie trafia na listę; odczyt nie sięga po `job_protocols`), `tests/e2e/desktop-job-verification-v1517.spec.js` (brak zakładki, licznik 2). Status: CLOSED po zielonym Closure Gate.

## 15.17 — „Kontrola montaży”

- Audyt 16.12.2026 (produkcja, tylko SELECT): 18 zakończonych montaży bez rekordu w `devices` (15 ze zgodą na SMS — kolejka SMS bierze klientów wyłącznie z urządzeń, więc nigdy nie dostaliby przypomnienia; przyczyna: montaż zakończony bez modelu, trigger `sync_device_from_job` nie miał z czego utworzyć urządzenia), 1 montaż zakończony bez daty montażu, 18 montaży zakończonych po pierwszym protokole (02.09.2026) bez `job_protocols`. Braki były widoczne tylko zapytaniem do bazy.
- Prośba właściciela: widok do przejrzenia i weryfikacji. `src/modules/job-verification.js` (`buildJobVerification`, `loadJobVerificationSources`), `JobVerificationPanel.jsx`, wejście z Centrum 360. Tylko odczyt — bez zmian bazy i danych; uzupełnianie w istniejącej edycji montażu.
- Pułapki pokryte testem: `source_job_id` w postaci `<id>::<n>`, montaże bez `completed_at` (data utworzenia), granica protokołów (pierwszy protokół w bazie), >1000 urządzeń/protokołów (paginacja), błąd odczytu ≠ pusta lista (licznik „—”), montaże niezakończone pomijane.
- Strażnicy: `scripts/smoke-job-verification-v1517.mjs`, `tests/e2e/desktop-job-verification-v1517.spec.js`. Status: CLOSED po zielonym Closure Gate.

## 15.16 — numer telefonu obowiązkowy, bez kafelka „Brak telefonu”

- Decyzja właściciela 15.12.2026: numer konieczny przy każdym nowym kliencie; lista „Brak telefonu” niepotrzebna. Sprawdzenie w `contractors.js` (`hasClientPhone`), `contractors-fetch.js` (tylko nowy klient, bez `id`) i `jobs-form.js` (`withRequiredClientPhone` w `addJobRecord`, przed utworzeniem klienta i montażu); komputer i telefon. Edycja bez zmian (stare dane z importu: 745 kontrahentów bez numeru).
- Import XLSX: wiersz bez numeru → „Brak numeru telefonu” w błędnych (nie przerywa importu w połowie).
- Usunięte: `SmsMissingPhoneCard.jsx`, `sms-missing-phone.js`, `smoke-sms-v1515.mjs`, atrapa `admin_set_sms_phone_v1515`. Funkcja bazy `admin_set_sms_phone_v1515` zostaje (nieużywana, bez zmian schematu).
- Zaktualizowane dane testów (nowy klient/montaż z numerem): `smoke-auth-refresh.cjs`, `smoke-p1-data-integrity-v1261.mjs`; E2E 15.12–15.15 na 4 kafelkach.
- Strażnicy: `scripts/smoke-client-phone-v1516.mjs`, `tests/e2e/desktop-client-phone-required-v1516.spec.js`.

## 15.15 — SMS: brak telefonu, bez zaległych lat, zaznaczanie wielu

- Incydent 15.12.2026: po uzupełnieniu numerów 6 kontrahentów kolejka utworzyła 29 wpisów „niewysłanych” za lata 2021–2026 (usunięte za zgodą właściciela). Poprawka: `generate-service-sms-queue` — `if (!existing && targetStatus === "not_sent")` → pominięcie (licznik `skippedExpiredCount`), przed utworzeniem grupy SMS.
- „Brak telefonu”: `admin_set_sms_phone_v1515`; test lokalny PostgreSQL 16 (pracownik, zły numer, oba cele, starsze urządzenie → kontrahent, urządzenie z montażu i montaż → `sms_recipient_phone` bez zmiany `phone`, brak urządzenia, uprawnienia, migracja powtarzalna).
- Strażnicy: `scripts/smoke-sms-v1515.mjs`, E2E 15.15 w `desktop-sms-ended-v1512.spec.js` (zaznaczanie wielu, zapis numeru).

## 15.14 — „Usuń” w „Po okresie przypomnień”

- Decyzja właściciela 15.12.2026: „po prostu usuń i koniec” — bez przedłużenia i bez SMS. Nie usuwamy danych klienta: osobna tabela `private.sms_reminder_dismissals_v1514`, lista w aplikacji pomija zapisane pozycje (urządzenie, montaż, wiersz zastępczy z montażu).
- Test lokalny PostgreSQL 16: pracownik (odmowa, także odczyt listy), oba cele, brak urządzenia, ponowne „Usuń”, montaż, zapis administratora, dane urządzenia bez zmian, uprawnienia, wycofanie. Strażnicy: `scripts/smoke-sms-ended-dismiss-v1514.mjs`, E2E 15.14 w `desktop-sms-ended-v1512.spec.js`.

## 15.13 — „Przedłuż i wyślij SMS teraz”

- Decyzja właściciela 15.12.2026: drugi przycisk w „Po okresie przypomnień”. `admin_extend_service_reminders_v1513` przedłuża (15.12) i przygotowuje wpis „niewysłany”; aplikacja wysyła go przez `send-service-sms` (retry_not_sent) — bez nowej ścieżki wysyłki i bez zmian w funkcjach Edge.
- Zasada: SMS teraz nie zabiera przyszłej rocznicy (cykl 6 przed nami → wpis jako zaległe przypomnienie cyklu 5 z dzisiejszą datą; cykl 6 minął/trwa → wysyłany cykl 6). Test lokalny PostgreSQL 16: pracownik, brak telefonu/zgody (nic nie zmienione), montaż z lipca (następne 15.06.2027), przegapiona rocznica z istniejącym wpisem (bez duplikatu), urządzenie z montażu (telefon i klient z montażu), samo przedłużenie bez wpisu. Strażnicy: `scripts/smoke-sms-ended-send-now-v1513.mjs`, E2E `desktop-sms-ended-v1512.spec.js` (test 15.13).

## 15.12 — przedłużenie przypomnień SMS o 5 lat

- Decyzja właściciela 15.12.2026 zmienia K23 z 11.76 (stałe 5 lat): po zakończonym okresie administrator może przedłużyć przypomnienia o 5 lat (maks. 10). CHECK `service_reminder_years in (5, 10)` w `jobs` i `devices`.
- Ryzyka zamknięte w tej wersji: `admin_upsert_device` ustawiał zawsze 5 lat (cofałby przedłużenie przy edycji), `normalizeDeviceRecord` zamieniał każdą wartość na 5 (lista po przedłużeniu nadal pokazywałaby klienta). Strażnicy: `scripts/smoke-sms-ended-v1512.mjs`, `scripts/smoke-contractors-stage3-v1176.mjs` (10 zostaje, inne → 5), E2E `tests/e2e/desktop-sms-ended-v1512.spec.js`. Test lokalny PostgreSQL 16: pracownik/oba cele/okres trwa/zła data/po okresie/ponownie/powiązany montaż/edycja urządzenia/nowe urządzenie/CHECK 7 lat; migracja powtarzalna.
- Produkcja 15.12.2026: 40 urządzeń po okresie (import starej bazy, montaże 2020–2021; jedno z datą 0100-04-17 — przycisk zablokowany „Sprawdź datę montażu”).

## 15.11 — ostrzeżenie o zaciętych PUSH w godzinach pracy

- Decyzja właściciela 12.12.2026: sprawdzać tylko 7:00–17:00. `private.run_push_stall_check_v1510()` kończy bez działania poza 7:00–16:59 (Europe/Warsaw). Strażnik: `scripts/smoke-push-stall-alert-v1510.mjs` (sprawdzenie 15.11). Test lokalny PostgreSQL 16: migracja na 15.10, nowa definicja aktywna.

## 15.10 — ostrzeżenie SMS o zaciętych PUSH

- Objaw: 9–11.12.2026 PUSH do administratora (protokół, zakończenie montażu) przyjęte przez Apple (201), ale `received_at` dopiero po 1–24 h; pracownicy w tym czasie odbierali PUSH w 1–2 s. Podobne przerwy u administratora 2–6.11, 12.11 i 22.11. Za każdym razem pomagało wyłączenie i włączenie PUSH w aplikacji (nowy adres u Apple).
- Przyczyna: po stronie Apple / iOS (aplikacja z ekranu początkowego); serwer wysyła na czas — nie do naprawy po naszej stronie, ale wykrywalne po braku potwierdzenia odbioru.
- Rozwiązanie: `private.run_push_stall_check_v1510()` co 5 min → `push-stall-alert` → SMS na numer serwisowy. Strażnik: `scripts/smoke-push-stall-alert-v1510.mjs`; test lokalny na PostgreSQL 16 (świeże/zbyt stare/sprzed subskrypcji/pracownik — bez SMS; zacięty → 1 wywołanie; powtórka i kod jednorazowy; limit 6 h; uprawnienia; wycofanie).
- Obszar chroniony: PUSH / Supabase (nowa tabela w `private`, funkcje, zadanie pg_cron, nowa funkcja Edge). Zgoda właściciela: 11.12.2026 („Ok rób”, kanał SMS na 606 553 984).

## 15.09 — PUSH z wysoką pilnością

- Objaw: 09.12.2026 PUSH „Protokół podpisany” (10:29 UTC) i „zakończył zlecenie” (10:30 UTC) od Krystiana Serwisanta przyjęte przez Apple (`response_code` 201), a `received_at` dopiero 16:56 UTC — w chwili testu PUSH administratora.
- Przyczyna: `webpush.sendNotification` bez opcji → brak nagłówka `Urgency` (domyślnie normal) i TTL domyślne; APNs może odkładać takie powiadomienia na uśpionym iPhonie.
- Poprawka: `{ urgency: "high", TTL: 86400 }` w 9 miejscach wysyłki. Strażnik: `scripts/smoke-push-urgency-v1509.mjs` (wykrywa każde nowe `sendNotification` bez tych opcji).
- Obszar chroniony: PUSH (Edge Functions). Zgoda właściciela na wdrożenie funkcji: 09.12.2026.
- Przy okazji: `smoke-sms-identity-pagination-v1257` miał stałe daty (termin 06.10.2026), a snapshot SMS pokazuje wpisy z ostatnich 62 dni — od 08.12.2026 test padał także na `main`. Daty liczone teraz względem dnia uruchomienia; logika produkcyjna bez zmian.

## 15.08 — wyceny: rodzaje oferty
- `quotes.layout` + `quote_save_v1505` (bez pola `layout` w żądaniu — bez zmiany kolumny: zgodność ze starszą aplikacją). `effectiveQuoteLayout`: stare wyceny z etapami = „etapy”.
- Uproszczona: PDF bez tabeli cen, strona klienta bez cen pozycji; kwoty z tych samych `quoteTotals`.

## 15.07 — wyceny, etap 2 (link dla klienta)
- Nowy tryb startu `?w=<kod>` w `main.jsx` (przed QR), bez service workera — jak strona naklejki QR.
- `quote-public`: tylko kolumny z wyceny (bez notatki, telefonu, e-maila klienta); akceptacja `eq(status, wyslana)` — bez wyścigu i dubli; pytania z limitami.
- `quote-send`: `current_user_is_admin` (MFA), blokada 30 s, PDF ≤ 4 MB, SMS ASCII ≤ 160 znaków.

## 15.06 — wycena PDF: odstępy kolumn
- `QUOTE_PDF_COLUMNS` w `quote-pdf.js`; smoke sprawdza odstęp j.m. ↔ cena netto ≥ 15 pt przy najdłuższej cenie.

## 15.05 — moduł „Wyceny”, etap 1
- Nowy moduł `quotes` (App, AdminDesktopShell, AppAuthenticatedLayout); istniejące moduły bez zmian.
- Nowe tabele z RLS tylko dla administratora + restrykcyjna polityka MFA (jak 14.74). Migracja tylko dodaje; cennik wstawiany do pustej tabeli.
- Kwoty: pozycja = ilość × cena (grosze), VAT od sumy netto; ta sama reguła w `quote_save_v1505` (total_net). Ochrona: `smoke-quotes-v1505`, `desktop-quotes-v1505`.

## 15.04 — stan faktury VAT w kolumnie FV (komputer)
- `renderVatInvoiceCell` dostaje `desktopStatusFilter`; w „Zakończone” i „Bez faktury” pokazuje `getVatInvoiceStatus(job)` napisem. Kolumna Status bez zmian.
- Szerokości w tych widokach: `DESKTOP_JOBS_TABLE_INVOICE_VIEW_WIDTHS` (suma bez zmian); test sprawdza szerokość tabeli, 12 px i brak ucięcia.
- Pozostałe widoki i telefon (`mobile791`) bez zmian. Ochrona: `desktop-invoice-status-column-v1504.spec.js`.

## 15.03 — ikona „FV” (bez faktury VAT) na komputerze
- Nowy filtr `Bez faktury` w `getVisibleJobs` (`jobs-selectors.js`): zakończone i `vat_invoice_issued = false`. Pozostałe statusy bez zmian.
- Ikona tylko u administratora w `DesktopJobsLayout`; telefon (`mobile791`) nie używa tego filtra.
- Ochrona: `desktop-missing-invoice-v1503.spec.js` (5 ikon, 72 px, licznik, zawartość listy, „Zakończone” bez zmian, pracownik bez ikony).

## INVOICE-1502 — komputer: stary stan faktury po powrocie z Fakturowni (25.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| INVOICE-1502 | FIXED-UNVERIFIED | Produkcja (SELECT): montaż 36f244c2… `vat_invoice_fakturownia_confirmed = true`, 33/11/2026, 13:14:34 UTC; logi: GET jobs 13:14:33 przed RPC potwierdzenia 13:14:34. `JobDetailsPanel`: `syncInvoiceStateFromServer` po potwierdzeniu (2,5 s / 7 s) i przy `ALREADY_CONFIRMED`. E2E `desktop-invoice-already-confirmed-v1502`. |
| INVOICE-1502-PC | OPEN | Komputer właściciela: po wystawieniu faktury zielony status zostaje. |

## UI-1501 — telefon: menu poza przyciemnieniem iOS pod paskiem stanu (24.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| UI-1501 | FIXED-UNVERIFIED | `v1500-mobile-top-compact.css`: `padding-top: 22px` (było 10 px); `THEME_BAR_COLORS.dark = #141416`. E2E `mobile-top-compact-v1500`, `dark-theme-v1484`. |
| UI-1501-IPHONE | OPEN | iPhone (tryb ciemny): górna ramka menu bez przyciemnienia. |

## UI-1500 — telefon: pasek modułów i ikony statusów (24.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| UI-1500 | FIXED-UNVERIFIED | `v1500-mobile-top-compact.css` (import w punkcie wejścia, gałąź telefonu). E2E `mobile-top-compact-v1500`. |
| UI-1500-IPHONE | OPEN | iPhone: niższy pasek modułów, większe ikony statusów w jednym rzędzie. |

## QR-OFFLINE-1499 — naklejki QR bez internetu (decyzja właściciela 24.11.2026)

Obszar chroniony: kolejka offline i synchronizacja (nowy typ `qr`; bez zmiany wersji IndexedDB). Backend bez zmian — `qr_sticker_assign_job_device`.

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| QR-OFFLINE-1499 | FIXED-UNVERIFIED | `queueQrStickerOffline` (potwierdzony odczyt z IndexedDB); kolejka zastępuje tylko wpis tego samego urządzenia; `syncQrOperation` → odmowa serwera = `OfflineConflictError` (bez przepisania). Kreator: walidacja lokalna offline, kolejka po urządzeniach (priorytet 1.5). Wymiana/zwolnienie i otwieranie z naklejki — tylko online. E2E `qr-offline-v1499`. |
| QR-OFFLINE-1499-IPHONE | OPEN | iPhone (tryb samolotowy): wpisanie kodu naklejki → po włączeniu internetu naklejka przypisana (SELECT qr_stickers). |

## OFFLINE-1498 — data montażu i notatka administratora offline (decyzja właściciela 24.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| OFFLINE-1498 | FIXED-UNVERIFIED | `OFFLINE_CONTACT_FIELDS` + `installation_date`, `admin_note`; `saveAdminNote`: offline/transient → kolejka `contact` (potwierdzony odczyt z IndexedDB). E2E `mobile-offline-contact-v1496` (data, notatka, blokada NIP). |
| OFFLINE-1498-IPHONE | OPEN | iPhone (tryb samolotowy): zmiana daty → po włączeniu internetu data w systemie. |

## OFFLINE-1497 — pasek „Brak internetu” i urządzenia offline (decyzja właściciela 24.11.2026)

Obszar chroniony: kolejka offline i synchronizacja (typ `device` przywrócony w kolejce — tylko tekst; bez zmiany wersji IndexedDB).

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| OFFLINE-BANNER-1497 | FIXED-UNVERIFIED | `OfflineBanner`: `if (online) return null`; licznik z `listOfflineJobOperations` (bez konfliktów). E2E `mobile-offline-banner-v1497`. |
| OFFLINE-DEVICE-1497 | FIXED-UNVERIFIED | `queueDeviceTextOffline` (bez nowych zdjęć/QR, kontrola duplikatów, potwierdzony odczyt z IndexedDB, potem usunięcie szkicu). `syncDeviceOperation` → `saveJobDeviceFieldsPatch` (RPC + reconcile), konflikt → `OfflineConflictError`. E2E 13.63 (pracownik: kolejka → wysyłka). |
| OFFLINE-1497-IPHONE | OPEN | iPhone (tryb samolotowy): pasek widoczny tylko offline; numer seryjny zapisany offline pojawia się w systemie po włączeniu internetu. |

## OFFLINE-CONTACT-1496 — dane kontaktowe klienta bez internetu (decyzja właściciela 24.11.2026)

Obszar chroniony: kolejka offline i synchronizacja (IndexedDB `wawis-mobile-offline-data`, bez zmiany wersji bazy; nowy typ wpisu `contact`).

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| OFFLINE-CONTACT-1496 | FIXED-UNVERIFIED | `buildOfflineContactChange` (tylko client/title/email/phone/sms_recipient_phone/city/street/location; blokada: inne pola, NIP, zdjęcia, QR, monterzy). Kolejka `type: 'contact'` z łączeniem zmian; wysyłka `save_job_concurrent_v1168` (konflikt → `OfflineConflictError`, bez nadpisania). Komunikat po odczycie wpisu z IndexedDB. Smoke `smoke-offline-contact-v1496`, E2E `mobile-offline-contact-v1496`. |
| OFFLINE-CONTACT-1496-WEAK | FIXED-UNVERIFIED | Timeout/transient przy zwykłej edycji: dane kontaktowe → kolejka; inne → komunikat „Słaby internet…”. Kreator urządzeń bez zmian. |
| OFFLINE-CONTACT-1496-IPHONE | OPEN | iPhone (tryb samolotowy): zmiana e-maila → „zapisano na telefonie”; po włączeniu internetu e-mail w systemie (SELECT jobs.email). |

## UI-1495 — Montaże na komputerze: rozmiar ikon i przyciski w nagłówku (24.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| UI-1495 | FIXED-UNVERIFIED | Ikony 72 px (`desktop-jobs-header-v1494.css`); `JobsPanel` (administrator, komputer): wersja i „+” w `desktopJobsPageHeaderV1495`; `DesktopJobsLayout`: `actionsInPageHeader = isAdmin`. Selektor `button.desktopActionBtn.primary[title="Dodaj"]` bez zmian (E2E dodawania montażu). |
| UI-1495-PC | OPEN | Komputer właściciela: ikony 72 px, wersja i „+” po prawej w nagłówku „Montaże”. |

## UI-1494 — komputer: wyszukiwanie i nagłówek Montaży (decyzja właściciela 24.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| UI-1494 | FIXED-UNVERIFIED | `App.jsx`: `DESKTOP_GLOBAL_SEARCH_ENABLED = false` → `globalSearchProps = null` (pasek nie renderuje się, urządzenia do indeksu nie są pobierane). `DesktopJobsLayout`: filtr w `desktopHeaderTopRowV1494`, ikony 88 px. E2E `desktop-jobs-header-v1494`. |
| UI-1494-PC | OPEN | Komputer właściciela: brak górnego paska, większe ikony, filtr obok ikon. |

## UI-1493 — kolory osób (decyzja właściciela 23.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| UI-1493 | FIXED-UNVERIFIED | `BADGE_COLOR_OVERRIDES` (obie kopie jobHelpers): Piotr Wasik `badgeRed`, Krystian Serwisant `badgeBlue`; zespół (5 osób, SELECT profiles 23.11.2026) bez powtórzeń. Kółko w pasku: klasa `getBadgeColorClass(profile.full_name)`. Smoke `smoke-badge-colors-v1459`, E2E `person-badge-colors-v1493`. |
| UI-1493-IPHONE | OPEN | iPhone: kółko w pasku i plakietki w kartach w kolorze osoby (jasny i ciemny). |

## UI-1492 — menu boczne komputera (decyzja właściciela 23.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| UI-1492 | FIXED-UNVERIFIED | Usunięta pozycja `sms_templates` z menu (`AdminDesktopShell`, także wariant mobile791); szablony w module SMS („Zarządzaj szablonami SMS”, widok `requestedSection === 'sms_templates'` bez zmian). `desktop-sidebar-fit.css`: tylko odstępy i wysokość wierszy. E2E `desktop-sidebar-fit-v1492`. |
| UI-1492-PC | OPEN | Komputer właściciela: całe menu widoczne bez przewijania. |

## QR-1491 — adres serwis.wawis.pl w nowych naklejkach (23.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| QR-1491 | FIXED-UNVERIFIED | Generatory `docs/naklejki-qr/gen_*.py`: `BASE_URL = https://serwis.wawis.pl/u/`. `normalizeQrStickerCode` bez zmian (czyta ścieżkę `/u/<KOD>` z dowolnej domeny). `smoke-qr-stickers-v1408` (+ oba adresy, generatory). Domena: Vercel zweryfikowana, SSL ważny, `/app-version.json` przez serwis.wawis.pl = 14.90 (zrzut właściciela 23.11.2026). |
| TEST-MFA-1491 | FIXED-UNVERIFIED | E2E `mfa-admin-v1472`: `logoutAndWaitForReload` — nasłuch `load` przed kliknięciem „Wyloguj” (`auth.js`: `location.replace` w `setTimeout 0`). |
| QR-1491-SCAN | OPEN | Wydruk próbny nowej naklejki i skan aparatem iPhone'a → strona zgłoszenia na serwis.wawis.pl. |

## DARK-THEME-1490 — tryb ciemny na komputerze (decyzja właściciela 23.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| DARK-THEME-1490 | FIXED-UNVERIFIED | Przełącznik `adminDesktopThemeToggle` w stopce menu bocznego (`AdminDesktopShell`), `applyTheme` przed pierwszym ekranem także na komputerze. Kolory z `theme-dark.css` (te same role). E2E `dark-theme-desktop-v1490` (8 modułów + szczegóły, kontrast, zrzuty), `smoke-dark-theme-v1484`. |
| UI-1489-IPHONE | OPEN | Bez potwierdzenia właściciela. |
| DARK-THEME-1490-PC | OPEN | Na komputerze właściciela: przełączenie i przegląd modułów w trybie ciemnym. |

## UI-1489 — przewijanie strony pod oknem na iPhonie (zgłoszenie właściciela 22.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| UI-1489 | FIXED-UNVERIFIED | `AppModal` (telefon): `lockPagePosition` domyślnie `true` — body `position: fixed`, `overscroll-behavior: none`, przywrócenie `scrollY` po zamknięciu (mechanizm z protokołu, 13.x). `smoke-modal-page-lock-v1489`, E2E (14.89) w `mobile-device-table-fit-v1485`; pełny zestaw E2E z oknami. |
| UI-1489-IPHONE | OPEN | Fizyczny iPhone: przesuwanie palcem w nowym zleceniu, edycji, oknach potwierdzeń — lista pod spodem stoi; po zamknięciu ta sama pozycja listy. |

## UI-1488 — formularz zlecenia i zdjęcia (decyzja właściciela 22.11.2026, zrzuty z iPhone'a)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| UI-1488 | FIXED-UNVERIFIED | Nowe zlecenie: usunięty górny rząd („Zamknij”, „Wprowadź głosowo”), „Zamknij” w dolnym rzędzie. Edycja administratora: siatka telefon / NIP + GUS. Bez napisu o braku zdjęć. E2E `mobile-device-table-fit-v1485` (14.88), `mobile-v1295-worker-visual`. |
| DARK-THEME-1487-IPHONE | OPEN | Zrzut właściciela 20:22 jeszcze z 14.86 (monterzy niebiescy) — 14.87 wdrożona 20:27; sprawdzenie po odświeżeniu. |
| UI-1488-IPHONE | OPEN | Na iPhonie: nowe zlecenie, edycja (NIP + GUS), szczegóły bez zdjęć. |

## DARK-THEME-1487 — zaznaczeni monterzy w trybie ciemnym (zgłoszenie właściciela 22.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| DARK-THEME-1487 | FIXED-UNVERIFIED | `.viewerDot.active` → czerwone wypełnienie `#dc2626`, biały napis; niezaznaczony grafit `#1f1f22`. Generator: zabarwione tła zachowują kolejność wyróżnienia. E2E `dark-theme-v1484` sprawdza kolory obu stanów. |
| UI-1486-IPHONE | ACCEPTED | Właściciel 22.11.2026 20:09 — kolejne zgłoszenie bez uwag do 14.86. |
| DARK-THEME-1487-IPHONE | OPEN | Na iPhonie: monterzy w szczegółach montażu w trybie ciemnym. |

## UI-1486 — puste napisy w szczegółach montażu (decyzja właściciela 22.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| UI-1486 | FIXED-UNVERIFIED | Usunięte napisy o braku urządzeń, komentarzy i komentarza administratora; „Usuń” komentarza administratora tylko gdy komentarz jest. `smoke-mobile-ui-copy`, E2E `mobile-device-table-fit-v1485` (14.86). |
| UI-1485-IPHONE | ACCEPTED | Właściciel 22.11.2026 19:26: „spoko to wygląda, jest ok”. |
| UI-1486-IPHONE | OPEN | Na iPhonie: montaż bez urządzeń i bez komentarzy. |

## UI-1485 — przyciski edycji i tabela tabliczek (zgłoszenie właściciela 22.11.2026, zrzuty z iPhone'a)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| UI-1485-EDIT | FIXED-UNVERIFIED | „Zamknij” z nagłówka edycji → dolny rząd obok „Zapisz zmiany” (2 równe kolumny). E2E `mobile-device-table-fit-v1485` (administrator, pracownik), `mobile-v1295-worker-visual`. |
| UI-1485-NAMEPLATE-TABLE | FIXED-UNVERIFIED | Przyczyna: 4 kolumny z minimum 88+70+92+44 px w karcie urządzenia ~260 px → znacznik ✓ poza kartą. Teraz 3 kolumny `minmax(0,…)`, „Zapisano w systemie” tylko dla czytnika ekranu (tekst zostaje w DOM — `mobile-resilience` bez zmian). E2E sprawdza położenie znacznika. |
| DARK-THEME-1484-IPHONE | ACCEPTED | Właściciel 22.11.2026 18:39: „ten tryb ciemny jest ok”. |
| UI-1485-IPHONE | OPEN | Na iPhonie: tabela tabliczek, przyciski w edycji (administrator i pracownik). |

## DARK-THEME-1484 — motyw ciemny na telefonie (decyzja właściciela 22.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| DARK-THEME-1484 | FIXED-UNVERIFIED | Przełącznik w nagłówku (zamiast „Synchronizuj dane”; synchronizacja w Diagnostyce), `data-theme="dark"` na `<html>`, wybór w localStorage telefonu (`wawis-theme-v1484`), kolor paska `#0c0c0d`. 327 ról z ciemnym kolorem (`theme-dark.css`, generator). `smoke-dark-theme-v1484`; E2E `dark-theme-v1484` (Chromium + WebKit, zrzuty ekranów, kontrast). |
| DARK-THEME-1484-LIGHT | FIXED-UNVERIFIED | Motyw jasny bez zmian: reguły tylko pod `data-theme="dark"`; E2E równoważności palety (14.51) bez zmian; komputer bez przełącznika. |
| DARK-THEME-1484-IPHONE | OPEN | Na iPhonie: przełącznik, wygląd listy, szczegółów, protokołu, kreatora urządzeń, zdjęć i diagnostyki w trybie ciemnym; pasek stanu iPhone'a; powrót do jasnego. |
| CSS-ROLES-1483-IPHONE | ACCEPTED | Właściciel 22.11.2026 przeszedł do wyboru motywu ciemnego po 14.83 bez uwag do wyglądu. |

## CSS-ROLES-1483 — kolory z kodu JS przez role (decyzja właściciela 22.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CSS-ROLES-1483 | FIXED-UNVERIFIED | 121 kolorów w 5 plikach JS (tabela urządzeń, centrum zdjęć, okno potwierdzenia, pasek szkiców urządzeń, pole daty) → role `--wr-*`; 41 kolorów i 3 rgba dopisane do palety z dokładną wartością. `smoke-js-colors-v1483` (odtworzenie = oryginał SHA-256, rola = pierwotny kolor, rodzaj roli = właściwość; 3 kontrole negatywne). |
| CSS-ROLES-1482-IPHONE | ACCEPTED | Właściciel 22.11.2026 16:37: 14.82 na iPhonie „wszystko wygląda ok”. |
| CSS-ROLES-1483-IPHONE | OPEN | Na iPhonie: tabela urządzeń w montażu, centrum wysyłki zdjęć, okno „Zakończ montaż”, pasek szkiców urządzeń (oczekiwane: bez zmian). |

## CSS-ROLES-1482 — role kolorów półprzezroczystych (decyzja właściciela 22.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CSS-ROLES-1482 | FIXED-UNVERIFIED | 185 odwołań `var(--wxa-*)` w 9 arkuszach → 66 ról `--wr-<rodzaj>-a-*`. Konwersja: 9/9 arkuszy po zamianie ról = wersja z 14.81; role z 14.81 bez zmian. `smoke-css-roles-v1481`, `smoke-css-alpha`, `smoke-css-tokens`; E2E równoważności i WebKit porównują role z wartościami w przeglądarce. |
| CSS-ROLES-1481-IPHONE | ACCEPTED | Właściciel 22.11.2026 16:14: 14.81 na iPhonie „wszystko wygląda po staremu”. |
| CSS-ROLES-1482-IPHONE | OPEN | Wygląd na fizycznym iPhonie po wdrożeniu (oczekiwane: bez zmian). |

## CSS-ROLES-1481 — role kolorów, krok 1 do motywu ciemnego (decyzja właściciela 22.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CSS-ROLES-1481 | FIXED-UNVERIFIED | 3395 odwołań do palety w 28 arkuszach → 214 ról `--wr-*` (`src/styles/roles.css`, rola = `var(--wx-<kolor z nazwy>)`). Konwersja sprawdzona plik po pliku: po zamianie ról na paletę = arkusz z 14.80 (28/28). `smoke-css-roles-v1481` (kontrole negatywne: zła wartość roli, zły rodzaj roli → FAIL), `smoke-css-tokens` po zamianie ról. E2E: `css-tokens-equivalence-v1451` (role wczytane, podmiana na oryginał bez zmian stylu), `css-tokens-webkit-v1458`. |
| CSS-ROLES-1481-IPHONE | OPEN | Wygląd na fizycznym iPhonie po wdrożeniu (oczekiwane: bez zmian). |

## PUSH-REKEY-1480 — iPhone z nowymi kluczami PUSH (zgłoszenie właściciela 22.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| PUSH-REKEY-1480 | FIXED-UNVERIFIED | Przyczyna (SELECT + logi 22.11): subskrypcja administratora z 21.11 22:16, login_notice i push_test → Apple 201, brak received_at; sync/disable z iPhone'a → 409 `push_credentials_mismatch` (ten sam endpoint, inne p256dh/auth). Doraźnie usunięty 1 wpis subskrypcji (zgoda). Funkcje: ten sam użytkownik / wpis wyłączony → nowe klucze; aktywny cudzy → odrzucony. `pg-test-push-rekey-v1480` (PASS, RED na starych definicjach), `smoke-push-rekey-v1480`. |
| PUSH-REKEY-1480-WORKERS | ACCEPTED | Pracownicy: 4 aktywne subskrypcje z ostatnim potwierdzonym odbiorem 20.11 (przed zmianami 14.72–14.79); synchronizacje 20.11 bez błędów. Zmiany 14.72–14.79 nie dotykały wysyłki PUSH ani zapisu subskrypcji. |

## SMS-BADGE-1479 — licznik SMS po ponownym logowaniu (regresja 14.78)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| SMS-BADGE-1479 | FIXED-UNVERIFIED | Przyczyna (SELECT 22.11): `admin_list_devices_with_contractor_v2` dla administratora w sesji aal1 zwraca 0 wierszy; 14.78 liczył przed kodem i zapamiętywał pustą listę 10 min. Liczniki po `mfaGate.status === "ok"`, bez pamięci pustej/zastępczej listy, pamięć per konto. `smoke-sms-nav-badge-relogin-v1479` (RED na 14.78). |

## SMS-BADGE-1478 — licznik SMS w menu niezgodny z listą (zgłoszenie właściciela 22.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| SMS-BADGE-1478 | FIXED-UNVERIFIED | Przyczyna (SELECT 22.11): kolejka sms_log 0 wpisów pending_approval (zadanie tylko pn–pt), lista modułu liczona z urządzeń: 2 klientów (terminy 21.11 i 22.11). Licznik = `deriveSmsQueue(buildSmsTargets(...))` jak ekran SMS; urządzenia co 10 min; awaryjnie kolejka. `smoke-sms-nav-badge-v1478` (RED na 14.77), `smoke-communication-v1421` bez zmian. |

## DIAG-1477 — Diagnostyka: działy zwijane (decyzja właściciela 22.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| DIAG-1477-UI | FIXED-UNVERIFIED | `CollapsibleCard` (details/summary, domyślnie zwinięty, stan w nagłówku) w 5 działach; usunięte opisy i karty AI/czytników tabliczek. `smoke-diagnostics-collapsible-v1477`: bez nowych kolorów i rozmiarów czcionek, akcje i automatyczne czytniki bez zmian, brak wzoru podpisu otwiera dział. E2E (mfa-admin, user-access, signature-pattern, staff-signatures-desktop, mobile-precache-offline) rozwijają działy. |
| DIAG-1477-IPHONE | OPEN | details/summary w Safari na iPhonie — do sprawdzenia przez właściciela po wdrożeniu (WebKit E2E w CI). |

## LOGIN-1476 — powiadomienie o nowym logowaniu i blokada kont (decyzja właściciela 22.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| LOGIN-1476-DB | FIXED-UNVERIFIED | `scripts/pg-test-login-block-v1476/run.sh` (PostgreSQL 16, lokalnie: PASS): sesje sprzed wdrożenia nie są zgłaszane; nowa sesja → jedno wywołanie funkcji, ponowne w 2 min — brak; zły kod zadania → brak, poprawny → 1 logowanie z nazwiskiem, powtórzenie → brak; administrator aal2 blokuje pracownika → banned_until, 0 sesji, wpis w historii, pracownik z ważnym tokenem: mfa_ok=false, 0 montaży, is_staff=false; odblokowanie → dostęp wraca; negatywne: własne konto, administrator aal1, pracownik (lista), aplikacja (claim) → błąd; migracja 2×; wycofanie usuwa zadanie i funkcje, przywraca mfa_ok z 14.74. |
| LOGIN-1476-EDGE | FIXED-UNVERIFIED | `notify-new-login` (verify_jwt false, tylko z jednorazowym kodem bazy): PUSH tylko do administratorów, `push_claim_delivery_v1268` (jedno na logowanie i subskrypcję), payload zgodny z push-safety. `smoke-login-notice-block-v1476` (treść, opis urządzenia, walidacja zadania). |
| LOGIN-1476-UI | FIXED-UNVERIFIED | Karta w Diagnostyce (komputer i telefon, tylko administrator), potwierdzenie przed blokadą, bez przycisku dla własnego konta, sukces dopiero po potwierdzeniu przez bazę. Komunikat logowania zablokowanego konta. E2E `user-access-v1476` (atrapa RPC). |
| LOGIN-1476-LIMIT | ACCEPTED | Zablokowany pracownik z ważnym tokenem (do 1 h) może jeszcze wywołać funkcje PUSH pracownika (komentarz, tankowanie) — bez dostępu do danych; kończy się z wygaśnięciem tokenu. Powiadomienie wymaga aktywnej subskrypcji PUSH administratora. |

## MFA-1475 — etap 3: funkcje Edge wymagają aal2 (zgoda właściciela 21.11.2026, „Ok działamy”)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| MFA-1475-EDGE | FIXED-UNVERIFIED | fakturownia-client, send-service-sms, generate-service-sms-queue (tylko wywołanie z aplikacji, nie pg_cron), purge-service-visit, send-service-visit-protocol-email: po `getUser()` `rpc("current_user_mfa_ok")` klientem użytkownika (JWT), przy błędzie lub ≠ true → 403 przed odczytem profilu kluczem serwisowym. Kod bazowy = wdrożone wersje (porównanie z produkcją 21.11.2026: purge v1 i protocol-email v1 identyczne, fakturownia v27 różni się tylko zapisem `\u0300-\u036f` w regex — semantycznie to samo, SMS v40 i kolejka v32 zgodne z repo). `smoke-mfa-edge-v1475` (statyczny), `smoke-sms-queue-daily-v1417` (wykonywalny handler: 403 bez kodu, 200 z kodem, zadanie dzienne bez zmian), testy Fakturowni z atrapą rpc. |
| MFA-1475-SCOPE | ACCEPTED | `send-assignment-push`, `send-fuel-entry-push` pominięte: wysyłają tylko powiadomienie, bez danych klientów; wdrożona wersja może być nowsza niż repo — bez zmiany w ciemno. |

## MFA-1474 — etap 2: baza wymaga aal2 (zgoda właściciela 21.11.2026 20:38)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| MFA-1474-DB | FIXED-UNVERIFIED | `scripts/pg-test-mfa-v1474/run.sh` (PostgreSQL 16, lokalnie: PASS): admin z kodem aal1 → is_admin=false, 0 wierszy w tabelach (także „własne” push), 0 plików, 2 funkcje z własnym sprawdzaniem roli → błąd, INSERT → RLS; aal2 → wszystko; pracownik bez kodu → bez zmian; admin z niedokończonym kodem → bez zmian; usługa bez użytkownika → OK; migracja 2× bez błędu; wycofanie → stan sprzed. `smoke-mfa-aal2-v1474` (statyczny). |
| MFA-1474-PROD | VERIFIED | Zastosowana 21.11.2026 ~21:23 (apply_migration, za zgodą). SELECT: funkcja 1, reguły 39 (38 tabel public z RLS + storage.objects), helpery i 2 funkcje z warunkiem. Symulacja w wycofywanej transakcji: pracownik aal1 — 189 montaży; administrator aal1 — 0 montaży / 0 plików / is_admin=false; administrator aal2 — 189 montaży / 1323 pliki. Logi Postgres: brak odmów RLS po zmianie. |
| MFA-1474-REHEARSAL | FIXED-UNVERIFIED | Próba odbudowy z migracji: (1) atrapa auth bez `auth.mfa_factors` — dodana; (2) dawna rozbieżność repo↔produkcja: `worker_create_or_get_contractor_for_job` w repo (v9.19) zwraca `public.contractors`, na produkcji `jsonb` — migracja usuwa funkcję tylko przy innym typie wyniku (na produkcji nic nie robi; SELECT: jsonb) i ustawia uprawnienia identyczne z produkcją (authenticated, service_role). Test PostgreSQL z wersją z repo: PASS. |
| MFA-1474-EDGE | FIXED w 14.75 | Zob. MFA-1475. |

## PUSH-SYNC-1473 — nieobsłużony błąd sprawdzania stanu PUSH (obszar chroniony: push)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| PUSH-1473-UNHANDLED | FIXED-UNVERIFIED | Wykryte przez ślad 14.71 (`01728078`, 2× unhandledrejection + 1× PUSH_STATE_CHECK_FAILED o 18:16:01, iPhone administratora). `smoke-push-sync-v1473`: równoległe wywołania → obsłużona obietnica, 0 nieobsłużonych odrzuceń w symulacji; oba hooki. Weryfikacja po wdrożeniu: brak `window.unhandledrejection` w module push (SELECT). |
| DIAG-1473-FINGERPRINT | FIXED-UNVERIFIED | Ślad zachowany po oczyszczeniu wpisu (test); `PUSH_LIFECYCLE_TIMEOUT` przed ogólnym kodem. |

## MFA-1472 — kod z telefonu przy logowaniu, etap 1 (obszar chroniony: logowanie)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| MFA-1472-GATE | FIXED-UNVERIFIED | `smoke-mfa-v1472`: aal1→aal2 wymaga kodu; brak kodu / błąd odczytu / brak API → bez kroku (offline nie blokuje); hook przed wczesnymi powrotami, ekran kodu po logowaniu i przed danymi w obu aplikacjach. E2E `mfa-admin-v1472`: włączenie, zły kod, przeładowanie bez ponownego kodu, nowe logowanie z kodem, wyłączenie; iPhone: krok kodu (`one-time-code`, klawiatura numeryczna); pracownik bez zmian. |
| MFA-1472-IPHONE | VERIFIED-OWNER | 21.11.2026 19:19: kod włączony na iPhonie (Hasła) i zweryfikowany (`auth.mfa_factors` verified, sesja aal2 — SELECT). 20:19–20:20: wylogowanie i logowanie z kodem (wklejony z Haseł) — nowa sesja aal1 → aal2 (SELECT). |

## DIAG-NOISE-1471 — niesklasyfikowane zdarzenia w Diagnostyce

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| DIAG-1471-CODES | FIXED-UNVERIFIED | `smoke-diagnostic-noise-v1471`: 38 stałych komunikatów PUSH / logowania / kontrahentów z kodu → własne kody; przyczyna sieciowa ma pierwszeństwo; istniejące `smoke-diagnostic-error-codes-v1272`, `smoke-diagnostics-stage-codes-v1383`, prywatność `v1273` bez zmian. |
| DIAG-1471-FINGERPRINT | FIXED-UNVERIFIED | Ślad = FNV-1a pierwszego tekstu zdarzenia (bez liczb, identyfikatorów, adresów); test: brak danych i treści w komunikacie, ≤ 500 znaków. Weryfikacja po wdrożeniu: zapytanie `SELECT` o kody z ostatnich dni. |

## CI-STABILITY-1470 — awarie przeglądarki testowej

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CI-1470-SW-CRASH | FIXED-UNVERIFIED | Przyczyna: Chromium headless shell 1223 — SIGSEGV w procesie przeglądarki przy zamykaniu kontekstu z instalującym się service workerem (16 awarii w 25 uruchomieniach PR 14.53–14.69, zawsze ten sam podpis). Eksperyment `diag/chromium-crash`: 13/320 z SW, 0/320 bez SW. Poprawka: `serviceWorkers: 'block'` domyślnie, jawne `allow` w testach SW; `smoke-playwright-sw-block-v1470`. Weryfikacja: kolejne uruchomienia PR bez awarii. |
| CI-1470-MOCK-RACE | FIXED-UNVERIFIED | Ujawnione przez blokadę SW (14.21 zgłoszenia: `mutate is not a function` 2/2): obie atrapy Supabase nadpisywały globalne API. `registerMockSupabaseApi` łączy je (mutate do obu baz); sprawdzone w Node na atrapach; E2E w CI. |

## CSS-HOUSEKEEPING-1469 — domknięcie porządków w stylach

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CSS-1469-DEAD-FILES | FIXED-UNVERIFIED | `smoke-css-housekeeping-v1469`: `src/mobile791/main.jsx` i `v1056` usunięte (nieimportowane; jedyny punkt wejścia `src/main.jsx`), każdy arkusz importowany, kolory hex tylko w palecie. Build i E2E w CI. |
| CSS-1469-V1103 | ACCEPTED | `v1103` (1 kolor, tylko przez `@import` w `v1092`) bez zmian — E2E palety nie może go podmienić osobno (wykryte w CI: „każdy przekonwertowany plik ma ekran do sprawdzenia”); wyjątek `IMPORT_ONLY` w `smoke-css-housekeeping`. |

## CSS-ALPHA-1468 — łączenie kolorów półprzezroczystych

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CSS-1468-MERGE | FIXED-UNVERIFIED | `smoke-css-alpha-v1467`: 40 miejsc z kolorem innym niż w 14.67, każde w granicy `ALPHA_LIMITS` od pierwotnego (kolor wynikowy na białym i ciemnym tle); przezroczysty ≠ widoczny; stany przycisków zachowują różne kolory; poza kolorami pliki = oryginał. |
| CSS-1468-OWNER | VERIFIED-OWNER | Właściciel 21.11.2026 14:14 — bez uwag, zlecił domknięcie. |

## CSS-ALPHA-1467 — wspólne kolory półprzezroczyste bez zmiany wyglądu

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CSS-1467-ALPHA | FIXED-UNVERIFIED | `smoke-css-alpha-v1467` (zmienne tylko w wartościach, nie w box-shadow; pozycja po pozycji = pierwotny; brak rgba wprost; kontrole negatywne) + `smoke-css-tokens` (po odtworzeniu pliki = oryginał) + E2E równoważności + WebKit (`CSS.supports('color')`, kolory wczytane). |

## CSS-MERGE-1466 — łączenie odcieni, progi 4 i 5

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CSS-1466-MERGE | FIXED-UNVERIFIED | `smoke-css-tokens-v1451`: 1814 miejsc z odcieniem innym niż w 14.60, każde < 5 ΔE2000 od pierwotnego (limit > 5 blokowany); wyjątki właściciela (`OWNER_KEEP`: ramki kart, aktywna zakładka) niezmienione w każdym miejscu; poza kolorami pliki = oryginał. |
| CSS-1466-OWNER | VERIFIED-OWNER | Właściciel 21.11.2026 13:13: „wygląda wszystko w porządku”. |

## CSS-SHADOWS-1465 — łączenie podobnych cieni

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CSS-1465-MERGE | FIXED-UNVERIFIED | `smoke-css-shadows-v1464`: 91 miejsc z cieniem innym niż w 14.64, każde w granicy (`SHADOW_LIMITS`) od pierwotnego; stany przycisków zachowują różne cienie (kontrola negatywna); poza cieniami pliki = oryginał. |
| CSS-1465-OWNER | VERIFIED-OWNER | Właściciel 21.11.2026 12:24 — bez uwag, zlecił kolejny etap kolorów. |

## CSS-SHADOWS-1464 — wspólne cienie bez zmiany wyglądu

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CSS-1464-SHADOWS | FIXED-UNVERIFIED | `smoke-css-shadows-v1464` (cień tylko jako cała wartość box-shadow, pozycja po pozycji = pierwotny, brak cieni wprost, kontrole negatywne) + `smoke-css-tokens` (po odtworzeniu cieni i kolorów pliki = oryginał) + E2E równoważności (styl obliczony = oryginał z cieniami wprost) + WebKit (`CSS.supports('box-shadow')`, cienie wczytane). |

## CSS-MERGE-1463 — łączenie odcieni, etap 3

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CSS-1463-MERGE | FIXED-UNVERIFIED | `smoke-css-tokens-v1451`: 1551 miejsc z odcieniem innym niż w 14.60, każde < 3 ΔE2000 od pierwotnego (limit > 3 blokowany); poza kolorami pliki = oryginał. |
| CSS-1463-OWNER | VERIFIED-OWNER | Właściciel 21.11.2026 11:36 — bez uwag, zlecił dalszą analizę. |

## CSS-MERGE-1462 — łączenie odcieni, próg 2

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CSS-1462-MERGE | FIXED-UNVERIFIED | `smoke-css-tokens-v1451`: 1322 miejsca z odcieniem innym niż w 14.60, każde < 2 ΔE2000 od pierwotnego (limit > 2 blokowany); poza kolorami pliki = oryginał. |
| CSS-1462-OWNER | VERIFIED-OWNER | Właściciel 21.11.2026 11:15: „wygląda wszystko ok”. |

## CSS-MERGE-1461 — łączenie odcieni, próg 1

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CSS-1461-MERGE | FIXED-UNVERIFIED | `smoke-css-tokens-v1451`: 28 plików = oryginał poza kolorami (SHA po podstawieniu pierwotnych kolorów z `css-palette-baseline.json`); 751 zmienionych miejsc, każde zapisane w `css-color-merges.json` z ΔE2000 < 1 od pierwotnego; kontrola negatywna (podmieniony kolor → NIE). Kolory dosłownie sprawdzane w testach zablokowane. |
| CSS-1461-OWNER | PENDING-OWNER | Właściciel ogląda miejsca z listy w raporcie (różnice niewidoczne gołym okiem). |

## CSS-TOKENS-1460 — paleta kolorów, główny arkusz komputera

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CSS-1460-DESKTOP-MAIN | FIXED-UNVERIFIED | `smoke-css-tokens-v1451` (28 plików, w tym `src/styles.css` 1546 kolorów) + E2E `css-tokens-equivalence-v1451` (arkusz porównywany we wszystkich widokach komputera) + `css-tokens-webkit-v1458` (`CSS.supports` dla każdej deklaracji ze zmienną). |
| CSS-1460-DESKTOP-OWNER | PENDING-OWNER | Właściciel przegląda główne ekrany na komputerze (lista montaży, szczegóły, kalendarz, kontrahenci, ustawienia). |

## BADGE-1459 — kolory plakietek z inicjałami

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| BADGE-1459-ADMIN | FIXED-UNVERIFIED | `smoke-badge-colors-v1459`: Piotr Wasik → badgeBlue w obu kopiach `jobHelpers.jsx`; Kacper/Krystian/Michał/Paweł bez zmian; brak powtórzeń w zespole. Kod komputera i telefonu identyczny. |
| BADGE-1459-IPHONE | PENDING-OWNER | Na liście montaży i w szczegółach PW niebieski, KW zielony. |

## CSS-TOKENS-1458 — paleta kolorów, główny arkusz telefonu

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CSS-1458-MOBILE-MAIN | FIXED-UNVERIFIED | `smoke-css-tokens-v1451` (27 plików, w tym `mobile791/styles.css` 1104 kolory) + E2E `css-tokens-equivalence-v1451` (arkusz porównywany we wszystkich widokach telefonu) + `css-tokens-webkit-v1458` (WebKit i Chromium: `CSS.supports` dla każdej deklaracji ze zmienną, paleta wczytana w buildzie). |
| CSS-1458-IPHONE | VERIFIED-OWNER | Właściciel 21.11.2026 na iPhonie: dodaj montaż, urządzenia, montaże (niezrealizowane i zrealizowane) wyglądają dobrze. |

## CSS-TOKENS-1457 — paleta kolorów, mniejsze pliki stylów

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CSS-1457-SMALL | FIXED-UNVERIFIED | `smoke-css-tokens-v1451` (26 plików) + E2E `css-tokens-equivalence-v1451`: lista/szczegóły/edycja montażu i nowy klient (telefon), Diagnostyka, tabela montaży (komputer); porównanie całej aplikacji, 3 szerokości. |

## CSS-TOKENS-1456 — paleta kolorów, QR, protokoły szczelności, zgłoszenia

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CSS-1456-MODULES | FIXED-UNVERIFIED | `smoke-css-tokens-v1451` (14 plików) + E2E `css-tokens-equivalence-v1451`: strona klienta QR, skaner QR, wzór podpisu (telefon), Protokoły szczelności i Zgłoszenia (komputer), 3 szerokości — styl obliczony identyczny po podmianie na oryginał. |

## CSS-TOKENS-1455 — paleta kolorów, kreator urządzeń i tabliczki

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CSS-1455-WIZARD | FIXED-UNVERIFIED | `smoke-css-tokens-v1451` (9 plików) + E2E `css-tokens-equivalence-v1451`: kreator na telefonie (lista, urządzenie, zdjęcie JW, kadrowanie) i na komputerze (okno, urządzenie), 3 szerokości — styl obliczony identyczny po podmianie na oryginał. Testy kolorów (`v984`, `serial-scanner`, `ai-gate-v1124`, `v979`) — te same asercje po podstawieniu palety. |

## CSS-TOKENS-1454 — paleta kolorów, szczegóły montażu

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CSS-1454-DETAILS | FIXED-UNVERIFIED | `smoke-css-tokens-v1451` (7 plików) + E2E `css-tokens-equivalence-v1451`: szczegóły montażu w trakcie i zakończonego, telefon i komputer (z paskiem faktury), 3 szerokości — styl obliczony identyczny po podmianie na oryginał. |

## CSS-TOKENS-1453 — paleta kolorów, Kontrahenci (telefon)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CSS-1453-CONTRACTORS | FIXED-UNVERIFIED | `smoke-css-tokens-v1451` (4 pliki) + E2E `css-tokens-equivalence-v1451`: Kontrahenci na telefonie (lista, rozwinięta karta, nowy kontrahent), 3 szerokości — styl obliczony identyczny po podmianie na oryginał. |

## CSS-TOKENS-1452 — paleta kolorów, moduł Paliwo

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CSS-1452-FUEL | FIXED-UNVERIFIED | `smoke-css-tokens-v1451` (3 pliki, podstawienie = oryginał) + E2E `css-tokens-equivalence-v1451`: Paliwo na telefonie (pracownik, administrator) i komputerze (zestawienie, historia, oszczędności), 3 szerokości — styl obliczony identyczny po podmianie na oryginał. |
| CSS-1452-IPHONE | PENDING-OWNER | Paliwo na iPhonie i komputerze wygląda jak przed 14.52. |

## CSS-TOKENS-1451 — paleta kolorów bez zmiany wyglądu (decyzja właściciela 20.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CSS-1451-STATIC | FIXED-UNVERIFIED | `smoke-css-tokens-v1451`: zmienne tylko w wartościach deklaracji; podstawienie palety = oryginał (SHA-256 z rejestru); paleta tylko w `tokens.css`, import statyczny w `src/main.jsx`; konwerter nie rusza `#id`, `@media`, komentarzy, napisów, `url()`. Kontrola: podmiana zmiennej lub zmienna w selektorze → test nie przechodzi. |
| CSS-1451-BROWSER | FIXED-UNVERIFIED | E2E `css-tokens-equivalence-v1451` (@mobile): moduł Serwis, 4 widoki × 3 szerokości — styl obliczony identyczny po podmianie na oryginał; `CSS.supports` dla deklaracji ze zmiennymi; kontrola negatywna wykrywa zmieniony kolor. |
| CSS-1451-IPHONE | PENDING-OWNER | Moduł Serwis na iPhonie wygląda jak przed 14.51. |

## HOUSEKEEPING-1450 — porządek w repozytorium i atrapa bazy (audyt 20.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| REPO-1450-SQL | FIXED-UNVERIFIED | `smoke-repo-housekeeping-v1450`: RED na 14.49 (57 SQL w katalogu głównym, 41 duplikatów archiwum). Katalog główny bez SQL/CSV/RELEASE-RESULT-*, manifest odbudowy bez brakujących plików; testy czytające SQL uruchamiane w CI na nowych ścieżkach. |
| BUNDLE-1450-MOCK | FIXED-UNVERIFIED | `smoke-no-mock-in-production-v1450`: build produkcyjny Vite bez kont testowych i `mock://supabase`; build `VITE_SUPABASE_MODE=mock` nadal z atrapą (E2E). |

## SEC-AUDIT-1449 — CSP, Permissions-Policy i rola administratora (audyt 20.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| SEC-1449-CSP | FIXED-UNVERIFIED | `smoke-csp-report-only-v1449`: RED na 14.48 (brak CSP dla skryptów/połączeń). Report-Only z listą źródeł wyprowadzoną z kodu (Supabase, Open-Meteo, jsDelivr z push-sw), hash skryptu startowego liczony z `index.html`, zgłoszenia w diagnostyce bez URL (deduplikacja, limit 40). |
| SEC-1449-PERMISSIONS | FIXED-UNVERIFIED | Ten sam test + `smoke-security-headers-v1416`: aparat i mikrofon `(self)`, pozostałe funkcje wyłączone. |
| SEC-1449-ROLE | FIXED-UNVERIFIED | `smoke-admin-role-unify-v1449` (PGlite; lokalnie także PostgreSQL 16): RED na 14.48 — alias `admin` administratorem dla `current_user_is_admin()`, ale nie dla `admin_delete_comment`; GREEN — CHECK ról, usuwanie komentarzy zgodne z helperem, migracja idempotentna i zatrzymuje się przy nieznanej roli. |
| SEC-1449-ROLE-PROD | PENDING-OWNER | Właściciel uruchamia migrację `20261120180000_profiles_role_values_admin_check_v1449.sql` w SQL Editor; kontrola SELECT: constraint `profiles_role_allowed_values_v1449` istnieje. |
| SEC-1449-CSP-PROD | PENDING-OWNER | Po tygodniu: Diagnostyka bez `CSP_REPORT_ONLY_VIOLATION` (albo lista uzupełniona) → przełączenie na wymuszaną CSP w osobnym wydaniu. |

## SMS-AUDIT-1448 — przegląd przycisków modułu SMS (19.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| SMS-AUDIT-1448-PREVIEW | FIXED-UNVERIFIED | Smoke wykonuje keepSelectedSmsClient: podgląd z „Wysłane”/„Niewysłane” zostaje, kolejka odświeżona, wysłana pozycja zamyka. |
| SMS-AUDIT-1448-UI | FIXED-UNVERIFIED | Smoke: bez martwego „Więcej filtrów”, eksport „Excel (CSV)”, „Wysyłanie…” w „Niewysłane”, komunikat o pominiętych, telefon — komunikat montażu i etykieta. |
| SMS-AUDIT-1448-PROD | PENDING-OWNER | Podgląd z „Wysłane” otwarty dłużej niż 5 min nie znika. |

## SMS-LINKS-1447 — przejścia z podglądów modułu SMS (19.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| SMS-LINKS-1447-SENT | FIXED-UNVERIFIED | E2E: SMS montażu w „Wysłane w tym miesiącu” → podgląd → „Przejdź do kontrahenta” (atrapa nie ma katalogu urządzeń v2). Smoke wykonuje łączenie wpisu z urządzeniem. |
| SMS-LINKS-1447-MOBILE | FIXED-UNVERIFIED | Smoke: widok mobilny „Wysłane” ma akcje wyboru klienta i urządzenia. |
| SMS-LINKS-1447-PROD | PENDING-OWNER | Minimarket Testowy: „Przejdź do kontrahenta” aktywne; „Przejdź do montażu” nieaktywne (import bez montażu). |

## INVOICE-PDF-MOBILE-1446 — PDF faktury na telefonie (18.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| INV-MOB-1446-ADMIN | FIXED-UNVERIFIED | E2E iPhone 14 (Chromium + WebKit): administrator otwiera PDF; pracownik i montaż bez potwierdzonej faktury — brak przycisku. |
| INV-MOB-1446-HOOKS | FIXED-UNVERIFIED | Smoke: hooki faktury przed wczesnym return; lista montaży pracownika bez pól faktury. |
| INV-MOB-1446-IPHONE | PENDING-IPHONE | Otwarcie prawdziwej faktury z karty montażu na fizycznym iPhonie (PWA). |

## INVOICE-PDF-1445 — PDF faktury z Fakturowni (18.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| INV-PDF-1445-AUTH | FIXED-UNVERIFIED | Smoke uruchamia handler: pracownik 403, niepotwierdzona faktura 409, ID inne niż liczba 409 — bez zapytania do Fakturowni. |
| INV-PDF-1445-FILE | FIXED-UNVERIFIED | Odpowiedź bez nagłówka %PDF- odrzucona; 404 z czytelnym komunikatem; tylko GET. |
| INV-PDF-1445-UI | FIXED-UNVERIFIED | E2E: karta tylko przy potwierdzonej fakturze, podgląd i pobranie pliku. |
| INV-PDF-1445-PROD | PENDING-OWNER | Podgląd prawdziwej faktury (np. 22/11/2026) na komputerze. |

## SIGNATURE-DIR-1444 — obrót podpisu z obróconego telefonu (18.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| SIG-DIR-1444-DETECT | FIXED-UNVERIFIED | Smoke: 4 ułożenia telefonu, podpis z zawijasem, zawijas cofający się nie daje 180°, niepewne przypadki = „auto”. |
| SIG-DIR-1444-UI | FIXED-UNVERIFIED | E2E iPhone 14: podpis pisany z góry na dół → wybór „270” i podgląd. |
| SIG-DIR-1444-IPHONE | PENDING-IPHONE | Podpis na fizycznym iPhonie obróconym w prawo, w lewo i do góry nogami; podgląd przed zapisem PDF. |

## LEAK-TEMP-POSTAL-1442 — temperatura protokołu szczelności przy kodzie pocztowym (09.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| POSTAL-1442-SQL | FIXED-UNVERIFIED | Test SQL (PostgreSQL 16): „42-400 Zawiercie” → zapytanie o „Zawiercie”, temperatura wpisana; wpis z błędem „nie znaleziono” wraca do kolejki; istniejąca temperatura bez zmian. |
| POSTAL-1442-APP | FIXED-UNVERIFIED | Smoke: `normalizeCity` usuwa kod pocztowy (różne zapisy), nazwa bez kodu bez zmian. |
| POSTAL-1442-PROD | PENDING-OWNER | Po migracji właściciela SELECT: protokoły Szymocha (Zawiercie) i Ciszewski (Pradła) z temperaturą. |

## SMS-BADGE-1441 — licznik SMS w lewym panelu (09.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| BADGE-1441-RPC | FIXED-UNVERIFIED | Produkcja: `authenticated` bez SELECT na `sms_log` (SELECT has_table_privilege). Smoke odrzuca bezpośredni odczyt tabeli; E2E: cyfra przy „SMS”. |
| BADGE-1441-PROD | PENDING-OWNER | Po odświeżeniu komputera cyfra 1 przy „SMS” (klientka z kolejki SMS), o ile SMS jeszcze niewysłany. |

## JOB-EDIT-GUS-1440 — „Szukaj w GUS” przy edycji montażu (09.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| EDIT-GUS-1440-DATA | FIXED-UNVERIFIED | Powiązany montaż bez zmian, wypełniony i częściowy adres nietknięte, spóźniona odpowiedź dla innego NIP-u ignorowana (smoke uruchamia moduł desktop i mobile). |
| EDIT-GUS-1440-UI | FIXED-UNVERIFIED | E2E desktop: przycisk w edycji, komunikat z GUS, ulica bez zmian. |
| EDIT-GUS-1440-IPHONE | PENDING-IPHONE | Układ przycisku w edycji montażu na fizycznym iPhonie. |

## INSTALLER-SIGN-BACKFILL-1439 — podpis instalatora w starszych protokołach montażu (08.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| BACKFILL-1439-PDF | FIXED-UNVERIFIED | Aktualizacja przyrostowa: oryginalne bajty bez zmian, qpdf bez błędów, render — zmiana tylko w polu instalatora (lokalnie); E2E na PDF z generatora aplikacji (+1 obraz, te same strony). |
| BACKFILL-1439-DATA | FIXED-UNVERIFIED | Nowa wersja pliku (upsert false), oryginał w Storage i historii, update tylko storage_path/rozmiar/historia z warunkiem na stary storage_path, bez kasowania (smoke + E2E). Zgoda właściciela na zmianę zapisanych protokołów: rozmowa 08.11.2026. |
| BACKFILL-1439-PROD | PENDING-OWNER | Uruchomienie przez właściciela w zakładce „Protokoły”; po nim SELECT: 41 protokołów z wpisem historii `installer_signature_added`. |

## PROTOCOL-INSTALLER-SIGN-1438 — podpis instalatora w protokole montażu (08.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| SIGN-1438-PDF | FIXED-UNVERIFIED | Podpis instalatora w PDF, uszkodzony wzór → bez podpisu i bez błędu (E2E). |
| SIGN-1438-SAFE | FIXED-UNVERIFIED | Wybór wzoru: własny/cudzy/brak/błąd/limit 6 s → nigdy nie blokuje zapisu protokołu (smoke). Obszar chroniony: protokoły. |
| SIGN-1438-IPHONE | PENDING-IPHONE | Pierwszy prawdziwy protokół po wdrożeniu — sprawdzić podpis instalatora w PDF. |

## PROTOCOLS-EXPORT-1437 — zakładka „Protokoły”, pobieranie zbiorcze (08.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| EXPORT-1437-ZIP | FIXED-UNVERIFIED | ZIP bez bibliotek, zgodny z zipfile (CRC, nazwy UTF-8), duplikaty nazw, zakres dat w czasie polskim, pominięte pliki, przerwanie (smoke). |
| EXPORT-1437-UI | FIXED-UNVERIFIED | Menu nad Diagnostyką, walidacja zakresu, pobrany ZIP z folderami (E2E). |
| LEAK-1437-SERIAL | FIXED-UNVERIFIED | PDF z listy z numerami seryjnymi (doczytanie montażu po otwarciu karty). |

## LEAK-TEMP-CRON-1435 — temperatura protokołu z serwera (07.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| TEMP-1435-DB | FIXED-UNVERIFIED | Kolejka, geokodowanie z pamięcią, archiwum/dane bieżące, zapis tylko gdy brak, ponowienia, „failed” z przyczyną, brak dostępu z aplikacji (SQL PostgreSQL 16, atrapa pg_net). |
| TEMP-1435-PROD | PENDING-OWNER | Migracja `20261107150000` (właściciel); po uruchomieniu — SELECT kolejki i `net._http_response` po pierwszym przebiegu na prawdziwym montażu. |

## LEAK-AUTO-1434 — protokół szczelności przy zakończeniu montażu (07.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| AUTO-1434-DB | FIXED-UNVERIFIED | Wpis przy zakończeniu (update i insert), data zakończenia w czasie polskim, podpis ze wzoru, istniejący wpis bez zmian, bez instalatora bez wpisu, **awaria nie blokuje zakończenia montażu**, temperatura tylko gdy brak (SQL PostgreSQL 16; testy 14.28–14.33 po migracji). |
| AUTO-1434-TEMP | FIXED-UNVERIFIED | Temperatura w tle: zakładka i PDF, zapis bez nadpisywania (E2E, atrapa Open-Meteo). |
| AUTO-1434-PROD | PENDING-OWNER | Migracja `20261107140000` (właściciel); pierwszy prawdziwy montaż zakończony po wdrożeniu — sprawdzić wpis zapytaniem SELECT. |

## SIGNATURE-PATTERN-1433 — wzór podpisu i automatyczny podpis protokołów (07.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| SIG-1433-DB | FIXED-UNVERIFIED | Autopodpis tylko protokołów instalatora, data = data badania, nowy wzór nie zmienia podpisanych, zmiana danych/instalatora podpisuje ponownie, funkcja wewnętrzna niedostępna dla użytkowników (SQL PostgreSQL 16 + symulacja uzupełnienia jak w produkcji). |
| SIG-1433-UI | FIXED-UNVERIFIED | Diagnostyka → Wzór podpisu: walidacja, nakładka na wierzchu (hit-test), podgląd, zapis — E2E dev i build. Lista montaży bez banera. |
| SIG-1433-IPHONE | PENDING-IPHONE | Złożenie wzoru palcem na fizycznym iPhonie i wygląd podpisu w PDF. |

## LEAK-INSTALLER-1432 — instalator dla starszych montaży w próbach szczelności (07.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| LEAK-1432-DB | FIXED-UNVERIFIED | Wybór wymagany, tylko pracownik/administrator, montaż bez zmian, podpis tylko przypisanego, zmiana instalatora usuwa podpis, funkcja 14.28 nie zmienia instalatora (SQL na PostgreSQL 16; test 14.29 przechodzi po migracji 14.32). |
| LEAK-1432-UI | FIXED-UNVERIFIED | Pole „Instalator” tylko przy montażach bez instalatora z aplikacji; zgodność przed migracją (smoke); E2E komputer + telefon. |
| LEAK-1432-PROD | PENDING-OWNER | Migracja `20261107100000` uruchamiana przez właściciela; po niej lista 165 zakończonych montaży. |

## LEAK-PDF-1431 — protokół szczelności: drugi podpis, numery seryjne, przycisk przy urządzeniach (07.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| LEAK-1431-PDF | FIXED-UNVERIFIED | Podpis i data w obu polach, osoba odpowiedzialna = przeprowadzająca, wiersz „Numery seryjne” — E2E `leak-test-protocol-desktop-v1431` (dane protokołu i liczba wstawień podpisu w PDF), smoke 14.28. |
| LEAK-1431-UI | FIXED-UNVERIFIED | Komputer: przycisk w sekcji „Urządzenia”, górny pasek bez przycisku (E2E z hit-testem). |

## LEAK-SIGN-CSS-1430 — okno podpisu protokołów szczelności bez stylów na telefonie (07.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| LEAK-1430-CSS | FIXED-UNVERIFIED | Zgłoszenie właściciela (konto Michała, produkcja 14.29): okno bez stylów, brak pola podpisu. Mechanizm potwierdzony w produkcyjnym `index-*.js`: gałąź telefonu dostaje listę zależności App komputera, `App-*.css` telefonu nie jest wczytywany. Test `smoke-mobile-static-css-v1430` (odtwarza mechanizm, nie przechodził przed poprawką) + E2E nakładki z hit-testem na zbudowanej aplikacji. |
| LEAK-1430-IPHONE | PENDING-IPHONE | Otwarcie okna i podpis palcem na fizycznym iPhonie po wdrożeniu. |

## LEAK-SIGN-1429 — podpisy instalatorów na protokołach szczelności (06.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| LEAK-1429-DB | FIXED-UNVERIFIED | Tylko sam instalator, tylko swoje zatwierdzone protokoły, zapisany wzór, administrator nie podpisuje za instalatora, zmiana danych usuwa podpis (test SQL na PostgreSQL 16). |
| LEAK-1429-UI | FIXED-UNVERIFIED | Baner i podpis palcem na iPhonie (E2E), PDF z podpisem (E2E). |
| LEAK-1429-IPHONE | PENDING-IPHONE | Podpis palcem na fizycznym iPhonie i wygląd podpisu na PDF. |

## LEAK-1428 — protokoły z próby szczelności (06.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| LEAK-1428-DB | FIXED-UNVERIFIED | Tylko administrator (lista, odczyt, zapis), tylko zakończony montaż, poprawka bez duplikatu, kaskada przy usunięciu montażu (test SQL na PostgreSQL 16). |
| LEAK-1428-PANEL | FIXED-UNVERIFIED | Zakładka: walidacja temperatury, zapis, filtry, licznik, PDF (E2E komputer). |
| LEAK-1428-PDF | FIXED-UNVERIFIED | PDF z karty montażu (iPhone, administrator), pracownik bez przycisku (E2E; plik w artefakcie WebKit). |
| LEAK-1428-IPHONE | PENDING-IPHONE | Otwarcie PDF protokołu szczelności na iPhonie po wdrożeniu i migracji. |

## QR-BATCH2-FILL-1427 — 18 kodów uzupełnienia partii 2 (06.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| QB2-1427-CODES | FIXED-UNVERIFIED | Smoke: 18 kodów = lista, brak powtórzeń z 324 kodami, alfabet, tylko INSERT z `on conflict do nothing`. Wydruk 180/180 odczytanych (PDF i Word). |
| QB2-1427-DB | EXTERNAL | Właściciel wykonuje SQL; kontrola SELECT: partia 2 = 180 kodów. |

## QR-WIZARD-1426 — naklejka wymagana w kreatorze urządzeń (06.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| QR-1426-WIZARD | FIXED-UNVERIFIED | Zdjęcie właściciela 08:31: „Naklejka QR opcjonalnie”, wyjście dalej bez skanu. Teraz komplet tabliczek bez naklejki — „Dalej do podsumowania” zatrzymuje (E2E mobile-serial-scanner), skan odblokowuje. |
| QR-1426-IPHONE | PENDING-IPHONE | Kreator na iPhonie: tabliczki bez naklejki → zatrzymanie, skan aparatem → dalej. |

## QR-IPHONE-1425 — naklejka wymagana na iPhonie także od administratora (06.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| QR-1425-ADMIN-IPHONE | FIXED-UNVERIFIED | 06.11 07:59 montaż „Piotr wasik” zakończony z konta administratora na iPhonie bez naklejki (zgodnie z 14.24). Teraz: „Krok 2/3” i „Zakończ” zablokowane u administratora na iPhonie (E2E), edycja statusu i nowy montaż sprawdzane (smoke). |
| QR-1425-DESKTOP | FIXED-UNVERIFIED | Komputer: administrator kończy montaż bez naklejki (baza zwalnia administratora — test SQL 14.24); przegląd po potwierdzeniu (smoke). |
| QR-1425-IPHONE | PENDING-IPHONE | Konto administratora na iPhonie: montaż bez naklejki nie daje się zakończyć. |

## QR-REQUIRED-1424 — naklejka QR do zakończenia, NIP w formularzu (06.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| QR-1424-JOB-DB | FIXED-UNVERIFIED | Wyzwalacz: pracownik zablokowany bez naklejki (także urządzenie niezapisane w devices), z kompletem kończy; administrator kończy bez naklejki; tabliczki nadal pilnowane (test SQL na PostgreSQL 16). |
| QR-1424-JOB-UI | FIXED-UNVERIFIED | Pracownik: „Krok 2/3”, „Protokół” i „Zakończ” zablokowane do przypisania naklejki; administrator: tylko informacja (E2E). |
| QR-1424-SERVICE | FIXED-UNVERIFIED | Przegląd: pracownik bez naklejek nie podpisze ani nie zakończy; administrator po potwierdzeniu (smoke). |
| NIP-1424-GUS | FIXED-UNVERIFIED | „Szukaj w GUS” przy NIP w formularzu montażu (telefon i komputer), ponowienie po otwarciu formularza (smoke). |
| QR-1424-IPHONE | PENDING-IPHONE | Pełny montaż pracownika z naklejką na fizycznym iPhonie po wdrożeniu i migracji. |

## QR-SERVICE-1423 — naklejka QR podczas przeglądu (06.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| QR-1423-ASSIGN | FIXED-UNVERIFIED | Pracownik (także nieprzydzielony) przypisuje wolną naklejkę do urządzenia z wizyty: test SQL na PostgreSQL 16 (dwóch pracowników, urządzenia ze starej bazy). |
| QR-1423-NO-REPLACE | FIXED-UNVERIFIED | Zajęta naklejka / urządzenie z naklejką: odmowa dla każdego, także administratora w tej funkcji; zwalnianie nadal tylko administrator (test SQL). |
| QR-1423-SCOPE | FIXED-UNVERIFIED | Urządzenie spoza wizyty, wizyta odwołana, w Koszu, nieistniejąca: odmowa bez zmian (test SQL). |
| QR-1423-READ-ERROR | FIXED-UNVERIFIED | Błąd odczytu naklejek pokazuje „nie udało się sprawdzić” i „Sprawdź ponownie”, nigdy „brak” (smoke). |
| QR-1423-IPHONE | PENDING-IPHONE | Skan naklejki aparatem na ekranie przeglądu — sprawdzenie na iPhonie po wdrożeniu i migracji. |

## SERVICE-DESKTOP-1422 — data/godzina przeglądu na komputerze (04.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| SV-1422-PICKER | FIXED-UNVERIFIED | Zdjęcie właściciela 08:27: pole daty nie reaguje (Chrome, Windows). `showPicker` przy `pointer: fine`; E2E sprawdza wywołanie dla daty i godziny. Dotyk bez zmian (testy WebKit 13.92). |
| SV-1422-PHONE | FIXED-UNVERIFIED | Telefon klienta przy nazwie (E2E). |
| REQ-1421-PLAN-LIVE | VERIFIED | 04.11 08:27: „Zaplanuj przegląd” otworzył formularz z klientem, urządzeniem i uwagami ze zgłoszenia (zdjęcie właściciela). |

## QR-FEEDBACK-1421 — uwagi po pierwszym zgłoszeniu (04.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| QR-1421-WIZARD | FIXED-UNVERIFIED | iPhone 04.11 07:21: „Bez naklejki QR” po zapisie, naklejka przypisana (qr_stickers.assigned_at 06:21:35Z). Ponowne wczytanie po zdarzeniu; `smoke-communication-v1421.mjs`. Do sprawdzenia na iPhonie. |
| QR-1421-BADGE | FIXED-UNVERIFIED | Znaczek QR usunięty z nagłówka urządzenia; E2E 14.08/14.09 sprawdzają brak znaczka i linię „Naklejka QR”. |
| REQ-1421-TABS-PLAN | FIXED-UNVERIFIED | Zakładki rodzaju, „Zaplanuj przegląd” z urządzeniem i uwagami (E2E `service-requests-v1421`). Zamknięcie zgłoszenia po zapisie przeglądu — do sprawdzenia na produkcji. |
| NAV-1421-COUNTERS | FIXED-UNVERIFIED | Liczniki Zgłoszenia/SMS; SMS jak `count_pending_sms_groups_v1417` (bez ukrytych wpisów grup). |
| QR-1420-LIVE | VERIFIED | 04.11: 2 zgłoszenia z naklejki HCU2-W92K, push wysłany na 2 subskrypcje, wyświetlony na iPhonie; widoczne w zakładce na komputerze. |
| SQ-1418-FIRST-RUN | VERIFIED | 04.11 05:30Z: jedno wywołanie, processed_at 05:30:08Z, pending 0 (bez push — poprawnie). |

## QR-REQUESTS-1420 — zgłoszenia klientów z naklejki QR (03.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| QR-1420-PUBLIC | FIXED-UNVERIFIED | Strona klienta tylko z bezpiecznymi polami (dokładny zestaw kluczy w teście); bez service workera; E2E @mobile. |
| QR-1420-ABUSE | FIXED-UNVERIFIED | Nieznany kod 404, pole-pułapka, limity 3/naklejka, 5/IP na dobę, 20/h; IP tylko jako SHA-256. Prawdziwy handler w `smoke-qr-service-request-v1420.mjs`. |
| QR-1420-ADMIN | FIXED-UNVERIFIED | Tabela bez dostępu API; lista i zmiana statusu tylko administrator (`current_user_is_admin`); zakładka „Zgłoszenia” E2E. |
| QR-1420-STAFF | FIXED-UNVERIFIED | Zalogowany pracownik: dotychczasowe okno naklejki (qr-stickers-v1408 bez zmian); „Jestem pracownikiem” → logowanie → okno naklejki (E2E). |
| QR-1420-LIVE | EXTERNAL | Po wdrożeniu: funkcja Edge, SQL właściciela, prawdziwy skan naklejki iPhone'em, zgłoszenie testowe i push na telefonie administratora. |

## TESTS-1419 — przegląd nieprzechodzących testów (03.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| T-1419-NEWJOB | FIXED-UNVERIFIED | `smoke-desktop-new-job-compact` RED na 14.18 („stracił przydział instalatorów” — pole usunięte celowo w 12.02); GREEN po dopasowaniu; dołączony do grupy `desktop`. |
| T-1419-CLOSURE | FIXED-UNVERIFIED | `smoke-closure-integrity-v1275`: na `main` bez zmian RED; teraz PARTIAL lokalnie, exit 1 przy `GITHUB_ACTIONS`; na gałęzi ze zmianami PASS + 5 nowych odrzuceń E2E (nieaktualny SHA, inny run, all_passed=false, brak runs, brak pliku). |
| SQ-1418-LIVE | VERIFIED | SQL właściciela 03.11.2026 14:32: `cron.job` = tylko `wawis-sms-queue-daily-v1418` (`*/15 4-6 * * 1-5`), funkcje tylko service_role; funkcja Edge z fałszywym kodem → 403 „Zadanie nieautoryzowane lub już wykonane.”. Pierwszy przebieg: środa 04.11 6:30. |

## SMS-QUEUE-0630-1418 — godzina kolejki SMS (03.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| FV-1418-RECHECK | FIXED-UNVERIFIED | 03.11.2026: faktura 8/11/2026 wykryta dopiero przy kolejnym powrocie do zakładki (logi: 3 sprawdzenia 14:10:33–50 przed zapisem). Ponawianie co 15 s/10 min; `smoke-fakturownia-recheck-v1418.mjs` (RED na 14.17). Do sprawdzenia przy następnej fakturze na komputerze. |
| SQ-1418-WINDOW | FIXED-UNVERIFIED | Okno pon.–pt. 6:30–8:00 Europe/Warsaw; `smoke-sms-queue-daily-0630-v1418.mjs` na PGlite (zima, lato, weekend; RED na 14.17). To samo wyrażenie sprawdzone SELECT-em na produkcji (6 przypadków zgodnych). |
| SQ-1418-LIVE | EXTERNAL | Po migracjach: `cron.job` = tylko `wawis-sms-queue-daily-v1418`; pierwszy wpis w dzień roboczy o 6:30 z `processed_at`. |
| SQ-1417-EDGE-LIVE | VERIFIED | Funkcja v32 wdrożona 03.11.2026: zły kod zadania odrzucony (503 przed migracją), bez sesji 401. Vercel 14.17 READY. |

## SMS-QUEUE-DAILY-1417 — codzienna kolejka SMS (03.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| SQ-1417-AUTO | FIXED-UNVERIFIED | Audyt: kolejka tylko po otwarciu modułu SMS. Zadanie bazy + funkcja Edge z kodem potwierdzanym w bazie; `smoke-sms-queue-daily-v1417.mjs` (RED na 14.16: 401). |
| SQ-1417-PUSH | FIXED-UNVERIFIED | Push tylko gdy są SMS-y do zatwierdzenia, jeden na zadanie (`push_claim_delivery_v1268`); liczenie jak na ekranie SMS. |
| SQ-1417-LIVE | EXTERNAL | Po wdrożeniu funkcji i migracji: pierwsze zadanie rano, wpis z `processed_at`; push na telefonie administratora, gdy są SMS-y. |
| SH-1416-FRAMING | VERIFIED | Produkcja 14.16: X-Frame-Options, CSP frame-ancestors, nosniff, Referrer-Policy obecne; OCR `application/javascript`. |
| ST-1416-WAWIS-BUCKET | VERIFIED | SELECT 03.11.2026: bucket `WaWis` usunięty, pozostałe 5 bucketów niepubliczne. |
| IN-1413-PHOTO-LIMIT-LIVE | VERIFIED | 03.11.2026: 9 nowych zdjęć (image/jpeg, 0,3–1,1 MB) zapisanych, 9 wpisów `photo_inserted` w dzienniku. |

## SEC-HEADERS-1416 — nagłówki bezpieczeństwa (03.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| SH-1416-FRAMING | FIXED-UNVERIFIED | Audyt: odpowiedź produkcji tylko z HSTS. `vercel.json` headers; `smoke-security-headers-v1416.mjs` (RED na 14.15). Po wdrożeniu: odczyt nagłówków. |
| SH-1416-DEVICE-APIS | EXTERNAL | iPhone: aparat (QR, tabliczka) i dyktowanie po wdrożeniu (bez Permissions-Policy — oczekiwane bez zmian). |
| ST-1416-WAWIS-BUCKET | EXTERNAL | Pusty publiczny bucket `WaWis` — usunięcie w panelu Supabase przez właściciela. |
| FD-1415-SAME-MS | VERIFIED | CI 14.15 zielone za pierwszym razem; regresja 20/20. |

## FLAKY-DIAG-1415 — niestabilny test kolejki diagnostyki (03.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| FD-1415-SAME-MS | FIXED-UNVERIFIED | CI 03.11.2026 (run 41601903247): `unsynced error must survive noisy informational events`. Odtworzenie: zamrożony zegar → 16–18/20 nieudanych na 14.14. Poprawka w teście (id zamiast `.at(-1)`); `smoke-diagnostics-same-ms-v1415.mjs` 20/20. |
| SN-1414-SILENT-LINK | VERIFIED | CI 14.14: 3 E2E `mobile-same-name-client-v1414` wykonane i zaliczone (151 passed). |

## SAME-NAME-CLIENT-1414 — klient o tej samej nazwie (03.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| SN-1414-SILENT-LINK | FIXED-UNVERIFIED | Audyt: `worker_create_or_get_contractor_for_job` dopasowuje po samej nazwie. Pytanie przed zapisem; `smoke-worker-same-name-client-v1414.mjs` (RED na 14.13), E2E Anuluj/OK/zgodny telefon. |
| SN-1414-IPHONE | EXTERNAL | iPhone pracownika: okno pytania i komunikat po „Anuluj”. |
| IN-1413-PHOTO-LIMIT | VERIFIED | SELECT 03.11.2026 10:34: `job-photos` file_size_limit=20971520, allowed_mime_types={image/*}, 1077 plików bez zmian. |

## INFRA-1413 — region funkcji i limit zdjęć (03.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| IN-1413-REGION | FIXED-UNVERIFIED | Audyt: funkcje `/api` w `iad1`, baza w eu-central-1. `vercel.json` regions fra1; test konfiguracji (RED na 14.12: brak `regions`). Po wdrożeniu: region w Vercel. |
| IN-1413-PHOTO-LIMIT | FIXED-UNVERIFIED | Audyt: `job-photos` bez limitu rozmiaru i typu. Migracja `20261103110000` (wykonanie w próbie odtworzenia bazy w CI); produkcja: SELECT po uruchomieniu przez właściciela. |
| DP-1411-AUDIT | VERIFIED | Migracja `20261103100000` wykonana przez właściciela; SELECT 03.11.2026: brak reguły INSERT na `photo_audit_log`. |

## EDGE-AUTH-1412 — uprawnienia funkcji Edge (03.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| EA-1412-FUEL-DRY | FIXED-UNVERIFIED | Audyt: `x-wawis-dry` bez autoryzacji. Handler w vm: bez sesji/Oczekujący/Pracownik = 403 i 0 pobrań; administrator 200; snapshot cron 200. RED na 14.11. |
| EA-1412-GUS-ROLE | FIXED-UNVERIFIED | Audyt: GUS tylko `getUser()`. Handler w vm: Oczekujący = 403 i 0 zapytań do BIR; Pracownik i Administrator 200. RED na 14.11. |
| EA-1412-DEPLOY | EXTERNAL | Wdrożenie obu funkcji w Supabase po zgodzie właściciela; kontrola: dry bez sesji = 403. |

## DATA-PRIVACY-1411 — dane klientów w publicznym repozytorium (03.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| DP-1411-TESTS | FIXED-UNVERIFIED | Audyt: dane klienta z produkcji w trzech testach E2E. Fikcyjne dane tej samej długości; te same testy E2E uruchamiane w CI. |
| DP-1411-PREVIEW | FIXED-UNVERIFIED | Audyt: imię, nazwisko i adres klienta w `preview-v4.html/.pdf`. Pliki usunięte; brak odwołań w buildzie i skryptach. |
| DP-1411-AUDIT | FIXED-UNVERIFIED | Audyt: reguła INSERT `auth.uid() is not null` na `photo_audit_log` pozwala podrobić wpis. Migracja `20261103100000`; dowód po wykonaniu: SELECT z `pg_policies` (brak reguły) i nowe wpisy z triggera. |
| DP-1411-HISTORY | EXTERNAL | Dane pozostają w historii Git publicznego repozytorium — decyzja właściciela (repozytorium prywatne). |

## QR-SCANNER-LOOK-1410 — wygląd skanera naklejki (02.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| QSL-1410-OVERLAY | FIXED-UNVERIFIED | Zrzut właściciela: okno skanera przezroczyste nad kreatorem. Własna warstwa i biały arkusz; E2E `elementFromPoint` na tytule i kolor tła. |
| QSL-1410-SIZE | FIXED-UNVERIFIED | Duże napisy/przyciski z globalnych stylów. Własne klasy; E2E rozmiarów; podgląd statyczny z CSS aplikacji (Chromium). |
| QSL-1410-LIVE | EXTERNAL | iPhone: wygląd skanera z włączonym aparatem. |

## QR-STICKERS-1409 — naklejka w kreatorze, przenumerowanie urządzeń (02.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| QRS-1409-REALIGN | FIXED-UNVERIFIED | Odtworzenie w smoke: po usunięciu Urządzenia 1 naklejki wskazywały sąsiednie urządzenia. `preserveQrStickersAroundDeviceRemoval` (telefon i komputer): zwolnienie naklejki usuniętego, przeniesienie kolejnych; błąd usunięcia nie rusza naklejek; brak modułu w bazie = dawne zachowanie. |
| QRS-1409-WIZARD | FIXED-UNVERIFIED | Karta w kroku 2 (Single i Multi, jedna na zestaw), walidacja przed zapisem, przypisanie po zapisie urządzeń, przesuwanie przy usuwaniu urządzenia w kreatorze; E2E Chromium/WebKit. |
| QRS-1409-COMPACT | FIXED-UNVERIFIED | E2E: karta kreatora ≤ 90 px, linia w karcie montażu ≤ 60 px. |
| QRS-1409-LIVE | EXTERNAL | iPhone: skan naklejki w kreatorze przy dodawaniu urządzeń i wygląd karty. |

## QR-STICKERS-1408 — naklejki QR urządzeń (02.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| QRS-1408-SQL | FIXED-UNVERIFIED | Migracja wykonana na jednorazowym PostgreSQL 16 (dwukrotnie): anon/bez roli odrzuceni, pracownik tylko w edytowalnym montażu, odmowy `sticker_taken`/`device_has_sticker`/`device_not_saved`/`unknown_code`, wymiana i przepisanie tylko administrator, historia zdarzeń, unikalność urządzenia, ON DELETE SET NULL. |
| QRS-1408-CODES | FIXED-UNVERIFIED | 324 kody z wydruku (CSV partii 1 i 2) = import w migracji; normalizacja adresu, numeru z myślnikiem i małych liter. |
| QRS-1408-UI | FIXED-UNVERIFIED | E2E: pracownik przypisuje naklejkę (multi), błędne i obce kody odrzucone, skan adresu otwiera montaż, administrator — anulowana wymiana nic nie zmienia. |
| QRS-1408-NOT-REQUIRED | FIXED-UNVERIFIED | Naklejka nie wchodzi do wymagań zakończenia montażu (smoke: brak w `nameplate-requirements.js`). |
| QRS-1408-LIVE | EXTERNAL | iPhone: aparat na żywo w aplikacji, zeskanowanie naklejki aparatem systemowym (Safari/PWA), przypisanie w montażu i w Urządzeniach. |

## UKURA-H-COMPAT-1407 — fałszywe ostrzeżenie niezgodności Ukura / Ukura H (02.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| UKH-1407-FAMILY | FIXED-UNVERIFIED | Ostrzeżenie przy zakończeniu montażu (Sowia 13): JZ Ukura + JW Ukura H. Para dodana do wspólnych rodzin; test RED/GREEN, kontrprzykład Imoto + Ukura H. |
| UKH-1407-LIVE | EXTERNAL | iPhone: zakończenie montażu Ukura + Ukura H bez ostrzeżenia. |

## SMS-GROUP-WINDOW-1406 — „SMS dla tej grupy klienta został już wysłany” u klientów bez SMS-a (02.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| SGW-1406-SNAPSHOT | FIXED-UNVERIFIED | Produkcja (SELECT): STAL-TEST — SMS 31.08 dla terminu 30.08, grupa 30.08–31.10 obejmuje 2. urządzenie (termin 02.10); snapshot (filtr termin ≥ dziś−62) od 01.11 gubił wpis. Migracja 20261102090000; test PGlite stary/nowy snapshot + `deriveSmsQueue`. |
| SGW-1406-BATCH | FIXED-UNVERIFIED | Pętla wysyłki zaznaczonych przerywana pierwszą odmową (B. Testowa, Sklep Testowy — brak grup i wpisów w bazie, czyli nigdy nie wysłano żądania). `runSmsBatch`: każdy klient osobno; test kolejności i komunikatów. |
| SGW-1406-LIVE | EXTERNAL | Po migracji i wdrożeniu: właściciel wysyła SMS do B. Testowej i Sklepu Testowego; STAL-TEST nie jest już na liście. |

## UPDATE-RELOAD-POSITION-1405 — powrót do pierwszego ekranu po aktualizacji (01.11.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| URP-1405-SW | FIXED-UNVERIFIED | `controllerchange` przeładowywał bezwarunkowo, choć strona (network-first) była już w nowej wersji. Teraz `pageMatchesLiveVersion()`; test wykonuje funkcję z `main.jsx` (zgodna → bez przeładowania; starsza/offline/błąd → przeładowanie). |
| URP-1405-POSITION | FIXED-UNVERIFIED | Konieczne przeładowanie zerowało moduł. `update-reload-position.js` + znacznik w `update-reload-guard`; E2E telefon/komputer, kontrprzykłady: zwykłe przeładowanie, stary znacznik, pracownik. |
| URP-1405-E2E | FIXED-UNVERIFIED | E2E CI #458 (pierwsza wersja): telefon wracał do Montaży — StrictMode zużywał znacznik w pierwszym wywołaniu inicjalizatora; Urządzenia resetowane przez strażnika ról przed wczytaniem profilu. Naprawa: `consumeUpdateReloadMarker` po uruchomieniu, `splitRestoredPosition` + przywrócenie modułu administratora po profilu. |
| URP-1405-LIVE | EXTERNAL | Efekt od kolejnego wdrożenia po 14.05; sprawdzenie na iPhonie i komputerze. |

## SERVICE-CHECKLIST-1404 — blokada zapisu przy niepełnej liście czynności (31.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| SC-1404-RULE | FIXED-UNVERIFIED | Decyzja właściciela: nie wszystkie czynności muszą być wykonane. RED (SQL bez migracji): „potwierdź wszystkie sześć czynności”. GREEN: 2 z 6 + usterka, 0 z 6 odrzucone, zakończenie z częściową listą. |
| SC-1404-UX | FIXED-UNVERIFIED | Właściciel nie widział przyczyny blokady. Podpowiedzi `serviceAdminHint` — logika wykonana w `smoke-service-partial-checklist-v1404.mjs` na przypadku ze zrzutu. |
| SC-1404-LIVE | EXTERNAL | iPhone po migracji i wdrożeniu. |

## SERVICE-PHOTOS-1403 — zdjęcia serwisu niezgodne z montażami (31.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| SPH-1403-PARITY | FIXED-UNVERIFIED | Właściciel (zrzut 15:51): brak inicjałów autora, ucięta data, brak „Usuń”. Struktura 1:1 z `JobDetailsPanel` (wrapper `.mobileInlineJobDetails`). Testy: smoke v1402, WebKit (pełna data, inicjały, hit-test). |
| SPH-1403-DELETE | FIXED-UNVERIFIED | Usuwanie jak w montażach także po podpisie; RED bez migracji („tylko przed podpisaniem”). Ochrona jedynego zdjęcia usterki w podpisanym protokole (test SQL). |
| SPH-1403-LIVE | EXTERNAL | iPhone po migracji i wdrożeniu. |

## SERVICE-PHOTO-PREVIEW-1402 — brak podglądu zdjęć serwisu (31.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| SPP-1402-PREVIEW | FIXED-UNVERIFIED | Właściciel (iPhone): przy zdjęciu tylko napis „zapisane w systemie”, brak miejsca do obejrzenia. Teraz karty i `PreviewModal` z montaży. Test `smoke-service-photo-preview-v1402.mjs` + WebKit geometria/hit-test. |
| SPP-1402-TEXT | FIXED-UNVERIFIED | Przy usterce ze zdjęciem wyświetlało się „Zdjęcia opcjonalne przy sprawnym urządzeniu”. |
| SPP-1402-LIVE | EXTERNAL | Po wdrożeniu: podgląd na iPhonie. |

## SERVICE-PURGE-1401 — trwałe usuwanie z Kosza blokowane przez trigger przydziału (31.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| SP-1401-PROD | FIXED-UNVERIFIED | Produkcja 31.10.2026 15:08: `purge-service-visit` 409 ← `service_visit_purge_prepare_v1395` 400 „Brak uprawnień do przydziału”. Trigger `service_visit_assignment_audit` wymagał `current_user_is_admin()` przy każdym UPDATE; klucz `service_role` nie ma `auth.uid()`. Dane nienaruszone. |
| SP-1401-TEST-GAP | FIXED-UNVERIFIED | Test 14.00 wywoływał purge jako `service_role` Z identyfikatorem administratora — maskował błąd. Teraz `as_user(null,'service_role')`; RED na schemacie 14.00 z identycznym komunikatem. |
| SP-1401-COUNTER | REGRESSION | `scripts/sql/service-visit-test-v1399.sql`: pracownik i anon nadal nie zmienią przydziału (trigger). |
| SP-1401-LIVE | VERIFIED-OWNER | 31.10.2026 15:15: właściciel usunął na stałe 2 wizyty z Kosza na iPhonie; SELECT: brak osieroconych plików/rekordów, inne dane nietknięte. |

## SERVICE-ADMIN-1399 — Kosz po stronie serwera, usuwanie zdjęcia, zapis szczegółów (30.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| SV-1399-TRASH-SERVER | FIXED-UNVERIFIED | RED: na schemacie 13.98 (8 migracji, PostgreSQL 16) administrator zmienił termin i uwagi wizyty w Koszu. Naprawa: triggery `private.service_visit_trash_guard_v1399` / `service_visit_child_trash_guard_v1399`, polityka uploadu, PUSH. Test: `scripts/service-visit-sql-v1399.sh`. |
| SV-1399-PHOTO-DELETE | FIXED-UNVERIFIED | Brak możliwości usunięcia pomyłkowego zdjęcia. RPC + polityka Storage tylko dla nieużywanego pliku aktywnej wizyty; PDF/podpis nie do usunięcia; pracownik odrzucony (42501). Testy SQL i `smoke-service-admin-v1399.mjs`. |
| SV-1399-ATOMIC | FIXED-UNVERIFIED | RED: `saveAssignment` w 13.98 robił dwa osobne UPDATE (termin, potem przydział). Teraz jeden zapis `updateAdminServiceVisitDetails`. |
| SV-1399-BUMP | FIXED-UNVERIFIED | RED: `version-bump.cjs` nadpisywał pierwszy wpis „Ostatnia poprawka” (zniknęły 13.96 i 13.97). Test `smoke-version-bump-readme-v1399.cjs` (RED na starej wersji). |
| SV-1399-LIVE | EXTERNAL | Po decyzji właściciela: migracja na produkcji, iPhone administratora. |
| SV-1400-MENU-FLAKE | FIXED-UNVERIFIED | `release-visual-checks` „pięć pełnych nazw” losowo 12,90 px < 13 px (CI #453 próba 1; próba 2 i PR #452 zielone). Przyczyna: pomiar zaraz po `setViewportSize`. Test czeka na `innerWidth` i dwie klatki; asercje bez zmian. |


## FUEL-LAYOUT-SOURCES-1399 — Tankowania na komputerze i średnie ceny dla Śląska (30.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| FLS-1399-LAYOUT | FIXED-UNVERIFIED | Decyzja właściciela: na komputerze bez „Nowe tankowanie”; 1 Tankowania według samochodu (rozwinięte), 2 Oszczędności, 3 Raport, 4 Wszystkie tankowania (zwinięte). Formularz zostaje w telefonie. E2E desktop-fuel-savings-v1397 (kolejność, zwijanie, klik samochodu rozwija historię); fuel-module-v1014 i update-reload-guard-v1082 — sprawdzenia formularza przeniesione na iPhone (@mobile), bez osłabienia asercji. |
| FLS-1399-SOURCES | FIXED-UNVERIFIED | Cena na stacji: AutoCentrum (tydzień, Śląsk) → zapaliwo.pl (dzień, Śląsk, do 3 dni) → urzędowa. Netto = brutto / (1 + VAT z obwieszczenia / okresu CPN / 23%). smoke-fuel-price-sources na fragmentach prawdziwych stron z 30.10 (AutoCentrum 14 tygodni, zapaliwo 7,98 zł) → 93,21 zł netto. Biuletyn UE odrzucony przez właściciela (tylko co tydzień, kraj). |
| FLS-1399-DB | APPLIED | `supabase/migrations/20261030102441_fuel_market_prices_slaskie.sql` — wykonane na produkcji 30.10.2026 na polecenie właściciela („Wdrażaj 1399”), wersja 20261030102441, MD5 c038d9c5a5a80c2e2bef7112e717d4f4 = plik. Tylko nowa tabela fuel_market_prices (RLS: odczyt administrator) i zadanie pg_cron; istniejące dane bez zmian. Test lokalny PG16 przed wdrożeniem. |
| FLS-1399-EDGE | APPLIED | Funkcja fuel-reference-prices wersja 4 wdrożona 30.10.2026 (verify_jwt false jak dotąd): tryb x-wawis-snapshot (tylko publiczne średnie ceny, limit 1×/dobę zapaliwo, 6 h AutoCentrum), podgląd {"action":"market"}; usunięty próbny odczyt biuletynu UE. Zapis cen urzędowych nadal tylko po sprawdzeniu administratora. |
| FLS-1399-MENU-TEST | OWNER-DECISION | release-visual-checks (iPhone, menu administratora): czcionka 12,7–12,9 px przy 390–430 px nie spełniała progu 13 px; właściciel 30.10 07:24: obecna czcionka ma zostać („taka jest OK”). Próg 12,5 px; sprawdzenia pełnych nazw w jednym rzędzie i braku przewijania bez zmian. Kod menu bez zmian. |
| FLS-1399-LIVE | EXTERNAL | Po poleceniu wdrożenia: administrator na komputerze — układ 1–4, rozwinięcie oszczędności, źródło „AutoCentrum” przy tankowaniach. |

## SERVICE-ADMIN-AUDIT-1398 — audyt modułu serwisowego administratora (30.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| SA-1398-PURGE-TEXT | FIXED-UNVERIFIED | `ServiceAdminPanel.jsx` (13.96) pokazywał pod „Usuń na stałe” tekst o wpisywaniu USUN i drugim potwierdzeniu, sprzeczny z decyzją właściciela; w Koszu widniał też tekst „PDF i zdjęcia pozostają bezpieczne”. Test 13.96 sprawdzał tylko handler, nie tekst. |
| SA-1398-STATUS | FIXED-UNVERIFIED | Statusy `w_trakcie`/`oczekuje_na_podpis` pokazywane jako „Przydzielony”/„bez przydziału”; Kosz pokazywał surowy kod. Jedna funkcja `serviceVisitStatusLabel`. |
| SA-1398-DEVICE-HISTORY | FIXED-UNVERIFIED | Brak historii pojedynczego urządzenia w UI (tylko lista wizyt klienta). `buildServiceDeviceHistory` po `device_ref_id`, data w Europe/Warsaw. |
| SA-1398-VISIT-HISTORY | FIXED-UNVERIFIED | Audyt terminu/statusu/przydziału i log e-mail istniały w bazie, ale nie były widoczne. `loadServiceVisitHistory` (tylko SELECT, błąd źródła raportowany). |
| SA-1398-EMAIL-RETRY | FIXED-UNVERIFIED | Po odmowie dostawcy (422) lub niepewnym wyniku klient ponawiał ten sam `requestKey`, a Edge odpowiadał 409 bez końca; komunikat odsyłał do niewidocznej historii. RED: moduł e-mail z 13.96. |
| SA-1398-TEST | REGRESSION | `scripts/smoke-service-admin-audit-v1398.mjs` — wykonanie modułów: statusy, historia urządzenia (rebuild, strefa czasu, izolacja), historia wizyty (scalenie, częściowy błąd), sekwencje e-mail 422→nowy klucz, 503→ten sam klucz→świadome ponowienie, błąd sieci, 409 bez pending. |
| SA-1398-LIVE | EXTERNAL | Po wdrożeniu administrator sprawdza widoki na fizycznym iPhonie bez kasowania prawdziwych serwisów i bez testowych e-maili do klientów. |
| SA-1398-BACKEND-OPEN | FIXED-UNVERIFIED (14.00, gałąź) | Serwer nie blokuje edycji/zakończenia wizyty w Koszu (RPC `save_item`/`complete`/`cancel`/`wait_for_signature`, kolumnowy UPDATE terminu i przydziału, upload Storage) — tylko UI. Wymaga migracji i zgody właściciela. |


## FUEL-SAVINGS-1397 — oszczędności na własnym zbiorniku (28–30.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| FS-1397-DB | APPLIED | Zgoda właściciela 28.10 11:29. Migracja `20261028103628_fuel_savings_v1389` na produkcji (MD5 bc34520089452a3c4e8742206195cf75 = plik): cena zakupu przy dostawie (brutto + VAT, netto wyliczane), `fuel_reference_prices` (RLS: odczyt tylko administrator, zapis service_role), RPC `admin_add_fuel_tank_movement_v1389`, `admin_set_fuel_purchase_price_v1389`. Nic nie usunięte. Test lokalny PG16: idempotencja, cena tylko przy dostawie, odmowa dla nie-administratora. |
| FS-1397-EDGE | APPLIED | Funkcja `fuel-reference-prices` (verify_jwt=false, zapis po `current_user_is_admin`): obwieszczenia Ministra Energii z API Sejmu (MP), PDF → cena ON netto/brutto. Próba (x-wawis-dry, bez zapisu) na 20 obwieszczeniach: ceny zgodne z gov.pl (7.10 7,80; 10–12.10 8,06; 13.10 8,02; 20.10 7,97). Data z treści dokumentu (API dla poz. 1036 podaje błędnie 23.10 zamiast 26.10). |
| FS-1397-CALC | FIXED-UNVERIFIED | `src/modules/fuel-savings.js`: FIFO po dostawach, cena z dnia tankowania (czas PL), luka > 7 dni = brak, dostawa bez ceny = brak wyniku. smoke-fuel-savings-v1397: dane z produkcji → 107,49 zł netto (29,99 + 42,38 + 35,12). |
| FS-1397-UI | FIXED-UNVERIFIED | Zakładka tylko `displayVehicleOverview` (komputer + administrator), pole ceny dostawy tylko na komputerze. E2E desktop-fuel-savings-v1397 (administrator: 107,49 zł, źródło, tabela; dostawa bez ceny; pracownik iPhone: brak zakładki). codex-acceptance-fuel-ui-v1269 (idempotencja dostawy) — środowisko uzupełnione o pola ceny, asercje bez zmian; odcisk dostawy bez ceny identyczny jak przed 13.97. |
| FS-1397-LIVE | EXTERNAL | Administrator na komputerze: Paliwo → „Oszczędności na własnym zbiorniku” → pierwsze otwarcie pobiera ceny z Monitora Polskiego; kwota ok. 107 zł netto. |

## SERVICE-PURGE-CONFIRM-1396 — pojedyncze potwierdzenie usunięcia serwisu (29.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| SP-1396-REQUEST | FIXED-UNVERIFIED | Właściciel wymaga tylko jednego potwierdzenia, bez wpisywania `USUN` i drugiego pytania; poprzedni handler `ServiceAdminPanel.purgeVisit` wywoływał prompt + confirm. |
| SP-1396-TEST | REGRESSION | `scripts/smoke-service-execution-v1389.mjs`: wykonanie rzeczywistego handlera w VM — cancel bez wywołania backendu, OK jedno wywołanie, brak działania poza Koszem, obsługa błędu; zachowane asercje izolacji SQL/Edge. |
| SP-1396-LIVE | EXTERNAL | Po wdrożeniu administrator potwierdzi dialog na fizycznym iPhonie, bez kasowania prawdziwych danych na potrzeby testu. |


## NAMEPLATE-MSG-1388 — komunikaty tabliczek u administratora (27.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| NM-1388-CAUSE | FIXED-UNVERIFIED | Zrzut właściciela 14:01 (Zielona 4a, 2 urządzenia, brak JZ urządzenia 1 — potwierdzone SELECT): zielony „Urządzenia są dodane…” mimo braku tabliczki. Przyczyna: dla admina `isComplete` = są urządzenia (ścieżka ręcznych potwierdzeń 10.90). |
| NM-1388-FIX | FIXED-UNVERIFIED | Zielony komunikat u admina tylko przy `photosComplete`; „Krok 1/3” z listą brakujących tabliczek (serwer, po załadowaniu szczegółów). E2E mobile-admin-nameplate-messages-v1388 (brak JZ / komplet). |
| NM-1388-REGRESSION | REGRESSION | Blokady Protokołu/Zakończenia bez zmian: E2E v1323 admin, v1356, nameplate built E2E. |
| NM-1388-LIVE | EXTERNAL | iPhone (admin): montaż z brakującą tabliczką — tylko czerwony komunikat z nazwą brakującej tabliczki. |

## THUMBS-REBASE-1387 — miniatury znikały po odświeżeniu w tle (27.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| TR-1387-CAUSE | FIXED-UNVERIFIED | Zgłoszenie właściciela 13:09 (iPhone, Zielona 4a): miniatury pokazały się i zniknęły. Baza: 10 zdjęć, wszystkie pliki w Storage > 0 B (SELECT). Przyczyna: refreshIncremental (telefon i komputer) zapisywał listę `workingJobs` z początku odświeżania → otwarty w międzyczasie montaż tracił zdjęcia/miniatury załadowane przez reloadJobDetails/hydrateJobThumbnails. |
| TR-1387-FIX | FIXED-UNVERIFIED | `src/modules/incremental-job-changes.js`: zmiany z serwera nakładane na `jobsRef.current` w chwili zapisu. smoke-incremental-rebase-v1387 (odtworzenie wyścigu + kontrola obu useAppSession). |
| TR-1387-REGRESSION | REGRESSION | smoke-audit-races-v1084 (kolejność żądań, kursor), E2E mobile/desktop. |
| TR-1387-LIVE | EXTERNAL | iPhone: otwarcie montażu, w którym pracownik właśnie dodał zdjęcie — miniatury zostają. |

## CLIENT-DATA-1386 — szare przyciski przy niepełnych danych klienta (27.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CD-1385-LIVE | PASS (właściciel, iPhone, 27.10 11:49) | Blokada działa („Borowa 14” → komunikat „wygląda na adres”). |
| CD-1386-GREY | FIXED-UNVERIFIED | Prośba właściciela: „Zapisz protokół” był jasnoniebieski mimo blokady. Teraz disabled przy clientGateBlocked + wyraźnie szary styl (także „Podpis klienta”). E2E v1385: toBeDisabled + kolor tła. |
| CD-1386-EMAIL | FIXED-UNVERIFIED | „x@xq.pl” przechodziło — część lokalna < 2 znaki = niepełny adres. smoke v1385 + E2E. |
| CD-1386-LIVE | EXTERNAL | iPhone: szare przyciski przy niepełnych danych, aktywne po uzupełnieniu. |

## CLIENT-DATA-1385 — dane klienta w protokole (27.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CD-1385-GATE | FIXED-UNVERIFIED | Prośba właściciela: wymusić imię i nazwisko (e-mail opcjonalny, ale zalecany). Produkcja: 16/129 bez e-maila, ~10 nazw jak adres/cyfry/jedno słowo. Blokada podpisu i zapisu (online i offline). E2E mobile-protocol-client-data-v1385 (2 scenariusze), smoke-protocol-client-data-v1385. |
| CD-1385-RULES | FIXED-UNVERIFIED | Reguły bez AI: adres/cyfry/jedno słowo/„Pan” → błąd; firma; słownik imion → tylko podpowiedź; e-mail: format, literówki z poprawką, adresy zastępcze, „Klient nie podał e-maila”. |
| CD-1385-SIGN | FIXED-UNVERIFIED | Dane klienta w migawce podpisu (jak dotąd); zmiana po podpisie → nowy podpis. Szkic podpisu offline zawiera clientDraft (tylko pamięć aplikacji). |
| CD-1385-SAVE | FIXED-UNVERIFIED | saveJobClientContact → save_job_concurrent_v1168 (client, title, email z expected) przed płatnością i PDF; trigger v1089 aktualizuje kartę kontrahenta. Bez zmian w bazie. |
| CD-1385-REGRESSION | REGRESSION | Dotychczasowe E2E protokołu (testowi klienci mają poprawne e-maile): mobile-protocol-test, finish-reminder, v1377, v1378, v1295 visual, v1323 admin. |
| CD-1385-LIVE | EXTERNAL | iPhone: protokół w montażu z ulicą zamiast klienta → blokada, uzupełnienie, podpis, zapis; dane widoczne w montażu i u kontrahenta. |

## PUSH-STALE-1384 — wyłączanie martwych subskrypcji PUSH (27.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| PS-1384-RULE | FIXED-UNVERIFIED | Produkcja 27.10: 8 aktywnych subskrypcji, w tym 3 martwe (właściciel 2, K.W. 1); push_delivery_log: 3 wysyłki/zdarzenie u właściciela, 1 odebrana. Reguła 7 dni + nowsze aktywne urządzenie tej samej osoby. Lokalnie PostgreSQL 16 (12 przypadków) i PGlite w CI (smoke-push-stale-cleanup-v1384). |
| PS-1384-SAFE | FIXED-UNVERIFIED | Tylko is_active=false (bez DELETE), minimum 3 dni, jedno urządzenie = zawsze aktywne, „oba stare” = bez zmian; tylko service_role. Klient odtwarza subskrypcję przy is_active=false (replaceExpiredPushSubscription). |
| PS-1384-PROD | FIXED-UNVERIFIED | apply_migration 20261027091451 (MD5 25997c3e… = plik w repo); cron wawis-push-stale-cleanup-v1384 41 2 * * *; podgląd odczytem: dziś 0 do wyłączenia; 8 aktywnych bez zmian. |
| PS-1384-LIVE | EXTERNAL | 30.10 i 31.10: wyłączone dokładnie 3 subskrypcje; właściciel i K.W. nadal dostają powiadomienia. |

## PROD-ERRORS-1383 — poprawki z analizy błędów produkcji (27.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| PE-1383-DETAILS | FIXED-UNVERIFIED | Diagnostyka 13–27.10: NETWORK_REQUEST_ABORTED 362, job.details.retry 212, job.details.failed 1; pg_stat_statements: SELECT photos śr. 0,35–0,39 s, maks. 3,7–3,9 s. Mobile: limity 4500/9000 ms zamiast 3200/3200. E2E mobile (szczegóły, zdjęcia, offline) + smoke 11.12. |
| PE-1383-REFRESH | FIXED-UNVERIFIED | APP_REFRESH_TIMEOUT 51/14 dni (39 z błędem sieci w ±40 s); obsługa już poprawna (partial, bez komunikatu, auto-retry). Teraz console.warn('refreshAll partial') zamiast console.error przy transient+coreJobsApplied (mobile i desktop). |
| PE-1383-DIAG | FIXED-UNVERIFIED | 25 kodów etapów (STAGE_PATTERNS) tylko jako ostatnia reguła; smoke-diagnostics-stage-codes-v1383 (25 przypadków, pierwszeństwo przyczyny, brak PII, istnienie tekstów w kodzie). smoke 12.72: nieznany kod klienta nadal odrzucany (asercja dostosowana: „refreshAll failed” → APP_REFRESH_FAILED). |
| PE-1383-PRIVACY | REGRESSION | smoke-diagnostics-p0-privacy-v1273, ingest-queue-v1274, package4-v1276 — PASS. |
| PE-1383-LIVE | EXTERNAL | Po wdrożeniu: spadek przerwanych pobrań i udział „niesklasyfikowanych” w app_diagnostic_events (kontrola za kilka dni). |

## GATE-1382 — kontrola po wdrożeniu, stabilny WebKit (27.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| GT-1382-POSTDEPLOY | FIXED-UNVERIFIED | postdeploy-check.yml (deployment_status Production / ręcznie): tylko odczyt; wersja, wszystkie pliki precache, SW, Chromium + WebKit. Zgłoszenie postdeploy-failure przy błędzie. Self-test PR: zdrowa budowa OK, brak pliku krytycznego → BŁĄD. Pierwszy przebieg produkcyjny: po wdrożeniu 13.82. |
| GT-1382-WEBKIT-IMAGE | FIXED-UNVERIFIED | webkit-built-e2e w kontenerze mcr.microsoft.com/playwright:v1.60.0-noble (bez apt install-deps, wcześniej do 25 min / przekroczenie limitu). Kontrola zgodności wersji obrazu i package-lock. 18/18 w tym PR. |
| GT-1382-APP | REGRESSION | Kod aplikacji bez zmian poza numerem wersji. |
| GT-1382-REQUIRED | EXTERNAL | Wymagane kontrole w regule main (Settings → Rules): decyzja i zmiana właściciela — instrukcja w raporcie. |

## CLEANUP-1381 — porządki po audycie (27.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CL-1381-MIGRATIONS | FIXED-UNVERIFIED | Wykaz 117 migracji produkcji (SELECT, MD5): 52 identyczne, 51 różne, 14 brakujących wyeksportowanych z kontrolą MD5 do supabase/production-history (poza supabase/migrations — CLI ich nie wykona). Skan sekretów: brak. smoke-supabase-grants PASS z nowymi plikami. |
| CL-1381-NODE24 | FIXED-UNVERIFIED | checkout@v5, setup-node@v5, upload-artifact@v6 (node24; parametry bez zmian — porównane action.yml). Wszystkie workflowy PR w tym wydaniu; backup-r2 — ręczny przebieg po scaleniu. |
| CL-1381-DOCS | FIXED-UNVERIFIED | CLAUDE.md: hosting tylko Vercel; Cloudflare Pages odłączone; R2 = kopie. |
| CL-1381-APP | REGRESSION | Kod aplikacji bez zmian poza numerem wersji. |
| PH-0B-CLEANUP | OPEN (decyzja) | 6 pustych zdjęć tabliczek w zakończonych montażach: usunięcie blokuje strażnik bazy (zakończony montaż musi mieć zdjęcia tabliczek). 7 pustych plików bez rekordu: usuwanie tylko przez Storage API/panel Supabase. Nic nie usunięto. |

## OPS-1380 — kopia plików po dacie Supabase; testy przypięte do Ubuntu 24.04 (27.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| CI-1380-PIN | FIXED-UNVERIFIED | Ostrzeżenie GitHub: `ubuntu-latest` → Ubuntu 26 od 19.10.2026. Pięć workflowów testowych przypiętych do ubuntu-24.04 (jak backup-r2/backup-selftest). Zgoda właściciela 27.10 06:03. |
| CI-1380-SAME | REGRESSION | Te same zestawy co 13.79: targeted-checks, built-photo-queue-e2e (13), built-nameplate-e2e (8), webkit-built-e2e (18), backup-selftest. |
| CI-1380-APP | REGRESSION | Kod aplikacji bez zmian poza numerem wersji. |
| OPS-1380-SIZEONLY | FIXED-UNVERIFIED | Run 40453176042 (ręczny, main): baza OK, pliki — 3 buckety przerwane po 33 s; logi Supabase: same 200 (HEAD/listowanie), brak pobrań plików. Odtworzone lokalnie: sama zmiana daty + --immutable → „immutable file modified”. rclone copy --size-only; nadpisanie wykrywa --immutable (rozmiar) i cryptcheck (suma). backup-selftest: krok „tylko data”. |
| OPS-1380-DIAG | FIXED-UNVERIFIED | Adnotacja z rodzajem błędu kopii (bez ścieżek plików). |
| OPS-1375-BACKUP | EXTERNAL | Zaplanowany przebieg 27.10 00:20 UTC nie wystartował (brak przebiegu „schedule”). Ręczne uruchomienie z main 27.10 05:03 UTC (run 40453176042). Harmonogram do potwierdzenia następnej nocy. |

## PROTOCOL-SAVE-NOW-1379 — zamknięcie po zapisie offline i „Zapisz teraz” dla protokołu (26.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| PS-1379-CLOSE | FIXED-UNVERIFIED | Prośba właściciela: „Zapisz” offline zamyka okno z ostrzeżeniem, podpis zostaje. E2E v1377, v1378. |
| PS-1379-BAR | FIXED-UNVERIFIED | Pasek „Niezapisany protokół — Zapisz teraz” po powrocie internetu; otwarcie, przywrócenie i zapis jednym dotknięciem. E2E v1377. |
| PS-1379-BASE | FIXED-UNVERIFIED | Szkic pamięta protokół, na którym podpisano; inny protokół na serwerze → bez przywrócenia i bez zapisu (zapobiega nadpisaniu nowszego protokołu). E2E v1378. |
| PS-1379-PREVIEW | FIXED-UNVERIFIED | iPhone: podgląd utknął na „Przygotowuję…” po przywróceniu. Podgląd = podpis do czasu obrotu; odczyt obrazu z limitem 8 s i decode(). |
| PO-1378-LIVE | PASS (właściciel, iPhone, 26.10 17:16) | Protokół offline w montażu otwartym bez internetu; zapis z właściwym podpisem po powrocie internetu. |
| PS-1379-LIVE | EXTERNAL | iPhone: scenariusz z RELEASE-GATE postdeploy. |

## PROTOCOL-OFFLINE-OPEN-1378 — protokół w montażu otwartym bez internetu (26.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| PO-1378-OPEN | FIXED-UNVERIFIED | iPhone 26.10 (13.77, samolot): „Sprawdź” zamiast „Protokół”. Bez internetu protokół bez sprawdzenia rekordu. E2E mobile-protocol-record-unknown-v1378 (Chromium + WebKit). |
| PO-1378-EXISTING | FIXED-UNVERIFIED | Przed zapisem przy nieznanym rekordzie: loadJobProtocolRecord; istniejący protokół → komunikat, podpis zostaje, brak „zapisano” (storeJobProtocol zwróciłby stary rekord). E2E v1378. |
| PO-1378-RECHECK | FIXED-UNVERIFIED | Po online ponowne sprawdzenie protokołu tylko przy zamkniętym oknie (sprawdzenie zamyka okno). |
| PO-1378-REGRESSION | REGRESSION | Online: zapis, korekta, przypomnienie zakończenia, „Sprawdź” przy błędzie serwera — mobile-protocol-test, finish-reminder, v1377. |
| SG-1377-LIVE | FAIL→FIXED (właściciel, iPhone, 26.10 16:46) | Ochrona podpisu niedostępna w montażu otwartym offline — PO-1378-OPEN. |
| PO-1378-LIVE | EXTERNAL | iPhone: scenariusz z RELEASE-GATE postdeploy. |

## SIGNATURE-1377 — ochrona podpisu klienta, poziom 1 (26.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| SG-1377-NOTICE | FIXED-UNVERIFIED | Komunikat bez internetu w trybie edycji protokołu. E2E mobile-protocol-signature-offline-v1377. |
| SG-1377-WAIT | FIXED-UNVERIFIED | Zapis bez internetu nie startuje (bez minuty oczekiwania), ponowienie po zdarzeniu online przy otwartym oknie; zanik zasięgu w trakcie → to samo. E2E v1377. |
| SG-1377-DRAFT | FIXED-UNVERIFIED | Niezapisany podpis w pamięci aplikacji (per konto); przywracany tylko dla identycznej migawki podpisanych danych; czyszczony po zapisie i przy zmianie danych. smoke-protocol-signature-v1377, E2E v1377. |
| SG-1377-ORDER | FIXED-UNVERIFIED | Wykryte w E2E: płatność z serwera (ładowana asynchronicznie) nadpisywała płatność podpisanego szkicu → „Wybierz sposób płatności”. Przywrócenie dopiero po wczytaniu płatności dla tego otwarcia. Wyjątek przy niepełnej płatności nie może przerwać okna (wcześniej: pusty ekran). |
| SG-1377-NOSTORAGE | REGRESSION | Podpis nie trafia do IndexedDB/localStorage (poziom 2 = decyzja właściciela). smoke v1377. |
| SG-1377-PROTOCOL | REGRESSION | Zapis protokołu online, korekta adresu z zachowanym podpisem, przypomnienie zakończenia — mobile-protocol-test, mobile-protocol-finish-reminder, smoke-protocol-signature-reuse. |
| PC-1376-LIVE | PASS (właściciel, iPhone, 26.10 13:54) | Tryb samolotowy: Diagnostyka i montaże otwierają się (13.76). |
| SG-1377-LIVE | EXTERNAL | iPhone: scenariusz z RELEASE-GATE postdeploy (także test aktualizacji 13.76 → 13.77). |

## PRECACHE-1376 — pełne pobranie wersji i bazy bez numeru (26.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| PC-1376-FULL | FIXED-UNVERIFIED | Instalacja SW pobiera wszystkie pliki krytyczne z precache-manifest.json. E2E mobile-precache-offline-v1376 (context.setOffline: reload + pierwsze otwarcie Tabliczek), smoke-sw-precache-v1376 pkt 1. |
| PC-1376-ATOMIC | FIXED-UNVERIFIED | Brak pliku krytycznego → instalacja odrzucona, bez skipWaiting; stara wersja aktywna. smoke pkt 2; obrazek opcjonalny nie blokuje (pkt 3); brak listy → zachowanie sprzed 13.76 (pkt 4). |
| PC-1376-PREVIOUS | FIXED-UNVERIFIED | activate: bieżący + 1 poprzedni wawis-app-shell; cache czytników tabliczek nietknięty. smoke pkt 5, smoke-nameplate-offline-readers-v1370. |
| PC-1376-IDB | FIXED-UNVERIFIED | wawis-mobile-offline-data / wawis-app-read-cache otwierane bez numeru; baza v7/v5 → komentarz offline OK, wersja nieobniżona. E2E mobile-indexeddb-newer-version-v1376 (Chromium + WebKit). LOCAL-DATA-COMPAT: minimalna wersja powrotu nadal 13.62. |
| PC-1376-REGRESSION | REGRESSION | Komentarze/statusy offline, kolejka zdjęć, czytniki offline, szkice urządzeń — built E2E (Chromium, WebKit). |
| PC-1376-VARY | FIXED-UNVERIFIED | Start bez sieci 2/6: /assets/index-*.js ERR_FAILED mimo pliku w cache — caches.match respektował Vary (plik z instalacji bez Origin vs zapytanie modułu z Origin). caches.match(..., { ignoreVary: true }). Diag ×10 bez ponowień: 10/10. smoke-sw-precache-v1376. |
| PC-1376-WHITESCREEN | FIXED-UNVERIFIED | iPhone 26.10 (13.75, samolot): Diagnostyka → biały ekran (nieudany import leniwego ekranu bez obsługi). lazySafe dla wszystkich leniwych ekranów (mobile i desktop): komunikat zamiast białego ekranu. E2E mobile-lazy-screen-fallback-v1376 (Chromium + WebKit), mobile-precache-offline-v1376 (Diagnostyka offline). |
| PC-1376-RETRIES | FIXED-UNVERIFIED | Decyzja właściciela: retries: CI ? 1 : 0 we wszystkich konfiguracjach Playwright; weryfikator built E2E pokazuje ostrzeżenie „niestabilny” dla testów zaliczonych po ponowieniu. Dwa niepowodzenia = NO-GO. |
| PC-1376-LIVE | EXTERNAL | iPhone na dwóch kolejnych wersjach: aktualizacja z internetem → tryb samolotowy → wszystkie ekrany. Chromium nie dowodzi zachowania SW w Safari. |

## OPS-1375 — kopia zapasowa, testy WebKit, procedura wycofania (26.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| OPS-1375-BACKUP | FIXED-UNVERIFIED | Próbna kopia z produkcji 26.10 (run 40296863931): baza + pliki + odtworzenie OK. backup-selftest (przyrost, usunięcie, nadpisanie, szyfrowanie, uszkodzona kopia). Codzienny przebieg z main — do potwierdzenia jutro. |
| OPS-1375-WEBKIT | FIXED-UNVERIFIED | webkit-built-e2e 14/14 (PR #420). Poza WebKit: offline-readers (emulacja offline omija SW), ai-saving (Code 128 z SVG) — Chromium i iPhone. |
| OPS-1375-ROLLBACK | FIXED-UNVERIFIED | prepare-restore-release.cjs: próby na sucho 13.67 = GO, 13.61 = NO-GO. LOCAL-DATA-COMPAT uzupełnione o localStorage 13.71/13.73. |
| OPS-1375-APP | REGRESSION | Kod aplikacji bez zmian — built E2E Chromium i targeted-checks. |
| NR-1374-LIVE | EXTERNAL | Komentarz pracownika bez alertu po 13.74. |

## NOTIF-RLS-1374 — fałszywy błąd przy komentarzu (26.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| NR-1374-RETURNING | FIXED-UNVERIFIED | INSERT … RETURNING do notifications dla innego użytkownika łamał politykę SELECT notifications_read_own (odtworzone na lokalnym PostgreSQL 16). Insert bez odczytu zwrotnego. smoke-notifications-rls-v1374. |
| NR-1374-DUPLICATE | FIXED-UNVERIFIED | Błąd powiadomienia po zapisanym komentarzu nie jest rzucany (mobile i desktop) — koniec ponownego dodawania tego samego komentarza. smoke v1374. |
| NR-1374-POLICY | REGRESSION | Bez zmian w RLS, schemacie i funkcjach bazy. |
| NR-1374-LIVE | EXTERNAL | Komentarz pracownika na iPhonie bez alertu; SELECT: nowy wiersz notifications. |

## AI-SAVING-1373 — AI tabliczek tylko gdy czytnik nie wystarczył (26.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| AS-1373-BARCODE | FIXED-UNVERIFIED | SN z Code 128 (nie EAN, bez konfliktu z nadrukiem) → bez AI. E2E mobile-nameplate-ai-saving-v1373 (0 wywołań), smoke v1373 pkt 1–2. |
| AS-1373-REVIEW | REGRESSION | Potwierdzenie „znak po znaku” nadal wymagane dla single_source; konflikt i brak SN nadal idą do AI; EAN nigdy jako SN. smoke v1369, v1373, E2E robustness. |
| AS-1373-MANUAL | FIXED-UNVERIFIED | „Sprawdź przez AI” → dokładnie 1 wywołanie; ukryty bez internetu i po próbie AI. E2E v1373. |
| AS-1373-CACHE | FIXED-UNVERIFIED | Ten sam kadr (SHA-256) nie płaci drugi raz; pamięć 30 zdjęć do zamknięcia aplikacji. smoke v1373 pkt 4. |
| AS-1373-COUNTER | FIXED-UNVERIFIED | Diagnostyka: licznik AI / pominięć / pamięci (ten telefon, 31 dni). smoke v1373 pkt 3. |
| SN-1372-LIVE | PASS (właściciel, iPhone, 26.10 08:58) | „Zapisz teraz” działa. |
| AS-1373-LIVE | EXTERNAL | iPhone po wdrożeniu: scenariusz z RELEASE-GATE postdeploy. |

## SAVE-NOW-1372 — „Zapisz teraz” po powrocie internetu (26.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| SN-1372-BAR | FIXED-UNVERIFIED | Pasek na liście montaży tylko online i tylko dla montaży ze szkicem; jedno dotknięcie zapisuje. E2E mobile-device-draft-save-now-v1372. |
| SN-1372-SAMEPATH | REGRESSION | Ten sam handleSubmit/saveEditedJob co ręczny zapis — potwierdzenie SN, ostrzeżenia par modeli i konflikty bez zmian. smoke-device-drafts-v1371 (pkt 8), E2E v1363, v1371. |
| SN-1372-NOAUTO | REGRESSION | Bez dotknięcia nic nie zapisuje się samo (decyzja właściciela: pasek, nie pełna automatyka). |
| DD-1371-LIVE | PASS (właściciel, iPhone, 26.10 08:26) | Bez internetu → Zamknij okno → internet → Tabliczki → przywrócone → zapis OK. |
| SN-1372-LIVE | EXTERNAL | iPhone po wdrożeniu: scenariusz z RELEASE-GATE postdeploy. |

## DEVICE-DRAFT-1371 — niezapisane urządzenia po teście iPhone (26.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| DD-1371-REOPEN | FIXED-UNVERIFIED | Administrator: wejście → wyjście bez zapisu → wejście kasowało szkic (takeDeviceFormDraft usuwał przy odczycie). Odczyt bez usuwania; E2E mobile-device-draft-persistence-v1371 krok 2. |
| DD-1371-APPCLOSE | FIXED-UNVERIFIED | Pracownik: zamknięcie aplikacji kasowało szkic z pamięci. Tekst urządzeń w localStorage (bez zdjęć i danych klienta, per konto, 14 dni). E2E krok 3 (reload), smoke-device-drafts-v1371. |
| DD-1371-DISCARD | FIXED-UNVERIFIED | „Odrzuć niezapisane dane” i udany zapis usuwają szkic z pamięci i z telefonu. E2E krok 4, mobile-offline-nameplates-all-roles. |
| DD-1371-DUPSN | FIXED-UNVERIFIED | Błąd 23505 devices_serial_number_key: ten sam wiersz numerów dwa razy w jednym montażu (logi Postgres 26.10). Kontrola przed zapisem + nowy komunikat. smoke-device-drafts-v1371, smoke-empty-device-serial-hotfix. |
| DD-1371-1370 | EXTERNAL | Test 26.10 (13.70): komunikat offline dla zdjęć OK, komentarz offline zsynchronizowany OK, przywrócenie szkicu bez zamykania aplikacji OK. |
| DD-1371-LIVE | EXTERNAL | iPhone po wdrożeniu: scenariusz z RELEASE-GATE postdeploy. |

## OFFLINE-READERS-1370 — czytniki tabliczek zapisane w telefonie (25.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| OR-1370-CACHE | FIXED-UNVERIFIED | iPhone 13.69 offline: SN pusty, bo Code 128 (jsDelivr) i OCR (/ocr/*) ładowane z sieci. Trwały cache service workera + pobranie w tle. E2E mobile-nameplate-offline-readers-v1370 (context.setOffline: pliki z cache, SN wpisany). |
| OR-1370-WORKER | FIXED-UNVERIFIED | Worker OCR z /ocr/worker.min.js (workerBlobURL=false), żeby jego pobrania obsługiwał service worker. Przygotowanie w tle nie zamyka workera używanego przez prawdziwy odczyt. |
| OR-1370-SHELL | REGRESSION | Cache aplikacji wawis-app-shell-v* czyszczony jak dotąd; nowy cache czytników nie jest usuwany przy aktualizacji. E2E photo-queue-built, robustness. |
| OR-1370-LIVE | EXTERNAL | iPhone: Diagnostyka pokazuje oba czytniki „zapisany w telefonie”; tryb samolotowy → SN wpisany. Chromium nie dowodzi obsługi workerów przez SW w Safari. |

## OFFLINE-NAMEPLATE-READ-1369 — odczyt tabliczki bez internetu (25.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| ONR-1369-PREFILL | FIXED-UNVERIFIED | Bez internetu (AI niedostępne) pola modelu i SN dostają odczyt czytnika telefonu zamiast zostawać puste; obowiązkowe „Sprawdziłem numer SN znak po znaku”. smoke-nameplate-offline-reader-v1369, E2E mobile-nameplate-robustness (test offline). |
| ONR-1369-EAN | REGRESSION | EAN ani stary numer urządzenia nigdy nie trafiają do SN; zasłonięty SN online zostaje pusty. smoke v1369 (przypadki 5–6), E2E „nieczytelny SN…”. |
| ONR-1369-NOAI | FIXED-UNVERIFIED | Bez internetu brak wywołania AI i brak 60 s oczekiwania. E2E: aiRequests = 0. |
| ONR-1369-LIVE | EXTERNAL | iPhone: tryb samolotowy → Tabliczki → zdjęcie → pola wypełnione z ostrzeżeniem. |

## ONLINE-ONLY-PHOTOS-1366 — zdjęcia tylko z internetem (decyzja właściciela 25.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| OP-1366-OFFLINE | FIXED-UNVERIFIED | Bez internetu zdjęcia i tabliczki nie są zapisywane w aplikacji; komunikat zamiast lokalnej kolejki. Harness S01, S05, S25 (RED na 13.65); E2E mobile-resilience, mobile-offline-nameplates-all-roles (admin i pracownik). |
| OP-1366-RETRY | FIXED-UNVERIFIED | Wysyłka z pamięci z 3 próbami przy chwilowym zaniku zasięgu / 400 / 503. Harness S08, S09 (RED na 13.65). |
| OP-1366-LEGACY | REGRESSION | Stare zdjęcia z kolejki telefonu: wysyłka, wstrzymanie v4, usuwanie, naprawa — S02–S04, S11–S13, S17, S19, S21–S24, mobile-photo-queue-repair, legacy-hold. |
| OP-1366-LIVE | EXTERNAL | iPhone: tryb samolotowy → komunikat; online → zdjęcie na serwerze. |

## IOS-BLOB-1365 — zawieszony odczyt zdjęcia z kolejki na iPhonie (25.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| IB-1365-BYTES | FIXED-UNVERIFIED | Zdjęcia w kolejce zapisywane jako ArrayBuffer zamiast Blob/File (Safari gubi zawartość). Test S23 (RED 13.64 → GREEN 13.65). |
| IB-1365-HANG | FIXED-UNVERIFIED | 13.64: odczyt nieczytelnego pliku nie kończył się → „Wysyłane” bez żadnej próby wysyłki. Limit czasu odczytu 15 s i kompresji 20 s → jasny błąd. Test S24 (RED 13.64: zawieszenie >45 s → GREEN 13.65). |
| IB-1365-ADMIN | FIXED-UNVERIFIED | Centrum synchronizacji było ukryte dla administratora (`!isAdmin`). Teraz widoczne + „Synchronizuj teraz” w Diagnostyce. CI E2E mobile. |
| IB-1365-LIVE | EXTERNAL | iPhone administratora po wdrożeniu. Chromium nie odtwarza utraty Blob w WebKit. |

## IOS-ZERO-BYTE-1364 — puste uploady zdjęć z kolejki na iPhonie (25.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| ZB-1364-BYTES | FIXED-UNVERIFIED | Safari wysyłał File/Blob z IndexedDB jako żądanie 0 B (logi 25.10 06:57–06:58 UTC, HTTP 400). Teraz storage.upload dostaje ArrayBuffer odczytany przed wysyłką. Test S20 (RED 13.63 → GREEN 13.64). |
| ZB-1364-EMPTY | FIXED-UNVERIFIED | Pusty/nieczytelny plik w telefonie → status błędu „Zrób zdjęcie ponownie”, bez żądania do serwera i bez nieskończonych ponowień. Test S21 (RED 13.63 → GREEN 13.64). |
| ZB-1364-SYNC | FIXED-UNVERIFIED | Zawieszone „Wysyłane” (ważna blokada) nie dało się wymusić — „Wyślij wszystkie” pomijało takie zdjęcia. „Synchronizuj teraz” zwalnia nieużywaną blokadę i wysyła. Test S22 (RED 13.63 → GREEN 13.64), mobile-resilience. |
| ZB-1364-LIVE | EXTERNAL | iPhone administratora: logi Storage 200 z niezerowym rozmiarem, SELECT bytes > 0. Chromium nie odtwarza błędu WebKit. |

## OFFLINE-ADMIN-1363 — tabliczki offline na koncie administratora (25.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| OA-1363-SAVE | FIXED-UNVERIFIED | Administrator offline w „Urządzenia” dostawał „Pełna edycja montażu wymaga połączenia z internetem” (warunek `!isAdmin && serialOnlyMode`). Teraz zapis w telefonie dla każdej roli. Test mobile-offline-nameplates-all-roles-v1363. |
| OA-1363-SYNC | FIXED-UNVERIFIED | performOfflineJobSync pomijał administratora — zmiany offline admina nigdy by się nie wysłały. Teraz synchronizacja po powrocie internetu. Ten sam test (operacja znika z kolejki). |
| OA-1363-WORKER | REGRESSION | Pracownik: bez zmian, ten sam test. |
| OA-1363-LIVE | EXTERNAL | iPhone administratora po wdrożeniu. |

## PHOTOS-1362 — kolejka zdjęć IndexedDB v4 po rollbacku (24.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| PH-1362-V4 | FIXED-UNVERIFIED | 13.61 otwierało wawis-mobile-photo-queue w v3; telefony po 13.42–13.48 mają v4 → VersionError: brak zapisu, brak POST do Storage, nameplate.save.verify.timeout (Paweł 23.10), zdjęcia Kacpra nie wysłane. 13.62 otwiera bez wersji, nigdy nie obniża. Test S03/S15/S16. |
| PH-1362-FUTURE | FIXED-UNVERIFIED | Baza w wersji wyższej niż 4 działa bez obniżania. Test S04/S12. |
| PH-1362-FALSE-SAVED | FIXED-UNVERIFIED | „Zapisano na telefonie” tylko po commit transakcji; brak miejsca offline → okno otwarte z przyczyną, online → wysyłka z pamięci. Test S05/S06/S10. |
| PH-1362-BLOCKED | FIXED-UNVERIFIED | Zablokowana baza: limit czasu, kod PHOTO_QUEUE_BLOCKED, brak fałszywej pustej kolejki. Test S07. |
| PH-1362-REPAIR | FIXED-UNVERIFIED | „Napraw kolejkę zdjęć”: dwa potwierdzenia, usuwa wyłącznie wawis-mobile-photo-queue, sukces tylko po ponownym odczycie pustej kolejki; blokada → brak deklaracji sukcesu. Test S11–S13 + mobile-photo-queue-repair-v1362. |
| PH-1362-HOLD | FIXED-UNVERIFIED | Pierwsza wersja 13.62 (815beb8) po starcie online automatycznie wysyłała stare zdjęcia z bazy v4 zanim użytkownik mógł je usunąć (RED S03/S17/S19 na 815beb8). Teraz wstrzymane do decyzji. Test S03/S17/S19 + mobile-photo-queue-legacy-hold-v1362 (dev i build). |
| PH-1362-ROLLBACK | FIXED-UNVERIFIED | 815beb8 podnosiło v3 do v4 — powrót do 13.61 dawałby VersionError na wszystkich telefonach (RED S18). Teraz v3 pozostaje v3, nowe instalacje v3. Test S18. |
| PH-1362-RETRY | REGRESSION | Utrata internetu, 400/503, awaryjna wysyłka 13.55. Test S08/S09/S14. |
| PH-1362-IOS0B | OPEN | HTTP 400 „No content provided” (multipart 0 B) z iOS także w 13.61; ponowienia kończą się 200. Diagnoza: docs/iphone-test-v1362.md, poza zakresem 13.62. |
| PH-1362-LIVE | EXTERNAL | Fizyczny iPhone z bazą v4 (Safari i PWA): plik w Storage > 0 B i rekord photos potwierdzone SELECT. |

## PROTOCOL-FINISH-1357 — przypomnienie na mobilnym Administratorze (23.10.2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| PF-1357-ADMIN | FIXED-UNVERIFIED | W 13.56 warunek !isAdmin ukrywał okno. W 13.57 usunięto go z onSaved, onClose i widoczności ConfirmActionModal. |
| PF-1357-SIGN | FIXED-UNVERIFIED | Po zapisaniu protokołu i zamknięciu okna status W trakcie oraz jednorazowe przypomnienie także na koncie Administrator. Test Playwright. |
| PF-1357-NO | FIXED-UNVERIFIED | Administrator „Jeszcze nie”: montaż pozostaje W trakcie, poprzedni protokół otwarty ponownie nie pokazuje przypomnienia. Test Playwright. |
| PF-1357-YES | FIXED-UNVERIFIED | Administrator „Zakończ montaż” korzysta z istniejącego updateStatus oraz walidacji urządzeń, protokołu i DB. Test Playwright. |
| PF-1357-STAFF | REGRESSION | Istniejące scenariusze pracownika z 13.56 pozostają w pakiecie testów. |
| PF-1357-LIVE | EXTERNAL | Na produkcji zweryfikować wersję 13.57, nowo zapisany PDF, oba przyciski i zachowanie statusu. |


## PROTOCOL-FINISH-1356 — przypomnienie po podpisaniu (23 października 2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| PF-1356-SAVE | FIXED-UNVERIFIED | Tylko udany zapis PDF z prawidłowym signed_at/storage_path/file_size_bytes uzbraja przypomnienie. |
| PF-1356-NO | FIXED-UNVERIFIED | „Jeszcze nie” pozostawia status W trakcie, test Playwright worker. |
| PF-1356-YES | FIXED-UNVERIFIED | „Zakończ montaż” uruchamia istniejącą updateStatus, bez pominięcia DB/RLS i sprawdzenia tabliczek, test Playwright worker. |
| PF-1356-ONCE | FIXED-UNVERIFIED | Jednorazowo przy zamknięciu nowego protokołu; bez popupu po otwarciu starego PDF, anulowanym zapisie i przełączeniu montażu. |
| PF-1356-REG | EXTERNAL | W produkcji sprawdzić podpis pracownika w trwającym montażu; „Jeszcze nie” i „Zakończ montaż”. |


## NAMEPLATES-1355 — opóźniona odpowiedź iPhone/LTE (23 października 2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| NP-1355-VERIFY | FIXED-UNVERIFIED | WAWIS ponawia odczyt tej samej tożsamości zdjęcia po 8s timeout; test symulujący opóźnienie pierwszej próby i sukces drugiej. |
| NP-1355-QUEUE | FIXED-UNVERIFIED | Wznawianie używa pierwotnego upload_key i storage_path, bez reuploadu zdjęcia z obecnej listy sukcesów. Testy smoke-mobile-photo-idempotency oraz smoke-mobile-nameplate-save-resilience. |
| NP-1355-OFFLINE | FIXED-UNVERIFIED | Brak serwera nie oznacza potwierdzenia i nie zamyka formularza; zdjęcia pozostają w IndexedDB. Test offline i AbortError. |
| NP-1355-SAFETY | FIXED-UNVERIFIED | Protokół i Zakończ nadal wymagają potwierdzonych kompletnych JW/JZ. Bez zmian faktur i backendu. |
| NP-1355-LIVE | EXTERNAL | Po wdrożeniu sprawdzić 13.55 na iPhonie z kontrolowanym przejściem online/offline, dodać komplet JW/JZ bez duplikatów, wykonać protokół. |


## FAKTUROWNIA-1353 — identyfikacja wystawionej faktury po ID (23 października 2026)

| ID | Stan przed CI | Dowód i zabezpieczenia |
|---|---|---|
| FAK-1353-ID | FIXED-UNVERIFIED | Dokładny GET /invoices/:id.json z ID podanym przez administratora, a nie zawodny filtr numeru. |
| FAK-1353-SECURITY | FIXED-UNVERIFIED | Serwerowa kontrola aktywnego administratora, NIP, client_id z prepare, OID, VAT/status, oraz chronione RPC przypisania i globalna unikatowość. |
| FAK-1353-NOWRITES | FIXED-UNVERIFIED | Test funkcji: wyszukiwanie wyłącznie przez GET bez POST/PUT do Fakturowni. |
| FAK-1353-LIVE | EXTERNAL | Na WAWIS 13.53 wpisz ID:584755572 w montażu TESTEX i zweryfikuj status oraz numer. |


## PROTOCOL-1352 — przesunięta pierwsza kreska po obrocie iPhone'a (23 października 2026)

| ID | Stan przed CI | Reproduktor / zabezpieczenia |
|---|---|---|
| PROTOCOL-1352-FIRST-INK | FIXED-UNVERIFIED | Playwright: otwarcie podpisu, zmiana szerokości canvas, powrót, pierwsza kreska 13px od lewej i odczyt minX bez użycia Wyczyść podpis. |
| PROTOCOL-1352-RESIZE-KEEP | FIXED-UNVERIFIED | Playwright: kolejna zmiana wielkości canvas nie kasuje już narysowanej kreski. |
| PROTOCOL-1352-SMOKE | FIXED-UNVERIFIED | Smoke CSS+JS sprawdza zgodność bitmapy z rect, ResizeObserver i obsługę pierwszego dotknięcia; zachowane czyszczenie i proporcje. |
| PROTOCOL-1352-IPHONETOUCH | EXTERNAL | Test rzeczywistego iPhone Safari/PWA: po obrocie pierwsza kreska zaczyna się z lewej strony bez czyszczenia, podpis poprawny w PDF. |


## PROTOCOL-1351 — za duże przyciski w poziomym ekranie podpisu iPhone (23 października 2026)

| ID | Stan przed CI | Reproduktor / zabezpieczenia |
|---|---|---|
| PROTOCOL-1351-LANDSCAPE | FIXED-UNVERIFIED | Playwright w `tests/e2e/mobile-protocol-test.spec.js`: 844×390 i 667×375, zmniejszone przyciski 44 px, pełna widoczność i większa przestrzeń na podpis. |
| PROTOCOL-1351-PORTRAIT | FIXED-UNVERIFIED | Playwright: w pionie 390×844 przyciski zachowują oryginalną wysokość minimum 52 px; CSS kompaktowy aktywuje się tylko w poziomie i na dotykowym ekranie. |
| PROTOCOL-1351-SMOKE | FIXED-UNVERIFIED | `scripts/smoke-mobile-protocol-layout-v984.cjs`: stała ochrona selektorów CSS i minimalnej powierzchni przycisków. |
| PROTOCOL-1351-IPHONE | EXTERNAL | Ostateczna kontrola dotykowa przez użytkownika w prawdziwym Safari na iPhonie, po wdrożeniu. |


## PROTOCOL-1350 — podpis w pionie po obrocie iPhone'a (23 października 2026)

| ID | Stan przed CI | Reproduktor / zabezpieczenia |
|---|---|---|
| PROTOCOL-1350-PORTRAIT | FIXED-UNVERIFIED | `scripts/smoke-protocol-signature-orientation-v1350.mjs`: obraz pionowy jest obracany tylko w PDF, prawidłowy poziomy bez zmian. |
| PROTOCOL-1350-MANUAL | FIXED-UNVERIFIED | Test obrotu 0/90/180/270; podgląd i ręczny wybór. |
| PROTOCOL-1350-ORIGINAL | FIXED-UNVERIFIED | Test zapisuje do Storage wyłącznie oryginalne `signatureDataUrl`, nie bitmapę po obrocie; historia i reuse pozostają. |
| PROTOCOL-1350-LIVE | EXTERNAL | Fizyczny iPhone i podgląd PDF, w tym montaż pana Sokołowskiego po zatwierdzeniu poprawionego pliku przez administratora. |

## MOBILE-1328 — AI po rozbieżności SN (19 października 2026)

| ID | Stan przed CI | Reproduktor / zabezpieczenia |
|---|---|---|
| MOBILE-1328-ESCALATE | FIXED-UNVERIFIED | `scripts/smoke-nameplate-serial-dual-v1327.mjs`: niezgodny lub pojedynczy odczyt Code128/OCR kieruje do AI w trybie visual_only; dwa zgodne niezależne źródła nie uruchamiają dodatkowego AI. |
| MOBILE-1328-BLIND | FIXED-UNVERIFIED | API ignoruje podpowiedzi barcodeValues/barcodeDetections w visual_only, a klient nie wysyła ich w tym trybie. |
| MOBILE-1328-RESOLVE | FIXED-UNVERIFIED | Ten sam test: AI ze zgodnym numerem, wysoką pewnością, bez niepewnych znaków i jawną transkrypcją S/N daje automatyczne rozstrzygnięcie. |
| MOBILE-1328-MANUAL | FIXED-UNVERIFIED | AI niepewna, inny numer, brak nadruku, brak odpowiedzi lub zgadywanie: bez automatycznej akceptacji; konieczna ręczna kontrola. |
| MOBILE-1328-LIVE | EXTERNAL | Potwierdzić działanie na rzeczywistym iPhonie i tabliczce w wersji 13.28. |


## MOBILE-1327 — ten sam obraz, rozbieżne odczyty numeru SN (19 października 2026)

| ID | Stan przed CI | Reproduktor / zabezpieczenia |
|---|---|---|
| MOBILE-1327-DOUBLE | FIXED-UNVERIFIED | `scripts/smoke-nameplate-serial-dual-v1327.mjs`: rozpoznanie numeru przez Code 128 i OCR niezależnie, dokładny wynik obydwu metod oznacza automatyczne potwierdzenie. |
| MOBILE-1327-CONFLICT | FIXED-UNVERIFIED | Ten sam test: dwa rozbieżne kandydaty nie wypełniają pola SN, oba są widoczne; wymagane ręczne wpisanie i potwierdzenie ze zdjęcia. |
| MOBILE-1327-WEAK | FIXED-UNVERIFIED | Ten sam test: OCR z jedną próbą/bez etykiety/niska pewność lub jeden czytnik/AI nie są błędnie pokazywane jako podwójnie potwierdzone. |
| MOBILE-1327-MOBILE | FIXED-UNVERIFIED | `tests/e2e/mobile-serial-scanner.spec.js`: ręczna akceptacja SN jest zablokowana bez zaznaczenia kontroli. |
| MOBILE-1327-LIVE | EXTERNAL | Po wdrożeniu sprawdzić na rzeczywistej tabliczce Code 128, odczyt nadruku, ostrzeżenie i numer 13.27 na fizycznym iPhonie. |


## MOBILE-1326 — różne serie JW/JZ (19 października 2026)

| ID | Stan przed CI | Reproduktor / zabezpieczenia |
|---|---|---|
| MOBILE-1326-SAVE | FIXED-UNVERIFIED | `tests/e2e/mobile-serial-scanner.spec.js`: zapis JW Rotenso Imoto + JZ Rotenso Versu Mirror wymaga dwóch świadomych kroków; można wrócić do edycji bez zapisu. |
| MOBILE-1326-FINISH | FIXED-UNVERIFIED | `scripts/smoke-p1-data-integrity-v1261.mjs`: shared validator blokuje mismatch domyślnie, przy jawnym wyjątku przepuszcza Imoto/Versu Mirror, ale nadal blokuje brak JW i JZ. |
| MOBILE-1326-LIVE | EXTERNAL | Po zielonym CI i Vercel READY sprawdzić na fizycznym iPhonie przycisk potwierdzenia tabliczki, zapis oraz niezależną zgodę przy zakończeniu; potwierdzić wersję 13.26. |


Ten plik jest trwałym rejestrem potwierdzonych błędów i testów, które mają zapobiegać ich powrotowi.

## UI-DESKTOP-1320 — kod pocztowy w tabelach Montaże (12 października 2026)

| ID | Stan przed CI | Reproduktor / zabezpieczenia |
|---|---|---|
| UI-DESKTOP-1320-ADDRESS | FIXED-UNVERIFIED | `scripts/smoke-desktop-jobs-layout-width.cjs`: uruchomienie `formatDesktopJobsTableAddress` na rzeczywistych przykładach dla W trakcie, Niezrealizowane i Zakończone, kontrprzykłady brak kodu, pusty adres, nazwa ulicy zawierająca liczby, status Nowe niezmieniony. |
| UI-DESKTOP-1320-VISUAL | REQUIRED | Desktopowe E2E w PR CI + potwierdzenie produkcyjnego wyglądu tabeli po Vercel READY. |

## Zasada

- Każdy potwierdzony błąd otrzymuje stabilne ID.
- Przed oznaczeniem jako CLOSED musi istnieć wykonywalny test regresyjny odtwarzający mechanizm błędu.
- Test pozostaje w stałych grupach CI również po wdrożeniu poprawki.
- Jeżeli problem wymagał sekwencji zdarzeń, dużego fixture, race condition albo konkretnego stanu UI, reproduktor musi zachować ten warunek.
- Dowód zamknięcia wskazuje konkretny plik testu; samo `assert.match` źródła nie wystarcza dla błędu funkcjonalnego.

## Faktury — FAKT-1283 (9 października 2026)

| ID | Stan przed CI | Reproduktor / zabezpieczenia |
|---|---|---|
| FAKT-1283-QUANTITY | FIXED-UNVERIFIED | `scripts/smoke-fakturownia-prefill-v1208.cjs`: pierwsza pozycja ma dosłownie `invoice[positions][0][quantity]=1`. |
| FAKT-1283-PREPARE | FIXED-UNVERIFIED | `scripts/smoke-fakturownia-auto-v1280.mjs`: mock prawdziwej Edge Function sprawdza URL formularza i ilość dokładnie `1`. |
| FAKT-1283-PRICE-GUARD | FIXED-UNVERIFIED | Brak pól cen netto/brutto i sumy faktury oraz jakiegokolwiek tworzenia faktur przez API. |
| FAKT-1283-NONREGRESSION | REQUIRED | Pełne testy WAWIS, Fakturownia v12.80–12.82, Podwójna sesja PG, Playwright i Closure Gate. |
| FAKT-1283-LIVE | EXTERNAL | Przeglądarka Fakturowni: po „Wystaw fakturę” sprawdzić, czy pole ilości faktycznie wyświetla `1`; dokument zapisuje wyłącznie użytkownik. |

## Faktury — FAKT-1282 (9 października 2026)

| ID | Stan przed CI | Reproduktor / zabezpieczenia |
|---|---|---|
| FAKT-1282-GUS-NAME | FIXED-UNVERIFIED | `scripts/smoke-fakturownia-link-v1277.mjs`: firma BRYLANT, skrócona nazwa WAWIS i pełna GUS, inny kod, zgodny poprawny NIP → poprawne rozpoznanie. |
| FAKT-1282-GUS-AUTO | FIXED-UNVERIFIED | `scripts/smoke-fakturownia-auto-v1280.mjs`: serwerowy snapshot i nowa faktura VAT z pełną nazwą GUS → automatyczne potwierdzenie. |
| FAKT-1282-NIP-REFUSE | FIXED-UNVERIFIED | Inny lub brakujący NIP firmy blokowane; osoby prywatne nadal wymagają zgodnych danych i adresu. |
| FAKT-1282-LIVE | EXTERNAL | Odbiór istniejącej faktury BRYLANT przez administratora; bez zmian płatności. |

## Faktury — FAKT-1281 (9 października 2026)

| ID | Stan przed CI | Testy i warunki |
|---|---|---|
| FAKT-1281-SUCCESS-FAST | FIXED-UNVERIFIED | `scripts/smoke-fakturownia-auto-v1280.mjs`: po znalezieniu jednej nowej wystawionej faktury bez OID zwracamy `VERIFIED` i nie odpytujemy o kandydatów do ręcznego powiązania. |
| FAKT-1281-CUSTOMER-FAST | FIXED-UNVERIFIED | Ten sam test: po zapisaniu snapshotu klienta nie ma zbędnego GET `/clients.json` podczas weryfikacji, w razie braku snapshotu pozostała wcześniejsza ścieżka. |
| FAKT-1281-EMERGENCY | FIXED-UNVERIFIED | `scripts/smoke-fakturownia-v1281.mjs`: przyciski awaryjne domyślnie schowane i odtwarzane przez dostępny dla administratora przycisk „Opcje awaryjne”. |
| FAKT-1281-SAFETY | REQUIRED | Wszystkie dotychczasowe scenariusze 12.80: dwa dokumenty, inny klient/instalacja, konflikt, brak OID, duplikat ID. |
| FAKT-1281-LIVE | EXTERNAL | Rzeczywisty pomiar czasu na następnej fakturze po wdrożeniu, bez obietnicy konkretnej liczby sekund. |

## Faktury — FAKT-1280 (9 października 2026)

| ID | Stan przed CI | Reproduktor / zabezpieczenia |
|---|---|---|
| FAKT-1280-SNAPSHOT | FIXED-UNVERIFIED | `scripts/smoke-fakturownia-auto-v1280.mjs`: trwały zapis istniejących faktur przy otwarciu formularza; sprawdzenie pending po przeładowaniu. |
| FAKT-1280-ONE-INVOICE | FIXED-UNVERIFIED | Po wystawieniu jednego nowego dokumentu VAT brak OID nie blokuje automatycznego potwierdzenia. |
| FAKT-1280-SAFETY | FIXED-UNVERIFIED | Odmowa przy 2 nowych fakturach, kolizjach tego samego klienta, zmianie nabywcy, błędnym adresie, już przypisanym ID, starym dokumencie lub wygaśnięciu okna. |
| FAKT-1280-LIVE | EXTERNAL | Rzeczywista faktura wystawiona/drukowana w Fakturowni musi automatycznie dostać status wystawiona po powrocie do WAWIS. |

## Faktury — FAKT-1279 (9 października 2026)

| ID | Stan przed CI | Reproduktor / zabezpieczenia |
|---|---|---|
| FAKT-1279-CLIENT-ID | FIXED-UNVERIFIED | `scripts/smoke-fakturownia-link-v1277.mjs`: istniejąca faktura klienta bez external_id, nadal widoczna po odczycie buyer_name+adres. |
| FAKT-1279-INVOICE-BUYER | FIXED-UNVERIFIED | Dokładne dopasowanie nazwy, ulicy/numeru oraz miejscowości/kodu i NIP; odrzucanie pomyłek adresowych. |
| FAKT-1279-EXPLICIT-ADMIN | FIXED-UNVERIFIED | Bez OID tylko propozycja numeru, ponowna walidacja przy zatwierdzaniu i istniejące RPC SQL unikatowości. |
| FAKT-1279-LIVE | EXTERNAL | Potwierdzenie na rzeczywistych dokumentach przez administratora. |

## Faktury — FAKT-1278 (9 października 2026)

| ID | Stan przed CI | Reproduktor / zabezpieczenia |
|---|---|---|
| FAKT-1278-OID-MISSING | FIXED-UNVERIFIED | `scripts/smoke-fakturownia-link-v1277.mjs`: rzeczywisty kod Edge, klient z unikatowym external_id, wystawiona faktura bez OID wyświetlana jako kandydat, bez automatycznego potwierdzenia. |
| FAKT-1278-WRONG-JOB | FIXED-UNVERIFIED | Ten sam test: obcy OID, inny klient, proforma, szkic, niejednoznaczna kartoteka, faktura powiązana z innym montażem — wszystkie wykluczone. |
| FAKT-1278-ADMIN-ACK | FIXED-UNVERIFIED | UI pokazuje numer i wymaga osobnego kliknięcia administratora; końcowe RPC z unikatowym invoice ID chroni przed duplikacją. |
| FAKT-1278-LIVE | EXTERNAL | Weryfikacja rzeczywistych dokumentów przez administratora. |

## Faktury — FAKT-1277 (9 października 2026)

| ID | Stan przed CI | Reproduktor / blokady |
|---|---|---|
| FAKT-1277-AUTO-REASON | FIXED-UNVERIFIED | `scripts/smoke-fakturownia-link-v1277.mjs`: brak OID zwraca powód; WAWIS wyświetla go oraz umożliwia ponowienie kontroli. |
| FAKT-1277-MANUAL-LINK | FIXED-UNVERIFIED | Ten sam test wykonuje Edge Handler z atrapą Fakturowni: numer, klient external_id, status VAT, obcy OID i brak dopasowania. |
| FAKT-1277-UNIQUE-ID | FIXED-UNVERIFIED | `scripts/smoke-fakturownia-p0-v1260.mjs`: kontrola SQL gwarantuje, że ID faktury nie może trafić do dwóch montaży. |
| FAKT-1277-LIVE | EXTERNAL | Rzeczywiste wystawienie nowych faktur przez administratora i sprawdzenie poprawnego wyświetlenia statusu. Testy automatyczne nie wystawiają realnych dokumentów. |

Bez zmian w oznaczeniach płatności. Do CLOSED: zielone CI dokładnego SHA i test na rzeczywistej fakturze.

## Statusy

- OPEN — błąd potwierdzony, brak kompletnej poprawki/testu.
- FIXED-UNVERIFIED — poprawka istnieje, ale Closure Gate nie potwierdził jeszcze pełnego scenariusza.
- CLOSED — poprawka i trwały test regresyjny przeszły Closure Gate.

## Audyt Codexa 12.72 — pakiet 4 C7–C10 (12.76)

| ID | Stan przed CI | Reproduktor / ograniczenie |
|---|---|---|
| CODEX-CI-PG-READY | FIXED-UNVERIFIED | `scripts/smoke-postgres-readiness-v1276.mjs`: runtime symuluje pg_isready=true zanim baza istnieje, wymaga faktycznego SELECT 1 i odmowy po 40 nieudanych próbach. Odbiór: pełne niezależne PostgreSQL A/B w zielonym CI. |


| ID | Stan przed CI | Reproduktor / ograniczenie |
|---|---|---|
| CODEX-DIAG-C7 | FIXED-UNVERIFIED | `scripts/smoke-diagnostics-package4-v1276.mjs` wykonuje rzeczywisty mobilny handler dla `ok:false`, partial i success oraz desktopowy `refreshServerData` z timeout/empty/unavailable; zachowuje ostatni poprawny stan ze znakiem stale. |
| CODEX-DIAG-C8 | FIXED-UNVERIFIED | Ten sam runtime smoke wykonuje wczesny inline boot observer i scenariusz błędu modułu, testuje fallback i filtruje PII; fizyczny biały ekran iPhone/Safari = EXTERNAL. |
| CODEX-DIAG-C9 | PARTIAL / EXTERNAL | Wykonawcze agregaty zdjęć i operacji offline, właściciel bieżącej sesji, raport bez identyfikatorów i treści; pełne potwierdzenia ACK i correlation ID każdej operacji nie są dodane (istniejące Centrum synchronizacji). |
| CODEX-DIAG-C10 | PARTIAL / EXTERNAL | Wykonawczy kontrprzykład przyjęto-u-dostawcy ≠ wyświetlono-na-telefonie; bez nowego backendu receipts i bez realnego iPhone. |

Do CLOSED wymagane są: aktualny zielony CI dokładnego HEAD PR, Closure Gate, oba E2E, dwusesyjny PostgreSQL i build, a do twierdzenia o dostawie PUSH także rzeczywiste potwierdzenia urządzenia. Nie wysyłać PUSH/SMS/faktur w testach bez jawnej zgody.

## Audyt Codexa — pakiet 3 Closure Gate (12.75), G1/G2 + C13

Potwierdzone przed zmianą:
- Dwa kontrakty `groups=getReleaseGroups('full')` i `pr_groups=selectDomainGroups` dla `critical` mogły być rozbieżne. PR wykonywał `pr_groups`, a pełniejsza lista pojawiała się w klasyfikatorze; nie była twardą gwarancją wykonania.
- Przebieg na PR mógł przechowywać w dowodach `GITHUB_SHA` wskazujące syntetyczny merge GitHub zamiast jawnie potwierdzać konkretny `pull_request.head.sha`. Brak odrębnego porównania źródłowego HEAD.
- Aktywny ruleset GitHub `Wawis` (id 23334033, sprawdzony 2026-10-09) już wymaga `targeted-checks`, PR i strict-status-checks dla domyślnej gałęzi. Zmiana ochrony repozytorium nie jest potrzebna.

Zasady końcowe:
- `groups` = `pr_groups` dla wszystkich profili, bez deklarowania pełnego uruchomienia, gdy CI działa tylko selektywnie.
- Zmiana samej bramki/test runnera/CI wymusza `getReleaseGroups('full')`; wspólne moduły obejmują obie platformy i potrzebne regresje domeny. CSS-only pozostaje ścieżką szybką; optymalizację P2 pomijania SQL/ZIP dla innych zmian odłożono do czasu wiarygodnego porównania pokrycia.
- CI pobiera źródłowy PR HEAD i wymaga jego zgodności z `git rev-parse HEAD` oraz `git_head_sha` dowodów grouped/E2E; `GITHUB_SHA`, `GITHUB_RUN_ID`, `GITHUB_RUN_ATTEMPT` pozostają weryfikowane.
- Gate i runner osobno rekonstruują zakres z oryginalnego diff i odrzucają podmieniony `impact`.

| ID | Stan | Reprodukcja i trwały test |
|---|---|---|
| CODEX-CLOSURE-G1 | gotowe do CI | `scripts/smoke-closure-integrity-v1275.cjs`: przykłady globalnej zmiany bramki, współdzielonej diagnostyki, specyficznego SMS i CSS, nie można zawęzić `groups/pr_groups`. |
| CODEX-CLOSURE-G2 | gotowe do CI | ten sam skrypt: niezależna kontrola podmienionego `release-impact.json`, obcego grouped/E2E HEAD, podmienionych `effective_files` i `all_passed=false`; niedopuszczenie do runnera. |
| CODEX-CLOSURE-C13 | częściowo / świadomie ograniczone | istniejący profil `fast-ui` zachowany bez Playwright i pełnych SQL. Nie rozluźniono krytycznych testów dla innych zmian bez pomiarów. |
| CODEX-GITHUB-RULESET | stan zweryfikowany odczytem API | `https://github.com/wawis-klima/wawis/rules/23334033` — aktywny `targeted-checks`, PR, strict policy. |

Odbiór wydania wymaga zielonego pełnego CI dla aktualnego HEAD PR, Closure Gate, Playwright mobile/desktop, dwusesyjnego PostgreSQL i build, następnie potwierdzonego merge/Vercel/wersji 12.75. Historyczne dowody nie wystarczają. Bramka nadal nie zastępuje ręcznego sprawdzenia realnych telefonów/PUSH.

## Audyt Codexa 12.72 — P1 diagnostyka, pakiet 2 (12.74)

Zgłoszenia C3/C4 — reprodukcje wymagane przed naprawą (RED) i po naprawie (GREEN):

| ID | Mechanizm / priorytet | Stan po weryfikacji | Test i dowód |
|---|---|---|---|
| CODEX-DIAG-D8 | P1, pracownik dostawał 42501 na INSERT ON CONFLICT mimo INSERT-own + brak SELECT-own | CLOSED dla kontraktu SQL; fizyczny klient PostgREST: EXTERNAL | `scripts/smoke-diagnostic-worker-rls-v1274.mjs` — PGlite rzeczywiste SQL 42501 przed/INSERT+retry po migracji; B/anon odrzuceni, admin ma odczyt. Migracja `20261008200351_diagnostic_worker_upsert_rls_v1274.sql` zastosowana i potwierdzona odczytem produkcyjnego `pg_policies` / `schema_migrations`. |
| CODEX-DIAG-D2 | P1, spóźniony ACK nadpisywał nowy zapis z in-flight | CLOSED dla lokalnego wyścigu | `scripts/smoke-diagnostics-ingest-queue-v1274.mjs` — wykonawcze dodanie w czasie await, ACK per ID, rozdzielenie kont, jeden flush na sesję, idempotentny retry, mobile i desktop. |
| CODEX-DIAG-D5 | P1, 300 info wypierało niewysłany błąd i najnowsze 30 głodziło starsze | CLOSED dla kontraktu kolejki 300 | ten sam test — 350 zdarzeń info po niesynchronizowanym błędzie, zachowany error, limit 300, licznik dropped, 30 najstarszych i kolejna porcja. |
| CODEX-DIAG-RLS-STATE | P1, odmowa 42501 z nazwą tabeli była ukrywana jako 'unavailable' | CLOSED dla mapowania klienta | ten sam test — jawny `errorCode=42501`, status `error`, brak ACK przy odmowie i udany retry. |

Dowód automatyczny: [PR #297](https://github.com/wawis-klima/wawis/pull/297); [wstępny kompletny przebieg CI #37835981482](https://github.com/wawis-klima/wawis/actions/runs/37835981482) — wszystkie regresje, PostgreSQL 2 sesje, Playwright mobile/desktop, Closure Gate i build PASS. Nazwa pliku migracji została później dopasowana do rzeczywistego identyfikatora Supabase; **końcowy przebieg CI dla HEAD PR po tej zmianie nadal musi być GREEN przed merge.**

Kontrola w produkcji: zastosowano migrację z ID 20261008200351. `SELECT` own-only dla pracownika istnieje obok admin-only, `INSERT` own-only pozostaje, brak pracowniczego UPDATE/DELETE. Nie sprawdzono jeszcze realnego żądania PostgREST zalogowanego pracownika; ten punkt pozostaje EXTERNAL, a sama cisza w telemetrii nie będzie przedstawiana jako potwierdzenie poprawnej wysyłki.

Nie zamykamy tym pakietem tematów C5–C13 (Closure Gate, startup, PUSH, widoki i koszty). P0 D1/D3 nadal są w regresjach i muszą przechodzić na każdym releasie.

## Audyt Codexa 12.72 — P0 diagnostyka, pakiet 1 (12.73)

Red (dowody oryginalne Codexa, syntetyczne fixture, bez produkcyjnych danych):
- D1: lokalny Error.message/stack zachowywał nazwisko, adres lub tekst Bearer; brak skutecznej sanitacji również w eksporcie.
- D3: jedna wspólna historia localStorage po logout/login pozwalała odczytać/wysłać wpisy A jako B, a spóźniony ACK mógł nadpisać zapis nowego konta.

Green (wykonywalny reproduktor): `scripts/smoke-diagnostics-p0-privacy-v1273.mjs` w grupie `core` (`scripts/test-groups.cjs`). Wykonuje rzeczywiste oba moduły loggerów i izolacji, testuje sekret/PII w localStorage i raporcie, migrację starego bufora fail-closed, przełączenie konta, logout/login, nieprawidłowego ownera i powrót ACK z poprzedniej sesji. `scripts/smoke-diagnostic-report.cjs` uaktualniono, aby wymagał schematu, nie samego regexu.

Dowód CI: [PR #296](https://github.com/wawis-klima/wawis/pull/296), [WAWIS PR checks run 37832603971](https://github.com/wawis-klima/wawis/actions/runs/37832603971): regresje, PostgreSQL na dwóch sesjach, Playwright mobile/desktop, Closure Gate i build — PASS. Ostateczny merge/deployment musi nadal potwierdzić wersję 12.73.

| ID | Priorytet | Mechanizm | Status | Trwała regresja i warunek |
|---|---|---|---|---|
| CODEX-DIAG-D1 | P0 | Dowolny Error.message/stack, komentarz/adres/token w lokalnym logu i eksporcie | CLOSED | `scripts/smoke-diagnostics-p0-privacy-v1273.mjs`; brak PII/sekretów w localStorage, raporcie i centralnym schemacie |
| CODEX-DIAG-D3 | P0 | Jeden nieprzypisany bufor może mieszać konta po logout/login i przy spóźnionym ACK | CLOSED | ten sam wykonywalny test; A nieczytelny dla B, A nigdy nie raportuje jako B, konta mają właściwą generację sesji |

Pozostałe z audytu Codexa (D2/D5, D8, G1/G2, etapy startu/PUSH) nie są tu zamykane. To osobne pakiety; sukces P0 nie jest dowodem naprawy RLS/upsert, wyścigu ACK między wpisami tego samego konta ani produkcyjnego odbioru PUSH.

## Audyt SMS — zamknięcie 2026-10-06

Dowód wspólny dla poniższych pozycji:
- PR #276, finalny WAWIS PR checks run 755,
- `closure-gate-result.json = GO`,
- profil `critical`, zakres `full`,
- 121/121 komend regresyjnych PASS,
- Playwright mobile PASS,
- Playwright desktop PASS,
- artefakt `wawis-closure-evidence-276-1`,
- dwusesyjny PostgreSQL normal claim: PID 1233461 wygrał, PID 1233462 bez claimu,
- dwusesyjny PostgreSQL retry: PID 1233472 `ok=true`, PID 1233476 `retry_claim_exists`, dokładnie 1 claim retry,
- syntetyczny fixture po teście: 0 claimów / 0 logów / 0 jobs.

| ID | Priorytet | Mechanizm | Status | Trwały reproduktor / dowód |
|---|---|---|---|---|
| SMS-01 | P1 | A error → retry B error → następny retry blokowany jako `group_already_sent` | CLOSED | `scripts/smoke-sms-retry-chain-v1257.mjs` + `scripts/smoke-sms-retry-lifecycle-v1257.mjs`; A→B→C retry przechodzi |
| SMS-02 | P1 | różni kontrahenci ze wspólnym numerem docelowym łączeni przez frontend/licznik | CLOSED | `scripts/smoke-sms-customer-identity-pagination-v1257.mjs` + `scripts/smoke-sms-identity-pagination-v1257.mjs`; 2 contractor_id + 1 numer pozostają 2 klientami |
| SMS-03 | P1 | niepełny odczyt `jobs` przy >1000 rekordów | CLOSED | te same testy identity/pagination; 1201 jobs, zakresy 0–499 / 500–999 / 1000–1499 |
| SMS-04 | P2 | komunikat częściowego delete znikał po silent reload | CLOSED | `scripts/smoke-sms-ui-flow-closure-v1257.mjs` + `scripts/smoke-sms-ui-flow-v1257.mjs`; raport jest ustawiany po refreshu |
| SMS-05 | P2 | historia po wysyłce otwierała się bez świeżego pobrania strony | CLOSED | te same testy UI flow; po mutacji `loadFullHistoryPage(1)` wykonuje się po refreshu |
| SMS-06 | P2 | `jobs.last_sms_status` / `last_sms_log_id` mogły opisywać poprzednią próbę lub zostać przejęte przez stary callback | CLOSED | testy retry lifecycle/chain; nowa próba przejmuje wskaźnik, spóźniony callback starej próby go nie odzyskuje |

## Reguła na przyszłość

Każde kolejne potwierdzone znalezisko dopisujemy do tej tabeli lub kolejnej sekcji domenowej. Status CLOSED nadajemy dopiero po zielonym Closure Gate i zapisanym dowodzie CI. Dla race condition w bazie, gdy jest to możliwe i bezpieczne, wymagany jest dodatkowo dowód z dwóch niezależnych sesji PostgreSQL albo równoważny test rzeczywistej konkurencji.


## Końcowy pakiet 12.58 — zamknięcie P2 z audytu końcowego

| ID | Obszar | Status | Trwały dowód |
|---|---|---|---|
| FINAL-SMS-01 | historia po retry/delete z Niewysłane | CLOSED | `scripts/smoke-sms-history-mutations-v1258.mjs` + wspólny `refreshSmsMutationForVisibleHistory` |
| GATE-01 | niekompletne commands/E2E mogły przejść jako GO | CLOSED | `scripts/smoke-closure-evidence-negative-v1258.cjs`; verifier porównuje dokładny expected command set i E2E runs |
| GATE-02 | fresh rebuild kończył się na 12.56 | CLOSED | manifest zawiera migracje 12.57, `migrationCoverageFrom`, a rebuild-rehearsal failuje przy pominięciu |
| GATE-03 | PENDING regex nie egzekwował polityki | CLOSED | `scripts/smoke-release-policy-negative-v1258.cjs` |
| GATE-04 | timestampy migracji repo != produkcja | CLOSED | repo: 20261006051947/054129/054752/055831; read-only produkcja potwierdzona 1:1; `scripts/verify-supabase-migration-history-v1258.mjs` |

Dowód CI przed ustawieniem READY_FOR_MAIN:
- PR #277, run 774,
- 99/99 komend regresyjnych PASS,
- Playwright mobile PASS,
- Playwright desktop PASS,
- Closure Gate GO,
- production build PASS,
- artifact `wawis-closure-evidence-277-1`.


## SMS 12.59 — zgłoszenia produkcyjne 2026-10-06

| ID | Obszar | Mechanizm | Status | Trwały reproduktor / dowód |
|---|---|---|---|---|
| SMS-07 | usuwanie z głównej kolejki | `row.id` urządzenia/zlecenia trafiał razem z prawdziwym `sms_log.id` do anulowania; prawidłowy log znikał, a drugi identyfikator dawał fałszywy `NOT_FOUND` | CLOSED | `scripts/smoke-sms-delete-identity-v1259.mjs` + PR #278 run 783 / Closure Gate PASS |
| SMS-08 | prezentacja statusu | `pending_approval` miał zbyt długą etykietę „Oczekuje na zatwierdzenie” | CLOSED | `scripts/smoke-sms-delete-identity-v1259.mjs` + `scripts/test-sms-approval-routing.mjs` + PR #278 run 783 / Closure Gate PASS |


## P1 12.61 — integralność montażów, JW/JZ i paliwa

Dowód przed poprawką:
- PR #281, run 798,
- F03: FAIL — po niejednoznacznym błędzie zapisu retry tworzył 2 rekordy zamiast 1,
- F04: FAIL — brak wspólnej walidacji pary JW/JZ bezpośrednio przy zakończeniu,
- F05: FAIL — pełny widok paliwa kończył się na 1000 rekordach,
- F10: PASS — gotówka już wymagała kwoty > 0, a przelew dopuszczał brak kwoty.

Dowód po poprawce:
- run 809: F03/F04/F05/F10 PASS, pełne regresje PASS, Playwright mobile PASS, Playwright desktop PASS, Closure Gate PASS, production build PASS,
- produkcyjna migracja F03: `20261007062745_job_create_idempotency_v1261`,
- potwierdzone pola `jobs.create_operation_id` i `jobs.create_payload_fingerprint`,
- potwierdzony unikalny indeks `jobs_create_operation_id_uidx`,
- constraint `jobs_create_operation_metadata_consistent` ma `validated=true`.

| ID | Priorytet | Mechanizm | Status | Trwały reproduktor / dowód |
|---|---|---|---|---|
| F03 | P1 | utrata odpowiedzi po INSERT mogła spowodować drugi montaż przy ponownym zapisie | CLOSED | `scripts/smoke-p1-data-integrity-v1261.mjs`; stały `create_operation_id` + fingerprint + unikalność w DB |
| F04 | P1 | zakończenie nie ponawiało końcowej kontroli zgodności JW/JZ | CLOSED | `scripts/smoke-p1-data-integrity-v1261.mjs`; wspólna `validateJobDevicesForCompletion` w desktop/mobile |
| F05 | P1 | administracyjny raport paliwa obcinał historię do 1000 rekordów | CLOSED | `scripts/smoke-p1-data-integrity-v1261.mjs` + `smoke-fuel-module-v1014.mjs`; paginacja po 500 |
| F10 | P1 | spójność kwoty i metody płatności | CLOSED | `scripts/smoke-p1-data-integrity-v1261.mjs`; produkcyjny constraint: gotówka > 0, przelew kwota opcjonalna |


## P2 12.62 — domknięcie dzisiejszego audytu Codexa

Dowód przed poprawką:
- PR #282, run 816,
- F06: FAIL — pełne odczyty zdjęć/weryfikacji/job_access nie były stronicowane i mogły zatrzymać się na limicie API,
- F07: FAIL desktop + mobile — UPDATE statusu z wynikiem 0 rekordów był traktowany jak sukces,
- F08: FAIL desktop + mobile — retry usunięcia po utracie odpowiedzi nie miał stabilnego operation_id,
- F09: FAIL — fresh rebuild startował zbyt późno i nie obejmował aktywnych migracji z katalogu current.

Dowód po poprawce:
- run 833: pełne regresje PASS,
- Playwright mobile PASS,
- Playwright desktop PASS,
- Closure Gate PASS,
- production build PASS,
- fresh rebuild przechodzi dwukrotnie i obejmuje aktywne migracje do 12.62,
- produkcyjne migracje P2:
  - `20261007071004_p2_status_delete_idempotency_v1262`,
  - `20261007071856_p2_restore_snapshot_integrity_v1262`.

| ID | Priorytet | Mechanizm | Status | Trwały reproduktor / dowód |
|---|---|---|---|---|
| F06 | P2 | niepaginowane odczyty metadanych mogły pominąć rekordy po przekroczeniu limitu API | CLOSED | `scripts/smoke-p2-audit-closure-v1262.mjs`; desktop photos/nameplate/job_access i mobile job_access korzystają z pełnej paginacji |
| F07 | P2 | zmiana statusu mogła wyglądać na sukces przy 0 zmienionych rekordów lub konflikcie innej sesji | CLOSED | `scripts/smoke-p2-audit-closure-v1262.mjs`; `change_job_status_guarded` zwraca changed/already_applied/conflict/not_found |
| F08 | P2 | utrata odpowiedzi po DELETE mogła spowodować niejednoznaczny retry | CLOSED | `scripts/smoke-p2-audit-closure-v1262.mjs`; stabilny `operation_id` + `admin_delete_job_idempotent` |
| F09 | P2 | fresh rebuild nie obejmował pełnego aktualnego schematu i katalogu `migrations/current` | CLOSED | manifest + `scripts/audit-v1089/rebuild-rehearsal.mjs`; run 833, dwukrotny rebuild PASS |
| P2-RESTORE | P2 | późniejsza migracja restore mogła przyjąć uszkodzony nowy snapshot kosza | CLOSED | koperta integralności `_integrity`, validated constraint i fixture legacy/restore w pełnym rebuildzie |


## 12.64 — mobilne zwijanie szczegółów zbiornika paliwa

Zakres regresji:
- na mobile administrator zawsze widzi duży bieżący stan zbiornika,
- tekst „Liczenie od … · start 5000,00 l” nie zajmuje miejsca na mobile,
- „Wydano do aut”, „Dostawy + start” i „Dodaj dostawę” są dostępne dopiero po rozwinięciu „Szczegóły zbiornika”,
- desktop zachowuje dotychczasowy układ bez tego dodatkowego zwijania.

Trwały reproduktor: `node scripts/smoke-fuel-tank-mobile-collapse-v1264.mjs`.

## 12.63 — licznik zbiornika paliwa

Dowód przed implementacją:
- run 836: FAIL — brak eksportu `addFuelTankDelivery`, czyli licznik/dostawy nie istniały jeszcze w aplikacji.

Dowód po implementacji:
- run 852: pełne regresje PASS,
- Playwright E2E PASS,
- Closure Gate PASS,
- production build PASS,
- fresh rebuild PASS,
- produkcja: stan początkowy 5000,00 l od 2026-10-07 09:57 Europe/Warsaw,
- licznik, historia i dostawy widoczne wyłącznie dla administratora,
- pracownik nie pobiera stanu zbiornika i RLS blokuje SELECT/INSERT ruchów magazynowych poza administratorem.

| Zakres | Status | Dowód |
|---|---|---|
| Stan początkowy 5000 l | CLOSED | `20261007080329_fuel_tank_stock_v1263.sql`; produkcja = 5000,00 l |
| Automatyczne odejmowanie tankowań | CLOSED | trigger `private.sync_fuel_tank_movement()` + FK `fuel_entry_id` ON DELETE CASCADE |
| Korekta/usunięcie tankowania aktualizuje stan | CLOSED | UPSERT ruchu przy UPDATE + CASCADE przy DELETE |
| Dostawy do zbiornika | CLOSED | `admin_add_fuel_tank_movement` |
| Widoczność tylko administrator | CLOSED | UI `isAdmin`, brak pobierania dla pracownika, RLS `fuel_tank_movements_admin_select`, RPC z kontrolą admin |
| Trwała regresja | CLOSED | `scripts/smoke-fuel-tank-stock-v1263.mjs` + run 852 |

## 12.65 — potwierdzenia dostawy PUSH

Zgłoszenie produkcyjne:
- zakończenie montażu zostało poprawnie zapisane,
- Edge Function wysłała `job_completed`,
- dostawca Apple przyjął wiadomość kodem 201,
- brakowało dowodu, czy Service Worker urządzenia odebrał payload i czy `showNotification` zakończył się powodzeniem.

Trwała ochrona:
- `push_delivery_log.received_at` potwierdza odebranie payloadu przez Service Worker,
- `push_delivery_log.displayed_at` potwierdza udane `showNotification`,
- receipt wymaga pary `deliveryLogId` + losowy token; w bazie przechowywany jest tylko SHA-256 tokenu,
- błąd telemetrii nie może blokować wyświetlenia,
- `scripts/smoke-push-delivery-receipts-v1265.mjs` pilnuje kolejności received → filtr bezpieczeństwa → showNotification → displayed.

## Audyt Codexa 12.65 — odbiór po pakietach 1–3 (wydanie 12.69)

Dla każdego ustalenia obowiązuje oryginalny scenariusz z audytu Codexa z 2026-10-08. Zestaw testów jest podłączony do `scripts/test-groups.cjs`. Statusy pozostają **FIXED-UNVERIFIED** do udokumentowania finalnego CI, produkcyjnej zgodności i wskazanych oddzielnie testów staging/dostawcy/dwóch sesji PostgreSQL. Nie wolno interpretować PASS statycznego testu jako dowodu wykonania biznesowej operacji.

| ID | Priorytet | Pierwotny błąd | Status | Reproduktor |
|---|---|---|---|---|
| CODEX-P0-01 | P0 | Wspólny e-mail / różny NIP mógł prowadzić do obcego PUT; zła odpowiedź listy do niechcianego POST | FIXED-UNVERIFIED | `scripts/codex-acceptance-fakturownia-v1269.mjs`, `smoke-fakturownia-p0-v1260.mjs` |
| CODEX-P1-01 | P1 | DB dopuszczał zakończenie montażu bez JW / z wadliwymi JW1/JW3 | FIXED-UNVERIFIED | `scripts/smoke-package2-jw-jz-cycle-v1267.mjs`; SQL guard 12.69 |
| CODEX-P1-02 | P1 | Notatka B nadpisywała A z nieaktualnej karty | FIXED-UNVERIFIED | `scripts/codex-acceptance-note-sql-v1269.mjs`, `smoke-package1-integrity-v1266.mjs` |
| CODEX-P1-03 | P1 | Utrata odpowiedzi przy dostawie 100 l i retry dodawała 200 l; stary RPC nadal pozwala ominąć operation_id | FIXED-UNVERIFIED | `scripts/codex-acceptance-fuel-ui-v1269.mjs`, `scripts/codex-acceptance-fuel-old-rpc-v1269.mjs`, `smoke-package1-integrity-v1266.mjs` |
| CODEX-P1-05 | P1 | Żądanie PUSH z obcym odbiorcą wysyłało przydzielenie | FIXED-UNVERIFIED | `scripts/codex-acceptance-push-v1269.mjs` |
| CODEX-P1-06 | P1 | Dwa równoczesne żądania mogły wysłać podwójny PUSH | FIXED-UNVERIFIED | `scripts/codex-acceptance-push-v1269.mjs`, `smoke-push-recipient-dedupe-v1268.mjs` |
| CODEX-P2-01 | P2 | Oryginalny test tabliczek kończył się na .order/.range | FIXED-UNVERIFIED | `scripts/test-desktop-nameplate-overview-authority-v1150.mjs` (oryginalne asercje) + `smoke-p2-audit-closure-v1262.mjs` (2501) |

Granice dowodu: nie wykonano testu z prawdziwą Fakturownią, rzeczywistego Web Push na telefonach, testu dwóch niezależnych sesji PG ani produkcyjnego ponowienia paliwa. Wszystkie te elementy wymagają osobnego świadomego odbioru. Przyszły status CLOSED musi wskazywać konkretny numer PR, run, artefakt Closure Gate i potwierdzoną wersję produkcyjną.

