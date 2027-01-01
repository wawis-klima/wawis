## 15.85
- **Czas pracy co do minuty** (decyzja właściciela 01.01.2027): koniec zaokrąglania do kwadransa. Kto przyjdzie o 7:20 i wyjdzie o 15:20, ma równo 8 godzin.
- **Przyjście tuż przed pełną godziną liczy się od tej godziny:** przed 7:00, najwyżej 20 minut wcześniej (6:50 od 7:00, 5:50 od 6:00). 6:10 i 6:20 liczą się od przyjścia.
- **Bez spóźnień:** aplikacja nigdzie ich już nie pokazuje ani nie sumuje. Podpowiedź o zapomnianym odbiciu rano zostaje.
- **Podsumowanie miesiąca:** na górze „Miesiąca” jeden wiersz na osobę z wynikiem oraz nadwyżkami i brakami osobno. To samo jest na karcie pracownika. Nic nie przechodzi samo na następny miesiąc.
- **iPad przy wyjściu:** duży napis „Dziś przepracowane: 8 h 32 min”. Rejestrator 11.
- Baza: zmieniona treść jednej funkcji liczącej czas. Zapisane odbicia, zasady odbijania, tabele i uprawnienia bez zmian.

## 15.84
- **Powiadomienie o 7:15** (audyt 31.12.2026): w dzień roboczy administrator dostaje jedno powiadomienie, gdy iPad przy wejściu milczy ponad 15 minut albo nikt się jeszcze nie odbił. Cisza w weekendy, święta i gdy wszyscy z brelokiem lub PIN-em mają wolne.
- **Dłuższa przerwa w internecie nie kasuje odbić:** serwer przyjmuje odbicia zapisane na iPadzie do 31 dni wstecz (było 7). Zdjęcia dalej czekają 7 dni.
- **Zapomniane wyjście na iPadzie:** następnego ranka pracownik widzi „Wczoraj brak wyjścia. Zgłoś to szefowi.” aż do uzupełnienia, najwyżej 2 tygodnie.
- **Małe zdjęcia od razu w „Dziś”:** nie trzeba otwierać każdego wpisu; dotknięcie otwiera wpis z dużym zdjęciem.
- Baza: dostosowana funkcja odbicia, trzy nowe funkcje i zadanie `wawis-work-time-alert-v1584`; nowa funkcja serwera `work-time-alert`. Zapisane godziny, zasady odbijania i uprawnienia bez zmian. Rejestrator 10.

## 15.83
- **Blokada PIN-u nie do obejścia** (audyt 31.12.2026): liczą się błędne próby z ostatnich 5 minut i własny PIN ich nie zeruje. Blokada na minutę dopiero po 5 błędach, więc pojedyncze pomyłki kilku osób nie zatrzymują kolejki.
- **PIN niepodobny do cudzego:** okienko odrzuca PIN różny o jedną cyfrę albo z zamienionymi dwiema sąsiednimi, bo jedna pomyłka odbiłaby kolegę. Podpowiedź odradza rok urodzenia.
- **„PIN: przyjście / wyjście” przy godzinach** w „Dziś”, „Miesiąc” i w okienku wpisu. Po ręcznej poprawce godziny napis znika.
- **Odbicie starym PIN-em nie przepada po cichu:** gdy PIN zmieniono, a iPad nie miał internetu, w „Dziś” jest ostrzeżenie z przyciskiem „Uzupełnij”. Znika po uzupełnieniu godzin.
- Baza: dwie dodatkowe informacje w funkcji odczytu „Godzin” (`admin_work_time_overview_v1562`). Zapis odbić, tabele i uprawnienia bez zmian. Rejestrator 9.

## 15.82
- **Własny PIN** (właściciel 31.12.2026: „żeby każdy mógł zapamiętać”). „Nadaj PIN” i „Zmień” otwierają okienko, w którym administrator wpisuje 4 cyfry wybrane przez pracownika. „Wylosuj” zostaje jako pomoc.
- Dwie osoby nie mogą mieć tego samego PIN-u: okienko mówi, kto już go ma.
- Ekran iPada (rejestrator 8), baza i funkcje serwera bez zmian.

## 15.81
- **Awaryjny PIN na iPadzie** (właściciel 31.12.2026: czytnik się zawiesił i nikt by się nie odbił). Pod zegarem jest „Nie piknęło? Wpisz PIN”. Pracownik wpisuje 4 cyfry i odbija się tak samo jak brelokiem: te same zasady, zdjęcie i praca bez internetu.
- **PIN-y nadaje tylko administrator:** Godziny → Breloki i iPad → „PIN, gdy czytnik nie działa”. PIN jest losowy, można go zmienić albo usunąć. Po wycofaniu zgubionego breloka PIN działa dalej, a okienko o tym mówi.
- Błędny PIN nie wychodzi z iPada. Trzy błędne z rzędu blokują wpisywanie na minutę; breloki działają cały czas.
- Baza, funkcje serwera i uprawnienia bez zmian: PIN jest drugim numerem tej samej osoby. Nowy numer rejestratora: 8 (iPad odświeży się sam).

## 15.80
- **Pomyłkowy koniec widać od razu.** Gdy ktoś przyłoży brelok jeszcze co najmniej pół godziny po zapisanym końcu, administrator widzi przy jego godzinach „Brelok przyłożony jeszcze o 15:30”. Poprawka to jedno dotknięcie „Ustaw 7:00–15:30”. Zasada „jedno przyjście, jedno wyjście” bez zmian.
- **Zapomniane odbicie rano.** Pierwsze odbicie w dzień powszedni dopiero od 12:00: iPad zamiast „Dzień dobry” pokazuje „nie było odbicia rano, zgłoś to szefowi”, a administrator podpowiedź i przycisk „Ustaw 7:00–…”. Taki dzień nie liczy się jako spóźnienie.
- **Nikt się nie odbił do 7:30.** W dzień roboczy „Dziś” ostrzega, żeby sprawdzić ładowarkę i czytnik, jeśli iPad się łączy, a odbić nie ma.
- **Spóźnienie dopiero od 7:08.** Do 7:07 czas pracy i tak liczy się od 7:00.
- Usunięte „Dwa breloki prawie jednocześnie”: zwykła kolejka rano wyglądała jak podejrzenie. Kto się odbił, widać na zdjęciach.
- **Wydruk:** „Drukuj karty” daje kartę ewidencji każdego pracownika na osobnej stronie (od–do, czas pracy, ponad 8 h, w nocy 22:00–6:00, dni wolne). „Karta” przy nazwisku drukuje jedną osobę. Wspólna tabela to teraz „Zestawienie godzin”; do 7 osób mieści się na jednej stronie.
- Bez pustych kolumn i wierszy administratora oraz osób, które odeszły (miały godziny, a nie mają już breloka).
- Baza: treść dwóch funkcji (odczyt „Godzin” i odbicie), wyłącznie dodatkowe informacje. Zapisane godziny, tabele i uprawnienia bez zmian. Nowy numer rejestratora: 7.

## 15.79
- **iPad przy wejściu: duży napis to zawsze „Przyłóż brelok do czytnika”** (próba właściciela 31.12.2026: ekran prosił o dotknięcie, a brelok zadziałał bez niego). Po wczytaniu od nowa pod spodem jest tylko mała podpowiedź „Nic się nie dzieje? Dotknij raz ekranu”. Znika po dotknięciu albo po pierwszym odczycie.
- Nowy numer rejestratora: 6 (iPad odświeży się sam). Baza, funkcje serwera i zasady odbijania bez zmian.

## 15.78
- **„Godziny”: usuwanie wpisu nie myli się już z poprawką** (zgłoszenie właściciela 30.12.2026: „jak coś usunąłem, to zostaje”). „Usuń ten wpis” to teraz wyraźny czerwony przycisk. Po naciśnięciu zostaje samo pytanie z „Nie” i „Tak, usuń”, bez „Zapisz” obok. Powód usunięcia nie jest wymagany.
- „Zapisz” bez żadnej zmiany godzin niczego nie zapisuje i podpowiada, jak usunąć wpis. Wcześniej powstawała pusta poprawka z gwiazdką. Tak samo przy dniach wolnych.
- **Wąski telefon:** zakładki „Dziś, Miesiąc, Urlopy, Breloki i iPad” są w dwóch rzędach i nic nie ucieka już za prawą krawędź.
- Ekran iPada, baza i funkcje serwera bez zmian.

## 15.77
- **iPad przy wejściu: bez napisu „Przy odbiciu robimy zdjęcie”** (właściciel 30.12.2026). Pracownicy podpisali informację o rejestracji na terenie firmy. Same zdjęcia, przełącznik i kasowanie po 30 dniach bez zmian.
- Przy włączaniu zdjęć administrator widzi przypomnienie o informacji na piśmie i o oznaczeniu obok iPada.
- Nowy numer rejestratora: 5 (iPad odświeży się sam i poprosi o jedno dotknięcie). Baza i funkcje serwera bez zmian.

## 15.76
- **Jedno przyjście i jedno wyjście dziennie** (właściciel 30.12.2026: „dlaczego ma mieć możliwość odbicia się drugi raz, na przykład o 20? Nie ma mieć możliwości takiej”). Po „Do widzenia” każde kolejne przyłożenie breloka tego dnia pokazuje „Już odbite: koniec 15:32”, a godziny się nie zmieniają. Wcześniej zaczynało nową pracę i zostawiało „brak wyjścia”.
- Po pracy do nocy zasada działa jeszcze 3 godziny od wyjścia, więc przyłożenie tuż po północy też niczego nie zaczyna. Rano dzień zaczyna się normalnie.
- Dodatkowe godziny tego samego dnia, np. wieczorny serwis, wpisuje administrator w „Godzinach”. Gdy usunie wpis z danego dnia, brelok działa od nowa.
- Odbicia zapisane bez internetu, które dotrą po ręcznym wpisaniu dnia, nie dokładają już drugiego wpisu.
- Baza: zmieniona treść jednej funkcji (odbicie). Tabele, dane i uprawnienia bez zmian. Ekran iPada bez zmian, rejestrator zostaje przy numerze 4.

## 15.75
- **Zdjęcie przy odbiciu** (właściciel 30.12.2026: „nie porównujemy, tylko robimy zdjęcie”). iPad robi jedno małe zdjęcie przy starcie i przy końcu. To zwykłe zdjęcie, bez rozpoznawania twarzy. Na ekranie jest o tym informacja.
- Na początku **wyłączone**. Włącza je administrator w „Godziny” → „Breloki i iPad”, po uprzedzeniu pracowników.
- Zdjęcia widzi tylko administrator, po naciśnięciu godzin w „Dziś” albo „Miesiąc”. Po 30 dniach kasują się same, także gdy zdjęcia są już wyłączone albo iPad odłączony. Nie trafiają do kopii zapasowych.
- Odbicie nigdy nie czeka na kamerę: gdy kamera nie zadziała, godziny zapisują się bez zdjęcia, a ekran iPada o tym mówi. Bez internetu zdjęcie czeka na iPadzie i dochodzi później. Przy nieznanym breloku i „Już odbite” zdjęcia nie ma.
- Kamera włącza się na chwilę i gaśnie kilka sekund po ostatnim odbiciu.
- Usunięta strona próbna kamery z 15.74. Nowy numer rejestratora: 4 (iPad odświeży się sam i poprosi o jedno dotknięcie).
- Serwer: miejsce na zdjęcia dostępne tylko dla administratora, kolumny w tabelach iPada i odbić, pięć nowych funkcji, nocne kasowanie i rozbudowana funkcja `time-clock`.

## 15.74
- **Strona próbna kamery na iPadzie przy wejściu** (`/proba-kamery.html`). Właściciel chce zwykłego zdjęcia przy odbiciu, ale tylko wtedy, gdy iPad nie będzie pytał „Pozwól” (30.12.2026). Strona otwarta z ikony sama robi zdjęcie i powtarza to co jakiś czas, a na ekranie widać, czy iPad o coś pytał.
- Zdjęcie zostaje na ekranie: nic nie jest zapisywane ani wysyłane. Po próbie strona zostanie usunięta.
- Rejestrator, „Godziny”, baza i funkcje serwera bez zmian. iPad się nie odświeży.

## 15.73
- **iPad przy wejściu mówi, kiedy trzeba go dotknąć.** W pierwszej próbie z prawdziwym czytnikiem (30.12.2026) czytnik piknął, a iPad milczał, dopóki właściciel nie dotknął ekranu. Teraz po włączeniu iPada albo otwarciu WAWIS widać pomarańczowy napis „Dotknij raz ekranu”. Po dotknięciu zmienia się na „Przyłóż brelok do czytnika”.
- Napis pokazuje się też po zgaszeniu i zapaleniu ekranu, bo wtedy iPad mógł przestać słuchać czytnika.
- Nowy numer rejestratora: 3. iPad przeładuje się sam i poprosi o jedno dotknięcie. Baza, funkcje serwera i reszta aplikacji bez zmian.

## 15.72
- **Nowy pracownik ma własny kolor kółka z inicjałami.** Aplikacja wylicza kolor z imienia i nazwiska i nowej osobie wypadł żółty, który ma już ktoś inny. Teraz jest szary, na telefonie i komputerze. Kolory pozostałych osób bez zmian.

## 15.71
- **„Załóż konto”** (właściciel 30.12.2026: „dodać tego konta od razu stąd, żeby on tego nie musiał robić”); działa dla każdego pracownika. Administrator wpisuje imię i nazwisko, e-mail i hasło, a konto pracownika działa od razu, bez rejestracji i potwierdzania mailem.
- Przycisk jest w Diagnostyce przy liście kont i w „Godzinach” przy osobie bez konta. Brelok, godziny i urlop takiej osoby same przechodzą na nowe konto, także gdy konto zakładasz w Diagnostyce pod tym samym imieniem i nazwiskiem.
- Po założeniu aplikacja pokazuje e-mail i hasło do przekazania z przyciskiem „Kopiuj”. Hasła nigdzie nie zapisuje.
- Konta zakłada tylko administrator z potwierdzonym logowaniem, a nowe konto zawsze ma rolę „Pracownik”.
- Serwer: nowa funkcja `create-user-account`. Baza, istniejące konta i ekran iPada bez zmian.

## 15.70
- **Osoba bez konta w „Godzinach”** (właściciel 30.12.2026: pracownik „na razie nie ma dostępu do aplikacji …, ale chciałbym, żeby korzystał z odbijania godzin”). W „Breloki i iPad” jest „Dodaj osobę bez konta”: samo imię i nazwisko.
- Taka osoba odbija się brelokiem i ma w „Godzinach” to samo co reszta: „Dziś”, „Miesiąc”, urlop, L4, nadgodziny, limit urlopu i wydruk. Nie może się zalogować i nie pojawia się przy montażach ani nigdzie indziej.
- **„Ma już konto”** (właściciel 30.12.2026: „docelowo on będzie miał swoje konto”): gdy osoba dostanie konto w WAWIS, jej brelok, godziny, wolne i limit urlopu przechodzą na konto jednym przyciskiem. Jeśli na wybranym koncie są już godziny albo wolne z tego samego czasu, aplikacja zatrzyma się i nic nie przeniesie.
- Nazwisko można poprawić, a osobę zdjąć z listy. Brelok wtedy przestaje działać, a godziny zostają.
- **Poprawka:** godziny kogoś, komu odebrano dostęp bez usuwania konta, znikały z „Miesiąca”. Teraz zostają widoczne pod jego nazwiskiem.
- Baza: jedna nowa tabela bez dostępu wprost, dodatkowa kolumna w pięciu tabelach „Godzin” i dostosowane funkcje. Uprawnienia i ekran iPada bez zmian.

## 15.69
- **Dni wolne: urlop, L4 i inne** (właściciel 29.12.2026: „L4, no i urlopy też, żebym mógł gdzieś zaznaczać”). W „Godzinach” jest przycisk „Dodaj wolne”: osoba, rodzaj i daty od–do. Osoba na urlopie lub L4 nie jest już pokazywana jako „Nie odbił się”.
- **Święta wpisują się same**, razem z ruchomymi i Wigilią. Nie trzeba ich co roku uzupełniać.
- **Nadgodziny**: w „Miesiącu” przy każdym widać normę i różnicę, np. „Norma 152 h, nadgodziny 6 h 00 min”. Norma to 8 godzin w każdy dzień roboczy. Urlop i L4 ją zmniejszają, a święto w sobotę obniża o 8 godzin. Liczy się od pierwszego dnia pracownika do wczoraj.
- **Dzień bez odbicia i bez wolnego** jest oznaczony „Bez wpisu”. Jedno dotknięcie i wpisuje się wolne albo brakujące godziny.
- **Limit urlopu** (właściciel 29.12.2026: „ile mu zostało z zeszłego roku urlopu i ile ma dni urlopu na dany rok”). Nowa zakładka „Urlopy”: dwie liczby na osobę, a aplikacja sama liczy, ile wykorzystał, ile zaplanował i ile zostało. Za rok podpowie, ile przeszło.
- **Wydruk dla księgowej** ma święta, dni wolne, normę i różnicę. Do pięciu osób mieści się na jednej stronie.
- Baza: dwie nowe tabele, niedostępne wprost dla nikogo, i cztery funkcje tylko dla administratora. Godziny, odbicia i uprawnienia bez zmian. Ekran iPada bez zmian. U pracowników nic się nie zmienia.

## 15.68
- **Czas pracy liczy się do najbliższego kwadransa** (właściciel 29.12.2026: „zaokrąglamy”), raz w górę, raz w dół: 15:07 to 15:00, a 15:10 to 15:15.
- **Przyjście 10–20 minut przed 7:00 liczy się od 7:00.** Kto przyjdzie o 6:30, 6:00 albo wcześniej, ma liczone od przyjścia.
- **Godzina wpisana ręcznie przez administratora liczy się dokładnie**, więc zawsze można ustalić inaczej.
- W „Godzinach” zostają prawdziwe odbicia, a obok widać, co się liczy („4 h 45 min, liczone 7:15–12:00”). Spóźnienia nadal co do minuty i tylko u administratora.
- Wydruk dla księgowej pokazuje odbicia, policzony czas i zasadę liczenia. iPad przy wyjściu podaje tę samą sumę.
- Baza: jedna nowa prywatna funkcja licząca i zmieniona suma w funkcji odbicia. Zapisane godziny, tabele i uprawnienia bez zmian. Ekran iPada bez zmian, więc nie wczytuje się od nowa.

## 15.67
- **Drugie przyłożenie breloka rano nie kończy pracy** (właściciel 29.12.2026: „na pewno nie będzie to, że pracownik był tylko godzinę w pracy, więc trzeba napisać, że już odbite”). Przez 90 minut od pierwszego wejścia w danym dniu iPad pokazuje „Już odbite: start 6:58”, a godziny się nie zmieniają. Kto naprawdę wychodzi wcześniej, widzi „Zgłoś to szefowi”, a godzinę wpisuje administrator.
- Zasada dotyczy tylko pierwszego wejścia dnia. Powrót po południu i szybkie wyjście liczą się normalnie.
- **Dotknięcie ekranu iPada nie odłącza już czytnika.** Wcześniej na starszym iPadzie czytnik mógł po dotknięciu na chwilę przestać reagować.
- **„Dziś” ostrzega, gdy iPad przy wejściu nie łączy się ponad 15 minut**, i podaje od kiedy.
- Baza: zmieniona treść jednej funkcji (odbicie). Tabele, dane i uprawnienia bez zmian. Rejestrator ma numer 2, więc iPad raz wczyta się od nowa.

## 15.66
- **iPad przy wejściu nie odświeża się przy zwykłych aktualizacjach WAWIS** (właściciel 29.12.2026: „żeby nam się tam nic nie zmieniało”). Rejestrator ma własny numer, widoczny na dole ekranu („Rejestrator 1”). iPad wczytuje się od nowa tylko wtedy, gdy zmieni się ten numer, i nigdy w trakcie czyjegoś odbicia.
- Nowy test pilnuje, żeby nikt nie zmienił ekranu iPada przy okazji innej poprawki: bez świadomego podniesienia numeru rejestratora wydanie nie przejdzie.
- Po wyłączeniu i włączeniu iPad pobiera aktualną stronę, ale ekran odbijania jest ten sam, dopóki numer rejestratora się nie zmieni. Odbicia czekające na internet zostają.
- Telefony i komputery aktualizują się jak dotąd. Baza, uprawnienia i funkcje serwera bez zmian.

## 15.65
- **„Godziny”: informacja, gdy dwa breloki odbito prawie jednocześnie** (do 5 sekund; właściciel 29.12.2026, żeby ktoś nie odbijał się za kolegę). „Dziś” pokazuje osoby, godzinę i odstęp, a „Miesiąc” zlicza, które pary się powtarzają.
- To spokojna wskazówka, nie alarm: rano wszyscy przychodzą na 7:00 i mogą po prostu wejść razem. Liczą się tylko odbicia z breloka, nie godziny wpisane ręcznie.
- Widzi to tylko administrator w „Godzinach”. Nie ma tego na iPadzie, przy zegarze ani na wydruku dla księgowej.
- Bez kamery i bez rozpoznawania twarzy. Baza, uprawnienia i funkcje serwera bez zmian.

## 15.64
- **Na iPadzie przy wejściu nie da się już otworzyć całej aplikacji** (właściciel 28.12.2026: „ma być tylko rejestrator, żeby nikt nie mógł nic pokombinować”). Zniknął przycisk „Otwórz całą aplikację”: administrator po zalogowaniu widzi tylko „Uruchom rejestrator” i „Wyloguj”.
- Ekran odbijania, telefony, komputery, baza i uprawnienia bez zmian. Uruchomiony rejestrator działa dalej bez ponownego logowania.

## 15.63
- **iPad przy wejściu pokazuje tylko rejestrator** (właściciel 28.12.2026: „mamy mieć tylko możliwość, żeby pracownik się odbił, więcej nam tu nie potrzeba”). Po zalogowaniu administratora jest jeden przycisk „Uruchom rejestrator”; po nim iPad się wylogowuje i zostaje sam ekran odbijania.
- Poprawiony układ na iPadzie mini: podaje się stronom za telefon i dostawał stary, rozjechany układ bez „Godzin”, więc rejestratora nie dało się uruchomić. „Otwórz całą aplikację” daje układ jak na komputerze.
- Górny pasek iPada ma na ekranie odbijania ten sam kolor co ekran.
- Telefony, komputery, baza i uprawnienia bez zmian. Test używa prawdziwego podpisu przeglądarki tego iPada (iPadOS 15.8).

## 15.62
- **Godziny pracy z rejestratora przy wejściu** (właściciel 28.12.2026: „przychodzą, przykładają kartę, żeby odbijały się godziny”). Pracownik przykłada brelok, iPad pokazuje „Dzień dobry, Jan. Start 6:58” albo „Koniec 15:32. Dziś 8 h 34 min”.
- **Godziny widzi tylko administrator. U pracowników na telefonie nic się nie zmienia** („dostęp mam tylko ja, jako administrator”): księżyc, wylogowanie jednym dotknięciem i te same zakładki. Baza odmawia im odczytu godzin.
- Telefon administratora: w miejscu księżyca jest zegar z liczbą osób w pracy, dotknięcie otwiera „Godziny”. Tryb ciemny i „Wyloguj” są w menu pod inicjałami.
- „Godziny”: Dziś (kto jest w pracy, spóźnienie po 7:00, brak wyjścia), Miesiąc, Breloki i iPad. Każda ręczna poprawka wymaga powodu i zostawia ślad: kto, kiedy, było, jest.
- Komputer: nowa pozycja „Godziny” z miesiącem w tabeli i wydrukiem na jednej kartce dla księgowej (bez spóźnień).
- iPad działa bez konta i hasła, pokazuje tylko zegar i odbijanie. Bez internetu zapisuje odbicie z godziną przyłożenia i wysyła je później. Można go odłączyć z telefonu lub komputera.
- Baza (zgoda właściciela 28.12.2026): 5 nowych tabel `work_time_*`, funkcje tylko dla administratora i jedna nowa funkcja serwera `time-clock`. Istniejące tabele, dane, uprawnienia i funkcje bez zmian. Wycofanie: `docs/work-time-rollback-v1562.sql`.
- Testy: `smoke-work-time-db-v1562` (cała baza odtworzona z repozytorium), `smoke-work-time-v1562`, E2E `mobile-work-time-v1562` i `time-clock-v1562` (także silnik Safari), `desktop-work-time-v1562`.

## 15.61
- **Protokół sam idzie do klienta mailem po zakończeniu montażu** (właściciel 28.12.2026: „jak już montaż zostaje zakończony, to wtedy automatycznie idzie mail i informacja”). Po samym podpisie nie idzie, bo przed zakończeniem uzupełnia się zdjęcia i dane.
- Na ekranie widać wynik: „Protokół wysłany do klienta” z nazwiskiem i adresem, „Protokół nie został wysłany” z powodem i „Spróbuj ponownie” albo informacja o braku adresu.
- Działa na telefonie i komputerze, także przy zakończeniu przez „Edytuj” i bez internetu: mail wychodzi po powrocie zasięgu, również po zamknięciu i ponownym otwarciu aplikacji.
- Adres widać przed zakończeniem: przy protokole, w pytaniu „Zakończyć montaż?” i na komputerze pod statusem.
- **Przed zakończeniem w protokole jest samo „Drukuj”.** Po zakończeniu „Drukuj lub wyślij”, a przy wysłanym protokole „Wyślij ponownie” — z potwierdzeniem i naprawdę drugi mail (wcześniej drugie kliknięcie na tym samym telefonie nic nie wysyłało).
- Jeden klient nie dostaje tego samego protokołu dwa razy automatycznie. Poprawka po wysyłce nadal pyta: „Wysłać poprawiony protokół?”. Starsze niewysłane protokoły nie wychodzą same.
- Baza, uprawnienia, funkcja wysyłki i treść maila bez zmian. Testy: `smoke-protocol-email-auto-v1561`, E2E `mobile-protocol-email-auto-v1561` (także silnik Safari), `mobile-protocol-email-offline-v1561`, `desktop-protocol-email-status-v1561`.

## 15.60
- **Aplikacja pyta o wysłanie protokołu do klienta** (właściciel 28.12.2026). Zaraz po zakończeniu montażu na telefonie pojawia się „Wysłać protokół do klienta?” z adresem i jednym przyciskiem. Sama niczego nie wysyła.
- Powód: mail da się wysłać dopiero po „Zakończ”, a wtedy montaż znika z listy „W trakcie” i trzeba go było szukać w „Zakończonych”.
- To samo pytanie jest po podpisaniu protokołu na montażu już zakończonym oraz po poprawce, gdy klient ma wcześniejszą wersję. Nie ma go, gdy brakuje adresu, protokół już poszedł albo wynik wysyłki jest niepotwierdzony.
- **Przy protokole widać „E-mail do klienta: wysłany” (data i adres) albo „niewysłany”** — na telefonie i na komputerze. Dane z dziennika serwera; gdy nie uda się ich odczytać, nie ma żadnego napisu.
- Przed zakończeniem montażu przycisk maila w protokole jest wyłączony i mówi, co dalej (wcześniej kończył się błędem).
- Naprawione: po odrzuconej wysyłce kolejne kliknięcia powtarzały stary błąd bez nowej próby; drugie kliknięcie po udanej wysyłce mówiło „został wysłany”, choć nic nie wychodziło — teraz mówi, że mail był już wysłany.
- Baza, uprawnienia, funkcja wysyłki i treść maila bez zmian. Testy: `smoke-protocol-email-prompt-v1560`, E2E `mobile-protocol-email-prompt-v1560` (także silnik Safari), `desktop-protocol-email-status-v1560`.

## 15.59
- **Numer telefonu wklejony z kontaktów iPhone'a przechodzi** (właściciel 28.12.2026: „nawet jak podam numer telefonu poprawny, to nie mogę zapisać zlecenia”). iPhone dokłada do kopiowanego numeru niewidoczne znaki i sprawdzenie z 15.16 odrzucało poprawny numer komunikatem „Podaj numer telefonu klienta”.
- Numer jest czyszczony w polu, przy sprawdzaniu i przy zapisie: znika to, czego nie widać, nietypowe spacje i myślniki zamieniają się na zwykłe. Do bazy trafia czysty numer.
- Dotyczy nowego montażu i edycji, karty klienta oraz nowego klienta w „Serwisach”, na telefonie i na komputerze. Reguła „co najmniej 9 cyfr” bez zmian, ale jest teraz w jednym miejscu (`phone-text.js`) zamiast w sześciu kopiach.
- Testy: `smoke-phone-text-v1559`, E2E `mobile-phone-paste-v1559` (prawdziwe wklejenie ze schowka, administrator i pracownik), `desktop-client-phone-required-v1516`.

## 15.58
- **Elementy rysunku można przesuwać** (właściciel 28.12.2026: „biorę jednostkę i chcę ją przesunąć, to się powielają”). Każde dotknięcie stawiało nową ramkę, bo ekran nie umiał chwycić istniejącej.
- Po postawieniu jednostki, agregatu, otworu albo napisu ekran sam przechodzi w „Przesuń”: następny ruch palca przesuwa ten element. Drugi element dodaje się ponownym naciśnięciem narzędzia. Linie też można przesuwać.
- Zaznaczona ramka ma uchwyt w rogu do zmiany rozmiaru, a obok podpowiedzi jest „Usuń”. „Cofnij” (teraz na górze) cofa też przesunięcie, zmianę rozmiaru i usunięcie.
- Ramka staje od razu w zwykłym rozmiarze, a napis „Jednostka”/„Agregat” zawsze mieści się w środku.
- Zaznaczenie widać tylko na ekranie, nie w zapisanym zdjęciu. Zapis zdjęcia, baza i uprawnienia bez zmian.
- Testy: `smoke-photo-draw-move-v1558`, E2E `mobile-photo-draw-move-v1558` (także silnik Safari).
- Niestabilny test animacji karty montażu (`mobile-v1309-inline-card-motion`) mierzy teraz każdą klatkę w przeglądarce zamiast czekać 150 ms z zewnątrz. Animacja w aplikacji bez zmian.

## 15.57
- **Rysowanie po zdjęciu montażu** (właściciel 27.12.2026: „Tylko rysowanie”): w podglądzie zdjęcia jest przycisk „Rysuj”. Palcem (na komputerze myszą) zaznacza się trasę rury, skroplin i prądu, otwór, jednostkę, agregat i krótki napis — zamiast opisywać „tam gdzie zegar, do boku i 2 metry w dół”.
- Rysunek zapisuje się jako nowe zdjęcie montażu obok oryginału, z objaśnieniem kolorów w rogu. Oryginał bez zmian.
- Drżąca linia sama się wyrównuje, zakręty zostają. „Cofnij” usuwa ostatni element; wyjście z niezapisanym rysunkiem wymaga potwierdzenia.
- Rysuje ten, kto może dodawać zdjęcia do montażu (pracownik do zakończenia, administrator zawsze). Tabliczki znamionowe i zdjęcia jeszcze niewysłane nie mają „Rysuj”. Bez internetu rysunek czeka na ekranie i zapisuje się po odzyskaniu zasięgu.
- Zapis idzie zwykłą drogą dodawania zdjęć. Baza, uprawnienia i funkcje serwera bez zmian. Na komputerze wysyłka zdjęć zwraca teraz wynik, żeby nieudany zapis nie zamknął rysunku.
- Testy: `smoke-photo-draw-v1557`, E2E `mobile-photo-draw-v1557` (także silnik Safari), `mobile-photo-draw-edges-v1557` (prawdziwy dotyk), `desktop-photo-draw-v1557` — kolory sprawdzane w zapisanym pliku JPG. Atrapa telefonu oddaje wysłane zdjęcia tak jak Supabase.

## 15.56
- **SMS z przypomnieniem dla klimatyzacji, których firma nie montowała** (właściciel 26.12.2026: „nie automatycznie, ale powinienem móc decydować odnośnie czy chcą te smsy i na ile czasu”). Przy urządzeniu wybiera się „Bez SMS” albo 1–5 lat — przy dodawaniu i później na karcie klienta w „Serwisach” (telefon i komputer). Bez wyboru SMS-ów nie ma.
- SMS trafia do kolejki 11 miesięcy po ostatnim serwisie, potem co rok, i jak każdy czeka na zatwierdzenie. Datę ostatniego serwisu można zmienić; wyłączenie od razu zdejmuje niewysłany SMS z kolejki.
- Osobna treść bez gwarancji i ceny: „Zbliża się przegląd klimatyzacji. Umów termin: (telefon). (firma)”.
- Dotychczasowi klienci bez zmian: te same terminy, treść i zgody.
- Baza (za zgodą właściciela): trzy puste kolumny w `devices`, nowa funkcja `admin_set_device_sms_plan_v1556`, gałąź dla takich urządzeń w `claim_service_sms_group_v2`, `claim_service_sms_not_sent_retry` i liczniku kolejki; funkcje serwera `generate-service-sms-queue` i `send-service-sms`. Wycofanie: `docs/device-sms-plan-rollback-v1556.sql`.
- Testy: `smoke-device-sms-plan-v1556` (cała baza odtworzona z repozytorium, porównanie dotychczasowych klientów przed i po, uruchomione funkcje serwera, wycofanie), E2E `mobile-device-sms-plan-v1556`, `desktop-device-sms-plan-v1556`.

## 15.55
- **Klimatyzacje, których firma nie montowała** (właściciel 25.12.2026: „serwisuję także czasem zewnętrzne urządzenia, nie montowane przeze mnie”): urządzenie i nowego klienta dodaje się prosto w „Serwisach”, na telefonie i na komputerze. Od razu można go umówić, przypisać naklejkę QR i wystawić protokół.
- **Jedno wyszukiwanie znajduje teraz każdego klienta**, także bez urządzenia w katalogu (dotąd był niewidoczny). Ma dopisek „Bez urządzenia w katalogu” i przycisk „Dodaj urządzenie”; na wynikach jest za klientami z urządzeniem.
- **Nowy klient może być zapisany bez urządzenia** — dzwoni, umawiasz go, a model spisujesz na miejscu. „Wystaw protokół” u klienta bez urządzenia pokazuje krótki formularz i prowadzi prosto do protokołu (wcześniej: komunikat o błędzie).
- Bez duplikatów: ten sam telefon, e-mail lub nazwa wskazuje klienta z bazy i pozwala dodać urządzenie jemu; zajęty numer seryjny pokazuje, u kogo jest. Ponowna próba po zerwanym połączeniu nie tworzy drugiego urządzenia.
- Takie urządzenie nie dostaje automatycznych SMS-ów z przypomnieniem.
- Baza bez zmian.
- Testy: `smoke-service-client-add-v1555` (prawdziwy PostgreSQL z regułami z repozytorium), E2E `mobile-service-client-add-v1555` i `desktop-service-client-add-v1555`; atrapy odrzucają duplikaty tak jak baza (`mockClientDeviceRules.js`).

## 15.54
- **„Nie chce” do SMS-a za następny rok** (zgoda właściciela 24.12.2026): klient wraca na listę, gdy jego urządzenie dostanie kolejne przypomnienie. Wcześniej liczyło się 300 dni od kliknięcia, a tegoroczne SMS-y wychodziły z opóźnieniem — co najmniej 9 z 26 klientów dostałoby SMS i nie wróciłoby na listę (pierwszy w czerwcu 2027).
- Pierwszy SMS dla innego urządzenia tego samego klienta niczego nie otwiera. „Umówiony” i „Zrobiony” bez zmian.
- Przy rozwiniętej liście „Nie chcą przeglądu” jest informacja, że SMS za rok i tak przyjdzie.
- Baza: zmieniona wyłącznie funkcja listy `admin_sms_followups_v1551` (odczyt). Tabele, oznaczenia, klienci i SMS-y bez zmian. Wycofanie: `docs/sms-followups-declined-next-year-rollback-v1554.sql`.
- Testy: `smoke-sms-followups-declined-v1554` (błąd odtworzony na funkcji z 15.52, potem poprawka; te same przypadki w atrapie).

## 15.53
- **Jedno wyszukiwanie w „Serwisach”** (uwaga właściciela 24.12.2026: „żeby było tylko jedno wyszukiwanie”): pole na górze szuka wśród wszystkich klientów z urządzeniem. Na wyniku od razu widać stan (świeży SMS, umówiony, zrobiony…) i są przyciski „Umówiony” i „Zrobiony”. Słowa w dowolnej kolejności, telefon ze spacjami lub bez. Zakładka „Szukaj” zniknęła, „Po SMS” nazywa się „Klienci”, „Skanuj QR” jest obok pola.
- **„Wystaw protokół” bez planowania wizyty**: po „Zrobiony”, z „Umówionych”, z „Zakończonych” (także później) i z karty klienta. Protokół jest dobrowolny. Zaczęty protokół otwiera się dalej, bez tworzenia drugiego; podpisany otwiera przycisk „Otwórz protokół”. Zasady protokołu bez zmian (podpis klienta, zdjęcie przy usterce, naklejka QR na telefonie).
- **E-mail z protokołem**: adres widać i można go wpisać przy wysyłce; po potwierdzeniu zapisuje się w danych klienta.
- Przegląd z protokołem trafia na te same listy „Umówione” i „Zakończone” także u klienta bez SMS-a; odwołanie lub usunięcie wizyty zdejmuje „Umówiony”.
- „Zaplanuj przegląd z protokołem” → „Zaplanuj przegląd dla pracownika” (termin, godzina, przydział i powiadomienie — bez zmian działania).
- Baza bez zmian.
- Testy: `smoke-service-one-search-v1553`, E2E `mobile-one-search-protocol-v1553` (cały protokół na telefonie z podpisem, PDF i e-mailem); wizyty serwisowe w atrapie telefonu (`mockServiceVisits.js`, wspólne z komputerem).

## 15.52
- **„Umówiony” i „Zrobiony” na karcie klienta, także gdy nie dostał SMS-a** (prośba właściciela 24.12.2026): Serwisy → Szukaj → klient. Data nieobowiązkowa, klient trafia na te same listy „Umówione” i „Zakończone” z opisem „Dodany ręcznie”. Oznaczenie można cofnąć — klient bez SMS-a znika wtedy z list, nie wpada do „Nieumówionych”.
- Gdy klienta nie ma na listach po SMS, przycisk „Szukaj wśród wszystkich klientów” przenosi wpisaną frazę do wyszukiwarki.
- „Zaplanuj przegląd” nazywa się „Zaplanuj przegląd z protokołem” i działa jak dotąd.
- Ponowne umówienie po „Zrobiony” to nowa sprawa — poprzednia zostaje w historii.
- Baza: `sms_at` w `private.sms_service_followups_v1551` może być puste, a trzy funkcje z 15.51 przyjmują klienta bez SMS-a. Zapisane oznaczenia, klienci, montaże i SMS-y bez zmian. Wycofanie: `docs/sms-followups-any-client-rollback-v1552.sql`.
- Testy: `smoke-sms-followups-any-client-v1552` (prawdziwy SQL od stanu 15.51), E2E `mobile-customer-followup-v1552`; wyszukiwarka klientów w atrapie telefonu.

## 15.51
- **Moduł „Urządzenia” nazywa się teraz „Serwisy”** (prośba właściciela 23.12.2026) — na telefonie i na komputerze. Na komputerze katalog urządzeń jest drugą zakładką; z wyszukiwarki i z Centrum 360 otwiera się od razu.
- Nowa lista **„Po SMS”** (projekt uzgodniony z właścicielem 23.12.2026): kto dostał przypomnienie SMS i co z tego wyszło. Świeży SMS (do 14 dni) → Nieumówione (samo, bez klikania) → Umówione → Zakończone. Umówienie bez obowiązkowej daty (Jutro / W tym tygodniu / data / Bez terminu), „Zrobiony” jednym kliknięciem bez protokołu, „Nie chce” do następnego roku. Każde oznaczenie można cofnąć. Szukanie klienta na wszystkich listach naraz, gdy dzwoni.
- Przeglądy z protokołem („Zaplanowane”, „Wykonane”) działają jak dotąd i same trafiają na „Umówione” i „Zakończone”.
- Naklejka QR przy kliencie: „jest” albo „brak” i przycisk „Dodaj naklejkę QR” (jedno urządzenie — od razu skaner, kilka — karta klienta z wyborem urządzenia).
- Start od SMS-ów wysłanych od 1.11.2026 — wcześniejszych nie było jak rozliczyć. Tylko administrator.
- Zeskanowany klient lub zgłoszenie otwierają się w „Serwisach” raz; ponowne wejście pokazuje listę, a nie poprzedniego klienta.
- Baza (zgoda właściciela 23.12.2026): nowa tabela `private.sms_service_followups_v1551` i dwie funkcje tylko dla administratora z MFA. Istniejące tabele, klienci, urządzenia, montaże i SMS-y bez zmian. Wycofanie: `docs/sms-service-followups-rollback-v1551.sql`.
- Testy: `smoke-sms-followups-v1551` (prawdziwy SQL, reguły list, zgodność atrapy), E2E `mobile-sms-followups-v1551` i `desktop-sms-followups-v1551`.

## 15.50
- Fakturownia (zgłoszenie właściciela 23.12.2026, faktura 23/12/2026): faktura nie wiązała się sama, gdy właściciel zmienił w formularzu opis pozycji („klimatyzatory” zamiast „klimatyzatora”). Od 13.60 opis musiał być identyczny co do znaku. **Decyzja właściciela: opis pozycji jest dowolny i nie jest sprawdzany.** Przy zmienionym opisie wystarczy ta sama kartoteka klienta i ten sam nabywca (firma: NIP, osoba: nazwa i adres).
- Bez zmian: jedyna nowa wystawiona faktura VAT od otwarcia formularza, okno 2 godzin, brak równoległego wystawiania i innego montażu klienta bez faktury, blokada faktury już powiązanej i faktury innego montażu. Zmieniony opis i jednocześnie inny klient, NIP lub adres — nadal wybór ręczny.
- Skutek reguły: jeśli po „Wystaw fakturę” powstanie dla tego samego klienta tylko faktura za coś innego (np. serwis), WAWIS powiąże ją z montażem.
- Zmiana w Edge Function `fakturownia-client` (wdrożenie za zgodą właściciela 23.12.2026). Bez zmian bazy, danych, RLS i ekranów aplikacji.
- Test `smoke-fakturownia-auto-v1280`: 9 przypadków zmienionego opisu wiąże się samo (w tym „Serwis i inne towary”, do 15.49 celowo niewiązany), 10 kontrprzykładów nie.

## 15.49
- Komputer, lista Montaży obok otwartego montażu (zgłoszenie właściciela 23.12.2026, zdjęcie z laptopa): monterzy są zawsze w jednej linii, kosztem nazwy klienta. Kolumna Monter ma 88, 116 albo 148 px — zależnie od najliczniejszej ekipy na liście (na produkcji bywa do 4 osób). Na wąskiej liście kółka 4-osobowej ekipy lekko zachodzą na siebie.
- Tabliczki: licznik („8/8”) jest na wysokości kropki i na środku etykiety — także na liście na całą szerokość. Czcionka Windows (Bahnschrift) ma cyfry wyżej niż środek wiersza; napis jest teraz przycinany do wysokości cyfr.
- „Wystaw fakturę” na komputerze z Adblock Plus (zgłoszenie właściciela 23.12.2026, drugi komputer): gdy przeglądarka zablokuje nowe okno, WAWIS sam otwiera formularz zwykłym linkiem. Link „Otwórz formularz w Fakturowni” zostaje na ekranie, gdyby i to zostało zablokowane. Gdy okno się otwiera, działanie bez zmian.
- Rozmiar liter i kółek, telefon, baza i funkcje serwera bez zmian.
- Test E2E `desktop-invoice-blocked-window-v1546` rozszerzony: przy zablokowanym oknie formularz otwiera się sam (RED na 15.48), a gdy i link automatyczny jest zablokowany, zostaje link do kliknięcia.
- Test E2E `desktop-split-installers-one-line-v1549`: ekipy 2, 3 i 4 osób, listy szeroka i wąska, z metryką czcionki Windows.

## 15.48
- Komputer, lista Montaży obok otwartego montażu (zgłoszenie właściciela 23.12.2026, zdjęcie z laptopa): Status to kolorowa kropka zamiast etykiety (Zakończone — zielona, W trakcie — bursztynowa, Nowe — niebieska, Niezrealizowane — szara; pełny napis w podpowiedzi). Odzyskane miejsce dostają Monter, Tabliczki, data i nazwa klienta.
- Kółka dwóch monterów mieszczą się w swojej kolumnie (wcześniej wchodziły na Tabliczki), a zawartość Statusu, Montera, Tabliczek, FV i daty jest na środku pod nagłówkiem.
- Lista na całą szerokość (bez otwartego montażu), telefon i rozmiar liter bez zmian. Bez zmian bazy i funkcji serwera.
- Test E2E `desktop-split-status-dot-v1548` (1366, 1536, 1920; jasny i ciemny): nic nie wychodzi z komórki, środek kolumny, kropka na wierzchu.

## 15.47
- Fakturownia (zgłoszenie właściciela 23.12.2026): po wyjściu z formularza bez wystawienia faktury ponowne „Wystaw fakturę” kończyło się błędem „Kartoteka o podanym NIP jest powiązana z innym kontrahentem”. Jeśli WAWIS przygotował już fakturę na tej kartotece dla tego samego kontrahenta (lub montażu) i tego samego NIP, funkcja serwera otwiera formularz ponownie.
- Kartoteka w Fakturowni nie jest wtedy nadpisywana i nie powstaje nowa. Przy innym kontrahencie, innym NIP, innej kartotece albo bez wcześniejszej próby blokada działa jak dotąd.
- Zmiana w Edge Function `fakturownia-client` — **wdrożenie funkcji wymaga zgody właściciela**. Bez zmian bazy, danych, RLS i ekranów aplikacji.
- Test `smoke-fakturownia-reopen-v1547` (grupa roles) wykonuje kod funkcji: sekwencja otwarcie → wyjście → ponowne otwarcie (RED na 15.46) i pięć przypadków, które mają zostać zablokowane.

## 15.46
- Komputer, szczegóły montażu (zgłoszenie właściciela 23.12.2026): „Wystaw fakturę” kończyło się komunikatem „Przeglądarka zablokowała nowe okno”, mimo zezwolenia na wyskakujące okna. Teraz przy zablokowanym oknie WAWIS przygotowuje fakturę normalnie i pokazuje pod nagłówkiem link „Otwórz formularz w Fakturowni”.
- Zablokowane okno = brak okna, wyjątek z `window.open`, okno od razu zamknięte albo nieudane przejście do formularza. Link znika po zmianie montażu i po potwierdzeniu faktury. Gdy okno się otwiera, działanie bez zmian.
- Test E2E `desktop-invoice-blocked-window-v1546` (trzy warianty blokady i okno niezablokowane; na 15.45 warianty blokady nie przechodzą). Atrapa Supabase obsługuje akcję `prepare` funkcji `fakturownia-client`.
- Fakturę nadal zapisuje użytkownik w Fakturowni. Bez zmian w bazie, funkcjach serwera i na telefonie.

## 15.45
- Kopie zapasowe (zgoda właściciela 23.12.2026): jednorazowy workflow `.github/workflows/backup-secret-compare.yml` „WAWIS porównaj kandydata hasła kopii”. Właściciel wpisuje znalezione ciągi jako sekrety `KANDYDAT_1..3` w środowisku `wawis-backup` i uruchamia ręcznie; wynik podaje tylko nazwę zgodnego sekretu: hasło szyfrowania, cały `BACKUP_DB_URL`, hasło konta `wawis_backup` z tego adresu, klucze R2 i Supabase. Wartości nigdzie nie są wypisywane. Tylko ręczne uruchomienie, `contents: read`, bez checkout i zewnętrznych akcji, bez dostępu do R2, bazy i plików. Cel: ustalić, czy właściciel ma hasło szyfrowania kopii, zanim przeniesiemy repozytorium.
- Instrukcja w `docs/BACKUP-R2.md` („Sprawdzenie znalezionego hasła lub klucza”). Test `smoke-backup-secret-compare-v1545` (grupa infra) uruchamia prawdziwy skrypt z workflow na fikcyjnych wartościach i sprawdza, że w wyniku nie ma wartości ani ich fragmentów.
- Obszar chroniony: workflow czyta produkcyjne sekrety kopii (tylko porównanie). Do usunięcia w kolejnej wersji, po sprawdzeniu.
- Bez zmian w aplikacji, bazie i funkcjach serwera.

## 15.44
- Paliwo: kolor plakietki „Dodał” wybiera aplikacja (atrybut `data-creator-tone` po skrócie imienia i nazwiska, ten sam `personNameHash` co plakietki osób), a nie arkusz po nazwisku w selektorze `[title="Dodał: …"]` (decyzja właściciela 21.12.2026). Kolory bez zmian: cztery tony pracowników i zielony administratora, pozostałe osoby — domyślny niebieski. W repozytorium nie ma już nazwisk pracowników w plikach wyglądu.
- Bramka wyglądu (`smoke-css-tokens`): za zgodą właściciela nowy skrót oryginału tylko dla `src/components/fuel/FuelPanelV1034.css` — zmienione wyłącznie selektory, 54 miejsca z kolorem i ich wartości bez zmian (sprawdzone tym samym odtworzeniem co w teście: stary plik daje stary skrót).
- Strażnik `smoke-public-repo-personal-data-v1543` bez wyjątków; nowy `smoke-fuel-creator-tone-v1544` (skrót → ton, te same deklaracje kolorów, brak selektorów po nazwisku). Sprawdzone w przeglądarce (iPhone): kolory tonów takie jak przed zmianą.

## 15.43
- Publiczne repozytorium bez danych osobowych (decyzja właściciela 21.12.2026, wariant B: repozytorium zostaje publiczne, bez przepisywania historii). Spis: wszystkie pliki porównane zapytaniami tylko do odczytu z produkcją (kontrahenci, klienci montaży, profile, wyceny, SMS-y: imiona i nazwiska, telefony, e-maile, NIP-y, ulice; nazwy z bazy porównywane jako skróty, bez kopiowania danych). W 60 plikach (testy, CHANGELOG, README, REGRESSION-LEDGER, archiwum wyników 9.04/9.05, komentarze w kodzie) prawdziwe dane klientów i pracowników zastąpione fikcyjnymi — testy sprawdzają to samo co wcześniej (te same układy nazw, literówki, numery zagraniczne, NIP-y z poprawną sumą kontrolną).
- Kolory plakietek osób (obie kopie `jobHelpers`): stałe kolory zapisane po skrócie imienia i nazwiska (`personNameHash`), a nie jawnym nazwiskiem pracownika. Kolory bez zmian: administrator czerwony, drugi pracownik niebieski, reszta jak wcześniej (`smoke-badge-colors-v1459`).
- Nowy strażnik `scripts/smoke-public-repo-personal-data-v1543.mjs` (grupa core): blokuje ponowne dodanie znanych danych osobowych; lista tylko w postaci skrótów SHA-256 z solą.
- Zostają: dane firmy WAWIS na protokołach i w wycenach (nazwa, adres, telefon, NIP — publiczne dane firmy) oraz imiona i nazwiska czterech pracowników w selektorach plakietek „Dodał” w `src/components/fuel/FuelPanelV1034.css` — plik zamrożony bramką wyglądu (`smoke-css-tokens`), zmiana do decyzji właściciela (wyjątek wpisany w strażnika).
- Historia Git nadal zawiera stare wersje plików — wariant B świadomie jej nie zmienia.
- Zapis uprawnień produkcji (`src/lib/supabaseProductionAccess.js`): bez funkcji serwera `sms-stage4-bundle-probe` (usunął ją właściciel; produkcja: 23 funkcje).
- Bez zmian w bazie, funkcjach serwera, RLS i działaniu aplikacji.

## 15.42
- Kosz zleceń (prośba właściciela 21.12.2026): „Podgląd” karty przed decyzją — klient, adres, telefon, e-mail, status, daty, monterzy, urządzenia, notatka, komentarze, zdjęcia (miniatury) i protokoły (otwarcie PDF), z przyciskami „Przywróć” i „Usuń na zawsze” w oknie podglądu. Dane z kopii karty w koszu (nowa funkcja bazy, tylko odczyt, tylko administrator); zdjęcia i protokoły przez linki ważne 10 minut z funkcji serwera `job-recycle-bin-purge` (akcja „preview”, administrator z kodem z telefonu, tylko pliki tej karty).
- Zaznaczanie kart: pole przy każdej karcie, „Zaznacz wszystkie” i „Usuń zaznaczone (N)” — jedno potwierdzenie z listą kart i sumą plików, potem każda karta usuwana po kolei tą samą sprawdzoną ścieżką co pojedyncza (postęp „Usuwam 2 z 5…”, przy błędzie lista kart, których nie usunięto). Kafelki kosza szersze, przyciski w jednym rzędzie.

## 15.41
- Kosz zleceń (decyzja właściciela 21.12.2026): Diagnostyka na komputerze → „Kosz zleceń” (tylko administrator). Usunięta karta montażu czeka tu ze zdjęciami i protokołami: „Przywróć” (istniejąca funkcja admin_restore_deleted_job) albo „Usuń na zawsze” — razem z plikami (zdjęcia, protokoły, podpisy), po potwierdzeniu z liczbą i rozmiarem plików. Osobny przycisk usuwa pliki, do których nie prowadzi żadna karta (karta usunięta przed powstaniem kosza, skasowane zdjęcia, których pliki zostały na serwerze; tylko starsze niż 24 h).
- Kasowanie plików wyłącznie przez nową funkcję serwera `job-recycle-bin-purge` (sesja administratora z kodem z telefonu, lista plików tylko z bazy, kolejność: przygotowanie → Storage → sprawdzenie → usunięcie wpisu kosza; wzór: trwałe usuwanie serwisów 13.95). Polityki Storage bez zmian. Przywrócenie karty w trakcie kasowania jej plików jest zablokowane. Rejestr trwałych usunięć (kto, kiedy, ile plików). Migracja `20261221150000`.
- Okno usuwania karty: zamiast „Usuń na stałe” — „Usuń do kosza” z informacją, gdzie kartę przywrócić (karta nigdy nie była kasowana od razu).

## 15.40
- Bezpieczeństwo narzędzi (audyt 19.12.2026): `npm audit fix` bez zmian głównych wersji — usunięte 8 z 10 ostrzeżeń (@babel/core, baseline-browser-mapping, browserslist, DOMPurify 3.4.14 → 3.5.2, nanoid, PostCSS, semver, source-map-js). Zmienił się tylko `package-lock.json`. Porównanie zbudowanej aplikacji przed i po: wszystkie pliki identyczne poza DOMPurify (osobny plik ładowany tylko przez bibliotekę PDF) i datą w liście plików do pamięci podręcznej.
- Zostają 2 ostrzeżenia (Vite 5 i esbuild) — dotyczą wyłącznie serwera deweloperskiego na komputerze programisty, nie aplikacji pracowników; poprawka wymaga przejścia na Vite 8 (osobna, większa zmiana).

## 15.39
- Oszczędności na paliwie: nowe źródło zapasowe ceny na stacji (decyzja właściciela 19.12.2026). Gdy brak średnich dla Śląska (AutoCentrum od 26.11.2026, zapaliwo.pl z przerwami), cena na stacji to średnia tygodniowa oleju napędowego dla całej Polski z biuletynu Komisji Europejskiej (Weekly Oil Bulletin, © UE, CC BY 4.0), przeliczona z euro za 1000 l po średnim kursie NBP z dnia cen. Kolejność: AutoCentrum → zapaliwo.pl → średnia krajowa KE (do 10 dni) → urzędowa cena maksymalna. W zakładce zawsze opisana jako „średnia krajowa (KE)”, z podaniem źródła.
- Funkcja serwera `fuel-reference-prices`: odczyt pliku KE (własny czytnik xlsx, bez nowych bibliotek, limit rozmiaru), kurs z API NBP, zapis osobno od cen dla Śląska (błąd KE nie blokuje zapaliwo.pl). Baza: `fuel_market_prices` przyjmuje źródło `ec_oil_bulletin` wyłącznie z regionem `polska` (migracja `20261219180000`, bez usuwania danych i zmian uprawnień).

## 15.38
- Poprawki z audytu 19.12.2026 (decyzja właściciela 19.12.2026). Rozmiary liter bez zmian.
- **Diagnostyka na laptopie (1280–1366 px):** tytuł „Raport diagnostyczny” był ściśnięty do jednej litery w wierszu (przyciski zabierały całą szerokość), a „Diagnostyka” łamała się w środku słowa. Teraz tytuł ma swoją kolumnę, przyciski zawijają się do drugiego rzędu, opis jest pod tytułem.
- **Urządzenia:** znaczek „Aktywne” nie wchodzi już pod przyciski „Edytuj / Usuń” (1280–1440 px).
- **Centrum 360 → Status zleceń:** liczby w legendzie mieszczą się w karcie także przy 1280 px i trzech cyfrach (mniejsze koło w wąskiej karcie).
- **Ceny paliw:** od 26.11.2026 AutoCentrum nie podaje średnich ON dla Śląska. Zakładka „Oszczędności” mówi o tym wprost i podaje, z czego liczy (zapaliwo.pl, a bez niego cena urzędowa); wykres ceny na stacji nie kończy się już na listopadzie — tygodnie bez AutoCentrum są liczone ze średnich dziennych zapaliwo.pl.
- **Podwójne PUSH:** gdy telefon dostanie nowy adres powiadomień, a starego aplikacja nie może wyłączyć, stara subskrypcja tego samego urządzenia jest wyłączana w ciągu 10 minut (gdy milczy od 12 h), a nie po 7 dniach. Przypadek z produkcji: Michał, 13–19.12, każde przypisanie dwa razy. Zmiana w bazie wprowadzona 19.12.2026 za zgodą właściciela; nic nie jest usuwane.

## 15.37
- Porządki z audytu 17.12.2026 (decyzja właściciela 19.12.2026). Aplikacja na telefonie i komputerze bez zmian widocznych dla pracowników; rozmiary liter bez zmian.
- **Strażnik kopii zapasowej w bazie:** GitHub pomija albo opóźnia zaplanowane przebiegi (strażnik GitHuba miał 3 przebiegi na ok. 15 h). Teraz baza co godzinę (7:00–20:59) sprawdza wiek ostatniej udanej kopii; od 26 h administrator dostaje jedno powiadomienie PUSH na jedną przerwę w kopiach. Strażnik GitHuba zostaje i dalej sam ponawia kopię. Zmiana w bazie i nowa funkcja serwera `backup-watchdog` wprowadzone 19.12.2026 za zgodą właściciela; pierwsze sprawdzenie: kopia sprzed 4 h, bez alarmu.
- **Ceny paliw — jednorazowy kod:** codzienne pobieranie średnich cen dla Śląska działa tylko z kodem wystawionym przez bazę (ważny 15 min, jednorazowy). Wcześniej wystarczał sam nagłówek, więc zapis mógł uruchomić każdy, kto znał adres. Zmiana w bazie i nowa wersja funkcji `fuel-reference-prices` wprowadzone 19.12.2026 za zgodą właściciela.
- **Testy:** atrapa bazy domyślnie podaje listę urządzeń (v2) jak produkcja. 6 testów (SMS „Po okresie przypomnień”, licznik przy „SMS”) przygotowuje teraz dane także w katalogu urządzeń, jak po synchronizacji w bazie.
- Zamknięte 4 stare PR-y (#189, #292, #395, #401), gałęzie zostały.

## 15.36
- Porządki z audytu 17.12.2026 (decyzja właściciela 18.12.2026: „pierwszą grupę zróbmy dziś”). Bez zmian bazy; rozmiary liter bez zmian.
- **Urządzenia (komputer i telefon administratora) — błąd etykiety:** nad listą zawsze świeciło żółte „Źródło awaryjne: montaże”, choć dane pochodziły z tabeli urządzeń. Odczyt stronicowany zwraca źródło `devices-rpc-v2-paged`, a etykieta porównywała dokładne `devices-rpc`. Teraz zielone „Źródło: tabela devices”, a żółte tylko w prawdziwym trybie awaryjnym.
- **Centrum 360:** usunięte falujące linie przy kafelkach — był to stały rysunek (rosnąca linia także przy wartości 0), a nie dane. Prawdziwy tydzień pokazuje wykres „Montaże w tygodniu”.
- **Protokoły:** jednorazowe narzędzie „Podpis instalatora w starszych protokołach” zwinięte pod „Narzędzia” na dole zakładki (liczba do uzupełnienia widoczna w nagłówku; otwiera się samo przy pracy, wyniku lub błędzie).
- **Diagnostyka:** informacyjne ostrzeżenie biblioteki logowania „dwa klienty sesji w jednej karcie” (69 zdarzeń) nie jest już zapisywane — zostaje tylko w konsoli przeglądarki. Logowanie bez zmian.
- **Testy:** nowe: `smoke-audit-cleanup-v1536.mjs`, E2E `desktop-audit-cleanup-v1536.spec.js`; zaktualizowany `installer-signature-backfill-v1439` (przycisk po rozwinięciu „Narzędzi”). Atrapa bazy z listą urządzeń v2 domyślnie — przesunięte do osobnego wydania: testy SMS „Po okresie przypomnień” i licznik zgłoszeń przygotowują dane tylko w montażach (pierwszy przebieg CI: 6 NO-GO).

## 15.35
- Decyzja właściciela 18.12.2026 (audyt 17.12, propozycja 2): **karta „Zespół” w Centrum 360**. Jeden wiersz na osobę: wersja aplikacji na telefonie (z ostatniego zgłoszenia), ostatnia aktywność, powiadomienia PUSH (wyświetlone / wysłane w 30 dni), zdjęcia czekające w kolejce telefonu, problemy z tabliczkami w 7 dni. Kolory: zielony w porządku, żółty do sprawdzenia, czerwony problem (np. „Nie wyświetlają się (0/12)” — przypadek Krystiana, niewidoczny przez dwa miesiące). Wyjaśnienie każdego pola po najechaniu. Błąd odczytu to komunikat z „Odśwież”, nigdy „Wszystko w porządku”.
- **Baza (zgoda właściciela 18.12.2026):** nowa funkcja `admin_team_status_v1535` — tylko odczyt istniejących danych, tylko administrator, bez dostępu bez logowania, bez e-maili, adresów PUSH i treści zdarzeń. Bez nowych tabel i bez zmian danych, RLS i uprawnień tabel. Założona na produkcji 18.12.2026 przed wydaniem (karta bez funkcji pokazywałaby komunikat o błędzie). Wycofanie: `docs/admin-team-status-rollback-v1535.sql`. Zapis uprawnień produkcji odświeżony (`supabaseProductionAccess.js`, jedyna zmiana: ta funkcja).
- Ograniczenie: wersja i kolejka zdjęć pochodzą z ostatniego zgłoszenia diagnostycznego telefonu (wysyłanego przy ostrzeżeniach i błędach), więc u osoby bez zgłoszeń mogą być sprzed kilku dni — data jest w opisie pola.
- Testy: `smoke-team-status-v1535.mjs` (ocena stanów, funkcja bazy tylko do odczytu i tylko dla administratora, podłączenie, kolory przez role, rozmiary liter 13/15 px jak w Centrum 360), E2E `desktop-team-status-v1535.spec.js` (1536×715 jasny, 1366×768 ciemny, błąd i ponowienie; hit-test; RED na 15.34).

## 15.34
- Decyzja właściciela 18.12.2026: **ochrona CSP blokuje**, a nie tylko raportuje (obszar chroniony: mechanizmy bezpieczeństwa). Ta sama polityka co od 14.49 w trybie obserwacji, teraz jako jeden wymuszany nagłówek `Content-Security-Policy` (z `frame-ancestors 'self'`). Strona przyjmuje skrypty tylko z własnego serwera, połączenia tylko do Supabase i Open-Meteo, bez wtyczek (`object-src 'none'`). Wstrzyknięty kod (np. przez podatność albo zmodyfikowany plik zewnętrzny) nie wykona się w panelu administratora.
- **Znalezione przed włączeniem:** skrypt w `404.html` (naklejka QR zeskanowana aparatem: `/u/<KOD>` → `/?qr=<KOD>`) nie miał skrótu w polityce. Diagnostyka nie mogła tego zgłosić (strona bez logowania), a po włączeniu blokowania klient po zeskanowaniu naklejki zobaczyłby „Nie znaleziono strony”. Skrót dodany; strażnik smoke sprawdza teraz każdy skrypt inline we wszystkich plikach HTML.
- Podstawa decyzji: przez 4 tygodnie obserwacji (14.49–15.33) zero zgłoszeń z aplikacji na telefonach i komputerach poza 3 zgłoszeniami z jednego komputera administratora (najpewniej rozszerzenie przeglądarki — od 15.33 rozpoznawane).
- Testy: E2E `csp-enforced-v1534.spec.js` na zbudowanej aplikacji z nagłówkiem dokładnie z `vercel.json` (Chromium i silnik Safari): naklejka QR aparatem → 404.html → formularz klienta, wycena dla klienta, wszystkie moduły komputera i podgląd PDF protokołu, telefon — zdjęcie montażu oraz odczyt tabliczki (OCR i czytnik kodów w WebAssembly); zero naruszeń. RED: bez skrótu 404.html naklejka zostaje na „Nie znaleziono”. Zaktualizowane `smoke-csp-report-only-v1449.mjs` i `smoke-security-headers-v1416.mjs`.
- Szablon przypomnienia SMS skrócony w ustawieniach (decyzja właściciela 18.12.2026, zmiana danych, nie kodu): 108 znaków, 2 części zamiast 5.

## 15.33
- Decyzja właściciela 17.12.2026 (etap 2 po audycie, „Tak rób”). Bez zmian bazy; rozmiary liter bez zmian.
- **Czytnik kodów z własnego serwera** (obszar chroniony: odczyt tabliczek, naklejki QR na iPhonie, service worker). Uniwersalny czytnik (EAN, Code 128, QR — na iPhonie jedyny) ładował skrypt i plik `zxing_reader.wasm` (ok. 1 MB) z jsDelivr, bez kontroli integralności i z zależnością od cudzego serwera. Teraz te same pliki, 1:1 z npm (barcode-detector 3.2.1, zxing-wasm 3.1.1, licencje MIT obok), leżą w `/ocr/` i trafiają do trwałego cache czytników w telefonie. Gotowość „czytniki zapisane w telefonie” rozpoznaje tylko nowe pliki, więc każdy telefon raz (z internetem) pobierze czytnik z naszego serwera; stare pliki z jsDelivr nie udają gotowości offline. Usunięto jsDelivr z service workera i z polityki CSP (tryb raportowania).
- **Komputer — szczegóły montażu obok listy** (panel do ok. 540 px, każda szerokość ekranu): przycisk „Wystaw fakturę” był ucięty poza panelem, tytuł klienta wchodził pod „Edytuj / Zamknij”, „Wyślij klientowi” nie mieścił się w przycisku. Teraz tytuł obok przycisków, statusy, faktura i płatność pod spodem na całej szerokości (zawijają się w całości), przyciski protokołu zawijają się zamiast ucinać.
- **Komputer — karta urządzenia** (audyt 1366 px): etykieta „TABLICZKA” wchodziła na „STATUS”, a „URZĄDZENIE 1 / SINGLE-SPLIT” łamały się w pół. Układ zależy teraz od szerokości karty, nie okna (ten sam co na węższych ekranach).
- **CSP:** 3 zgłoszenia „skrypt inline” (25.11, 6.12, 11.12) — wszystkie z jednego komputera administratora; w aplikacji jedyny skrypt inline ma poprawny skrót. Najpewniej rozszerzenie przeglądarki. Diagnostyka zapisuje teraz rodzaj „extension”, gdy skrypt pochodzi z rozszerzenia (bez adresu). Polityka zostaje w trybie raportowania; włączenie (wymuszanie) — osobna decyzja po tygodniu bez zgłoszeń z nową, węższą polityką.
- Testy: `smoke-barcode-reader-self-hosted-v1533.mjs` (sumy plików z npm, ścieżka .wasm, gotowość offline), E2E `mobile-barcode-reader-self-hosted-v1533.spec.js` (zbudowana aplikacja, jsDelivr zablokowany, SN tylko w Code 128; RED na 15.32), E2E `desktop-details-fit-v1533.spec.js` (7 przypadków, jasny/ciemny, 1280–1920 px; RED 6/7 na 15.32), zaktualizowane `smoke-csp-report-only-v1449.mjs` (bez CDN, rozszerzenia), `mobile-nameplate-offline-readers-v1370` (pliki z /ocr/).

## 15.32
- Decyzja właściciela 17.12.2026 (etap 2 po audycie). Bez zmian bazy; rozmiary liter bez zmian.
- **iPhone — pasek „Nie dostajesz powiadomień o nowych montażach”** (obszar chroniony: PUSH). Pokazuje się nad listą montaży wtedy, gdy przełącznik „PUSH” jest wyłączony. Przy zwykłym wyłączeniu ma przycisk „Włącz” (ta sama droga co przełącznik, prośba o zgodę z gestu użytkownika). Przy zgodzie zablokowanej w ustawieniach podaje ścieżkę: Ustawienia → Powiadomienia → Wawis klima. Gdy aplikacja jest otwarta w Safari, a nie z ikony na ekranie początkowym, mówi, jak ją zainstalować (ten komunikat ma pierwszeństwo). Powód: od 8.10 serwer wysłał 34 powiadomienia na stary telefon Krystiana i żadne się nie wyświetliło.
- **iPhone — lżejsza aktualizacja** (obszar chroniony: service worker i pamięć aplikacji). Pliki `/assets/` ze skrótem treści w nazwie, które się nie zmieniły, są kopiowane z poprzedniej wersji zapisanej w telefonie. Z serwera pobierane są tylko nowe pliki; wcześniej każda wersja pobierała wszystkie ok. 145 plików (ok. 3,3 MB przez sieć). Strona startowa, ikony i pliki bez skrótu w nazwie — zawsze z serwera. Zasada „wszystkie pliki krytyczne albo zostaje stara wersja” bez zmian; baza zdjęć w telefonie (IndexedDB) nietknięta.
- **Kopie zapasowe** (zgoda właściciela 17.12.2026): drugie codzienne uruchomienie (`backup-r2.yml`, ok. 13:20) oraz strażnik `backup-watchdog.yml` co godzinę — gdy brak udanej kopii od 26 h, uruchamia kopię od razu i otwiera jedno zgłoszenie `backup-failure` (powiadomienie GitHuba), które zamyka najbliższa udana kopia. Bez sekretów kopii i bez połączenia z produkcją.
- CI: testy bazy 13.99 i 14.08 czekają na gotowość PostgreSQL przez TCP, tak jak testy od 14.23 (wcześniej mogły trafić w restart bazy testowej w kontenerze).
- Testy: `smoke-push-off-banner-v1532.mjs` (stany PUSH, zgodność z przełącznikiem), E2E `mobile-push-off-banner-v1532.spec.js` (7 testów: pasek, hit-test „Włącz”, ciemny motyw, zablokowane, Safari ×2, włączony, bez klucza), `smoke-sw-precache-reuse-v1532.cjs` (prawdziwy service worker w atrapie; RED na 15.31), E2E na zbudowanej aplikacji `mobile-precache-reuse-v1532.spec.js` (Chromium i WebKit; RED na 15.31), `smoke-backup-watchdog-v1532.mjs`.

## 15.31
- Poprawki z audytu 17.12.2026 (polecenie właściciela: najważniejsze zmiany w jednym wydaniu). Bez zmian bazy i aplikacji na telefonie; rozmiary liter bez zmian.
- Szczegóły montażu (komputer): tytuł „Urządzenia” nie chowa się już pod przyciskiem „Dodaj / edytuj urządzenia i tabliczki” (przy 1440 i 1536 px łamał się na „URZĄDZE / IA”). Gdy brakuje miejsca, przycisk przechodzi pod tytuł, wyrównany do prawej.
- Montaże z otwartym montażem: lista mieści się w całości. Na laptopie 1536 px widać wszystkie kolumny — klient zajmuje resztę miejsca, Monter i Data są węższe, w Tabliczkach zostaje kropka i licznik (pełny opis w podpowiedzi), filtr ma własny wiersz. Na węższej liście (poniżej 560 px, np. okno 1440 px) kolumny FV i Data są schowane zamiast uciętych (data jest w nagłówku szczegółów); w widoku faktur (Zakończone, FV) FV zostaje, a przy liście poniżej 700 px chowany jest Monter. Lista bez otwartego montażu bez zmian (15.26).
- Centrum 360: wykres „Montaże w bieżącym tygodniu” podświetla dzisiejszy dzień. Wcześniej zawsze poniedziałek (`index === 0`).
- Testy: naprawione 2 nieaktualne testy grupy `ui-fast-mobile` — `smoke-leak-tests-v1428` (lista modułów zmieniona w 15.17) i `smoke-admin-mobile-edit-compact-v1298` (dwie sekcje „WAWIS 13.01” w pliku CSS). Bez tej naprawy najbliższe wydanie samych stylów telefonu dostałoby NO-GO. Nowy E2E `desktop-audit-fixes-v1531.spec.js` (9 testów; RED bez poprawki: 8 z 9 padają, dziewiąty pilnuje listy bez otwartego montażu z 15.26).

## 15.30
- Montaże na komputerze (zgłoszenie właściciela 17.12.2026): po otwarciu montażu lista i szczegóły sięgają do dołu okna. Wcześniej kończyły się ok. 64 px wyżej, a dół listy był ucięty — wysokość uwzględniała górny pasek wyszukiwania, który jest wyłączony.
- Menu boczne na komputerze (zgłoszenie właściciela 17.12.2026): na laptopie (1080p, skala 125%) mieści się bez przewijania. Na niższych ekranach (do 860 px wysokości okna) mniejsze odstępy, niższe wiersze, mniejsze logo i awatar; logo nie nachodzi już na „Centrum 360”. Rozmiary liter bez zmian. Menu mieści się do ok. 650 px wysokości okna (wcześniej 765 px).
- Nowy E2E `desktop-layout-laptop-v1530.spec.js` (1536×715, 710 i 680 px; RED bez poprawki: 3/3 padają). Bez zmian aplikacji na telefonie i bazy.

## 15.29
- iPhone — kolejka zdjęć (obszar chroniony: wysyłka zdjęć i ponawianie; decyzja właściciela 17.12.2026): przebieg kolejki przerwany tuż po przejęciu zdjęcia (np. przy starcie aplikacji, gdy dochodzi lista montaży) oddaje zdjęcie od razu. Wcześniej zostawało jako „Wysyłanie” z blokadą 3 min, a stara tabliczka z błędem nie była uzgadniana z kopią na serwerze do końca blokady. Zwalniane jest tylko własne przejęcie; nic nie jest usuwane, wysyłka bez decyzji użytkownika bez zmian, baza telefonu bez zmiany wersji.
- Przy odtworzeniu kolejki stara tabliczka jest porównywana z serwerem według statusu zapisanego w kolejce (także „Wysyłanie” po przerwanym przebiegu).
- Nowy E2E `mobile-photo-queue-claim-release-v1529.spec.js` (RED bez poprawki: 2 z 3 testów padają). Niestabilny wcześniej `mobile-resilience` „serwerowa tabliczka…”: przed poprawką 2–4 na 10 nieudanych, po poprawce 12/12.

## 15.28
- Testy (decyzja właściciela 17.12.2026, punkt 2 — luki w atrapie bazy, dokończenie): pozostałe 12 funkcji bazy ma obsługę w obu atrapach (komputer i iPhone) — wspólny plik `src/lib/mockSharedRpc.js`, zasady jak na produkcji: usuwanie urządzenia i jednostki wewnętrznej z montażu (przenumerowanie urządzeń i zdjęć), faktura VAT (ustawienie i potwierdzenie), tabliczki znamionowe, historia SMS (cała i urządzenia), powiadomienia push, synchronizacja przyrostowa iPhone'a (`get_mobile_change_head/batch`, rejestr zmian jak wyzwalacze produkcji). Lista funkcji bez atrapy: 12 → 0.
- Nowe testy: `smoke-mock-shared-rpc-v1528.mjs` (65 sprawdzeń obu atrap, grupa core), `desktop-job-device-vat-v1528.spec.js` (usunięcie urządzenia 2 z 3, przełącznik FV), `mobile-incremental-sync-v1528.spec.js` (dwa iPhone'y — zmiana pracownika dociera do administratora przez synchronizację przyrostową bez odświeżania).
- Bez zmian aplikacji i bazy.

## 15.27
- Testy wizyt serwisowych (decyzja właściciela 17.12.2026, punkt 2 — luki w atrapie bazy): atrapa komputerowa obsługuje 11 funkcji wizyt serwisowych (`service_visit_admin_search/create/cancel/trash/restore/save_item/wait_for_signature/complete/delete_photo`, naklejki QR wizyty) z tymi samymi zasadami co produkcja (definicje odczytane 17.12.2026): tylko administrator, urządzenia klienta, statusy, kosz, zgodność migawki protokołu z wynikami, pliki w Storage.
- Atrapa obsługuje też `.not()` i dołączanie powiązanych tabel (`client:contractors(...)`, `items:service_visit_devices(...)`, `alias:tabela!klucz_fkey(...)`) z uprawnieniami produkcji, zapis bajtów i zbiorcze linki w Storage.
- Nowy E2E `desktop-service-visits-v1527.spec.js`: wyszukanie klienta, umówienie przeglądu, zmiana terminu, odwołanie, kosz i przywrócenie; wykonanie przeglądu — wynik urządzenia, oczekiwanie na podpis, podpis klienta i zapis protokołu PDF.
- Lista funkcji bez atrapy: 23 → 12 (pozostałe w kolejnym wydaniu). Bez zmian aplikacji i bazy.

## 15.26
- Montaże i Urządzenia na komputerze (wariant A, decyzja właściciela 17.12.2026): bez wybranego montażu / urządzenia lista zajmuje całą szerokość — na laptopie widać wszystkie kolumny (Tabliczki, FV, Data montażu; w Urządzeniach pełny klient i model, długie nazwy zawijają się). Po kliknięciu pozycji wraca podział lista + szczegóły jak dotąd; w Urządzeniach „Zamknij” przywraca pełną listę. Usunięty pusty panel „Wybierz urządzenie z tabeli”.
- Baza (decyzja właściciela 17.12.2026): trzy funkcje bazy (`admin_delete_jobs_recoverable`, `save_job_with_access`, `current_user_mfa_ok`) nie są już dostępne bez logowania (odebrane `anon` i `PUBLIC`; konto aplikacji i serwer bez zmian). Migracja `20261217110000_revoke_anon_execute_v1526.sql` zastosowana na produkcji 17.12.2026 i sprawdzona zapytaniem: 0 funkcji dostępnych bez logowania. Wycofanie: `docs/revoke-anon-execute-rollback-v1526.sql`.
- Testy: `desktop-lists-laptop-v1525.spec.js` bez wyjątków — Montaże i Urządzenia sprawdzane w pełni (plus otwarcie szczegółów i „Zamknij”); `smoke-supabase-access-v1525.mjs` pilnuje, że żadna funkcja bazy nie jest dostępna bez logowania. Bez zmian aplikacji na telefonie.

## 15.25
- Testy bliżej produkcji (decyzja właściciela 17.12.2026, punkty 1 i 2 z przeglądu procesu wydawania):
  - **Atrapy bazy z uprawnieniami produkcji.** `src/lib/supabaseProductionAccess.js` — zapis uprawnień konta aplikacji na produkcji (tabele, kolumny, funkcje bazy, miejsca na pliki, funkcje serwera; odczyt `scripts/supabase-access-snapshot.sql`, tylko SELECT). Obie atrapy (komputer i iPhone) odrzucają dokładnie to, co odrzuca produkcja — także zmianę kolumn wizyt serwisowych spoza dozwolonych (błąd 15.19/15.20 przeszedłby wtedy testy na czerwono). Plik nie trafia do aplikacji.
  - **Nowy test `smoke-supabase-access-v1525.mjs`** sprawdza każde wywołanie bazy w kodzie: 76 funkcji, 22 tabele, 5 miejsc na pliki, 14 funkcji serwera. Wydanie stanie przy wywołaniu, którego produkcja nie ma albo nie pozwala, i przy nowej funkcji bazy nieznanej atrapom. Stan wyjściowy: 23 funkcje bez obsługi w atrapach (m.in. panel wizyt serwisowych, synchronizacja przyrostowa iPhone'a) — zapisane z powodem.
  - **Nowy test list na komputerze przy ekranie laptopa** (`desktop-lists-laptop-v1525.spec.js`, 1536×730, jasny i ciemny, 300 rekordów): Montaże, Kontrahenci, Urządzenia, Tankowania, Zgłoszenia — przewijanie kółkiem do ostatniego wiersza, wiersze i przyciski w całości i klikalne.
- Naprawione przy okazji: lista Urządzeń — po dojściu do końca listy kółko nie przewijało strony, więc ostatnie wiersze zostawały pod krawędzią ekranu (ustawienie z 15.22). Test 15.22 w wariancie „ciemny” sprawdzał w praktyce tryb jasny — poprawiony.
- Zgłoszone właścicielowi do decyzji (bez zmian w tym wydaniu): na laptopie Montaże i Urządzenia mają listę ok. 590 px obok panelu szczegółów — kolumny Tabliczki/FV/Data montażu poza widokiem, klient i model ucięte; 3 funkcje bazy wywoływalne bez logowania; tabela `mobile_sync_receipts` i funkcja `get_storage_backup_overview`, których nie ma na produkcji (kod obsługuje ich brak).
- Bez zmian bazy i aplikacji na telefonie.

## 15.24
- Szybsze wydawanie (decyzja właściciela 17.12.2026, po analizie czasu wydania 15.23: 35 min od PR do produkcji, z tego 2 × 15 min CI):
  - Testy iPhone'a (E2E `@mobile`, 213 testów) w CI w 2 procesach zamiast 1. Próba w GitHub Actions (3 przebiegi na wariant): 1 proces 13,1–13,5 min, 2 procesy 5,7–6,1 min, wszystkie zielone bez ponowień; 3 procesy — 2 z 3 nieudane (testy zależne od czasu), więc górna granica to 2. `WAWIS_MOBILE_E2E_WORKERS=1` uruchamia pojedynczo do diagnozy.
  - `ready_for_main=true` ustawiane już w commicie wydania — bez drugiego, identycznego przebiegu CI po samej zmianie znacznika. Scalenie nadal wyłącznie przy zielonym `targeted-checks` i Closure Gate GO na tym samym commicie (ruleset `main`); bramka wdrożenia Vercel bez zmian. Opis w `CLAUDE.md` i `RELEASE-CHECKLIST.md`.
- Bez zmian aplikacji, bazy i zakresu testów.

## 15.23
- SMS → „Po okresie przypomnień”: jeden wiersz na klienta zamiast jednego na urządzenie (zgłoszenie właściciela 17.12.2026: ROBERT TESTOWIAK, dwa urządzenia, dwa wiersze). W kolumnie „Urządzenie” wszystkie urządzenia klienta (model i numer seryjny w dwóch liniach); licznik kafelka liczy klientów.
- „Przedłuż o 5 lat” i „Przedłuż i wyślij SMS teraz” obejmują wszystkie urządzenia klienta; „teraz” wysyła jeden SMS. Wcześniej drugie kliknięcie kończyło się czerwonym komunikatem (SMS na ten numer już dziś poszedł — wysyłka jest grupowana po numerze) i zbędną pozycją w „Niewysłanych”. Podwójnego SMS-a nie było.
- Urządzenie klienta, którego nie da się przedłużyć (np. bez zgody na SMS), jest wypisane pod przyciskami — reszta przedłuża się normalnie. „Usuń” i akcje dla zaznaczonych też działają na klienta.
- Klienci łączeni po numerze telefonu (jak wysyłka SMS); bez numeru — po kontrahencie. Bez zmian bazy i aplikacji na telefonie. Testy: `smoke-sms-ended-group-v1523.mjs`, E2E `desktop-sms-ended-v1512.spec.js` (nowy przypadek: dwa urządzenia, jeden wiersz, jeden SMS).

## 15.22
- Kontrahenci (komputer): lista znowu przewija się kółkiem myszy do ostatniego klienta, a „Edytuj” i „Usuń” są widoczne w całości (zgłoszenie właściciela 16.12.2026, laptop, 1380 kontrahentów). Błąd był już przed 15.19 (tak samo na 15.18).
- Przyczyna: reguła z 8.27 (`overflow:hidden !important` na karcie tabeli) wyłączała przewijanie listy z 8.22, a tabela miała co najmniej 920 px przy liście o szerokości ok. 590 px obok panelu szczegółów — kolumna z przyciskami chowała się pod panelem „Wybierz kontrahenta z tabeli”.
- Teraz tabela mieści się w liście: „Edytuj” nad „Usuń” (jak w Urządzeniach), nazwa i adres zawijają się zamiast ucinać, e-mail z wielokropkiem. Nagłówek tabeli zostaje u góry przy przewijaniu. Rozmiar liter bez zmian.
- Urządzenia (komputer): to samo przewijanie listy; „Historia SMS” nie jest już ucinany (stos przycisków miał stałe 96 px).
- Bez zmian bazy i aplikacji na telefonie. Test: E2E `desktop-split-list-scroll-v1522.spec.js` (ekran 1536×730, tryb jasny i ciemny, 1200 kontrahentów, 300 urządzeń).

## 15.21
- Kontrahenci, „Zostaw tę, połącz resztę”: adresy łączonej karty są dopisywane do karty, która zostaje, jako dodatkowe adresy klienta (prośba właściciela 16.12.2026 — np. starsza osoba z dwoma adresami pod jednym numerem). Adres główny się nie zmienia; ten sam adres nie jest dublowany; adres główny duplikatu dostaje nazwę z nazwy duplikatu (np. „Maria Kowalska”), własne nazwy adresów (np. „Działka”) zostają.
- Przeniesione montaże wskazują właściwy adres na karcie, która zostaje (`contractor_address_id` przepinany w dwóch krokach, bezpiecznie także przy zamianie identyfikatorów).
- Uzupełniana też pusta osoba kontaktowa; w notatce karty zapis „Połączono z kartą „…” (data)”. Karta „Po połączeniu” pokazuje wszystkie adresy i „dopisano N adresów”.
- Bez zmian bazy i aplikacji na telefonie. Testy: `smoke-contractor-review-v1519.mjs`, E2E `desktop-contractor-review-v1519.spec.js` (rozszerzone).

## 15.20
- Kontrahenci, „Do poprawienia” → „Zostaw tę, połącz resztę”: naprawiony błąd „Nie udało się sprawdzić zgłoszeń: permission denied for table service_requests” (zgłoszenie właściciela 16.12.2026). Zgłoszenia klientów (QR) są teraz sprawdzane tak jak w module Zgłoszenia (funkcją bazy), a wizyty serwisowe tylko odczytem — przy zgłoszeniach albo wizytach duplikatu łączenie jest blokowane przed jakąkolwiek zmianą. Błąd zatrzymywał łączenie na samym początku, więc żadne dane nie zostały zmienione.
- Po połączeniu pojawia się karta „Po połączeniu” z aktualnymi danymi klienta, który został (telefon, e-mail, NIP, osoba kontaktowa, adresy, liczba montaży i urządzeń, co przeniesiono i co uzupełniono) oraz przyciski „Edytuj” i „Pokaż kartę klienta” (prośba właściciela).
- W grupie duplikatów przycisk „Usuń” przy każdej karcie (prośba właściciela). Aktywny tylko dla pustej karty — bez montaży, urządzeń, wycen, wizyt i zgłoszeń (np. literówka „JAN STOLOWSKI”); przy karcie z powiązaniami zablokowany z podpowiedzią „użyj Zostaw tę, połącz resztę”, bo samo usunięcie odpięłoby urządzenia od klienta i wyłączyło im przypomnienia SMS.
- Atrapa testowa odwzorowuje uprawnienia produkcji (brak odczytu `service_requests`, brak zmian `service_visits`). Bez zmian bazy i aplikacji na telefonie.

## 15.19
- Kontrahenci (komputer): usunięte „Import XLSX” i „Export XLSX” (decyzja właściciela 16.12.2026 — nie będą już używane). W ich miejscu przycisk „Do poprawienia” z licznikiem.
- „Do poprawienia” — zakładki: „Możliwe duplikaty” (ten sam telefon, NIP, e-mail albo te same słowa w nazwie, np. „WZOREK ADAM” / „ADAM WZOREK”), „Błędny e-mail”, „Numer nie do SMS” (np. dwa numery w polu; numer zagraniczny nie jest zgłaszany), „Nazwa to adres” (np. „Przykładowa 3”), „Brak telefonu w karcie” (montaż ma numer, karta nie).
- „Edytuj” otwiera zwykłą edycję kontrahenta; po zapisie wraca do „Do poprawienia”. Pozycja znika sama po poprawieniu.
- Duplikaty: „Zostaw tę, połącz resztę” przenosi urządzenia, montaże, wyceny i wizyty serwisowe na kartę, która zostaje, uzupełnia jej puste pola (telefon, e-mail, NIP) i dopiero po sprawdzeniu, że przy duplikacie nic nie zostało, usuwa duplikat. Zwykłe „Usuń” zostawiało urządzenia bez kontrahenta (przypomnienia SMS dla urządzeń ze starej bazy przestawały działać). Przy zgłoszeniach klienta (QR) łączenie jest blokowane. „To nie duplikat” (np. rodzina z jednym numerem) — zapamiętane na tym komputerze.
- Bez zmian bazy i aplikacji na telefonie. Testy: `smoke-contractor-review-v1519.mjs` (grupa desktop), E2E `desktop-contractor-review-v1519.spec.js`.

## 15.18
- „Kontrola montaży” bez zakładki „Bez protokołu” (decyzja właściciela 16.12.2026): protokół wystawia się wyłącznie w aplikacji na iPhonie z odręcznym podpisem klienta, więc z komputera nie da się tego braku uzupełnić. Zostają „Bez urządzenia” i „Bez daty montażu”; licznik w Centrum 360 liczy tylko je. Widok nie czyta już tabeli protokołów.
- Bez zmian bazy, funkcji serwera i aplikacji na telefonie. Testy: `smoke-job-verification-v1517.mjs`, E2E `desktop-job-verification-v1517.spec.js` (zaktualizowane).

## 15.17
- Nowy widok „Kontrola montaży” (komputer, administrator, tylko odczyt) — prośba właściciela 16.12.2026 po audycie. Wejście: Centrum 360 → „Szybkie filtry” → „Montaże do sprawdzenia” (z licznikiem). Bez nowej pozycji w menu bocznym — menu ma się mieścić bez przewijania (14.92).
- Lista zakończonych montaży, którym czegoś brakuje, z zakładkami i licznikami:
  - „Bez urządzenia” — montaż nie ma rekordu w module Urządzenia, więc klient nie dostanie przypomnienia SMS o przeglądzie (audyt 16.12.2026: 18 montaży, 15 ze zgodą na SMS);
  - „Bez daty montażu” — bez daty nie da się wyliczyć terminu przeglądu;
  - „Bez protokołu” — zakończony po wprowadzeniu protokołów (od pierwszego protokołu w bazie), a bez podpisanego protokołu PDF.
- Kliknięcie otwiera montaż w Montażach; pozycja znika sama, gdy brak zostanie uzupełniony. Błąd odczytu pokazuje komunikat (licznik w Centrum 360: „—”), nigdy pustą listę. Urządzenia i protokoły czytane stronami (>1000 rekordów).
- Bez zmian bazy, uprawnień, funkcji serwera i aplikacji na telefonie. Test: `scripts/smoke-job-verification-v1517.mjs` (grupa desktop) i E2E `tests/e2e/desktop-job-verification-v1517.spec.js`.

## 15.16
- Numer telefonu obowiązkowy przy każdym nowym kliencie (Kontrahenci, komputer i telefon) i nowym montażu (administrator i pracownik) — decyzja właściciela 15.12.2026. Co najmniej 9 cyfr (numer zagraniczny też przejdzie). Administrator może wybrać klienta z katalogu — wtedy montaż dostaje jego numer. Edycja starych klientów i montaży bez numeru działa jak dotąd.
- Import XLSX kontrahentów: wiersz bez numeru trafia do „błędnych” zamiast przerywać import.
- Moduł SMS: usunięty kafelek „Brak telefonu” (15.15) — po uzupełnieniu numerów zostali klienci z importu, do których nie ma numeru; zgoda na SMS zostaje, przypomnienia ruszą, jeśli numer zostanie wpisany w karcie klienta. Kolejka nadal nie tworzy wpisów za minione lata (15.15).

## 15.15
- Moduł SMS (decyzja właściciela 15.12.2026, przegląd modułu):
  - piąty kafelek „Brak telefonu”: klienci ze zgodą na SMS bez prawidłowego numeru (dotąd kolejka pomijała ich po cichu; 15.12.2026: 75 urządzeń). Numer wpisuje się wprost w tabeli; starsze urządzenie → telefon klienta, montaż → numer do SMS (`sms_recipient_phone`, kontakt w montażu bez zmian). Baza: `admin_set_sms_phone_v1515` (administrator z MFA, ta sama walidacja co przy wysyłce);
  - kolejka (`generate-service-sms-queue`) nie tworzy już nowych wpisów za lata, których okno wysyłki minęło (np. po uzupełnieniu numeru albo przedłużeniu) — tylko bieżący termin. Wpis, który był w kolejce i przegapił okno, nadal trafia do „Niewysłanych”;
  - „Po okresie przypomnień”: zaznaczanie wielu i przyciski „Usuń zaznaczone”, „Przedłuż zaznaczone”, „Przedłuż i wyślij zaznaczone” (jedno potwierdzenie, podsumowanie, błędy pojedynczych pozycji nie zatrzymują reszty).
- Punkt 4 przeglądu (więcej SMS-ów wiosną) — bez osobnej zmiany; obsługują go punkty 1 i 3.

## 15.14
- Moduł SMS, „Po okresie przypomnień”: trzeci przycisk „Usuń” (decyzja właściciela 15.12.2026) — po potwierdzeniu pozycja znika z listy, bez przedłużenia i bez SMS. Urządzenie, klient, montaż i historia SMS zostają bez zmian; „Usuń” jest też przy pozycjach, których nie da się przedłużyć (np. zła data montażu).
- Baza: `20261215130000_sms_reminder_dismiss_v1514.sql` — tabela `private.sms_reminder_dismissals_v1514` (kto i kiedy usunął), `admin_dismiss_ended_reminder_v1514`, `admin_list_ended_reminder_dismissals_v1514` (administrator z MFA). Przywrócenie pozycji: wpis usuwany z tej tabeli (SQL). Wycofanie: `docs/sms-reminder-dismiss-rollback-v1514.sql`.

## 15.13
- Moduł SMS, „Po okresie przypomnień”: dwa przyciski — „Przedłuż o 5 lat” i „Przedłuż i wyślij SMS teraz” (decyzja właściciela 15.12.2026: przy montażu np. z lipca sam „Przedłuż” dałby pierwszy SMS dopiero w lipcu). Drugi przycisk po potwierdzeniu przedłuża i od razu wysyła SMS tą samą drogą co „Wyślij ponownie” w „Niewysłanych” (zgoda SMS, aktualny telefon, jedna wysyłka na klienta). SMS teraz nie zabiera przyszłej rocznicy: gdy tegoroczna rocznica jeszcze nie nadeszła, przyjdzie normalnie; gdy minęła, ten przegapiony SMS jest właśnie wysyłany teraz.
- Baza: `20261215110000_sms_reminder_extend_send_now_v1513.sql` — `admin_extend_service_reminders_v1513(p_device_id, p_job_id, p_send_now)`; brak zgody lub telefonu → nic się nie zmienia. Nieudana wysyłka: przedłużenie zostaje, SMS czeka w „Niewysłanych”.

## 15.12
- Moduł SMS (komputer): czwarty kafelek „Po okresie przypomnień” — urządzenia i montaże, którym minął 5-letni okres przypomnień (ostatnie przypomnienie + 62 dni okna wysyłki). Przycisk „Przedłuż o 5 lat” (po potwierdzeniu) — przypomnienia wracają w kolejne rocznice montażu, najwyżej do 10 lat od montażu. Bez zgody SMS, bez telefonu albo przy złej dacie montażu przycisk jest zablokowany z powodem. Decyzja właściciela 15.12.2026.
- Baza: migracja `20261215090000_sms_reminder_extend_v1512.sql` — `admin_extend_service_reminders_v1512` (administrator z MFA), stały okres z 11.76 (`= 5`) zmieniony na „5 albo 10 lat”, `admin_upsert_device` nie cofa przedłużenia przy edycji urządzenia. Aplikacja zachowuje 10 lat w danych urządzenia (`normalizeDeviceRecord`). Style kafelka w `src/components/sms/sms-ended-v1512.css` (`styles.css` bez zmian). Wycofanie: `docs/sms-reminder-extend-rollback-v1512.sql`.
- Uwaga: jeśli pierwsza rocznica po przedłużeniu minęła ponad 62 dni temu, kolejka SMS zapisze ją jako niewysłaną (jak każdy przegapiony termin); następne przypomnienie w kolejną rocznicę.

## 15.11
- Ostrzeżenie SMS o zaciętych PUSH sprawdzane tylko w godzinach pracy 7:00–16:59 (decyzja właściciela 12.12.2026; w 15.10: 6:00–21:59). Migracja `20261212090000_push_stall_work_hours_v1511.sql` (create or replace zadania), bez zmian danych.

## 15.10
- Ostrzeżenie SMS o zaciętych PUSH (decyzja właściciela 11.12.2026): zadanie bazy co 5 minut (6:00–21:59) sprawdza, czy telefon administratora potwierdził odbiór wysłanych PUSH. Brak potwierdzenia przez 15 minut → SMS na numer serwisowy z ustawień SMS (606 553 984) z instrukcją „przełącz PUSH na OFF, potem na ON”. Najwyżej 1 SMS na 6 godzin; po ponownym włączeniu PUSH stare wpisy się nie liczą.
- Tło: 9–11.12.2026 (i kilka razy w listopadzie) Apple przyjmował PUSH do iPhone'a administratora, ale doręczał je dopiero po kilku godzinach; pomagało ponowne włączenie PUSH.
- Nowe: migracja `20261211140000_push_stall_alert_v1510.sql`, funkcja Edge `push-stall-alert` (bez nowych sekretów), wycofanie `docs/push-stall-alert-rollback-v1510.sql`, smoke `scripts/smoke-push-stall-alert-v1510.mjs`.

## 15.09
- PUSH: wszystkie wysyłki Web Push (`send-assignment-push`, `send-fuel-entry-push`, `send-protocol-signed-push`, `send-service-visit-assignment-push`, `send-service-visit-completed-push`, `notify-new-login`, `generate-service-sms-queue`, `qr-service-request`, `quote-public`) mają `urgency: "high"` i `TTL: 86400`. Przyczyna: 09.12.2026 powiadomienia o podpisanym protokole i zakończeniu montażu zostały przyjęte przez Apple (201), ale dotarły na telefon dopiero po kilku godzinach — bez nagłówka `Urgency` Apple traktuje PUSH jako zwykły i może wstrzymać go do wybudzenia telefonu.
- `send-assignment-push`: wdrożona wersja z repozytorium obejmuje też zaległą weryfikację ról odbiorców z 12.69 (Codex P1-05), która nie trafiła wcześniej na produkcję.
- Nowy smoke `scripts/smoke-push-urgency-v1509.mjs` pilnuje, żeby każda wysyłka PUSH miała wysoką pilność.
- Test `smoke-sms-identity-pagination-v1257` liczy daty względem dnia uruchomienia (stałe daty z października wygasły 08.12.2026).

## 15.08
- **Wyceny: trzy rodzaje oferty** (decyzja właściciela 06.12.2026, wzory ofert właściciela).
  - „Rodzaj oferty” w wycenie: **Zwykła (bez etapów)**, **Z etapami (I i II)** — od razu ETAP I i ETAP II z osobnymi sumami, **Uproszczona** — jak oferta „OSP Parkoszowice”: zakres prac, pozycje z ilością bez cen i jedna kwota „Koszt urządzeń wraz z montażem – … zł netto + 23% VAT – … zł brutto”.
  - PDF i strona klienta pokazują wybrany rodzaj. Wyceny sprzed 15.08 z kilkoma etapami otwierają się jako „Z etapami”.
  - Baza: kolumna `quotes.layout` (domyślnie zwykła) i zapis jej w `quote_save_v1505`; funkcja `quote-public` zwraca rodzaj oferty.
- Testy: `smoke-quotes-v1505` (rodzaje, kwoty uproszczonej), `smoke-quotes-public-v1507`, E2E `desktop-quote-layouts-v1508`, `public-quote-v1507` (uproszczona).

## 15.07
- **Wyceny — etap 2: link dla klienta i akceptacja** (decyzje właściciela 06.12.2026).
  - „Wyślij klientowi”: SMS z linkiem (bez polskich znaków, 1 wiadomość) i e-mail z linkiem i PDF (biuro@wawis.pl). Wycena dostaje losowy kod linku i stan „Wysłana”.
  - Strona klienta `serwis.wawis.pl/?w=<kod>` bez logowania: wycena jak w PDF, „Akceptuję” (jednorazowo, z uwagą), „Mam pytanie” (pytanie + telefon), „Pobierz PDF”; po terminie ważności akceptacja zablokowana.
  - PUSH do administratora: klient otworzył wycenę (raz), zaakceptował, zadał pytanie. Podgląd pracownika nie liczy się jako otwarcie.
  - Lista „Do przypomnienia” (wysłane bez odpowiedzi od 3 dni) i „Przypomnij klientowi” (ręcznie). Historia zdarzeń w wycenie.
  - Baza: nowe kolumny w `quotes`, tabela `quote_events` (tylko administrator, MFA). Funkcje serwera `quote-public` (publiczna, z limitami) i `quote-send` (administrator). Bez nowych sekretów.
- Testy: `scripts/smoke-quotes-public-v1507.mjs` (prawdziwe handlery Edge na atrapach), E2E `public-quote-v1507`, `desktop-quotes-send-v1507`.

## 15.06
- **Wycena PDF: kolumny „j.m.” i „Cena netto” nie nachodzą na siebie** (zgłoszenie właściciela 06.12.2026, zdjęcie). Ilość i j.m. przesunięte w lewo, cena netto ma miejsce do „100 000,00 zł”. Suma etapu: „Razem ETAP I: … netto” (bez zmiany na małe litery).
- Test: `scripts/smoke-quotes-v1505.mjs` sprawdza odstępy kolumn.

## 15.05
- **Komputer: nowy moduł „Wyceny” — etap 1 planu „WAWIS — moduł Wyceny” (zgoda właściciela 06.12.2026).** Pozycja „Wyceny” w lewym menu (Komunikacja), tylko administrator.
  - Cennik: 36 urządzeń Rotenso z cennika 2026 (ceny netto po rabacie, samo urządzenie) + usługi (montaż standardowy do 3 mb — 1 500 zł netto, instalacja za mb). Edycja cen; zmiana nie rusza zapisanych wycen.
  - Wycena: klient z Kontrahentów albo wpisany ręcznie, pozycje z cennika i własne, etapy z osobnymi sumami, netto + brutto 8% (dom) i 23% (firma), wstęp i „Oferta obejmuje” z ofert właściciela, dopisek o rabacie, uwagi, notatka wewnętrzna. Ważna 14 dni. Numer W/MM/RRRR/NN.
  - PDF na papierze firmowym (logo, dane firmy, biuro@wawis.pl). Stany ustawiane ręcznie: wysłana / zaakceptowana / odrzucona; po terminie — „wygasła”.
  - Baza: nowe tabele `quote_price_list`, `quotes`, `quote_items` i funkcja `quote_save_v1505` — tylko administrator (RLS + MFA). Istniejące dane bez zmian. Migracja `20261206100000_quotes_v1505.sql`.
  - Strona dla klienta, akceptacja linkiem i SMS — etap 2.
- Testy: `scripts/smoke-quotes-v1505.mjs`, `tests/e2e/desktop-quotes-v1505.spec.js`.

## 15.04
- **Komputer: w „Zakończone” i „FV” kolumna FV pokazuje stan faktury VAT napisem.** „FV” (zielone, faktura potwierdzona w Fakturowni; pełna nazwa i numer w podpowiedzi), „Ręcznie” (niebieskie, oznaczona ręcznie jako wystawiona), „Brak” (czerwone). Kolumna Status zostaje. Kolumna FV jest szersza kosztem Klienta i wolnego miejsca przy inicjałach monterów; Status bez zmian — tabela się nie poszerza, rozmiar liter bez zmian. W pozostałych statusach bez zmian. Telefon i baza bez zmian (decyzja właściciela 05.12.2026).
- Test: `tests/e2e/desktop-invoice-status-column-v1504.spec.js`.

## 15.03
- **Komputer: nowa ikona „FV” — zakończone montaże bez faktury VAT.** Piąta ikona po „Zakończone”, czerwona, z licznikiem. Kliknięcie pokazuje tylko zakończone montaże z czerwoną kropką w kolumnie FV; po wystawieniu faktury montaż sam znika z listy. Tylko administrator; telefon bez zmian, baza bez zmian (decyzja właściciela 05.12.2026).
- Test: `tests/e2e/desktop-missing-invoice-v1503.spec.js`.

## 15.02
- **Komputer: po powrocie z Fakturowni potwierdzona faktura nie wraca już na ekranie do „Faktura VAT niewystawiona”.** Zgłoszenie właściciela z 25.11.2026, faktura 33/11/2026.
  - Przyczyna: po powrocie do karty aplikacja jednocześnie odświeżała listę montaży i potwierdzała fakturę. Odpowiedź listy, wysłana sekundę przed potwierdzeniem, przyszła po nim i nadpisała ekran starym stanem. Druga kontrola dostała z serwera „Faktura została już potwierdzona.” i pokazała to jak błąd. **W bazie przez cały czas było dobrze.**
  - Poprawka: po potwierdzeniu aplikacja ponownie czyta z bazy stan faktury tego montażu (po 2,5 s i po 7 s) i ustawia go na ekranie. Odpowiedź „już potwierdzona” jest traktowana jako sukces: aplikacja odczytuje stan z bazy i pokazuje „Potwierdzono fakturę VAT … w Fakturowni.”
- Obie atrapy Supabase w testach (komputer i telefon) obsługują akcje `pending` i `verify` funkcji `fakturownia-client`.
- Testy: nowy E2E `desktop-invoice-already-confirmed-v1502`.

## 15.02
- uzupełnij opis zmian dla wersji 15.02

## 15.01
- **Telefon: górne menu 12 px niżej** (decyzja właściciela z 24.11.2026). iPhone przyciemnia górną krawędź ekranu pod paskiem stanu, czyli pod godziną i baterią. Górna ramka menu wpadała w ten pas i wyglądała na przyciemnioną. Pomiar na zrzucie właściciela: tło od jasności ok. 3 do ok. 20 na odcinku ok. 40 px. Styl aplikacji niczego tam nie przyciemniał.
- **Tryb ciemny: kolor paska systemu (meta `theme-color`) = kolor tła strony** (`#141416` zamiast `#0c0c0d`), żeby przejście pod paskiem stanu było mniej widoczne.
- Testy: E2E `mobile-top-compact-v1500` (menu co najmniej 20 px od góry), `dark-theme-v1484` (nowy kolor paska).

## 15.01
- uzupełnij opis zmian dla wersji 15.01

## 15.00
- **Telefon: niższy górny pasek modułów** (Montaże, Kontrahenci, Paliwo, Urządzenia, Cennik). Decyzja właściciela z 24.11.2026. Wysokość spada z 56 do ok. 50 px. Przyciski zostają 44 px, bo to zalecenie Apple dla obszaru dotyku i pilnują tego istniejące testy, więc mniejsza jest tylko ramka wokół nich. Wielkość liter bez zmian.
- **Telefon: cztery ikony statusów montaży trochę większe**: 64 → 74 px, ok. +15%. Puste odstępy między nimi są mniejsze, a wszystkie cztery nadal mieszczą się w jednym rzędzie.
- Styl w nowym pliku `src/mobile791/v1500-mobile-top-compact.css`.
- Testy: nowy E2E `mobile-top-compact-v1500` (administrator i pracownik: wysokość paska, ikony 74 px w jednym rzędzie, litery 11 px).

## 15.00
- uzupełnij opis zmian dla wersji 15.00

## 14.99
- **Telefon: naklejki QR bez internetu** (decyzja właściciela z 24.11.2026). Naklejkę można zeskanować albo wpisać ręcznie w karcie urządzenia („Przypisz naklejkę QR”) i w kreatorze urządzeń. Zapisuje się na telefonie i przypisuje sama, gdy wróci internet. Działa też przy słabym zasięgu.
  - Po powrocie zasięgu **serwer sprawdza naklejkę**: czy pochodzi z naklejek WAWIS, czy nie jest już przypisana gdzie indziej i czy urządzenie nie ma już naklejki. Jeśli coś się nie zgadza, pojawia się konflikt z opisem (np. „…jest już przypisana: …”) i **nic nie jest przepisywane**.
  - Naklejka czeka w kolejce po zapisie urządzeń, a przed zakończeniem montażu.
  - Bez internetu aparat może nie odczytać kodu, bo czytnik pobiera się z sieci. Wtedy wpisuje się 8 znaków spod kodu.
  - Nadal tylko z internetem: **wymiana i zwalnianie naklejki** (administrator) oraz otwieranie montażu przez zeskanowanie naklejki.
- Zdjęcia i tabliczki: bez zmian, tylko z internetem (decyzja 13.66).
- Testy: nowy E2E `qr-offline-v1499` (karta urządzenia, konflikt bez przepisania, kreator urządzeń); smoke `smoke-offline-devices-banner-v1497` zaktualizowany.

## 14.99
- uzupełnij opis zmian dla wersji 14.99

## 14.98
- **Telefon: data montażu i notatka administratora zapisują się bez internetu i przy słabym zasięgu** (decyzja właściciela z 24.11.2026). Używają tej samej kolejki i tej samej ochrony przed nadpisaniem co dane klienta z 14.96. Notatkę może zmieniać tylko administrator.
- Notatka administratora wysyłana albo usuwana z karty montażu („Usuń”) także trafia do kolejki, gdy nie ma internetu.
- Komunikaty: „Brak internetu — zmiany zapisano na telefonie…”. W Centrum synchronizacji wpis nazywa się „Zmiany w montażu (dane klienta, data, notatka)”.
- Nadal wymagają internetu: NIP, kontrahent, monterzy, status w formularzu edycji, zdjęcia, tabliczki i naklejki QR.
- Testy: E2E `mobile-offline-contact-v1496`, nowe przypadki dla daty montażu (pracownik) i notatki (administrator). Blokada pozostałych pól jest sprawdzana na zmianie NIP.

## 14.98
- uzupełnij opis zmian dla wersji 14.98

## 14.97
- **Telefon: pasek „Brak internetu”** (decyzja właściciela z 24.11.2026). Pojawia się **wyłącznie wtedy, gdy telefon nie ma internetu**, i podaje, ile zmian czeka na wysłanie, np. „Brak internetu · 2 zmiany czekają na wysłanie”. Z internetem nic się nie wyświetla. Działa w trybie jasnym i ciemnym.
- **Telefon: modele i numery seryjne urządzeń zapisują się bez internetu**, także przy słabym zasięgu. Chodzi o sam tekst. Trafiają do kolejki na telefonie i wysyłają się same tą samą funkcją serwera co zapis online (`save_job_concurrent_v1168` ze scalaniem niekolidujących wierszy). Przy równoległej zmianie w biurze aplikacja niczego nie nadpisuje i pokazuje konflikt.
  - Przed zapisem w kolejce aplikacja sprawdza powtórzone numery seryjne.
  - Szkic urządzeń jest usuwany dopiero po potwierdzonym zapisie w pamięci telefonu.
  - Nadal tylko z internetem (decyzja 13.66): **nowe zdjęcia tabliczek i naklejki QR**. Jeśli w formularzu są takie zdjęcia, działa dotychczasowe okno „Zamknij okno / Zostań w formularzu”.
- Synchronizacja urządzeń z kolejki używa teraz tej samej funkcji serwera co zapis online, zamiast bezpośredniego `update`.
- Testy: nowy smoke `smoke-offline-devices-banner-v1497`. Nowy E2E `mobile-offline-banner-v1497` (pasek tylko offline, licznik, znika po powrocie internetu; pracownik i administrator). Zaktualizowane E2E 13.63, 13.71 i 13.72: zapis bez internetu trafia teraz do kolejki, a szkic powstaje przy wyjściu bez zapisu.

## 14.97
- uzupełnij opis zmian dla wersji 14.97

## 14.96
- **Telefon: dane kontaktowe klienta można zapisać bez internetu** (decyzja właściciela z 24.11.2026, po zgłoszeniu Kacpra o słabym zasięgu). Dotyczy pól: nazwa klienta, telefon, e-mail, miejscowość i ulica. Zmiana trafia do tej samej kolejki na telefonie co status i komentarze i wysyła się sama, gdy wróci internet.
  - Wysyłka idzie tą samą funkcją serwera co zwykła edycja (`save_job_concurrent_v1168`). Jeśli ktoś w międzyczasie zmienił to samo pole w biurze, telefon **niczego nie nadpisuje** i pokazuje „Konflikt synchronizacji” w Centrum synchronizacji, gdzie można odrzucić zmianę z telefonu.
  - Kolejne zmiany tego samego montażu łączą się w jedną. Wartość bazowa pochodzi z pierwszej zmiany.
  - Komunikat „zapisano na telefonie” pojawia się dopiero po potwierdzonym odczycie wpisu z pamięci telefonu.
- **Słaby zasięg** (telefon „myśli”, że ma internet, ale zapis nie dochodzi): dane kontaktowe także trafiają do kolejki. Ponowna wysyłka tej samej wartości jest bezpieczna. Przy innych zmianach zamiast mylącego „Zapisywanie danych urządzenia trwa zbyt długo” jest teraz „Słaby internet — zapisu nie udało się potwierdzić. Dane są nadal w formularzu…”.
- Bez zmian, nadal wymagają internetu (decyzja 13.66): urządzenia, tabliczki, zdjęcia, status w formularzu edycji, data, kontrahent i NIP, przypisani monterzy, naklejki QR.
- Atrapa Supabase w testach działa jak produkcja od v1181: ponowne wysłanie tej samej wartości nie jest konfliktem.
- Testy: nowy smoke `smoke-offline-contact-v1496` i nowy E2E `mobile-offline-contact-v1496` (zapis bez internetu i wysyłka po powrocie, konflikt bez nadpisania, inne pola nadal zablokowane).

## 14.96
- uzupełnij opis zmian dla wersji 14.96

## 14.95
- **Montaże na komputerze: ikony statusów mają 72 px wszędzie.** Wcześniej było 56 px, a 88 px z 14.94 okazało się za duże (decyzja właściciela 24.11.2026).
- **„Wersja” i „+” (dodaj montaż) są w nagłówku „Montaże”, po prawej stronie.** W wierszu ikon zostały tylko ikony i filtr. U pracownika na komputerze bez zmian: wersja zostaje przy ikonach, bo pracownik nie ma nagłówka.
- Testy: E2E `desktop-jobs-header-v1494` (ikony 72 px, wersja i „+” w nagłówku przy prawej krawędzi, brak ich w wierszu ikon).

## 14.95
- uzupełnij opis zmian dla wersji 14.95

## 14.94
- **Komputer: bez górnego paska wyszukiwania** („Szukaj klienta, telefonu, adresu…”, Ctrl K). Decyzja właściciela z 24.11.2026, bo w Montażach jest filtr. Wyłączone flagą `DESKTOP_GLOBAL_SEARCH_ENABLED = false` w `App.jsx`. Komponent i dane zostają, żeby pasek mógł wrócić jedną zmianą.
- **Montaże na komputerze: większe ikony statusów** (56 → 88 px; w wąskiej liście 72 px) i **filtr „Filtruj klienta, telefon…” w tym samym wierszu**, między ikonami a wersją i „+”. Rozmiar liter, także liczników, bez zmian. Styl w `src/components/jobs/desktop-jobs-header-v1494.css`.
- Testy: nowy E2E `desktop-jobs-header-v1494` (brak paska, ikony 88 px, filtr w wierszu ikon, filtr działa).

## 14.94
- uzupełnij opis zmian dla wersji 14.94

## 14.93
- **Każda osoba ma jeden kolor** (decyzja właściciela 23.11.2026). Kółko z inicjałami w górnym pasku telefonu ma ten sam kolor co plakietka tej osoby w kartach montaży, w trybie jasnym i ciemnym.
- **Piotr Wasik: czerwony** (nowa klasa `badgeRed`). **Krystian Serwisant: niebieski** zamiast różowego, bo różowy był za bliski czerwonemu. Kacper (zielony), Michał (żółty) i Paweł (fioletowy) bez zmian.
- Kolory idą przez role (`src/styles/person-badge-colors-v1493.css`, import w punkcie wejścia). Wielkość liter bez zmian.
- Testy: `smoke-badge-colors-v1459` (nowe kolory, brak powtórzeń, kółko w pasku), nowy E2E `person-badge-colors-v1493` (kółko = plakietka w obu motywach, administrator i pracownik; czerwony czytelny).

## 14.93
- uzupełnij opis zmian dla wersji 14.93

## 14.92
- **Menu boczne na komputerze bez „Szablony SMS”** (decyzja właściciela 23.11.2026). Szablony są w module SMS: przycisk „Zarządzaj szablonami SMS”.
- **Menu mieści się bez przewijania.** Od 14.90 w stopce jest przycisk trybu ciemnego, więc na laptopie menu zaczęło się przewijać. Mniejsze są tylko odstępy i wysokość wierszy (`src/components/layout/desktop-sidebar-fit.css`). Rozmiary liter i ikon są bez zmian.
- Testy: `smoke-desktop-refresh`, `smoke-sidebar-settings` (brak pozycji, szablony w SMS), nowy E2E `desktop-sidebar-fit-v1492` (okno 1536×760 bez przewijania menu, litery 17 px, szablony w module SMS).

## 14.92
- uzupełnij opis zmian dla wersji 14.92

## 14.91
- **Nowe naklejki QR z adresem `https://serwis.wawis.pl/u/<KOD>`** (decyzja właściciela; domena firmy podłączona do Vercel 23.11.2026, certyfikat SSL wystawiony). Zmienione generatory w `docs/naklejki-qr` (`BASE_URL`) i opis. Już wydrukowane naklejki z adresem `wawis-klima.vercel.app` działają dalej bez zmian. Aplikacja rozpoznaje kod z obu adresów.
- Sama aplikacja bez zmian działania; `serwis.wawis.pl` otwiera tę samą wersję co `wawis-klima.vercel.app`.
- Testy: `smoke-qr-stickers-v1408` (kod z adresu serwis.wawis.pl, generatory z nowym adresem). E2E `mfa-admin-v1472`: po „Wyloguj” test czeka na przeładowanie strony (zdarzenie `load`), a nie tylko na ekran logowania, który pojawia się przed przeładowaniem. Usuwa niestabilność „interrupted by another navigation”.

## 14.91
- uzupełnij opis zmian dla wersji 14.91

## 14.90
- **Tryb ciemny także na komputerze** (decyzja właściciela 23.11.2026). W menu bocznym, nad profilem, jest przycisk „Tryb ciemny” / „Tryb jasny” (księżyc / słońce). Zmienia wygląd od razu, bez przeładowania. Wybór jest zapamiętany w tej przeglądarce, osobno dla każdego komputera i telefonu. Kolory jak w telefonie: „Grafit z czerwienią”, z czerwonym akcentem przełącznika.
- Motyw zapamiętany na urządzeniu jest ustawiany przed pierwszym ekranem także w wersji na komputer (`src/main.jsx`). Domyślnie jasny, jak dotąd.
- Testy: `smoke-dark-theme-v1484` (przełącznik w menu bocznym), nowy E2E `dark-theme-desktop-v1490`: przełączanie, zapamiętanie i czytelność (kontrast) Centrum 360, Montaży, Kalendarza, Urządzeń, Kontrahentów, SMS, Protokołów, Diagnostyki i szczegółów montażu, ze zrzutami ekranów.

## 14.89
- **Okna na telefonie nie przewijają już strony pod spodem** (zgłoszenie właściciela 22.11.2026: przesuwanie palcem w „Dodaj nowy montaż” przewijało listę montaży pod oknem). Na iPhonie samo `overflow: hidden` nie blokuje przewijania palcem, więc każde okno (`AppModal`) domyślnie unieruchamia stronę (`body position: fixed`). Po zamknięciu lista wraca dokładnie na to samo miejsce. Dotąd tak działały tylko protokół, podgląd zdjęć i podpis wizyty serwisowej.
- Testy: `smoke-modal-page-lock-v1489`, E2E `mobile-device-table-fit-v1485` (14.89: strona unieruchomiona przy nowym zleceniu, pozycja po zamknięciu).

## 14.88
- **Nowe zlecenie: bez „Wprowadź głosowo” u góry, „Zamknij” na dole obok „Zapisz zlecenie” / „Dodaj klienta”** (decyzja właściciela 22.11.2026). Wygląda tak samo jak edycja (14.85). Mikrofony przy polach (np. komentarz administratora) i wprowadzanie głosowe w edycji montażu bez zmian.
- **Edycja montażu (administrator): telefon w całej linii, NIP i „Szukaj w GUS” razem w jednej linii.** Wcześniej telefon i NIP były w jednej linii, a przycisk GUS osobno pod spodem.
- **Szczegóły montażu bez napisu „Brak zdjęć.”**: przyciski „Aparat” i „Galeria” wystarczają.
- Testy: `smoke-edit-actions-device-table-v1485`, `smoke-mobile-ui-copy`, E2E `mobile-device-table-fit-v1485` (+3) i `mobile-v1295-worker-visual` (nowe położenie NIP/GUS).

## 14.87
- **Tryb ciemny: zaznaczeni monterzy wyraźnie widoczni** (zgłoszenie właściciela 22.11.2026). Zaznaczony monter ma czerwone wypełnienie i biały napis (akcent motywu), niezaznaczony jest grafitowy z szarym napisem. Wcześniej oba były ciemnoniebieskie i różniły się tylko odcieniem ramki.
- Przyczyna ogólna, poprawiona w generatorze (`scripts/css-dark-theme.mjs`): wszystkie jasne zabarwione tła zamieniały się na prawie ten sam ciemny odcień, więc mocniejsze wyróżnienie (np. `#8ab4ff` zaznaczenia) wyglądało jak zwykłe tło (`#eff6ff`). Teraz mocniejsze w jasnym = jaśniejsze w ciemnym (np. `#13243a` → `#203760`). Motyw jasny bez zmian.
- Testy: `smoke-dark-theme-v1484` (pary tło + tekst po zmianie), E2E `dark-theme-v1484` (kolor zaznaczonych i niezaznaczonych monterów).

## 14.86
- **Szczegóły montażu bez zbędnych napisów** (decyzja właściciela 22.11.2026). W „Urządzenia i tabliczki” bez urządzeń jest sam nagłówek, bez napisu o braku urządzeń. W „Komentarzach i pytaniach” bez komentarzy jest od razu pole do wpisania. Pusty „Komentarz administratora” nie ma napisu o braku komentarza ani przycisku „Usuń” (przycisk wraca, gdy komentarz jest).
- Testy: `smoke-mobile-ui-copy` (brak tych napisów), E2E `mobile-device-table-fit-v1485` (+2: administrator i pracownik).

## 14.85
- **Edycja montażu: „Zamknij” i „Zapisz zmiany” obok siebie na dole okna** (zgłoszenie właściciela 22.11.2026). Dotyczy administratora i pracownika na telefonie. „Zamknij” zniknął z nagłówka okna; nowe zlecenie bez zmian (tam „Zamknij” zostaje u góry obok wprowadzania głosowego).
- **Tabela tabliczek w karcie urządzenia mieści się na ekranie** (zgłoszenie właściciela, zrzut z iPhone'a). Od podziału na karty urządzeń tabela była węższa, a 4 kolumny z minimalnymi szerokościami wypychały zielony znacznik ✓ poza kartę. Teraz są 3 kolumny: Urządzenie, Model / moc i Tabliczka (znacznik ✓ / ! / ↻ / • / —). Napis „Zapisano w systemie” dublował zielony ✓, więc został tylko dla czytnika ekranu. Inne stany („Brak tabliczki”, „Wysyłanie”, „Błąd wysyłania”, „Zapisano na telefonie”, „Potwierdzono ręcznie”) są widoczne pod modelem.
- Arkusz `src/mobile791/v1485-edit-actions-device-table.css` (po wszystkich arkuszach telefonu). `smoke-js-colors-v1483`: pliki z kolorami w rolach wolno edytować, kolory nadal sprawdzane miejsce po miejscu.
- Testy: `smoke-edit-actions-device-table-v1485`, E2E `mobile-device-table-fit-v1485` (administrator i pracownik: znacznik w karcie, przyciski w jednym rzędzie), `mobile-v1295-worker-visual` zaktualizowany do nowego położenia „Zamknij”.

## 14.84
- **Motyw ciemny na telefonie — „Grafit z czerwienią”** (decyzja właściciela 22.11.2026: propozycja nr 8 z 30). W nagłówku telefonu, w miejscu przycisku „Synchronizuj dane”, jest przełącznik z księżycem/słońcem. Zmienia wygląd od razu, bez przeładowania. Wybór jest zapamiętany na tym telefonie, a każdy pracownik ustawia go sobie sam. Domyślnie jasny, jak dotąd.
- Ręczna synchronizacja zostaje w Diagnostyce („Synchronizuj teraz”, „Odśwież dane”). Dane i tak odświeżają się same: zmiany na żywo, powrót do aplikacji, powrót internetu.
- Kolory: tło grafitowe, karty ciemnoszare, tekst jasny. Kolorowe statusy i plakietki zachowują swoje kolory w przygaszonej wersji. Czerwony akcent: przycisk „+”, przełącznik, inicjały i zaznaczona karta montażu. Wszystkie 327 ról kolorów ma ciemny odpowiednik (`src/styles/theme-dark.css`, generowany przez `scripts/css-dark-theme.mjs`). Tekst ma kontrast co najmniej 4,5:1 na kartach i tłach.
- Bez zmian: motyw jasny (reguły działają tylko z `data-theme="dark"`), komputer (zawsze jasny), pole podpisu, zdjęcia, PDF protokołu, strona naklejki QR (od 14.20 sama dopasowuje się do telefonu). Rozmiary czcionek bez zmian.
- Testy: `smoke-dark-theme-v1484` (plik = generator, każda rola, reguły tylko w motywie ciemnym, 485 par tło + tekst, przełącznik i pamięć), E2E `dark-theme-v1484` (Chromium i WebKit: przełącznik, zapamiętanie po ponownym uruchomieniu, czytelność listy, szczegółów, diagnostyki i nowego zlecenia, zrzuty ekranów). `smoke-mobile-admin-header-v915` zaktualizowany: przełącznik zamiast synchronizacji.

## 14.83
- **Role kolorów, krok 3 — kolory zapisane w kodzie telefonu** (decyzja właściciela 22.11.2026 po sprawdzeniu 14.82 na iPhonie: „wszystko wygląda ok”). **Wygląd bez zmian.** 121 kolorów zapisanych dotąd wprost w kodzie JS używa ról, jak arkusze CSS: tabela urządzeń w szczegółach montażu, centrum wysyłki zdjęć, okno potwierdzenia (np. „Zakończ montaż”), pasek niedokończonych urządzeń i pole daty montażu.
- Paleta: 141 → 182 kolorów, bo kolory z kodu dodane są z dokładnie tą samą wartością, bez łączenia odcieni. Kolory półprzezroczyste 59 → 62, role 280 → 327.
- Bez zmian (świadomie): cienie, rysowanie podpisów, zdjęć i kodów kreskowych (zawsze jasne tło i ciemny tusz), PDF protokołu, ekran awarii startu, okno „Łączenie z Fakturownią”, wykres w Centrum 360.
- Dowód: nowy `smoke-js-colors-v1483` (plik po odtworzeniu kolorów = oryginał, SHA-256; rola = pierwotny kolor; rodzaj roli = właściwość; kontrole negatywne), `smoke-css-roles` (role w kodzie JS liczone), `smoke-css-tokens` / `smoke-css-alpha` (kolory z kodu w palecie). Narzędzie `scripts/js-colors.mjs`.

## 14.82
- **Role kolorów, krok 2 — kolory półprzezroczyste** (decyzja właściciela 22.11.2026 po sprawdzeniu 14.81 na iPhonie: „wszystko wygląda po staremu, możemy działać dalej”). **Wygląd bez zmian.** 185 miejsc z kolorami półprzezroczystymi (przyciemnienie za oknami, delikatne tła i ramki) używa teraz ról, np. `var(--wr-bg-a-000000-500)` zamiast `var(--wxa-000000-500)`. Motyw ciemny będzie mógł zmienić je osobno dla tła, tekstu i ramek.
- Role: 214 → 280 (66 nowych dla kolorów półprzezroczystych), 3580 miejsc w 28 arkuszach. W motywie jasnym każda rola = kolor ze swojej nazwy.
- Cienie (`--wxs-*`) bez ról — są tylko w `box-shadow`, więc motyw ciemny nadpisze je bezpośrednio. Dalej: kolory zapisane w kodzie JS telefonu.
- Dowód: `smoke-css-roles-v1481` (rozszerzony), `smoke-css-alpha` i `smoke-css-tokens` po zamianie ról, testy w przeglądarce i WebKit (rola = wartość koloru w tej samej przeglądarce; podmiana na oryginał bez zmian stylu). Łączenie kolorów półprzezroczystych (`css-alpha apply`) wyłączone.

## 14.81
- **Role kolorów — krok 1 do motywu ciemnego** (decyzja właściciela 22.11.2026: „to robimy krok 1”). **Wygląd bez zmian.** Arkusze ekranów nie odwołują się już wprost do palety (`var(--wx-white)`), tylko do roli: rodzaj użycia + kolor, np. `var(--wr-bg-white)` (biały jako tło) i `var(--wr-text-white)` (biały jako tekst, np. na niebieskim przycisku). Motyw ciemny będzie mógł zmienić tło na ciemne, zostawiając biały napis na przycisku.
- 214 ról w nowym `src/styles/roles.css` (tło 60, tekst 77, ramki i linie 58, ikony i pola wyboru 8, kolory cieni 9, zmienne lokalne o mieszanym użyciu 2), w 3395 miejscach w 28 arkuszach. W motywie jasnym każda rola = kolor palety ze swojej nazwy. Rola wynika z właściwości CSS, w której stoi kolor.
- Poza zakresem: strona naklejki QR dla klientów (`public-qr.css`) ma własne role i od 14.20 sama przechodzi w ciemny wygląd według ustawień telefonu; kolory półprzezroczyste (`--wxa-*`), cienie (`--wxs-*`) i kolory zapisane w kodzie JS telefonu — kolejne kroki.
- Dowód: `smoke-css-roles-v1481` (nowy; rola = kolor z nazwy, rodzaj roli zgodny z właściwością, kontrole negatywne), `smoke-css-tokens` (po zamianie ról na paletę arkusze = oryginał), testy w przeglądarce i WebKit (role wczytane z kolorami palety; podmiana arkusza na oryginał nie zmienia stylu obliczonego). Narzędzie: `node scripts/css-tokens.mjs roles <plik.css>`; łączenie odcieni (`css-color-merge apply`) wyłączone, bo zapisałoby paletę wprost.

## 14.80
- **PUSH: telefon z nowymi kluczami nie jest już blokowany** (zgłoszenie właściciela 22.11.2026, zgoda na zmianę funkcji w bazie). iPhone administratora po ponownym logowaniu dostał od Apple nowe klucze szyfrujące dla tego samego adresu; baza trzymała stare, więc powiadomienia (logowanie, test) nie docierały, a włączenie/wyłączenie PUSH kończyło się `push_credentials_mismatch`. Teraz `push_subscription_sync_atomic` przyjmuje nowe klucze, gdy to ten sam użytkownik albo wpis jest wyłączony (`rekeyed`), a `push_subscription_disable_atomic` pozwala właścicielowi wyłączyć PUSH (`disabled-rekeyed`). Aktywny PUSH innego użytkownika nadal chroniony.
- Naprawa doraźna 22.11 (zgoda właściciela): usunięty jeden martwy wpis subskrypcji administratora z 21.11 (bez danych klientów).
- Migracja `20261122130000_push_rekey_v1480.sql`, wycofanie `docs/push-rekey-rollback-v1480.sql`. Testy: `smoke-push-rekey-v1480`, `scripts/pg-test-push-rekey-v1480/run.sh` (PostgreSQL, RED na starych definicjach).

## 14.79
- **Licznik SMS znikał po ponownym zalogowaniu** (zgłoszenie właściciela 22.11.2026 10:38, regresja z 14.78). Licznik liczył się zaraz po haśle, przed kodem z telefonu — baza (słusznie, MFA 14.74) zwracała wtedy 0 urządzeń, a pusta lista zostawała w pamięci na 10 min. Teraz liczniki w menu (SMS i zgłoszenia) liczą się dopiero po potwierdzeniu kodem i od razu po jego wpisaniu; pusta albo zastępcza lista urządzeń nie jest zapamiętywana, a pamięć dotyczy jednego konta.
- Test `smoke-sms-nav-badge-relogin-v1479` (RED na 14.78).

## 14.78
- **Licznik SMS w menu komputera = „Klienci na liście” w module SMS** (zgłoszenie właściciela 22.11.2026: na liście 2 SMS-y „Oczekuje”, a przy „SMS” brak licznika). Licznik liczył tylko wpisy w kolejce, którą poranne zadanie uzupełnia od poniedziałku do piątku — terminy z soboty i niedzieli były na liście, ale nie w liczniku. Teraz licznik liczy dokładnie to, co lista modułu SMS (terminy z urządzeń i montaży + kolejka), także w weekend.
- Urządzenia do licznika pobierane najwyżej co 10 min (kolejka co minutę jak dotąd); gdy bazy urządzeń nie da się pobrać — licznik z samej kolejki (jak do 14.77). Poranne powiadomienie PUSH bez zmian (dni robocze, 6:30).
- Test `smoke-sms-nav-badge-v1478` (RED na 14.77).

## 14.77
- **Diagnostyka uporządkowana** (decyzja właściciela 22.11.2026). Działy są zwijane i domyślnie zwinięte, w nagłówku tytuł i krótki stan, np. „Kod z telefonu — Włączony”, „Logowania i blokada kont — Zalogowani: 4”, „Wzory podpisów pracowników — 3 z 5”, „Zmiany offline — Wszystko wysłane”. Bez opisów pod tytułami.
- Telefon: zwijane „Zmiany offline”, „Wzór podpisu” (otwiera się sam, gdy brakuje wzoru — protokoły czekają na podpis), „Kod z telefonu”, „Logowania i blokada kont”, „Wzory podpisów pracowników”; „Akcje” otwarte. Usunięte karty „AI tabliczek — ten telefon” i „Odczyt tabliczek bez internetu” (czytniki dalej pobierają się same przy starcie aplikacji).
- Komputer: te same działy zwijane (kod z telefonu, logowania, wzory podpisów pracowników). Pozostałe sekcje bez zmian.
- Funkcje, rozmiary czcionek i kolory bez zmian. Test `smoke-diagnostics-collapsible-v1477`; testy E2E rozwijają działy przed użyciem.

## 14.76
- **Powiadomienie o nowym logowaniu i blokada kont** (decyzja właściciela 22.11.2026: „powiadomienie plus blokada”, w Diagnostyce). Pracownicy nadal widzą wszystkich klientów i nic nie konfigurują.
- Nowe logowanie (nowa sesja w Supabase, także z pominięciem aplikacji) → w ciągu ok. minuty PUSH do administratora: „Nowe logowanie — Kacper Monterski — iPhone, Safari, 22.11, 07:45”. Zadanie bazy co minutę (`wawis-login-notify-v1476`) + funkcja `notify-new-login` (jednorazowy kod, wzorzec 14.17); jedno powiadomienie na logowanie. Logowania sprzed wdrożenia nie są zgłaszane.
- Diagnostyka → „Logowania i blokada kont” (administrator, komputer i telefon): konta, ich zalogowane urządzenia, „Wyloguj i zablokuj” / „Odblokuj”. Blokada kończy wszystkie sesje, Supabase odmawia logowania („Konto zostało zablokowane przez administratora”), a dane są odcięte od razu (warunek w `current_user_mfa_ok()` z 14.74). Konto, montaże i historia zostają. Własnego konta nie da się zablokować; blokada wymaga sesji potwierdzonej kodem.
- Migracja `20261122090000_login_notice_block_v1476.sql`, wycofanie `docs/login-notice-block-rollback-v1476.sql`. Testy: `smoke-login-notice-block-v1476`, `scripts/pg-test-login-block-v1476/run.sh` (PostgreSQL), E2E `user-access-v1476`.

## 14.75
- **Kod z telefonu (MFA), etap 3 — funkcje serwerowe** (zgoda właściciela 21.11.2026, „Ok działamy”). Pięć funkcji Edge, które działają kluczem serwisowym i same sprawdzają rolę administratora — wystawianie faktur (`fakturownia-client`), wysyłka SMS (`send-service-sms`), odświeżanie kolejki SMS (`generate-service-sms-queue`), trwałe usunięcie wizyty serwisowej (`purge-service-visit`) i e-mail z protokołem (`send-service-visit-protocol-email`) — po sprawdzeniu sesji pytają bazę `current_user_mfa_ok()` tokenem użytkownika. Konto z włączonym kodem w sesji bez potwierdzenia kodem dostaje 403 „Potwierdź logowanie kodem z telefonu.”, zanim funkcja odczyta jakiekolwiek dane. Pracownicy (bez kodu) i codzienne zadanie kolejki SMS (pg_cron) bez zmian.
- Poza zakresem: powiadomienia `send-assignment-push` i `send-fuel-entry-push` (tylko wysyłają powiadomienie, bez dostępu do danych klientów).
- Testy: nowy `smoke-mfa-edge-v1475`; `smoke-sms-queue-daily-v1417` sprawdza odmowę 403 bez kodu; atrapy klienta w testach Fakturowni obsługują sprawdzenie MFA.

## 14.74
- **Kod z telefonu (MFA), etap 2 — baza wymaga potwierdzenia kodem** (zgoda właściciela 21.11.2026 20:38). Konto z włączonym kodem ma dostęp do danych, plików i funkcji tylko w sesji potwierdzonej kodem (aal2); samo hasło — także z pominięciem aplikacji — nie wystarcza. Konta bez kodu (pracownicy), usługi systemowe i zadania w tle bez zmian.
- Migracja `20261121200000_mfa_aal2_required_v1474.sql`: `current_user_mfa_ok()`, warunek w `current_user_is_admin()` / `current_user_is_staff()` (68 funkcji i większość reguł), w `save_job_contractor_nip` i `worker_create_or_get_contractor_for_job`, reguła RESTRICTIVE na każdej tabeli public z RLS i na plikach (`storage.objects`). Wycofanie: `docs/mfa-etap2-rollback-v1474.sql`.
- Testy: `smoke-mfa-aal2-v1474` (statyczny) i `scripts/pg-test-mfa-v1474/run.sh` (PostgreSQL: administrator z kodem w sesji aal1 zablokowany w tabelach, plikach i funkcjach; aal2, pracownik i usługi bez zmian; migracja powtarzalna; wycofanie przywraca stan).
- Funkcje serwerowe (Edge) z własnym sprawdzaniem roli — faktury, SMS, usuwanie wizyty, e-mail protokołu, powiadomienia — nie są jeszcze objęte; osobny krok za zgodą właściciela.

## 14.73
- PUSH (obszar chroniony): gdy aplikacja kilka razy naraz sprawdzała stan powiadomień, a sprawdzenie się nie udało, kolejne wywołania zostawiały nieobsłużony błąd (Diagnostyka 21.11.2026, iPhone administratora: 1 ostrzeżenie + 2 „unhandledrejection”). Teraz każde wywołanie dostaje zapisany stan, bez nieobsłużonego błędu (komputer i telefon).
- Diagnostyka: limit czasu operacji PUSH ma własny kod `PUSH_LIFECYCLE_TIMEOUT` (wcześniej ogólne „nie udało się sprawdzić stanu PUSH”); ślad niesklasyfikowanego zdarzenia zachowuje się przy wysyłce z lokalnego dziennika (wcześniej liczony powtórnie z opisu); tabela śladów obejmuje też komunikaty błędów (`new Error`).
- Test `smoke-push-sync-v1473`.

## 14.72
- **Kod z telefonu przy logowaniu (MFA), etap 1** — decyzja właściciela 21.11.2026 (kod z aplikacji zamiast SMS). Diagnostyka → „Kod z telefonu przy logowaniu” (tylko administrator, komputer i telefon): kod QR, link „Dodaj do Haseł” na iPhonie, klucz do wpisania ręcznie, potwierdzenie 6 cyframi; wyłączenie w tym samym miejscu.
- Po włączeniu: po haśle ekran „Potwierdź logowanie” (6 cyfr), zanim aplikacja pokaże dane; z ekranu można się wylogować. Kod potrzebny tylko przy nowym logowaniu — sesja z kodem zostaje po przeładowaniu. Pracownicy bez zmian.
- Błąd odczytu poziomu zabezpieczeń (np. bez internetu) nie blokuje pracy. Pełna ochrona (baza wymaga kodu do funkcji administratora) to etap 2 — po teście na iPhonie i zgodzie właściciela.
- Testy: `smoke-mfa-v1472`, E2E `mfa-admin-v1472` (komputer i iPhone, atrapa MFA tylko w trybie testowym).

## 14.71
- Diagnostyka — mniej szumu: stałe komunikaty aplikacji z modułów PUSH, logowania i kontrahentów, które dotąd trafiały do „niesklasyfikowanych” (ok. 130 zdarzeń w 14 dni), mają teraz własne kody: m.in. `SERVICE_WORKER_REGISTER_FAILED`, `PUSH_PERMISSION_REQUIRED`, `PUSH_STATE_CHECK_FAILED`, `PUSH_ADMIN_NOTIFY_FAILED`, `CONTRACTORS_LOAD_FAILED`, `AUTH_MULTIPLE_CLIENTS`. Przyczyna sieciowa (np. brak połączenia) nadal ma pierwszeństwo.
- Niesklasyfikowane zdarzenie dostaje „ślad” (skrót stałego komunikatu, bez treści i danych), który `scripts/diagnostic-fingerprint-lookup.mjs` tłumaczy na komunikat z kodu — następne nieznane zdarzenie da się wskazać bez zgadywania.
- Nowy test `smoke-diagnostic-noise-v1471`. Bez zmian działania aplikacji, bazy i backendu.

## 14.70
- Stabilność testów automatycznych (aplikacja bez zmian): przyczyną powtarzających się „padnięć” przeglądarki testowej (`Target page, context or browser has been closed`, `SIGSEGV SEGV_MAPERR 0x1b0` w Chromium headless shell) jest zamykanie okna testu, gdy obsługa offline (service worker) jeszcze się instaluje. Eksperyment na izolowanej gałęzi diagnostycznej: z service workerem 13 awarii na 320 testów, bez — 0 na 320. Od 14.70 główna konfiguracja Playwright domyślnie blokuje service worker; testy, które go sprawdzają, włączają go jawnie (precache offline, tabliczki offline, publiczna strona QR). Osobne testy zbudowanej aplikacji (zdjęcia, tabliczki, WebKit) bez zmian.
- Zablokowanie service workera ujawniło ukryty wyścig w atrapie bazy testowej: aplikacja wczytuje obie atrapy (komputer i telefon), a wczytana później nadpisywała `window.__KLIMA_MOCK_SUPABASE__` (test zgłoszeń 14.21 dostawał atrapę telefonu bez `mutate`). Teraz atrapy się łączą: `mutate` trafia do obu baz, pliki z atrapy, która je ma; `reset`/`getStore` jak dotąd. Tylko tryb testowy — atrapy nie ma w wersji produkcyjnej.
- Nowy test `smoke-playwright-sw-block-v1470` pilnuje tej zasady (test używający prawdziwego service workera musi mieć `serviceWorkers: 'allow'`).

## 14.69
- Domknięcie porządków w stylach: usunięty nieużywany punkt wejścia `src/mobile791/main.jsx` (aplikację ładuje wyłącznie `src/main.jsx`) i jego jedyny arkusz `v1056-new-job-spacing.css`. Wygląd bez zmian.
- `v1103-completed-note-compact.css` (1 kolor, wczytywany wyłącznie przez `@import` w `v1092`) zostaje z kolorem zapisanym wprost — test w przeglądarce nie może podmienić go osobno, a przeniesienie poza `@import` zmieniłoby kolejność stylów. Kolor ma tę samą wartość co w palecie.
- Nowy test `smoke-css-housekeeping-v1469`: każdy arkusz CSS jest importowany, a kolory hex są wyłącznie w palecie (poza tym jednym, opisanym wyjątkiem). `smoke-mobile-device-table-v889` sprawdza teraz rzeczywisty punkt wejścia.

## 14.68
- Wspólne kolory półprzezroczyste, etap 2 — łączenie kolorów o ledwo widocznej różnicy: **84 → 59**, 40 ze 185 miejsc. Granica liczona od koloru pierwotnego: kolor wynikowy na białym i na ciemnym tle ΔE2000 < 2, krycie różni się najwyżej o 0,03; całkiem przezroczysty zostaje przezroczysty.
- Bez łączenia: kolory stanów przycisków (najechany / wciśnięty / aktywny i ich stan zwykły) oraz kolory sprawdzane dosłownie w testach; `smoke-css-alpha` pilnuje, że stany z różnymi kolorami mają je nadal.

## 14.67
- Wspólne kolory półprzezroczyste, etap 1 (wygląd bez zmian): 185 kolorów `rgba(…)` w 28 plikach stylów (poza cieniami) → 84 zmienne `--wxa-*` w `src/styles/alpha.css` o dokładnie tych samych wartościach.
- Pierwotny tekst każdego koloru zapisany pozycja po pozycji (`scripts/css-alpha-baseline.json`). Kontrola: `smoke-css-alpha-v1467` (nowy), `smoke-css-tokens` (pliki po odtworzeniu = oryginał), test w przeglądarce (styl obliczony = oryginał), test WebKit (kolory wczytane i poprawne).
- Narzędzie `scripts/css-alpha.mjs` (convert / plan / apply / report).

## 14.66
- Łączenie podobnych odcieni, **progi 4 i 5 naraz** (ΔE2000 < 5 licząc od pierwotnego koloru z 14.60; decyzja właściciela 21.11.2026 po obejrzeniu przykładów). Paleta: **224 → 141 kolorów** (od 14.60: 760 → 141); 527 miejsc zmienia odcień w tym wydaniu.
- Wyjątki właściciela bez zmian: ramki kart (`#dbe6f2`, `#e7edf6`) i tło aktywnej zakładki / plakietek (`#dbeafe`) — `OWNER_KEEP` w `css-color-merge.mjs`, pilnowane w `smoke-css-tokens`.

## 14.65
- Wspólne cienie, etap 2 — łączenie cieni różniących się kosmetycznie: **155 → 107 cieni**, 91 z 279 miejsc. Granica liczona od cienia pierwotnego: ten sam kształt (liczba warstw, wewnętrzny/zewnętrzny, przesunięcie poziome, rozszerzenie), przesunięcie pionowe ≤ 2 px, rozmycie ≤ 6 px, krycie ≤ 0,02, kolor ΔE2000 < 3.
- Cienie stanów przycisków (zwykły / najechany / wciśnięty / aktywny) nie są łączone — przyciski zachowują reakcję na dotyk; `smoke-css-shadows` pilnuje, że stany, które miały różne cienie, mają je nadal.

## 14.64
- Wspólne cienie, etap 1 (wygląd bez zmian): 279 cieni zapisanych wprost w 28 plikach stylów → 155 zmiennych `--wxs-*` w `src/styles/shadows.css` o dokładnie tych samych wartościach. Cienie z kolorem ze zmiennej, `none` i `currentColor` bez zmian.
- Pierwotny tekst każdego cienia zapisany pozycja po pozycji (`scripts/css-shadow-baseline.json`). Kontrola: `smoke-css-shadows-v1464` (nowy) i `smoke-css-tokens` (pliki po odtworzeniu = oryginał); test w przeglądarce porównuje styl obliczony z oryginałem we wszystkich widokach; test WebKit sprawdza, że każdy cień jest wczytany i poprawny dla Safari.
- Narzędzie `scripts/css-shadows.mjs` (convert / plan / apply / report).

## 14.63
- Łączenie podobnych odcieni, **etap 3 — widoczne przy porównaniu obok siebie** (ΔE2000 < 3 licząc od pierwotnego koloru z 14.60; decyzja właściciela 21.11.2026 po obejrzeniu 14.62). Paleta: **316 → 224 kolory** (od 14.60: 760 → 224). Łącznie 1551 z 3418 miejsc ma odcień inny niż w 14.60.
- Limit w `smoke-css-tokens` podniesiony z 2 do 3 zgodnie z decyzją właściciela; wyższy nadal blokowany.

## 14.62
- Łączenie podobnych odcieni, **próg 2 — ledwo widoczne**, tylko przy porównaniu obok siebie (ΔE2000 < 2 licząc od pierwotnego koloru z 14.60; decyzja właściciela 21.11.2026). Paleta: **482 → 316 kolorów** (od 14.60: 760 → 316). Łącznie 1322 z 3418 miejsc ma odcień inny niż w 14.60, każde < 2 ΔE od pierwotnego.
- Zapis różnicy w `css-color-merges.json` zaokrąglany w dół (1,9997 nie może wyglądać jak 2,000).

## 14.61
- Łączenie bardzo podobnych odcieni, **próg 1 — niewidoczne gołym okiem** (ΔE2000 < 1; decyzja właściciela 21.11.2026). Paleta: **760 → 482 kolory**; 751 z 3418 miejsc dostało odcień różniący się od pierwotnego o mniej niż 1 ΔE.
- Pierwotne kolory z 14.60 zapisane pozycja po pozycji (`scripts/css-palette-baseline.json`), połączenia w `scripts/css-color-merges.json`. `smoke-css-tokens` sprawdza, że poza kolorami każdy plik jest znak w znak oryginałem, a każda zmiana koloru jest zapisana i mieści się w limicie (licząc od pierwotnego koloru — etapy się nie sumują). Kolory sprawdzane dosłownie w testach zostają bez zmian.
- Narzędzie `scripts/css-color-merge.mjs` (plan / apply / report).

## 14.60
- Wspólna paleta kolorów, etap 9 (wygląd bez zmian): **główny arkusz komputera** `src/styles.css` — 1546 kolorów → 547 zmiennych. Paleta: 760 kolorów. Arkusz wczytywany na każdym ekranie komputera po zalogowaniu.
- Test w przeglądarce: główny arkusz komputera porównywany we wszystkich widokach komputera z testu palety (lista montaży, szczegóły montażu, kreator urządzeń, protokoły szczelności, zgłoszenia, paliwo), po 3 szerokości (1280, 1440, 1920). Test WebKit sprawdza też deklaracje tego arkusza.

## 14.59
- Plakietki z inicjałami: **Piotr Wasik** (administrator) ma teraz kolor **niebieski** zamiast zielonego — wcześniej miał ten sam zielony co Kacper Monterski. Kolory pozostałych osób bez zmian (Kacper — zielony, Krystian — różowy, Michał — bursztynowy, Paweł — fioletowy). Komputer i telefon.
- Test `smoke-badge-colors-v1459` (obie kopie kodu, brak powtórzonych kolorów w obecnym zespole).

## 14.58
- Wspólna paleta kolorów, etap 8 (wygląd bez zmian): **główny arkusz telefonu** `src/mobile791/styles.css` — 1104 kolory → 430 zmiennych. Paleta: 617 kolorów. Arkusz wczytywany na każdym ekranie telefonu po zalogowaniu.
- Test w przeglądarce: główny arkusz telefonu porównywany we wszystkich widokach telefonu z testu palety (Urządzenia, Paliwo, Kontrahenci, szczegóły montażu, kreator i tabliczki, skaner QR, wzór podpisu, lista/szczegóły/edycja montażu, nowy klient, Diagnostyka), po 3 szerokości.
- Nowy test `css-tokens-webkit-v1458` w silniku **Safari (WebKit)** na zbudowanej aplikacji: paleta wczytana i każda deklaracja ze zmienną poprawna w oryginale dla WebKit (ponad 1000 deklaracji) — wykrywa różnice, które pokazałyby się tylko na iPhonie. Ten sam test w Chromium.
- Workflow WebKit (testowy, bez sekretów): oczekiwana liczba testów 34 → 35 (nowy test palety).
- Testy niezwiązane (`smoke-mobile-protocol-isolation-v982`, `-v981`, `smoke-mobile-new-job-layout-v921`, `smoke-push-mandatory-v970`, `smoke-mobile-device-table-v889`, `smoke-client-voice-input`, `smoke-desktop-device-wizard-polish-v935`) nie przechodzą już na `main` (przed 14.58) i nie są w CI — bez zmian w tym wydaniu.

## 14.57
- Wspólna paleta kolorów, etap 7 (wygląd bez zmian): **mniejsze pliki stylów** — ogólne style telefonu (`mobile.css`, `v1048`, `v1057`, `v1295`, `v1297`, `v1323`), menu/cennik na telefonie (`pricelist-mobile.css`), przesuwane karty montaży, przycisk mikrofonu w formularzu, Diagnostyka na telefonie, tabela montaży i licznik w menu na komputerze. 12 plików, 135 kolorów; paleta: 285 kolorów.
- Usunięty nieużywany `src/styles/premium-ops-dark.css` (nigdzie nie importowany).
- Pominięte celowo: `v1103-completed-note-compact.css` (wczytywany przez `@import` wewnątrz innego arkusza — test porównujący go nie znajdzie; 1 kolor) i `v1056-new-job-spacing.css` (importowany tylko przez nieużywany `src/mobile791/main.jsx`). Do decyzji przy porządkach.
- Test w przeglądarce: lista i szczegóły montażu (telefon pracownika), lista i edycja montażu (telefon administratora), formularz nowego klienta, Diagnostyka, tabela montaży na komputerze — porównanie całej aplikacji (`#root`), po 3 szerokości.

## 14.56
- Wspólna paleta kolorów, etap 6 (wygląd bez zmian): **naklejki QR, protokoły szczelności i zgłoszenia** — skaner naklejki `QrStickerScanner.css` (35 kolorów → 25 zmiennych), strona klienta po zeskanowaniu `public-qr.css` (27 → 25), Protokoły szczelności `leak-tests.css` (29 → 14), pole podpisu `leak-test-sign.css` (17 → 9), Zgłoszenia `service-requests.css` (29 → 11). Paleta: 243 kolory.
- Test w przeglądarce: strona klienta z naklejki (informacje, formularz awarii), skaner QR (pracownik), wzór podpisu (pracownik), Protokoły szczelności i Zgłoszenia na komputerze (administrator) — po 3 szerokości.
- Test skanera QR czeka na ustalony stan aparatu (`live`/`unavailable`) — w CI aparat przełączył się z „uruchamiam” na „działa” między dwoma zapisami stylu (różnica ze stanu ekranu, nie z palety).

## 14.55
- Wspólna paleta kolorów, etap 5 (wygląd bez zmian): **kreator urządzeń i zdjęcia tabliczek** — `mobile-device-wizard.css` (174 kolory → 85 zmiennych) i `nameplate-photo-capture.css` (97 → 35). Paleta: 209 kolorów. Kreator działa na telefonie i w oknie na komputerze.
- Test w przeglądarce: telefon pracownika (lista urządzeń, urządzenie, zdjęcie tabliczki JW, okno kadrowania) i komputer administratora (okno urządzeń, urządzenie); dla każdej szerokości kreator otwierany od nowa.
- `scripts/css-palette-resolve.cjs` — odczyt arkusza z podstawioną paletą dla testów sprawdzających konkretne kolory (`smoke-mobile-protocol-layout-v984`, `smoke-mobile-serial-scanner`, `smoke-mobile-nameplate-ai-gate-v1124`, `smoke-mobile-protocol-v979`, `smoke-desktop-job-details-polish`) — te same asercje kolorów, po podstawieniu zmiennych.

## 14.54
- Wspólna paleta kolorów, etap 4 (wygląd bez zmian): **szczegóły montażu** — telefon `v1091-mobile-details-hardening.css` (7 kolorów → 6 zmiennych), komputer `job-details-desktop-v1215.css` (15 → 13) i pasek faktury VAT `job-details-invoice-v1210.css` (16 → 13). Paleta: 127 kolorów. Pozostałe arkusze szczegółów (`v1090`, `v1100–v1102`, `v1108`) nie mają kolorów.
- Test w przeglądarce: szczegóły montażu w trakcie i zakończonego — telefon administratora oraz komputer administratora (z paskiem faktury VAT), po 3 szerokości.
- `smoke-desktop-job-details-polish` sprawdza kolor obramowania strzałki po podstawieniu palety (arkusz ma teraz zmienną zamiast `#bcc9d8`).

## 14.53
- Wspólna paleta kolorów, etap 3 (wygląd bez zmian): **Kontrahenci na telefonie** — `v1062-contractors-mobile.css` (47 kolorów → 28 zmiennych). Paleta: 103 kolory. `v1064-contractors-compact.css` nie ma kolorów. Kontrahenci na komputerze korzystają z głównego `styles.css` — osobny etap.
- Test w przeglądarce: nowy scenariusz Kontrahenci (telefon, administrator) — lista, rozwinięta karta, formularz nowego kontrahenta, 3 szerokości.
- Test w przeglądarce: limit czasu 240 s na scenariusz i pomijanie nierysowanych pseudo-elementów (`content: none`) — na komputerze pełny zapis stylów przekraczał 60 s (CI 14.53, pierwsze uruchomienie).
- Test w przeglądarce: animacje i przejścia zatrzymane na czas porównania — pulsujący przycisk mikrofonu w formularzu kontrahenta zmieniał tło między zapisami (CI 14.53, drugie uruchomienie; różnica z animacji, nie z palety).

## 14.52
- Wspólna paleta kolorów, etap 2 (decyzja właściciela 20.11.2026, wygląd bez zmian): **moduł Paliwo** — `FuelPanelV1034.css` (54 kolory → 37 zmiennych) i `FuelSavingsPanel.css` (48 → 25). Paleta: 78 kolorów.
- Usunięte nieużywane arkusze `FuelPanelV1032.css` i `FuelPanelV1033.css` (nigdzie nie importowane, nie trafiały do aplikacji).
- Test w przeglądarce `css-tokens-equivalence-v1451` rozszerzony o komputer i role: Urządzenia (telefon, administrator), Paliwo — telefon pracownika, telefon administratora (formularz, wybrany samochód), komputer administratora (zestawienie, historia samochodu, oszczędności) przy 3 szerokościach. W każdym widoku styl obliczony wszystkich elementów identyczny po podmianie arkusza na oryginał.

## 14.51
- Decyzja właściciela 20.11.2026: **wspólna paleta kolorów, wygląd bez zmian, „duża kontrola”**. Etap 1: narzędzie, zabezpieczenia i pierwszy moduł.
- `src/styles/tokens.css` — paleta jako zmienne `--wx-*` w `:root`, ładowana statycznie przez `src/main.jsx` (CSS wejścia: telefon, komputer, strona naklejki QR). Każda zmienna ma dokładnie wartość koloru, który zastąpiła; bliskie, ale różne kolory zostają osobne (ich łączenie zmieniłoby piksele — osobna decyzja). Rozmiary czcionek bez zmian (decyzja z 20.11).
- `scripts/css-tokens.mjs convert <plik>` — zamienia kolory hex tylko w wartościach deklaracji (nie w selektorach `#id`, `@media`, komentarzach, napisach i `url()`), sprawdza, że po podstawieniu plik = oryginał, i zapisuje skrót oryginału w `scripts/css-token-registry.json`.
- Pierwszy moduł: `ServiceAdminPanel.css` (moduł Serwis, telefon) — 38 kolorów → 20 zmiennych.
- Zabezpieczenia: smoke `smoke-css-tokens-v1451` (zmienne tylko w wartościach, podstawienie = oryginał co do skrótu, paleta zdefiniowana raz, ładowana w wejściu; przypadki brzegowe konwertera); E2E `css-tokens-equivalence-v1451` — na żywym ekranie Serwisu (4 widoki × 3 szerokości telefonu) styl obliczony wszystkich elementów (z `::before/::after`) jest identyczny po podmianie arkusza na oryginał; każda deklaracja ze zmienną była poprawna w oryginale (`CSS.supports`); kontrola negatywna: celowo zmieniony kolor jest wykrywany.

## 14.50
- Porządki po audycie 20.11.2026 (decyzja właściciela) — **bez zmian w działaniu aplikacji**.
- Repozytorium: historyczne pliki SQL z katalogu głównego (57) i `supabase/setup-*.sql` (11) są w `supabase/migrations/archive/` — 41 z nich było identycznymi kopiami, `sms-module-stage-9-log-cleanup.sql` w archiwum zastąpiony nowszą wersją v12.17. Raporty dawnych wydań (`RELEASE-RESULT-<wersja>.md`, 66), katalogi CSV Rotenso i stare instrukcje są w `docs/archive/`. Nic nie usunięto z historii. Aktywne migracje: wyłącznie pliki z datą w `supabase/migrations/`. Testy i manifest odbudowy bazy czytają nowe ścieżki.
- Atrapa bazy (`mockSupabaseClient.js`, ok. 2 × 1100 linii z kontami testowymi) nie trafia już do paczki produkcyjnej: tryb atrapy ustala stała `__WAWIS_SUPABASE_MOCK__` z `vite.config.js` (czas budowania). Testy E2E (`VITE_SUPABASE_MODE=mock`) bez zmian.
- `CLAUDE.md`: decyzja właściciela 20.11.2026 — rozmiary czcionek i powiększanie ekranu bez zmian.
- Testy: smoke `smoke-repo-housekeeping-v1450` (RED na 14.49: SQL w katalogu głównym), `smoke-no-mock-in-production-v1450` (dwa buildy Vite: produkcyjny bez atrapy, testowy z atrapą).

## 14.49
- Audyt bezpieczeństwa 20.11.2026, polecenie właściciela: **pełna polityka CSP i Permissions-Policy** oraz **jedno sprawdzanie roli administratora**.
- `vercel.json`: nowy nagłówek `Content-Security-Policy-Report-Only` — lista dozwolonych źródeł (aplikacja, Supabase z Realtime, Open-Meteo, jsDelivr czytnika kodów, WASM dla OCR, `blob:`/`data:` dla zdjęć i PDF, hash skryptu startowego z `index.html`). **Tryb obserwacji: przeglądarka niczego nie blokuje.** Zgłoszenia trafiają do Diagnostyki jako `app.csp.<dyrektywa>.<źródło>.warning` (kod `CSP_REPORT_ONLY_VIOLATION`, bez adresów URL). Po tygodniu bez zgłoszeń politykę można przełączyć na wymuszaną. Wymuszana CSP bez zmian (`frame-ancestors 'self'`).
- `Permissions-Policy`: aparat (QR, tabliczki) i mikrofon (dyktowanie) tylko dla aplikacji; lokalizacja, płatności, USB, Bluetooth, nagrywanie ekranu i czujniki wyłączone. Zmienia decyzję z 14.16 (wtedy celowo bez tego nagłówka) na polecenie właściciela.
- Rola administratora: migracja `20261120180000_profiles_role_values_admin_check_v1449` — `profiles.role` przyjmuje tylko `Administrator`, `Pracownik`, `Oczekujący`, a `admin_delete_comment` sprawdza uprawnienia przez `current_user_is_admin()`. Dotąd konto z rolą zapisaną inaczej (np. `admin`) byłoby administratorem dla RLS, ale nie dla usuwania komentarzy, funkcji Edge i interfejsu. Funkcje Edge i interfejs bez zmian — przy dozwolonych wartościach ich porównanie z `Administrator` jest równoważne. **Migrację uruchamia właściciel w SQL Editor** (produkcja: tylko `Administrator` ×1 i `Pracownik` ×4 — dane bez zmian).
- Czyszczenie dziennika pg_cron: migracja `20261120170000_cron_history_cleanup_v1449` zapisuje w repozytorium zadanie uruchomione przez właściciela 20.11.2026 (codziennie 3:53 UTC, wpisy `cron.job_run_details` starsze niż 7 dni).
- Testy: smoke `smoke-csp-report-only-v1449` (RED na 14.48), `smoke-admin-role-unify-v1449` (RED na 14.48: alias `admin`; GREEN: lista ról, usuwanie komentarzy, ponowne uruchomienie, zatrzymanie migracji przy nieznanej roli), `smoke-security-headers-v1416` — nowy zestaw nagłówków.

## 14.48
- Pełny przegląd przycisków modułu SMS na prośbę właściciela (19.11.2026), komputer i telefon. Poprawione:
  - podgląd klienta otwarty z „Wysłane w tym miesiącu” / „Niewysłane” znikał przy automatycznym odświeżeniu kolejki (co 5 min, powrót do okna) — teraz zostaje;
  - „Więcej filtrów” nie miał żadnej akcji (brak dodatkowych filtrów) — usunięty;
  - „Eksportuj do XLSX” zapisywał CSV — nazwa „Eksportuj do Excela (CSV)”;
  - „Niewysłane” na komputerze: przy wysyłanym wierszu brakowało „Wysyłanie…”;
  - „Wyślij zaznaczone” w „Niewysłane” po cichu pomijał pozycje bez powiązania — teraz mówi o tym w potwierdzeniu; błąd odświeżenia po wysyłce jest pokazany;
  - aplikacja na telefonie: „Przejdź do montażu” bez komunikatu, gdy montażu nie ma na liście (na komputerze od 14.47);
  - telefon: „Aktywny widok” pokazywał „Historia bieżącego miesiąca” w widoku „Niewysłane”;
  - zapobiegawczo (0 takich wpisów na produkcji): SMS montażu z jednym zapisanym urządzeniem dostaje cel tego urządzenia (ponowna wysyłka i dane w podglądzie); podgląd urządzenia z wpisu bez celu ma powiązania z montażu.
- Bez zmian bazy i backendu. Test: smoke `smoke-sms-module-audit-v1448`; `smoke-desktop-refresh` — nowa nazwa eksportu.

## 14.47
- Zgłoszenie właściciela 19.11.2026: w module SMS, w „Wysłane w tym miesiącu”, podgląd klienta (np. Minimarket Testowy) miał nieaktywne „Przejdź do montażu” i „Przejdź do kontrahenta”. Przyczyna: podgląd otwierano z samego wpisu SMS, bez powiązań urządzenia/montażu. Teraz wpis jest łączony z urządzeniem lub montażem, którego dotyczy.
- Gdy montaż ma zapisane urządzenia, lista celów SMS zawiera tylko urządzenia — wpis SMS montażu bierze wtedy kontrahenta z samego montażu (wykryte przez E2E).
- Przegląd modułu SMS (prośba właściciela): w widoku mobilnym „Wysłane w tym miesiącu” kliknięcie klienta/numeru nic nie robiło (brak akcji) — naprawione; „Źródło” pokazywało „Montaż” dla SMS-ów urządzeń z importu — teraz „Urządzenie”; podgląd „Dane urządzenia” ma przyciski „Przejdź do montażu / kontrahenta”; gdy montażu nie ma na liście, pojawia się komunikat zamiast braku reakcji; nieaktywne przyciski mają podpowiedź (np. import starej bazy bez montażu).
- Bez zmian bazy i backendu. Testy: smoke `smoke-sms-details-links-v1447`, E2E `desktop-app` (SMS z „Wysłane w tym miesiącu” → kontrahent).

## 14.46
- Prośba właściciela 18.11.2026: **PDF faktury z Fakturowni także na telefonie**. W karcie zakończonego montażu z potwierdzoną fakturą administrator ma przycisk „Faktura VAT <numer> (PDF)” obok protokołu szczelności. Pracownik go nie widzi (serwer też odmawia).
- Ta sama akcja `invoice_pdf` funkcji `fakturownia-client` co w 14.45 — bez zmian backendu, bazy i Storage. Numer faktury odczytywany osobnym zapytaniem tylko dla administratora; lista montaży pracownika bez zmian. Karta otwierana od razu po dotknięciu (jak protokół szczelności), więc Safari jej nie blokuje.
- Poprawka atrapy bazy testowej (tylko testy): GUS w wersji telefonicznej odwoływał się do `body` przed deklaracją (14.40).
- Testy: smoke `smoke-mobile-invoice-pdf-v1446`, E2E `mobile-invoice-pdf-v1446` (Chromium i WebKit).
- Workflow testowy `webkit-built-e2e`: oczekiwana liczba testów 31 → 34 (nowe testy faktury na telefonie; bramka nadal wymaga zaliczenia wszystkich).

## 14.45
- Prośba właściciela 18.11.2026: **PDF faktury z Fakturowni w aplikacji**. W szczegółach zakończonego montażu z potwierdzoną fakturą jest karta „Faktura VAT” z przyciskami „Podgląd faktury” i „Pobierz PDF” — **tylko administrator** (karta i serwer).
- PDF pobierany na żądanie z Fakturowni (nowa akcja `invoice_pdf` w Edge Function `fakturownia-client`, wyłącznie odczyt GET, liczbowe ID faktury zapisane przy potwierdzeniu). WAWIS nie przechowuje plików, więc po korekcie w Fakturowni widać aktualną wersję. Bez zmian bazy i Storage. **Wdrożenie funkcji za zgodą właściciela (18.11.2026).**
- Testy: smoke `smoke-invoice-pdf-v1445` (handler: administrator/pracownik, niepotwierdzona faktura, nieprawidłowe ID, odpowiedź inna niż PDF, 404), E2E `desktop-app` (podgląd i pobranie).

## 14.44
- Zgłoszenie właściciela 18.11.2026: **podpis złożony na obróconym telefonie trafiał do protokołu bokiem**. Tryb „Automatycznie” obracał tylko podpis wyraźnie wyższy niż szerszy i zawsze w prawo; podpis z zawijasem był szerszy i zostawał bokiem.
- Aplikacja rozpoznaje teraz kierunek pisania z ruchu palca (przemieszczenie pociągnięć) i sama ustawia obrót: 90° w lewo, 90° w prawo albo 180° (do góry nogami tylko przy bardzo wyraźnym kierunku). Pracownik widzi podgląd i może zmienić ustawienie. Przy niepewnym kierunku zostaje dotychczasowe „Automatycznie”. Oryginalny podpis w Storage bez zmian. Obszar chroniony: protokoły — tylko wybór obrotu przed PDF.
- Testy: smoke `smoke-signature-writing-direction-v1444`, E2E `mobile-protocol-test` (podpis pisany z góry na dół → obrót 90° w lewo).

## 14.43
- Zgłoszenie właściciela 17.11.2026: **faktura klientki indywidualnej nie potwierdziła się sama** („Inne zlecenie tego klienta ma jednocześnie otwarte wystawianie faktury”). Przyczyna: od 13.60 każde wystawienie rozpoczęte w ciągu ostatnich 2 godzin blokowało automatyczne potwierdzenie innych montaży — także wystawienie już zakończone potwierdzoną fakturą (sklep obuwniczy 06:38 → Klientka Indywidualna 06:41). Nie zależało to od osoby prywatnej czy firmy, tylko od kolejności.
- Poprawka w Edge Function `fakturownia-client`: wystawienie, którego montaż ma potwierdzoną i powiązaną fakturę, nie blokuje kolejnego. Naprawdę równoległe wystawienia nadal blokują. Komunikat bez mylącego „tego klienta”. **Wymaga zgody właściciela na wdrożenie funkcji Supabase.** Bez zmian bazy i aplikacji.
- Test: `smoke-invoice-concurrent-v1443`.

## 14.42
- Kontrola 09.11.2026 pierwszych montaży po 14.34: **protokoły szczelności tworzą się i podpisują automatycznie, ale bez temperatury.** Przyczyna: miejscowość montażu zapisana z kodem pocztowym („42-400 Zawiercie”), a wyszukiwarka miejscowości Open-Meteo jej nie znajdowała (dotyczy ok. 85 montaży). Kod pocztowy jest teraz pomijany przy wyszukiwaniu — w bazie (zadanie w tle, 14.35) i w aplikacji (`normalizeCity`). Dane montażu bez zmian.
- **Migracja do uruchomienia przez właściciela:** `20261109180000_leak_test_city_postal_v1442.sql` — nowa funkcja `private.leak_test_city_name_v1442`, poprawione zadanie w tle; wpisy kolejki zakończone „nie znaleziono miejscowości” wracają do ponownej próby. Temperatury już wpisanej nie zmienia.
- Testy: SQL `leak-test-city-postal-sql-v1442` (PostgreSQL 16, atrapa HTTP), smoke `smoke-leak-test-city-postal-v1442`.

## 14.41
- Zgłoszenie właściciela 09.11.2026: **brak cyfry przy „SMS” w lewym panelu**, mimo SMS-a do zatwierdzenia. Przyczyna: licznik od 14.21 czytał tabelę `sms_log` bezpośrednio, a zalogowani nie mają do niej uprawnienia SELECT; błąd był ukrywany jako „0”. Licznik korzysta teraz z tego samego RPC co ekran SMS (`admin_get_sms_module_snapshot`); błąd trafia do konsoli. Poranne powiadomienie działało poprawnie. Bez zmian bazy.
- Testy: smoke `smoke-communication-v1421` (bezpośredni odczyt tabeli odrzucany jak na produkcji), E2E `service-requests-v1421` (cyfra przy „SMS”).

## 14.40
- Zgłoszenie właściciela 09.11.2026: **„Szukaj w GUS” także przy edycji montażu** (komputer i telefon; wcześniej przycisk był tylko w nowym montażu).
- Edycja nie nadpisuje danych: montaż powiązany z kartą klienta pozostaje bez zmian, a dane z GUS są pokazane pod polem NIP. Bez powiązania uzupełniana jest tylko pusta nazwa i całkowicie pusty adres — adres montażu bywa inny niż siedziba firmy. NIP należący do innego klienta nie przepina montażu. Bez automatycznych zapytań przy otwarciu edycji. Bez zmian bazy.
- Testy: smoke `smoke-job-edit-gus-v1440`, E2E w `desktop-app.spec.js`.

## 14.39
- Decyzja właściciela 08.11.2026: **podpis instalatora także w protokołach montażu zapisanych przed 14.38.** Zakładka „Protokoły” → karta „Podpis instalatora w starszych protokołach” → „Dodaj podpis instalatora (N)” (administrator, jednorazowo; karta znika, gdy nie ma czego uzupełniać).
- Instalator: osoba, która zakończyła montaż; gdy brak — instalator przypisany w próbach szczelności (14.32). Bez wzoru podpisu → protokół pominięty z opisem przyczyny.
- **Dokument klienta nienaruszony:** podpis dopisywany do istniejącego PDF przez aktualizację przyrostową (oryginalne bajty pliku bez zmian, na końcu tylko obraz podpisu w polu „Pieczątka i podpis instalatora”; pozycja pola odczytywana z tekstu PDF). Każdy wynik sprawdzany ponownie (te same strony, +1 obraz) — inaczej protokół pominięty. Zapis jako nowa wersja pliku; poprzedni plik zostaje w Storage i w „Poprzednie wersje protokołu → Pobierz starszy PDF”. Data i podpis klienta, dane, notatka — bez zmian. Nic nie jest kasowane. Bez zmian bazy.
- Testy: E2E `installer-signature-backfill-v1439` (prawdziwy PDF z generatora aplikacji: +1 obraz, oryginał bez zmian i w historii, ponowne uruchomienie — nic do zrobienia), smoke `smoke-installer-signature-backfill-v1439`; lokalnie: wynik przyrostowy poprawny wg qpdf, render poppler — zmiana tylko w polu podpisu instalatora.

## 14.38
- Decyzja właściciela 08.11.2026: **protokół montażu z podpisem instalatora.** W polu „Pieczątka i podpis instalatora” wstawiany automatycznie wzór podpisu instalatora (Diagnostyka → „Wzór podpisu”, 14.33). Instalator = osoba, która zakończyła montaż, a przed zakończeniem — pracownik podpisujący protokół z klientem na swoim telefonie. Pracownik nic dodatkowo nie robi.
- Brak wzoru, brak internetu albo błąd odczytu (limit 6 s) → pole zostaje puste jak dotąd; zapis protokołu klienta nigdy nie jest przez to blokowany. Pracownik nie ma dostępu do cudzych wzorów (np. ponowny podpis przy korekcie adresu montażu zakończonego przez kogoś innego → bez podpisu instalatora); administrator — tak.
- Dotyczy protokołów zapisanych od tej wersji; 41 już zapisanych protokołów (dokumenty podpisane przez klientów) bez zmian. Bez zmian bazy.
- Testy: smoke `smoke-installer-signature-protocol-v1438` (własny / cudzy / brak / błąd / limit czasu), E2E `installer-signature-protocol-v1438` (PDF: podpis klienta + instalatora; uszkodzony wzór → bez podpisu instalatora, bez błędu).

## 14.37
- Decyzja właściciela 08.11.2026: zakładka **„Protokoły”** zamiast „Próby szczelności” (komputer), w menu w sekcji SYSTEM **bezpośrednio nad „Diagnostyką”**.
- **Pobieranie zbiorcze:** zakres dat (Od/Do; szybki wybór: ten miesiąc, poprzedni miesiąc, ten rok, wszystkie) i rodzaje — „Protokoły montażu” (podpisane przez klienta, zapisane PDF-y) i „Protokoły szczelności” (PDF z danych próby i wzoru podpisu) — z liczbą protokołów przy każdym. „Pobierz ZIP (N)” → jeden plik `wawis-protokoly-<od>_<do>.zip` z folderami na każdy rodzaj; nazwy plików „RRRR-MM-DD Klient, Miejscowość.pdf”. Postęp „X z N”, „Przerwij”. Plik, którego nie da się pobrać, nie przerywa całości — trafia do „Pominięte.txt” w archiwum. Data: dzień zakończenia montażu (szczelność: data badania). Tylko odczyt.
- Pod spodem bez zmian lista do poprawek: „Próby szczelności — poprawki”.
- **Poprawka 14.31:** PDF protokołu szczelności otwierany z listy w zakładce nie miał numerów seryjnych (lista nie zawiera pełnych danych montażu) — dane montażu doczytywane po otwarciu karty. Z karty montażu było poprawnie.
- ZIP tworzony w przeglądarce bez dodatkowych bibliotek (`src/modules/zip-store.js`; PDF-y są już skompresowane). Bez zmian bazy.
- Testy: smoke `smoke-protocols-export-v1437` (archiwum sprawdzane niezależnie przez zipfile Pythona, zakres dat, pominięte pliki, przerwanie, tylko odczyt), E2E `protocols-export-v1437` (menu nad Diagnostyką, walidacja zakresu, pobrany ZIP z obydwoma folderami).

## 14.36
- Diagnostyka **na komputerze**: karta „Wzory podpisów pracowników” (jak w Diagnostyce telefonu od 14.34) — wzór każdego pracownika z datą zapisu, „Brak wzoru” u tych bez wzoru, licznik „Złożone wzory: X z Y”, „Odśwież wzory”. Tylko administrator, tylko podgląd. Bez zmian bazy.
- Testy: E2E `staff-signatures-desktop-v1436` (administrator widzi, pracownik nie), smoke `smoke-staff-signatures-desktop-v1436`.

## 14.35
- Decyzja właściciela 07.11.2026: **temperatura protokołu szczelności uzupełniana przez serwer**, bez otwierania zakładki czy PDF. Baza co 5 minut (pg_cron) bierze protokoły bez temperatury, zamienia miejscowość montażu na współrzędne (Open-Meteo; pamięć miejscowości w bazie), pobiera średnią temperaturę dnia badania (archiwum; dla ostatnich dni dane bieżące) i zapisuje ją zaokrągloną do pełnych stopni — zwykle w ciągu kilkunastu minut od zakończenia montażu. Nie nadpisuje temperatury wpisanej przez administratora.
- Błędy serwisu pogodowego: ponowienia (30 min; brak danych dnia — 6 h); po wielu próbach wpis kolejki „failed” z przyczyną (np. nieznana miejscowość). Do serwisu trafia tylko miejscowość i data.
- Dociąganie w aplikacji (14.34) zostaje jako dodatkowe zabezpieczenie.
- Baza: migracja `20261107150000_leak_test_temperature_cron_v1435.sql` — kolejka i pamięć miejscowości w schemacie `private`, funkcja przebiegu, zadanie cron `wawis-leak-test-temperature-v1435`. Uruchamia właściciel. Aplikacja bez zmian.
- Testy: SQL `leak-test-temperature-cron-sql-v1435` (PostgreSQL 16, atrapa pg_net z odpowiedziami: sukces, brak danych, błąd HTTP, nieznana miejscowość, ujemna temperatura), smoke `smoke-leak-test-temperature-cron-v1435`.

## 14.34
- Decyzja właściciela 07.11.2026: **protokół z próby szczelności tworzy się sam przy zakończeniu montażu**, bez udziału pracownika i administratora. Baza (wyzwalacz) w chwili przejścia montażu w „Zakończone” — dowolną drogą, także z kolejki offline — zakłada wpis: data badania = dzień zakończenia (czas polski), wynik „Pozytywny”, instalator = osoba kończąca, od razu podpis ze wzoru (14.33). Dane klimatyzatora, numery seryjne i klient — z montażu (jak dotąd).
- **Temperatura** (średnia dnia badania dla miejscowości, Open-Meteo) dociągana i zapisywana w tle przy pierwszym otwarciu zakładki „Próby szczelności” albo PDF protokołu (baza nie łączy się z internetem). Zapis tylko gdy temperatury brak — nie nadpisuje poprawki administratora; podpis zostaje.
- **Diagnostyka administratora: „Wzory podpisów pracowników”** — podgląd najnowszego wzoru każdego pracownika (z datą zapisu) i „Brak wzoru” u tych, którzy go nie złożyli; licznik „Złożone wzory: X z Y”. Tylko podgląd, tylko administrator.
- **Bezpieczeństwo:** błąd zakładania protokołu nigdy nie blokuje zakończenia montażu (sprawdzone testem z wymuszoną awarią).
- Baza: migracja `20261107140000_leak_test_auto_v1434.sql` — temperatura może być pusta, wyzwalacz na `jobs` (tylko zapis do `leak_test_records`), funkcja `leak_test_set_temperature_v1434`. Uruchamia właściciel.
- Testy: SQL `leak-test-auto-sql-v1434` (PostgreSQL 16), smoke `smoke-leak-test-auto-v1434`, E2E `leak-test-auto-v1434`.

## 14.33
- Decyzja właściciela 07.11.2026: **wzór podpisu pracownika w Diagnostyce** i **automatyczny podpis protokołów**. Telefon: Diagnostyka → karta „Wzór podpisu” → „Złóż wzór podpisu” (pole do podpisu palcem) → „Zapisz wzór”. Wzór zapisuje się w bazie (nie w telefonie); podgląd i „Zmień wzór podpisu”.
- Protokoły z próby szczelności podpisują się same wzorem instalatora — od razu przy zapisie danych przez administratora albo w chwili złożenia wzoru (wszystkie oczekujące). **Data podpisu = data badania.** Nowy wzór trafia na protokoły podpisywane od teraz; podpisane zostają bez zmian. Zmiana danych lub instalatora podpisuje ponownie (aktualny wzór, nowa data).
- Usunięty baner „Protokoły szczelności do podpisu” z listy montaży (pracownicy niczego nie zatwierdzają). Zakładka „Próby szczelności”: „Podpisany wzorem instalatora DD.MM.RRRR” / „Czeka na wzór podpisu instalatora (Diagnostyka → Wzór podpisu)”.
- Baza: migracja `20261107120000_signature_pattern_v1433.sql` — 3 funkcje (wewnętrzny autopodpis, odczyt i zapis własnego wzoru), funkcje zapisu prób odtworzone. Jednorazowo: data podpisu = data badania przy podpisanych, podpis ze wzoru dla oczekujących protokołów pracowników z wzorem. Montaże bez zmian. Uruchamia właściciel.
- Decyzja właściciela 07.11.2026: **temperatura w „Próbach szczelności” podpowiada się sama** — średnia temperatura z dnia badania dla miejscowości montażu (Open-Meteo: archiwum pogody, dla ostatnich dni dane bieżące), zaokrąglona do pełnych stopni, z dopiskiem „Średnia dnia · <miejscowość>”. Zmiana daty → nowa podpowiedź; wpis ręczny nie jest nadpisywany; zapisuje się dopiero po „Zapisz”. Bez danych lub internetu — komunikat „wpisz ręcznie”.
- Testy: SQL `signature-pattern-sql-v1433` (PostgreSQL 16), smoke `smoke-weather-daily-mean-v1433`, smoke `smoke-signature-pattern-v1433`, E2E `signature-pattern-v1433` (także na zbudowanej aplikacji); E2E banera 14.29 usunięty razem z banerem.

## 14.32
- Decyzja właściciela 07.11.2026: **próby szczelności także dla starszych montaży bez instalatora w aplikacji** (85 zakończonych montaży z 07.04–07.08.2026; aplikacja zapisuje instalatora od 10.08.2026). Zakładka „Próby szczelności” pokazuje wszystkie zakończone montaże; przy starszych jest pole „Instalator” — wybór wymagany do zapisu. Protokół trafia do podpisu w aplikacji wybranego instalatora (baner „Protokoły szczelności do podpisu”, jeden podpis na całą listę), a jego imię i nazwisko — do PDF.
- Montaż (tabela `jobs`) bez zmian: instalator zapisany tylko przy wpisie próby (`leak_test_records.installer_id`). Zmiana instalatora po podpisie usuwa podpis (jak zmiana danych).
- Baza: migracja `20261107100000_leak_test_installer_v1432.sql` — 1 kolumna, funkcje prób szczelności odtworzone, 2 nowe (`leak_test_installers_v1432`, `leak_test_save_v1432`). Uruchamia właściciel. Aplikacja działa także przed migracją (bez pola „Instalator”, jak w 14.31).
- Testy: SQL `leak-test-installer-sql-v1432` (PostgreSQL 16), smoke `smoke-leak-test-installer-v1432`, E2E `leak-test-installer-v1432` (komputer: wybór i zapis; telefon: podpis przez przypisanego instalatora).

## 14.31
- Decyzje właściciela 07.11.2026 — protokół z próby szczelności (PDF):
  - **podpis i data instalatora także w polu „Data i podpis osoby odpowiedzialnej za badanie”** (to ta sama osoba); w wierszu „Osoba odpowiedzialna za badania” wpisane to samo imię i nazwisko co w „Osoba przeprowadzająca badanie”,
  - **numery seryjne** badanego urządzenia w nowym wierszu „Numery seryjne:” pod nazwą obiektu (jedn. wewn. / jedn. zewn., przy multi split numerowane; stary zapis numeru — bez zmian); bez numeru wiersz zostaje z kropkami.
- Komputer: przycisk „Protokół szczelności (PDF)” przeniesiony z górnego paska karty montażu (rozbijał menu) do nagłówka sekcji „Urządzenia” — widoczny po jej rozwinięciu, obok „Dodaj / edytuj urządzenia i tabliczki”. Telefon bez zmian.
- Testy: E2E `leak-test-protocol-desktop-v1431` (przycisk przy urządzeniach i na wierzchu, brak w górnym pasku, numery seryjne, dwa podpisy w PDF); `smoke-leak-test-protocol-v1428` rozszerzony.

## 14.30
- Naprawa 14.29: na telefonie okno „Podpis protokołów z próby szczelności” otwierało się bez stylów — lista z kropkami i sklejonym tekstem, bez pola do podpisu i przycisków „Anuluj” / „Podpisz (N)”, więc instalator nie mógł podpisać. Przyczyna: CSS okna był importowany w komponencie telefonu, a po buildzie aplikacja telefonu wczytuje przy starcie listę stylów przygotowaną dla wersji komputerowej (wspólny `import()` w `main.jsx`). Styl okna ładowany teraz w `main.jsx` razem z pozostałymi stylami telefonu.
- Zachowanie bez zmian: okno pokazuje całą listę protokołów instalatora i jeden podpis zatwierdza wszystkie („Podpisz (N)”).
- Testy: nowy `smoke-mobile-static-css-v1430` (w statycznym drzewie importów `mobile791/App.jsx` nie może być CSS — wykrył ten błąd); E2E `leak-test-sign-v1429` sprawdza nakładkę (position fixed, pole podpisu, przyciski na wierzchu) i działa teraz także na zbudowanej aplikacji (built E2E: 14 testów).

## 14.29
- Decyzja właściciela 06.11.2026: **podpisy instalatorów na protokołach z próby szczelności** — składa je sam instalator w swojej aplikacji. Na liście montaży pojawia się „Protokoły szczelności do podpisu: N” (tylko gdy są jego protokoły z danymi przepisanymi przez administratora); widzi listę (klient, adres, data, temperatura, wynik), podpisuje palcem i zatwierdza „Podpisz (N)”. Wzór podpisu zapisuje się w bazie (nie w telefonie) — kolejne protokoły podpisze jednym kliknięciem („Użyję Twojego zapisanego podpisu”).
- Podpis trafia wyłącznie na protokoły, które instalator widział i zatwierdził; administrator nie podpisuje za instalatora. Zmiana daty, temperatury lub wyniku po podpisie usuwa podpis z tego protokołu.
- PDF: podpis instalatora i data podpisu nad „Data i podpis osoby przeprowadzającej badanie”. Zakładka „Próby szczelności”: status „Podpisany przez instalatora DD.MM.RRRR” / „Czeka na podpis instalatora”, licznik podpisanych; PDF zawsze z aktualnych danych z bazy.
- Baza: migracja `20261106140000_leak_test_signatures_v1429.sql` — tabela wzorów podpisów (RLS, bez dostępu bezpośredniego), 2 kolumny w `leak_test_records`, funkcje 14.28 odtworzone z nowymi polami, 2 nowe funkcje dla instalatora. Uruchamia właściciel.
- Testy: `scripts/leak-test-signatures-sql-v1429.sh` (PostgreSQL 16), `smoke-leak-test-signatures-v1429.mjs`, E2E `leak-test-sign-v1429.spec.js` (iPhone, Chromium i WebKit), PDF z podpisem w `leak-test-protocol-v1428`.

## 14.28
- Decyzja właściciela 06.11.2026: **protokoły z próby szczelności w wersji elektronicznej** dla zakończonych montaży z aplikacji (z wpisanym instalatorem — 78 montaży). Nowa zakładka administratora na komputerze **„Próby szczelności”**: lista montaży (filtry: do uzupełnienia / uzupełnione / wszystkie, licznik), przy każdym data badania (domyślnie dzień zakończenia), temperatura i wynik przepisywane z podpisanego protokołu papierowego, „Zapisz” i „PDF”. Temperatura zawsze wpisywana ręcznie.
- PDF w firmowym wzorze (PN-EN 378-2+A2:2012, PS 46 bar, gaz obojętny, manometr 53020, termometr CPS): urządzenie (strona na każde urządzenie), adres, osoba kończąca montaż oraz data, temperatura i wynik (podkreślony) z wpisu; bez wpisu pola puste. Bez podpisów i dopisków. Przycisk „Protokół szczelności (PDF)” także w karcie zakończonego montażu (administrator, telefon i komputer). PDF tworzony na bieżąco.
- Baza: migracja `20261106130000_leak_tests_v1428.sql` — tabela `leak_test_records` (RLS, bez dostępu bezpośredniego) i trzy funkcje tylko dla administratora; bez zmian montaży. Uruchamia właściciel.
- Zamykanie nowych montaży bez zmian (automatyczny protokół — osobno, później).
- Testy: `scripts/leak-tests-sql-v1428.sh` (PostgreSQL 16), `smoke-leak-tests-v1428.mjs`, `smoke-leak-test-protocol-v1428.mjs`, E2E `leak-tests-panel-v1428.spec.js` (komputer), `leak-test-protocol-v1428.spec.js` (iPhone, Chromium i WebKit; PDF w artefakcie).

## 14.27
- Naklejki QR (prośba właściciela 06.11.2026): partia 2 w nowym wzorze 35 × 30 mm („WAWIS Klimatyzacja”, „ZGŁOŚ” / „AWARIĘ LUB SERWIS”, mniejszy numer) uzupełniona o 18 nowych kodów, żeby wydruk miał 4 pełne strony A4 (180 naklejek).
- Migracja `20261106100000_qr_stickers_batch2_fill_v1427.sql` (wykonuje właściciel): tylko dopisanie 18 wolnych kodów do `qr_stickers` (partia 2), `on conflict do nothing`. Bez zmian schematu, uprawnień i istniejących danych.
- `docs/naklejki-qr`: lista `partia-2-uzupelnienie-kody.csv`, generatory wzorów 35 × 30 mm (`gen_v5_zglos.py` — wiele list kodów, pełne strony).
- Test: `smoke-qr-stickers-v1427.mjs` (18 kodów w migracji = lista, brak powtórzeń z partiami 1 i 2, alfabet, pełne strony, tylko INSERT).

## 14.26
- Decyzja właściciela 06.11.2026 (zdjęcie 08:31, kreator „Dodaj urządzenie”): naklejka QR w kreatorze urządzeń jest **wymagana** (dotąd „opcjonalnie”). Gdy tabliczki urządzenia są kompletne, a naklejki nie ma, „Dalej do podsumowania” zatrzymuje z komunikatem „Zeskanuj naklejkę QR…” i czerwoną kartą naklejki. Przy niepełnych tabliczkach przejście dalej bez zmian (zapis częściowy). Wymóg działa dopiero po odczycie naklejek z bazy — bez odczytu (np. brak internetu) kreator nie blokuje na ślepo; zakończenie montażu i tak pilnują 14.24/14.25.
- Testy: `smoke-qr-required-v1424.mjs` (punkt 8), `smoke-qr-stickers-v1409.mjs` (nowa decyzja), E2E `mobile-serial-scanner` (zatrzymanie i skan w kreatorze), `qr-stickers-wizard-v1409` („wymagana”).

## 14.25
- Decyzja właściciela 06.11.2026 (po teście 14.24 — montaż zakończony z konta administratora na iPhonie bez naklejki): w aplikacji na iPhonie naklejka QR na każdym urządzeniu jest wymagana do zakończenia montażu **także od administratora** (jak tabliczki). Zakończyć bez naklejki może tylko administrator w wersji na komputerze. Pracownika blokuje dodatkowo baza (14.24) — bez zmian bazy.
- iPhone, administrator: „Krok 2/3” i blokada „Protokół”/„Zakończ” jak u pracownika; zmiana statusu na „Zakończone” w edycji montażu i nowy montaż od razu „Zakończone” — sprawdzenie naklejek (nowy montaż: zapis „W trakcie”, naklejki, zakończenie z karty). Bez sprawdzenia naklejek (brak internetu) administrator na iPhonie nie kończy — baza go nie zatrzyma.
- Przeglądy: brak naklejki może ominąć (po potwierdzeniu) tylko administrator na komputerze; na iPhonie wymagana od każdego.
- Rejestr migracji: 14.24 (`20261106120000`) wykonana przez właściciela 06.11.2026.
- Testy: `smoke-qr-required-v1424.mjs` (rozszerzony), E2E `job-qr-required-v1424.spec.js` (administrator na iPhonie zablokowany).

## 14.24
- Decyzja właściciela 06.11.2026: **naklejka QR wymagana do zakończenia montażu** — tak jak tabliczki: pracownik nie zakończy montażu, dopóki każde urządzenie nie ma przypisanej naklejki; administrator może zakończyć mimo braku (np. brak naklejek, demontaż). Kolejność kroków pracownika: tabliczki → naklejki QR („Krok 2/3”, przycisk „Przypisz naklejkę QR” przy urządzeniu) → protokół → „Zakończ”. Blokada tylko przy potwierdzonym braku naklejki: montaż otwarty bez internetu nadal pozwala na protokół i podpis (13.78) — wtedy pilnuje sprawdzenie przy „Zakończ” i wyzwalacz w bazie.
- Baza: migracja `20261106120000_job_completion_qr_sticker_v1424.sql` — wyzwalacz zakończenia montażu (treść z 12.26 + warunek naklejek dla pracownika przy zmianie statusu na „Zakończone”) i funkcja pomocnicza. Bez zmian tabel i danych; zakończone montaże bez zmian. Uruchamia właściciel. Komunikat błędu bazy pokazuje numery urządzeń.
- Przegląd serwisowy: pracownik bez naklejek QR na urządzeniach nie zrobi podpisu i nie zakończy przeglądu; administrator — po potwierdzeniu. (Przeglądy widzi dziś tylko administrator.)
- Formularz montażu (iPhone i komputer): przycisk „Szukaj w GUS” przy NIP. Dotąd wyszukiwanie było tylko automatyczne i tylko raz na dany NIP — po nieudanej próbie (np. słaby internet) nie dało się ponowić. Każde otwarcie formularza pozwala szukać ponownie; NIP klienta z bazy wybiera istniejącą kartę.
- Testy: `scripts/job-completion-qr-sql-v1424.sh` (prawdziwy wyzwalacz na PostgreSQL 16), `smoke-qr-required-v1424.mjs`, E2E `job-qr-required-v1424.spec.js` (iPhone, Chromium i WebKit). Testowa baza: urządzenia montaży A–D mają naklejki (scenariusze zakończenia), Multi-Split i 3 kody wolne. `smoke-worker-protocol-gate-v1226` uzupełniony o nowy warunek.

## 14.23
- Naklejka QR podczas przeglądu (decyzja właściciela 06.11.2026): na ekranie wykonania przeglądu przy każdym urządzeniu jest „Naklejka QR: …” i przycisk „Przypisz naklejkę QR”, gdy urządzenie nie ma naklejki. Dotyczy także urządzeń ze starej bazy (569 bez montażu), do których dotąd naklejkę mógł przypisać tylko administrator w Przeglądach serwisowych.
- Może to zrobić każdy pracownik, nie tylko przydzielony do wizyty (na serwis jadą często dwie osoby). Tylko wolna naklejka i tylko urządzenie bez naklejki; wymiana i zwalnianie zostają dla administratora. Odwołana wizyta i wizyta w Koszu: bez przypisywania. Błąd odczytu naklejek nie wygląda jak „brak”.
- Baza: migracja `20261106090000_qr_sticker_przeglad_v1423.sql` — dwie nowe funkcje (`qr_sticker_assign_service_device_v1423`, `qr_stickers_for_service_visit_v1423`), bez zmian tabel, danych i istniejących uprawnień. Uruchamia właściciel.
- Ekran przeglądów widzi dziś tylko administrator; pracownicy zobaczą przycisk, gdy dostaną dostęp do przeglądów.
- Testy: `scripts/qr-service-visit-sql-v1423.sh` (prawdziwy PostgreSQL 16, w CI), `smoke-qr-service-visit-v1423.mjs`.

## 14.22
- Przeglądy serwisowe na komputerze (uwaga właściciela 04.11.2026, przegląd ze zgłoszenia QR): kliknięcie w pole daty lub godziny nic nie robiło. Pole systemowe jest przezroczyste nad czytelnym tekstem (układ dla Safari na iPhonie), a Chrome/Edge otwierają kalendarz tylko z niewidocznej tu ikonki. Teraz przy myszce kliknięcie w całe pole otwiera kalendarz/zegar (`showPicker`); na ekranie dotykowym bez zmian. Błąd istniał od początku zakładki „Przeglądy serwisowe” na komputerze.
- Telefon klienta przy nazwie (klient, umówiony przegląd, szczegóły wizyty), jako numer do kliknięcia.
- Decyzja właściciela: zgłoszenia i przeglądy obsługiwane na komputerze; na iPhonie bez zmian (nic nie usuwamy).
- Testy: `smoke-communication-v1421.mjs` (punkt 6), E2E `service-requests-v1421.spec.js` (telefon, kliknięcie daty i godziny wywołuje kalendarz).

## 14.21
- Uwagi właściciela po pierwszym zgłoszeniu z naklejki QR (04.11.2026, iPhone):
  - Kreator urządzeń: po zapisie lista pokazywała „Bez naklejki QR”, choć naklejka została przypisana (przypisanie usuwało ją z „do zapisania”, a listy zapisanych nie odświeżano). Kreator wczytuje naklejki ponownie po zdarzeniu `QR_STICKERS_CHANGED_EVENT`.
  - Karta montażu (telefon): bez znaczka „QR XXXX-XXXX” w nagłówku urządzenia — ucinał nazwę; naklejka zostaje w sekcji „Naklejka QR” (Wymień / Zwolnij).
  - Zgłoszenia (komputer): zakładki Wszystkie / Awarie / Przeglądy z liczbą nowych; „Zaplanuj przegląd” otwiera Urządzenia → Przeglądy serwisowe z klientem, zaznaczonym urządzeniem i uwagami ze zgłoszenia (rodzaj, opis, telefon). Po zapisaniu przeglądu zgłoszenie oznacza się jako załatwione.
  - Lewy panel (komputer): liczniki przy „Zgłoszenia” (nowe) i „SMS” (do zatwierdzenia — liczone jak poranne zadanie: wpis główny grupy, bez grup już wysłanych), odświeżane co minutę i po powrocie do okna. Licznik nie zmienia nazwy przycisku menu.
- Test `smoke-communication-v1421.mjs` (grupy `roles`, `push`), E2E `service-requests-v1421.spec.js`; `qr-stickers-v1408`/`-wizard-v1409` dopasowane do decyzji (bez znaczka w nagłówku); `smoke-service-execution-v1389` — granica wycinka `startPlan(` z parametrem.
- Rejestr migracji: `20261103200000` (03.11 21:05) wykonana przez właściciela, sprawdzona SELECT-em (14.17/14.18 zapisane w 14.19). Pierwsza poranna kolejka SMS 04.11 o 6:30: wykonana, 0 SMS-ów do zatwierdzenia. Pierwsze zgłoszenia QR 04.11: zapisane, push wyświetlony na iPhonie.

## 14.20
- Zgłoszenia od klientów z naklejki QR (decyzja właściciela 03.11.2026). Klient (bez konta) skanuje naklejkę na klimatyzatorze i zamiast ekranu logowania widzi stronę firmy: model, data montażu, termin przeglądu (jak przy SMS: 11 mies., potem co 12; „Czas na przegląd”, gdy termin trwa), przycisk „Zadzwoń do serwisu” i dwa wybory: „Zgłoś awarię” (opis wymagany) / „Umów przegląd”, plus numer telefonu.
  - Publiczna strona pokazuje wyłącznie bezpieczne dane — bez nazwiska, adresu, numeru seryjnego i historii (test sprawdza dokładny zestaw pól). Bez service workera i instalacji aplikacji na telefonie klienta.
  - Funkcja Edge `qr-service-request` (bez logowania, `verify_jwt = false`): nieznany kod = 404, walidacja, pole-pułapka dla robotów, limity (3 zgłoszenia na naklejkę i 5 z jednego adresu IP na dobę, 20 łącznie na godzinę; IP zapisywane tylko jako skrót SHA-256), zapis i powiadomienie push „Nowe zgłoszenie: Awaria/Przegląd” do administratorów (model, klient, miejscowość, telefon, opis; jedno na subskrypcję — `push_claim_delivery_v1268`).
  - Zalogowany pracownik po zeskanowaniu widzi jak dotąd okno naklejki; na stronie klienta link „Jestem pracownikiem WAWIS — zaloguj się”.
  - Komputer: nowa zakładka „Zgłoszenia” (KOMUNIKACJA): nowe/załatwione/wszystkie, klient (przejście do karty), urządzenie, naklejka, opis, telefon z formularza i z karty, „Oznacz jako załatwione”.
  - Migracja `20261103200000_service_requests_v1420.sql` (uruchamia właściciel): tabela `service_requests` bez dostępu API (RLS, zapis tylko funkcją Edge), funkcje administratora `service_requests_list_v1420`, `service_request_set_status_v1420`. Bez zmian istniejących tabel i danych.
- Testy: `smoke-qr-service-request-v1420.mjs` (prawdziwy handler Edge, logika, start strony, migracja; grupy `roles`, `push`), E2E `qr-service-request-v1420.spec.js` (strona klienta na telefonie, limity, „Jestem pracownikiem”, zakładka na komputerze). `smoke-lazy-modules.cjs`: lista modułów pojedynczej kolumny uzupełniona o „requests”.
- Uwaga: `smoke-admin-mobile-edit-compact-v1298.cjs` (poza CI) nie przechodzi także na 14.19 — nieaktualny, do przeglądu osobno.

## 14.19
- Testy sprawdzone na prośbę właściciela (03.11.2026) — żaden nie usunięty, aplikacja bez zmian:
  - `smoke-desktop-new-job-compact`: wymagał pola „Instalatorzy (opcjonalnie)”, które usunięto celowo w 12.02 (01.10.2026); test nie był w CI, więc od miesiąca nikt nie widział, że nie przechodzi. Teraz pilnuje decyzji 12.02 (pole nie wraca, osobny układ nowego montażu) i jest w grupie `desktop`.
  - `smoke-closure-integrity-v1275`: zakładał, że testy ekranu (E2E) są zawsze wymagane, i padał na gałęzi bez zmian względem `main`. Bramka była szczelna — poprawiony tylko test: odrzucenie nieaktualnego/niepełnego/obcego dowodu E2E sprawdzane osobnym scenariuszem niezależnie od gałęzi; gałąź bez zmian ekranu nie wymaga E2E; brak zmian względem `main` w CI = błąd (nigdy pozorny PASS), lokalnie jawny komunikat PARTIAL.
  - `smoke-mobile-protocol-v979`: bez zmian — w CI przechodzi; lokalnie brak biblioteki `esbuild` (zablokowany npm w środowisku Claude).

## 14.18
- Faktura: samoczynne ponowne sprawdzanie po powrocie z Fakturowni (zgłoszenie właściciela 03.11.2026, faktura 8/11/2026). Aplikacja sprawdzała Fakturownię tylko w chwili powrotu do zakładki WAWIS — gdy administrator zajrzał do WAWIS przed kliknięciem „Zapisz” w Fakturowni, pokazywał się błąd „Nie wykryto jeszcze nowej wystawionej faktury…” i nic się nie działo do kolejnego przełączenia zakładki. Teraz po powrocie, gdy faktury jeszcze nie ma, karta pokazuje „Czekam na fakturę z Fakturowni…” i sama sprawdza co 15 s przez 10 min (tylko gdy karta jest widoczna); po wykryciu faktura potwierdza się jak dotąd. Inne powody (kilka faktur, zmienione dane, niepełna lista) pokazywane od razu. Ręczne „Sprawdź wystawioną fakturę” i powiązanie po numerze bez zmian. Funkcja Edge bez zmian.
  - Moduł `src/modules/fakturownia-recheck.js`, test `smoke-fakturownia-recheck-v1418.mjs` (grupa `roles`, RED na 14.17).
- Godzina codziennej kolejki SMS (decyzja właściciela 03.11.2026): powiadomienie „SMS-y do zatwierdzenia” o 6:30 czasu polskiego, tylko od poniedziałku do piątku. W sobotę i niedzielę zadanie nic nie robi; przypomnienia z weekendu trafiają do poniedziałkowego odświeżenia.
  - Migracja `20261103150000_sms_queue_daily_0630_v1418.sql`: zadanie `wawis-sms-queue-daily-v1418` (`*/15 4-6 * * 1-5` GMT) zastępuje `wawis-sms-queue-daily-v1417`; okno sprawdza `private.sms_queue_daily_window_v1418` w czasie Europe/Warsaw (zima i lato): pierwsza próba 6:30, ponowienie najwyżej co 30 min, do 8:00. Raz dziennie bez zmian.
  - Migracje 14.17 i 14.18 uruchamia właściciel razem w SQL Editor (14.17 nie była jeszcze wykonana). Funkcja Edge bez zmian (wdrożona w 14.17, v32).
- Test `smoke-sms-queue-daily-0630-v1418.mjs` (grupy `sms`, `push`): prawdziwy PostgreSQL (PGlite) z migracjami 14.17+14.18; RED na 14.17 (06:17 GMT codziennie, także w weekend).
- Weryfikacje produkcji 14.17 (03.11.2026): Vercel READY, `/app-version.json` = 14.17; funkcja `generate-service-sms-queue` v32 — zły kod zadania odrzucony (503 przed migracją), wywołanie bez sesji 401 jak dotąd.

## 14.17
- Codzienna kolejka SMS z powiadomieniem (audyt 03.11.2026, decyzja właściciela — wariant pełny): kolejka przypomnień odświeżała się tylko po otwarciu modułu SMS przez administratora. Teraz zadanie bazy (`wawis-sms-queue-daily-v1417`, 06:17/07:17/08:17 UTC, raz dziennie) wywołuje `generate-service-sms-queue` z jednorazowym kodem potwierdzanym w bazie (`claim_sms_queue_daily_run_v1417`, tylko service_role — bez nowych sekretów, wzorzec 13.30). Po odświeżeniu, gdy są SMS-y do zatwierdzenia (liczone jak na ekranie SMS: wpis główny, grupa bez wysłanego SMS-a — `count_pending_sms_groups_v1417`), administrator dostaje jedno powiadomienie push „SMS-y do zatwierdzenia”.
  - SMS-y nadal wysyła wyłącznie administrator po zatwierdzeniu — zadanie tylko odświeża kolejkę.
  - Odświeżanie z ekranu SMS bez zmian (bez powiadomienia).
  - Nowy plik `supabase/functions/generate-service-sms-queue/daily-run.ts`; w `index.ts` zmienione tylko wejście (autoryzacja) i zakończenie.
- Migracja `20261103140000_sms_queue_daily_v1417.sql` (uruchamia właściciel po wdrożeniu funkcji).
- Test `smoke-sms-queue-daily-v1417.mjs` (grupy `sms`, `push`): prawdziwy handler Edge; RED na 14.16 (401 dla zadania bazy).
- Weryfikacje produkcji 03.11.2026: limit `job-photos` i dziennik zdjęć (9 nowych zdjęć 0,3–1,1 MB, 9 wpisów `photo_inserted`); usunięty pusty bucket `WaWis`; nagłówki bezpieczeństwa 14.16 obecne.

## 14.16
- Nagłówki bezpieczeństwa strony (audyt 03.11.2026, decyzja właściciela): `vercel.json` → `X-Frame-Options: SAMEORIGIN`, `Content-Security-Policy: frame-ancestors 'self'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`. Dotąd produkcja ustawiała tylko HSTS — aplikację dało się osadzić w cudzej stronie (np. fałszywej stronie logowania). Celowo bez `Permissions-Policy` i bez CSP dla skryptów: aparat, mikrofon, OCR i podgląd PDF bez zmian.
- Test `smoke-security-headers-v1416.mjs` (grupa `infra`), RED na 14.15.
- Pusty publiczny bucket `WaWis` (nieużywany przez aplikację): usuwa właściciel w panelu Supabase (Storage) — Supabase blokuje usuwanie bucketów poleceniem SQL.
- Punkt audytu „NIP u pracownika” pominięty decyzją właściciela (pracownik może edytować każdy otwarty montaż — zgodnie z założeniem).

## 14.15
- Niestabilny test CI (audyt 03.11.2026): `smoke-diagnostics-ingest-queue-v1274` czasem padał („unsynced error must survive noisy informational events”) i opóźniał wydania. Przyczyna w teście: nowy wpis wybierany jako ostatni na liście (`.at(-1)`), a wpisy z tej samej milisekundy są sortowane po losowym id — test brał starszy, już wysłany wpis. Teraz nowy wpis rozpoznawany po identyfikatorze. Kod aplikacji bez zmian.
- Regresja `smoke-diagnostics-same-ms-v1415.mjs`: test kolejki 20 razy z zamrożonym zegarem (`scripts/fixtures/freeze-clock-v1415.mjs`). RED na 14.14: 16–18/20 nieudanych; GREEN: 20/20.
- `CLAUDE.md`: decyzje właściciela z audytu 03.11.2026 (blokada powiększania, zgody SMS starej bazy, puste zdjęcia tabliczek, unikalna nazwa klienta).

## 14.14
- Klient o tej samej nazwie (audyt 03.11.2026, decyzja właściciela): gdy pracownik dodawał montaż dla klienta o nazwie, która już jest w bazie (np. drugi „Jan Kowalski”), a telefon ani e-mail się nie zgadzały, `worker_create_or_get_contractor_for_job` po cichu przypisywał montaż do istniejącego klienta. Teraz przed zapisem telefon pyta: „W bazie jest już klient „…” (adres, końcówka telefonu). Czy to ten sam klient?”.
  - OK — montaż trafia do istniejącego klienta (jak dotąd).
  - Anuluj — zapis zatrzymany przed utworzeniem montażu, dane zostają w formularzu, prośba o dopisanie miejscowości do nazwy (baza celowo nie pozwala na dwóch klientów o tej samej nazwie).
  - Zgodny telefon lub e-mail potwierdza klienta bez pytania. Błąd sprawdzenia nie blokuje zapisu.
  - Dotyczy nowego montażu pracownika i edycji montażu bez przypisanego klienta. Bez zmian bazy.
- Moduł `src/mobile791/modules/worker-same-name-client.js`; mock Supabase obsługuje `ilike`.
- Testy: `smoke-worker-same-name-client-v1414.mjs` (wykonywalny, RED na 14.13) i E2E `mobile-same-name-client-v1414.spec.js` (Anuluj / OK / zgodny telefon).
- Rejestr: limit `job-photos` (14.13, migracja `20261103110000`) wykonany przez właściciela 03.11.2026 10:34, sprawdzony SELECT-em.

## 14.13
- Region funkcji Vercel (decyzja właściciela 03.11.2026): `vercel.json` → `regions: ["fra1"]`. Odczyt tabliczki i licznika AI (`api/read-nameplate-ai.js`, `api/read-odometer-ai.js`) działał w Waszyngtonie (`iad1`), a baza jest we Frankfurcie — każde zapytanie kilka razy przechodziło przez Atlantyk. Teraz funkcje działają we Frankfurcie, obok bazy; zdjęcia tabliczek zostają w UE.
- Limit zdjęć montaży: migracja `20261103110000` ustawia w buckecie `job-photos` limit 20 MB i tylko typy obrazów (`image/*`). Dotąd brak limitu. Stan przed zmianą: 1077 plików JPG, największy 4,49 MB — limit nie blokuje żadnego zdjęcia z aplikacji (kompresja do JPG, a bez kompresji zawsze typ obrazu). Migrację uruchamia właściciel w SQL Editor.
- Rejestr migracji: `20261103100000` (14.11, dziennik zdjęć) wykonana przez właściciela 03.11.2026, sprawdzona SELECT-em.
- Test `smoke-infra-photo-limits-v1413.mjs` (grupy `photos`, `infra`).

## 14.12
- Uprawnienia funkcji Edge (audyt bezpieczeństwa 03.11.2026):
  - `fuel-reference-prices`: tryb diagnostyczny `x-wawis-dry` działał bez logowania — każdy z internetu mógł zlecić pobranie do 40 PDF-ów z API Sejmu i stron z cenami. Teraz tylko administrator (`current_user_is_admin`), sprawdzane przed jakimkolwiek pobieraniem. Aplikacja z tego trybu nie korzysta. Codzienne zadanie cen rynkowych (`x-wawis-snapshot`, pg_cron) bez zmian.
  - `gus-bir-lookup`: wystarczało dowolne zalogowane konto, także „Oczekujący” po samodzielnej rejestracji. Teraz tylko pracownik lub administrator (`current_user_is_staff`); konto bez roli dostaje 403 i nie zużywa klucza GUS firmy.
- Test `smoke-edge-auth-v1412.mjs` uruchamia prawdziwe handlery Edge (atrapy Supabase i sieci): RED na 14.11, GREEN na 14.12; w grupach `roles` i `infra`.
- Funkcje Edge wdraża się osobno (nie przez Vercel) — po zgodzie właściciela.

## 14.11
- Ochrona danych (audyt bezpieczeństwa 03.11.2026): publiczne repozytorium zawierało dane dwóch prawdziwych klientów — w testach E2E (`mobile-v1091-regressions`, `mobile-v1092-full-layout`, `mobile-v1104-contact-autofit`: imię i nazwisko, telefon, e-mail, adres, notatka i link do mapy) oraz w nieużywanych prototypach `preview-v4.html` / `preview-v4.pdf`.
- Dane w testach zastąpiono fikcyjnymi o identycznej długości (testy szerokości i zawijania sprawdzają te same przypadki graniczne). Prototypy usunięto (nieużywane przez build, testy ani skrypty; raz już usunięte w historii).
- Dziennik zdjęć (`photo_audit_log`): migracja `20261103100000` usuwa regułę `photo_audit_log_service_insert`, przez którą każdy zalogowany mógł dopisać wpis z dowolnym autorem i datą. Wpisy nadal tworzy trigger i funkcja bazy (SECURITY DEFINER). Migrację uruchamia właściciel w SQL Editor.
- Bez zmian działania aplikacji, Storage i funkcji Edge.

## 14.10
- Skaner naklejki QR (zgłoszenie właściciela 02.11.2026 16:45, zrzut z iPhone'a): okno było przezroczyste nad kreatorem urządzeń (napisy kreatora prześwitywały), duże napisy i przyciski, ciemny ekran — „nie w naszym stylu”.
- Nowy wygląd w stylu kreatora urządzeń: biały, nieprzezroczysty arkusz nad kreatorem (własna warstwa, z-index 16000), mały nagłówek i link „Zamknij”, jasny podgląd przed włączeniem aparatu (ikona i opis), ramka z narożnikami zamiast grubego kwadratu, kompaktowe przyciski („Zrób zdjęcie”, „Zatwierdź”) i pole numeru. Własne klasy zamiast globalnych `.card/.modal/.btn`. To samo dla okna zeskanowanej naklejki.
- Test E2E (Chromium i WebKit): okno nieprzezroczyste i na wierzchu, nagłówek ≤ 18 px, przyciski ≤ 15 px i ≤ 50 px wysokości, mieści się w ekranie.

## 14.09
- Naklejki QR (prośba właściciela 02.11.2026 po teście 14.08): miejsce dla pracowników przy dodawaniu urządzeń.
- Kreator „Dodaj urządzenie” (krok 2 z 4): kompaktowa karta „Naklejka QR · opcjonalnie” z przyciskiem „Zeskanuj” (Single pod tabliczkami JZ/JW, Multi — jedna na cały zestaw). Naklejka sprawdzana od razu (obca, zajęta, wybrana dla innego urządzenia — komunikat), przypisywana po „Zapisz urządzenia i tabliczki”; nieudane przypisanie nie blokuje zapisu urządzeń i zdjęć. Podsumowanie (krok 4): „QR: …” albo „Bez naklejki QR”. Przygotowane do późniejszego włączenia wymagania (na razie opcjonalna).
- Karta montażu: mniejsza, jednowierszowa linia „Naklejka QR: …” z małymi przyciskami; znaczek „QR …” przy „Urządzenie N” widoczny bez rozwijania; odświeżenie po zapisie urządzeń.
- Usunięcie urządzenia z montażu (administrator, telefon i komputer): naklejka usuwanego urządzenia zwalniana, naklejki kolejnych urządzeń przenoszone razem z nimi (wcześniej po przenumerowaniu wskazywałyby sąsiednie urządzenie). Ostrzeżenie w oknie potwierdzenia i podsumowanie po usunięciu.
- Poprawka po E2E (CI #462): karta montażu nie odświeżała naklejek, gdy zapis kreatora nie zmieniał danych urządzeń (zapisano tylko naklejkę) — teraz jawny sygnał `wawis-qr-stickers-changed` po przypisaniu i po przeniesieniu naklejek.
- Bez zmian bazy danych (funkcje z 14.08).
- Testy: `smoke-qr-stickers-v1409.mjs` (symulacja przenumerowania z odtworzeniem błędu, kreator, przypisanie po zapisie, podłączenie), E2E `qr-stickers-wizard-v1409.spec.js` (Chromium i WebKit).

## 14.08
- Naklejki QR urządzeń (decyzja właściciela 02.11.2026). Naklejka przypisana do URZĄDZENIA; instalacja multi = jedno urządzenie = jedna naklejka.
- Montaż (pracownik i administrator): w karcie urządzenia „Naklejka QR” → „Przypisz naklejkę QR” — skan aparatem na żywo, zdjęcie albo ręczne wpisanie numeru spod kodu. Opcjonalne: nie blokuje zakończenia montażu. Pracownik tylko w montażu, który może edytować; wymiana i zwolnienie — wyłącznie administrator (z potwierdzeniem).
- Urządzenia (administrator, telefon): „Skanuj naklejkę QR” otwiera klienta z historią przeglądów; przy każdym urządzeniu klienta przypisanie, wymiana i zwolnienie naklejki (także starsze urządzenia bez montażu).
- Zeskanowanie naklejki aparatem iPhone'a: `/u/KOD` → `public/404.html` → `/?qr=KOD` → okno z klientem, adresem, urządzeniem i przyciskiem „Otwórz montaż” (po zalogowaniu; kod przetrwa logowanie).
- Migracja `20261102160000_qr_stickers_v1408.sql` (wykonuje właściciel): tabele `qr_stickers` i `qr_sticker_events` bez bezpośredniego dostępu API (RLS, tylko funkcje), import 324 wydrukowanych kodów (partie 1 i 2), funkcje `qr_sticker_lookup`, `qr_sticker_assign_job_device`, `qr_sticker_assign_device`, `qr_sticker_unassign`, `qr_stickers_for_job`, `qr_stickers_for_devices`. Jedna naklejka na urządzenie wymuszona w bazie; usunięcie urządzenia zwalnia naklejkę. Bez zmian istniejących tabel i danych.
- Testy: SQL na jednorazowym PostgreSQL 16 (`qr-stickers-sql-v1408.sh`: uprawnienia ról, przypisanie, odmowy, wymiana, historia, ponowne wykonanie migracji), `smoke-qr-stickers-v1408.mjs` (324 kody z wydruku = import migracji, normalizacja, 404.html, RPC, podłączenie), E2E `qr-stickers-v1408.spec.js` (Chromium i WebKit/iPhone).
- Obszar chroniony: nowa tabela i funkcje bazy (SQL właściciela), karta montażu. Aparat na żywo — test na fizycznym iPhonie po wdrożeniu.

## 14.07
- Urządzenia / zgodność zestawu Single (zgłoszenie właściciela 02.11.2026): przy zakończeniu montażu pojawiało się ostrzeżenie „Niezgodny zestaw Single: JZ to Ukura, a JW to Ukura H”, choć zestaw jest poprawny.
- Decyzja właściciela: jednostka wewnętrzna Ukura H współpracuje z agregatami Ukura (U26/U35/U50) i Ukura H (UH26/UH35). `rotenso-models.js`: para Ukura / Ukura H dodana do wspólnych rodzin (jak Teta / Teta Mirror). Blokada innych rodzin bez zmian.
- Test: `smoke-mobile-serial-scanner.cjs` — cztery pary U/UH zgodne (RED bez poprawki), Imoto + Ukura H nadal ostrzega.
- Rejestr migracji: `20261102090000_sms_snapshot_group_window_v1406` oznaczona jako wykonana przez właściciela (SQL Editor 02.11.2026, potwierdzona SELECT).

## 14.06
- Moduł SMS (zgłoszenie właściciela 02.11.2026): zaznaczeni klienci (pojedynczo i grupowo) nie dostawali SMS-a, na ekranie „SMS dla tej grupy klienta został już wysłany.”
- Przyczyna 1 (lista): grupa przypomnień klienta obejmuje terminy od pierwszego terminu do +62 dni. Klient STAL-TEST ma dwa urządzenia (terminy 30.08 i 02.10); SMS wysłany 31.08 objął oba, więc serwer słusznie odmawia. Snapshot `admin_get_sms_module_snapshot` zwracał jednak tylko wpisy z terminem z ostatnich 62 dni — od 01.11 wpis z 30.08 wypadł i lista pokazała klienta jako „do wysłania”.
- Migracja `20261102090000_sms_snapshot_group_window_v1406.sql` (tylko odczyt): snapshot zwraca też wpisy grup, których okno nadal obejmuje aktywne terminy. Bez zmian danych, tabel, RLS, uprawnień i funkcji wysyłającej.
- Przyczyna 2 (wysyłka zaznaczonych): pierwsza odmowa przerywała całą pętlę, więc pozostali zaznaczeni klienci (B. Testowa, Sklep Testowy) w ogóle nie byli wysyłani. Nowy `src/modules/sms-batch-send.js`: każdy klient osobno, wynik „Wysłano N” + lista „Nie wysłano: klient — powód”.
- Testy: `smoke-sms-group-window-batch-v1406.mjs` — odtworzenie (stary snapshot gubi wpis, lista pokazuje klienta), naprawa w PGlite, pełna kolejka `deriveSmsQueue`, wysyłka mimo odmowy pierwszego klienta.

## 14.05
- Aktualizacja aplikacji (zgłoszenie właściciela 01.11.2026): przy pierwszym otwarciu po wdrożeniu kliknięcie modułu (Urządzenia, Paliwo, Kalendarz…) kończyło się przeładowaniem i powrotem do pierwszego ekranu — na telefonie i komputerze.
- Przyczyna: strona startowa jest pobierana z sieci (network-first), więc działa już w nowej wersji; kilka sekund później nowy service worker (zmieniany przy każdym wdrożeniu) przejmował kontrolę i `controllerchange` bezwarunkowo przeładowywał stronę.
- `src/main.jsx`: po `controllerchange` sprawdzamy `/app-version.json`; przeładowanie tylko, gdy strona jest starsza niż serwer albo sprawdzenie się nie uda (brak sieci — jak dotąd). Sprawdzanie wersji przy starcie/wznowieniu bez zmian.
- Nowy `src/modules/update-reload-position.js`: przed koniecznym przeładowaniem (`update-reload-guard`, „Odśwież aplikację”) zapisywany jest znacznik; po przeładowaniu obie aplikacje wracają do zapamiętanego modułu (tylko gdy znacznik ≤ 30 s, jednorazowo). Zwykłe uruchomienie nadal zaczyna od ekranu startowego. Strażniki ról bez zmian — pracownik nie trafi do modułu administratora.
- Testy: `smoke-update-reload-position-v1405.mjs` (wykonanie modułu pozycji, strażnika przeładowań z blokadą niezapisanej pracy oraz decyzji po `controllerchange`), E2E `update-reload-position-v1405.spec.js` (telefon: Urządzenia/Paliwo, zwykłe przeładowanie, stary znacznik, pracownik; komputer: Tankowania).
- Obszar chroniony (service worker / przeładowanie aktualizacji): pełny Closure Gate; test na iPhonie po wdrożeniu.
- Poprawki po E2E (CI #458): odczyt pozycji bez skutków ubocznych (React StrictMode wywołuje inicjalizator dwukrotnie — pierwszy odczyt zużywał znacznik), znacznik usuwany po uruchomieniu; moduły tylko administratora (np. Urządzenia) przywracane dopiero po wczytaniu profilu z rolą Administrator — wcześniej strażnik ról przenosił do Montaży, zanim profil się wczytał.
- `smoke-sms-package3-v1256.mjs`: sprawdzenie ekranu startowego komputera (Centrum 360) dopasowane do nowego zapisu (`fallbackModule: "center360"`) — ta sama gwarancja.

## 14.04
- Serwis / wykonanie (zgłoszenie właściciela 31.10.2026 19:48 — „nic nie jest podświetlone, coś się zablokowało”): przy 2 z 6 zaznaczonych czynności „Zapisz wynik” był nieaktywny, a podpis zablokowany, z jedynym wyjaśnieniem w drobnym szarym tekście.
- Decyzja właściciela: wynik można zapisać bez kompletu sześciu czynności. Wymagana co najmniej jedna wykonana; wszystkie sześć pozycji zapisywane jako tak/nie. Migracja `20261031200000_service_visit_partial_checklist_v1404.sql` (`service_visit_admin_save_item`, `service_visit_admin_complete`); pozostałe zasady bez zmian (usterka wymaga zdjęcia, zgodność PDF, Kosz).
- PDF: niewykonane czynności jako „✗ … — nie wykonano”.
- Wyraźne podpowiedzi (żółta ramka) pod nieaktywnym „Zapisz wynik urządzenia” (brak czynności / brak wyniku / brak zdjęcia usterki / wynik niezapisany) i przy podpisie („Najpierw zapisz wynik…”).
- Serwis / listy (prośba właściciela 31.10.2026 19:53): zakładka „Wykonane” obok Szukaj, Zaplanowane, Kosz — zakończone przeglądy spoza Kosza, najnowsze najpierw (data wykonania, klient, liczba urządzeń, usterki wyróżnione). Sekcja „Ostatnio wykonane” usunięta z „Zaplanowane”; „Wróć” z wizyty prowadzi do listy, z której ją otwarto. Cztery zakładki w jednym rzędzie (WebKit 320–430 px, oczekiwane testy WebKit: 21).
- Testy: SQL (RED bez migracji — dokładnie stary komunikat „wszystkie sześć”; GREEN: 2 z 6 + usterka, odrzucenie 0 z 6, zakończenie z częściową listą), `smoke-service-partial-checklist-v1404.mjs` (wykonanie logiki blokady ze zrzutu właściciela).

## 14.03
- Serwis / zdjęcia (uwagi właściciela do 14.02): karty były tylko podobne do montaży — brak inicjałów autora, data ucięta przez dodany rozmiar pliku, brak „Usuń” w podpisanej wizycie. Teraz struktura 1:1 z `JobDetailsPanel`: wrapper `.mobileInlineJobDetails` (te same reguły mobile 11.14/11.15), `photoUploaderBadge` z inicjałami autora (`created_by` → `profiles.full_name`), `photoDateMeta` z `formatDate` (DD.MM.RR), `photoQueueActions` z „Usuń”.
- Usuwanie jak w montażach: administrator może usunąć zdjęcie także po podpisaniu i zakończeniu. Serwer (migracja `20261031160000_service_visit_photo_delete_like_jobs_v1403.sql`) zachowuje: tylko administrator, nie w Koszu, audyt, oraz zasadę przeglądu — w podpisanym protokole nie da się usunąć JEDYNEGO zdjęcia usterki. Polityka Storage: nieużywany plik zdjęcia wizyty spoza Kosza; PDF i podpis nadal nie do usunięcia.
- Testy: SQL (RED bez migracji: „tylko przed podpisaniem”), smoke inicjałów i struktury kart, WebKit: pełna data, widoczne inicjały, klikalne „Usuń” 320–430 px.

## 14.02
- Serwis / zdjęcia (zgłoszenie właściciela 31.10.2026): dotąd widoczny był tylko napis „Zdjęcie 1 zapisane w systemie”, bez podglądu. Teraz miniatury w kartach z montaży (`thumbGrid`/`thumbCard`: zdjęcie, data, rozmiar, „Usuń” przed podpisem); dotknięcie otwiera ten sam podgląd pełnoekranowy co w montażach (`PreviewModal`, powiększanie, przewijanie między zdjęciami urządzenia).
- Adresy podglądu: jedno zbiorcze `createSignedUrls` z prywatnego bucketu (15 min), odświeżane przed otwarciem wygasłego linku; błąd wczytania podglądu pokazany uczciwie, bez ukrywania informacji o zapisie.
- Przy usterce ze zdjęciem zamiast „Zdjęcia opcjonalne przy sprawnym urządzeniu” — „Zdjęcia usterki zapisane w systemie”.
- Testy: `smoke-service-photo-preview-v1402.mjs`; WebKit: karty mieszczą się na 320–430 px, miniatura i „Usuń” klikalne (`service-date-time-ios-v1392.spec.js`). Oczekiwana liczba testów WebKit w `webkit-built-e2e.yml`: 19 → 20 (licznik chroni przed pominięciem testu). Bez zmian bazy, RLS i Storage.

## 14.01
- Serwis / Kosz: „Usuń na stałe” kończyło się błędem „Brak uprawnień do przydziału” (od 13.95; zgłoszenie właściciela 31.10.2026, logi: `purge-service-visit` → 409, `service_visit_purge_prepare_v1395` → 400). Przyczyna: trigger `service_visit_assignment_audit` (13.89) wymagał zalogowanego administratora przy każdej zmianie wiersza, a Edge Function działa kluczem `service_role` bez `auth.uid()`. Dane nie zostały naruszone (operacja przerwana w pierwszym kroku).
- Migracja `20261031150000_service_visit_purge_service_role_v1401.sql`: trigger przepuszcza `service_role`; pracownik i anon nadal odrzuceni; audyt przydziału bez zmian.
- Test `scripts/sql/service-visit-test-v1399.sql`: rola serwerowa bez identyfikatora użytkownika (jak na produkcji) — poprzednio test podawał identyfikator administratora i maskował błąd. RED odtworzony lokalnie z identycznym komunikatem; dodane kontrprzykłady pracownik/anon.
- Bez zmian frontendu.

## 14.00
- Serwis / Kosz (serwer): nowa migracja `20261030120000_service_visit_trash_guard_photo_delete_v1399.sql` — triggery blokują każdą zmianę wizyty w Koszu (termin, uwagi, obsada, wyniki, oczekiwanie na podpis, odwołanie, zakończenie, zdjęcia), polityka Storage odrzuca upload, PUSH „zakończono” pomija wizyty w Koszu. Przywrócenie i trwałe usuwanie działają bez zmian. Dotąd chronił wyłącznie interfejs (RED odtworzony na schemacie produkcji 13.98).
- Serwis / zdjęcia: administrator może usunąć pomyłkowe zdjęcie przed podpisem i zakończeniem — RPC `service_visit_admin_delete_photo` (blokada wizyty, audyt w `private.service_visit_photo_delete_audit_v1399`), potem plik przez Storage API; polityka pozwala skasować wyłącznie nieużywany plik zdjęcia aktywnej wizyty (nigdy PDF ani podpisu). Usunięcie zdjęcia unieważnia zatwierdzony podpis.
- Serwis / szczegóły wizyty: termin, uwagi i obsada w jednym zapisie (wcześniej dwa osobne zapisy — przy błędzie drugiego zostawał nowy termin ze starą obsadą).
- Testy: `scripts/service-visit-sql-v1399.sh` wykonuje wszystkie prawdziwe migracje serwisu na jednorazowym PostgreSQL 16 (w CI w kroku z dwiema sesjami) i sprawdza Kosz, usuwanie zdjęć, RLS pracownika, trwałe usuwanie i pełne wykonanie wizyty; `smoke-service-admin-v1399.mjs`; `smoke-version-bump-readme-v1399.cjs`.
- Narzędzia: `version-bump.cjs` dopisuje nowy wpis README zamiast nadpisywać poprzedni. `supabase/PRODUCTION-MIGRATIONS.json` uzupełniony o 9 migracji serwisu (MD5 identyczne z repozytorium, inne numery wersji na produkcji).
- Migracja ma numer późniejszy niż migracja paliwowa 13.99 (`20261030102441`), żeby zachować kolejność z produkcją.
- Test wyglądu menu (`release-visual-checks.spec.js`, `inspectMenuRow`): pomiar dopiero po faktycznym przyjęciu nowej szerokości ekranu i przeliczeniu układu — wcześniej losowo 12,90 px (pierwszy przebieg CI #453, ponowienie zielone). Asercje bez zmian; aplikacja bez zmian (styl menu ładuje się przy starcie, `src/main.jsx`).
- Plan etapu 2 (`docs/serwisy-etap2-pracownicy.md`): decyzja właściciela — pracownik jak przy montażach, z wysyłką e-mail. Dostęp pracowników nadal wyłączony.

## 13.99
- Moduł Tankowania na komputerze (decyzja właściciela 30.10.2026): bez formularza „Nowe tankowanie” (tankowania wpisują pracownicy w telefonie); kolejność: 1 Tankowania według samochodu (rozwinięte), 2 Oszczędności na własnym zbiorniku, 3 Raport miesięczny floty, 4 Wszystkie tankowania (zwinięte, z możliwością rozwinięcia). Kliknięcie samochodu rozwija jego historię.
- Oszczędności: cena „na stacji” = średnia dla Śląska — 1) AutoCentrum (średnia tygodniowa ON, z archiwum), 2) zapaliwo.pl (średnia dzienna, zapisywana codziennie), 3) urzędowa cena maksymalna jako zabezpieczenie. Źródło widoczne przy każdym tankowaniu. Dla tankowań od 7.10: ok. 93,21 zł netto (wcześniej 107,49 zł wg ceny maksymalnej).
- Baza: nowa tabela `fuel_market_prices` (odczyt tylko administrator) i codzienne zadanie zapisu średniej ceny dnia (15:23). Funkcja Edge `fuel-reference-prices` v4. Istniejące dane bez zmian.

## 13.98
- Serwis / Kosz: usunięty nieaktualny tekst „Trwałe usunięcie wymaga wpisania USUN i dodatkowego potwierdzenia”; nowy opis zgodny z jednym potwierdzeniem. W Koszu nie jest już pokazywany sprzeczny tekst „PDF i zdjęcia pozostają bezpieczne”.
- Serwis / historia: przy każdym urządzeniu klienta lista przeglądów (data wykonania w strefie Europe/Warsaw, wynik, rzeczywisty wykonawca), także gdy rekord urządzenia został przebudowany (device_ref_id). Szczegóły wizyty pokazują historię zmian terminu, statusu, przydziału i wysyłek e-mail.
- Serwis / statusy: „W trakcie” i „Oczekuje na podpis klienta” nie są już mylnie pokazywane jako „Przydzielony” / „bez przydziału”; Kosz nie pokazuje surowych kodów statusu.
- Serwis / e-mail: widoczna historia wysyłek protokołu. Po jednoznacznej odmowie serwera pokazujemy rzeczywistą przyczynę i kolejna próba używa nowego klucza; po niepewnym wyniku ponowienie wymaga wyraźnego potwierdzenia (wcześniej ten sam klucz dostawał 409 bez końca).
- Test: `scripts/smoke-service-admin-audit-v1398.mjs` (wykonanie rzeczywistego kodu modułów; RED na module e-mail z 13.96). Naprawiona asercja `assert.rejects` w `smoke-service-execution-v1389.mjs` dla błędu Supabase niebędącego `Error` (Node 22.x).
- Bez zmian SQL, RLS, Storage, Edge Functions, PUSH, SMS i montaży.

## 13.97
- Prośba właściciela (28.10.2026): zakładka „Oszczędności na własnym zbiorniku” w module Paliwo — tylko administrator, tylko wersja na komputer. Dla każdego tankowania ze zbiornika: litry × (urzędowa maksymalna cena oleju napędowego netto w dniu tankowania − cena ze zbiornika netto). Ceny maksymalne pobierane automatycznie z obwieszczeń Ministra Energii (Monitor Polski, API Sejmu). Kafelki: łącznie, w tym miesiącu, średnio na litrze, potencjał w zbiorniku; „Z czego to wynika”, wykres różnicy cen, tabela tankowań z linkiem do obwieszczenia. Liczenie od dostawy 5000 l z 7.10.2026 (7,25 zł brutto, VAT 8%). W okienku dostawy (komputer) pole ceny za litr; dostawę bez ceny można uzupełnić w zakładce. Pracownicy nie widzą cen (zabezpieczenie w bazie).

## 13.96
- Serwis / Kosz: jeden standardowy komunikat „Czy na pewno chcesz trwale usunąć ten serwis?”, bez wpisywania USUN i bez drugiego potwierdzenia.
- Zachowana autoryzacja administratora, sprawdzenie stanu Kosza, bezpieczny zakres usunięcia wizyty, zdjęć, podpisu i PDF. Dodatkowy test anulowania i potwierdzenia, błędu backendu oraz odmowy usunięcia aktywnej wizyty.

## 13.95
- Serwis / Kosz: administrator może nieodwracalnie usunąć wskazany serwis z plikami PDF, podpisem, zdjęciami i historią, po wpisaniu USUN i ponownym potwierdzeniu.
- Usuwanie tylko przez Edge Function z autoryzacją i dwuetapową weryfikacją zakresu Storage; oryginalne urządzenia, inne serwisy, montaże i SMS bez zmian.

## 13.94
- Serwis: administrator może przenieść dowolny przegląd do kosza i przywrócić go bez utraty podpisu, zdjęć i PDF. Użytkownik Pracownik nie ma tego uprawnienia.
- Podpis w serwisie: kadrowanie do rzeczywistych linii jak we wcześniej sprawdzonym protokole montażowym i blokowanie zatwierdzania pustej bitmapy.
- PUSH: ponowna bezpieczna synchronizacja subskrypcji i kontekstu iPhone'a z wykorzystaniem istniejących funkcji WAWIS. Ostrzeżenie, gdy telefon nie potwierdzi gotowości; wysłanie 201 nie oznacza wyświetlenia.
- Testy regresyjne kosza, podpisu i izolacji PUSH; nie zmienia istniejących protokołów ani SMS.

## 13.93
- Serwis: przycisk „Zrób podpis” otwiera osobny ekran podpisu taki jak w montażach, z „Wyczyść podpis” i „Zatwierdź podpis”.
- Nowe serwisowe PDF: wyłącznie inicjały rzeczywistych serwisantów (np. PW); zapisanych protokołów nie zmieniamy.
- Przydzielenie przeglądu nowej osobie uruchamia bezpieczne PUSH z kolejką retry; obsługuje też Administratora Piotra Wasika, bez ponawiania wysyłki po zwykłym zapisie zmian.
- Diagnostyka braku PUSH po zakończeniu: backend wysłał, lecz iPhone nie potwierdził wyświetlenia; mechanizmy izolacji użytkowników w SW pozostają nienaruszone.

## 13.92
- Mobile Urządzenia: data i godzina mają zwarte, równe i wyśrodkowane kontrolki (46 px); data wyświetlana w formacie 29.10.2026, godzina w formacie HH:MM. Tekst nie jest renderowany przez ucinany na iPhonie natywny widget, ale po dotknięciu nadal działa systemowy wybór iOS.
- Lista serwisantów: dopisany Piotr Wasik (Administrator) obok pracowników, bez zmiany roli, z obsługą zapisu przydziału jako głównego i dodatkowego.
- Testy kontrolują widoczną treść i wyrównanie pól, nie tylko obrys. Bez zmian SQL, SMS i montażów.

## 13.91
- iPhone / Urządzenia: data i godzina w formularzu planowania oraz edycji przeglądu mają kompaktowy rozmiar i nie wychodzą poza obrys karty.
- Wybór serwisantów tylko przez zaznaczanie pracowników; usunięta rozwijana lista głównego serwisanta i opcja „Bez przydziału — do podjęcia”.
- Pierwszy zaznaczony pracownik zapisywany jako główny, pozostali jako dodatkowi; brak zaznaczenia oznacza bez przydziału. Zachowane zapisy i uprawnienia.
- Testy regresyjne iPhone 320–430 px oraz smoke; bez zmian SMS, bazowych tabel i montaży.

## 13.90
- Górne menu mobilne: administrator ma pięć pełnych nazw zakładek w jednym rzędzie, bez poziomego ściskania tekstu; wielkość czcionki skaluje się zależnie od szerokości iPhone'a. Kafelek aktywny pozostaje czytelny, ale nie dominuje nad resztą menu.
- Pracownik: trzy zakładki, większy tekst. Strefy dotykowe mają nadal minimum 44 px.
- Test regresyjny E2E dla szerokości 320, 360, 375, 390 i 430 px. Wyłącznie CSS/menu, bez zmian logiki aplikacji, danych, serwisu, SMS i backendu.

## 13.89
- PR #442 — status roboczy, NO-GO. Wszystkie funkcje wymagają zamknięcia testów przed wdrożeniem.
- Wyszukiwarka urządzeń/klientów admina, ręczne planowanie uzgodnionego przeglądu, przydział głównego i dodatkowych pracowników, termin i historia zmian.
- Per-urządzenie sześć czynności i status sprawne/usterka, obowiązkowe zdjęcia przy usterce, rzeczywisty wykonawca, jeden wspólny PDF z podpisem, archiwum, druk i e-mail ręczny.
- Admin desktop: katalog bez ingerencji oraz nowa sekcja przeglądów w module Urządzenia. W module SMS nie ma przycisku planowania serwisu ani przekierowania do takiego formularza.
- Oddzielne tabele, prywatny Storage, RLS admin-only, transakcyjna finalizacja, odrębny push do administratora po zapisie.
- Nie rusza istniejących montażowych protokołów, zdjęć, faktur ani cyklu przypomnień SMS. Wydanie nadal NO-GO do testów i akceptacji.

## 13.88
- Zgłoszenie właściciela (27.10.2026, Zielona 4a): u administratora przy brakującej tabliczce znamionowej pokazywał się zielony komunikat „Urządzenia są dodane. Uzupełnij protokół…” obok czerwonego „Krok 1/3”. Zielony komunikat pojawia się teraz dopiero przy komplecie zdjęć tabliczek, a „Krok 1/3” podaje, której tabliczki brakuje (np. „Brakuje: JZ urządzenia 1.”). Zasady blokady Protokołu i Zakończenia bez zmian.

## 13.87
- Zgłoszenie właściciela (27.10.2026, montaż Zielona 4a): miniatury zdjęć pokazywały się na chwilę i znikały. Przyczyna: odświeżanie w tle (zmiana zgłoszona przez serwer, np. nowa tabliczka od pracownika) kończyło się zapisem listy montaży z chwili rozpoczęcia odświeżania i cofało otwarty w międzyczasie montaż do kopii bez pobranych zdjęć i miniatur. Teraz zmiany z serwera są nakładane na najnowszy stan — zdjęcia, miniatury i komentarze zostają. Telefon i komputer. Dane w bazie nie były zagrożone.

## 13.86
- Po teście właściciela na iPhonie (27.10.2026, 13.85): przy niepełnych danych klienta przyciski „Podpis klienta” i „Zapisz protokół” są wyraźnie szare (nieaktywne), żeby było jasne, że nie da się ich użyć.
- E-mail z jednoliterową częścią przed „@” (np. „x@xq.pl” z testu) jest traktowany jako niepełny — trzeba wpisać prawdziwy adres albo zaznaczyć „Klient nie podał e-maila”.
- Bez zmian w bazie.

## 13.85
- Protokół na telefonie: nowy krok „Dane klienta” przed podpisem (prośba właściciela 27.10.2026). W 129 montażach z 4 miesięcy: 16 bez e-maila, ok. 10 z nazwą klienta wyglądającą jak adres, z cyframi albo z jednego słowa.
  - Imię i nazwisko (albo nazwa firmy po zaznaczeniu „Firma”) są obowiązkowe — bez poprawnych danych nie da się złożyć podpisu ani zapisać protokołu (także bez internetu).
  - Reguły w telefonie, bez AI i bez kosztów: co najmniej imię i nazwisko (bez „Pan/Pani/Klient”), bez cyfr, nie adres („ul.”, nazwa ulicy lub miasta z montażu); słownik popularnych imion — nierozpoznane imię daje tylko podpowiedź „sprawdź z klientem” (bez blokady).
  - E-mail zalecany: poprawny format, wykrywanie literówek z przyciskiem poprawki (gmial.com, wp.pl.pl, .con…) i adresów zastępczych (brak@, test@); można zaznaczyć „Klient nie podał e-maila”.
  - Klient widzi i podpisuje swoje dane; zmiana danych po podpisie wymaga nowego podpisu. Dane zapisują się w montażu przed płatnością i PDF (ta sama kontrola równoległej edycji co formularz), a trigger bazy z 10.89 przenosi je do karty kontrahenta. Niezapisany podpis bez internetu zachowuje też dane klienta (nadal tylko w pamięci aplikacji).
  - Zakończone montaże (ponowny podpis/korekta) bez zmian i bez blokady.
- Bez zmian w bazie, RLS i Storage.

## 13.84
- Powiadomienia PUSH: martwe subskrypcje wyłączane automatycznie (zgoda właściciela 27.10.2026). Telefon, który dostał nową subskrypcję, zostawiał starą aktywną — Apple przyjmował na nią powiadomienia (201), ale ich nie doręczał; u właściciela każde powiadomienie szło na 3 adresy, odbierał 1.
  - Funkcja bazy `private.deactivate_stale_push_subscriptions(7)` i zadanie dzienne `wawis-push-stale-cleanup-v1384` (02:41 UTC): wyłącza (`is_active = false`, nic nie usuwa) subskrypcję nieużywaną od 7 dni tylko wtedy, gdy ta sama osoba ma nowsze aktywne urządzenie używane w ostatnich 7 dniach. Osoba z jednym urządzeniem nigdy nie traci powiadomień.
  - Samonaprawa: gdy wyłączone urządzenie otworzy aplikację, klient tworzy nową subskrypcję (ta sama ścieżka co po 404/410).
  - Migracja wdrożona na produkcji 27.10.2026 (wersja 20261027091451, MD5 zgodne z plikiem w repozytorium); test PGlite `smoke-push-stale-cleanup-v1384` w grupie PUSH. Pierwsze wyłączenia: noc 29/30.10 (2 stare subskrypcje właściciela) i 30/31.10 (1 stara K.W.).
- Kod aplikacji bez zmian poza numerem wersji.

## 13.83
- Analiza błędów z produkcji (27.10.2026, diagnostyka 14 dni, logi Supabase — tylko odczyt):
  - Telefon: szczegóły montażu (zdjęcia, komentarze) mają rosnący limit czasu — 4,5 s, potem 9 s — zamiast stałych 3,2 s. Przy stałym limicie było 362 przerwanych pobrań i 212 ponowień w 14 dni (baza odpowiada zwykle w 0,3–0,5 s, ale ze skokami 3–8 s; do tego LTE). Pierwsza próba nadal krótka (wiszące połączenia iOS), druga z zapasem.
  - Odświeżanie danych: gdy lista montaży już się zaktualizowała, chwilowy błąd pobocznych danych zapisuje się jako ostrzeżenie (`refreshAll partial`), nie jako błąd. Zachowanie dla użytkownika bez zmian (bez komunikatu, automatyczne ponowienie) — 39 z 51 przekroczeń limitu zbiegło się z utratą zasięgu.
  - Diagnostyka: 25 stałych kodów etapów (zdjęcia, szczegóły montażu, tabliczki, powiadomienia, logowanie, odświeżanie) zamiast „niesklasyfikowane” (~650 zdarzeń w 14 dni). Kody tylko ze stałych tekstów kodu WAWIS i rodzaju zdarzenia; przyczyna sieciowa/serwerowa ma pierwszeństwo; bez danych osobowych. Test `smoke-diagnostics-stage-codes-v1383` w grupie diagnostyki.
- Bez zmian w bazie, RLS, Storage i zapisie danych.

## 13.82
- Kontrola produkcji po każdym wdrożeniu (nowy workflow `postdeploy-check`, uruchamiany przez wdrożenie Vercel, tylko odczyt — bez logowania i zapisu danych): wersja `/app-version.json`, dostępność KAŻDEGO pliku z `precache-manifest.json` (brak pliku krytycznego = biały ekran offline), service worker tej wersji, strona startowa w Chromium i WebKit (iPhone) bez błędów i pustego ekranu, pliki krytyczne zapisane przez service worker. Problem → zgłoszenie `postdeploy-failure`; poprawna kontrola zamyka zgłoszenie. Nie wydłuża wydania (działa po wdrożeniu). Self-test w PR: zdrowa budowa = OK, usunięty plik krytyczny = BŁĄD.
- Test WebKit na gotowym obrazie Playwright (`mcr.microsoft.com/playwright:v1.60.0-noble`) zamiast instalacji bibliotek systemowych — znika zawieszanie `install-deps` (do 25 min). Krok kontrolny: wersja obrazu = playwright-core z package-lock.json.
- Kod aplikacji bez zmian poza numerem wersji.

## 13.81
- Porządki po audycie (zgoda właściciela 27.10.2026), aplikacja bez zmian poza numerem wersji:
  - Historia migracji produkcji: wykaz 117 migracji z `supabase_migrations.schema_migrations` z sumami MD5 (`supabase/PRODUCTION-MIGRATIONS.json`): 52 identyczne z plikami w repozytorium, 51 o innej treści, 14 brakujących — wyeksportowane dokładnie z produkcji (tylko odczyt, MD5 zgodne) do `supabase/production-history/` (nie do uruchamiania). README: dlaczego nie `supabase db push` i jak odbudować bazę z nocnej kopii.
  - GitHub Actions na Node 24: `actions/checkout@v5`, `actions/setup-node@v5`, `actions/upload-artifact@v6` (GitHub wycofuje Node 20). Zmiana wyłącznie środowiska uruchomieniowego akcji, bez zmian parametrów.
  - CLAUDE.md: aplikacja działa wyłącznie na Vercel; Cloudflare Pages odłączone, R2 = kopie zapasowe.

## 13.80
- Testy CI przypięte do Ubuntu 24.04 (pr-checks, release-policy-gate, built-photo-queue-e2e, built-nameplate-e2e, webkit-built-e2e). GitHub przenosi `ubuntu-latest` na Ubuntu 26 (ostrzeżenie od 19.10.2026) — nowy system mógłby bez zmian w aplikacji zepsuć instalację przeglądarek Playwright (szczególnie WebKit) i zablokować wydania. Kopie zapasowe już działały na ubuntu-24.04.
- Kopia zapasowa plików: naprawa błędu z 27.10.2026. Ręcznie uruchomiona kopia z main: baza OK, ale kopia zdjęć, protokołów i podpisów przerwana po 33 s („immutable file modified”). Supabase Storage podaje dla niezmienionych plików inną datę przy kolejnym przebiegu, a kopia porównywała pliki po dacie. Teraz porównanie po rozmiarze (`--size-only`); zmianę treści nadal wykrywa `--immutable` (inny rozmiar) i `cryptcheck` (suma kontrolna). Odtworzone lokalnie (rclone 1.68.2): sama zmiana daty → błąd przed poprawką, OK po poprawce; nadpisanie pliku → nadal błąd.
- Nieudana kopia pokazuje w adnotacji rodzaj błędu (bez ścieżek plików), bo artefaktów z logami nie zawsze da się pobrać.
- backup-selftest: nowy krok — ten sam plik z inną datą nie jest błędem.
- Kod aplikacji bez zmian poza numerem wersji.

## 13.79
- Po teście właściciela na iPhonie (26.10.2026, 13.78):
  - „Zapisz protokół” bez internetu zamyka okno — z ostrzeżeniem, że protokół nie jest jeszcze zapisany, a podpis klienta jest zachowany w aplikacji. Nie trzeba już osobno naciskać „Zamknij”.
  - Po powrocie zasięgu na liście montaży pojawia się „Niezapisany protokół (podpis klienta): <klient> — Zapisz teraz” (jak dla tabliczek w 13.72). Jedno dotknięcie otwiera protokół, przywraca podpis i od razu zapisuje.
  - Podpis jest przywracany tylko do tego samego protokołu — jeśli w międzyczasie ktoś zapisał protokół tego montażu, aplikacja nie zapisze podpisu złożonego przy innym stanie i poprosi o nowy podpis.
  - Podgląd „Ułożenie podpisu na protokole PDF” po przywróceniu podpisu potrafił zostać na „Przygotowuję podgląd podpisu…”. Teraz od razu widać podpis, a odczyt obrazu podpisu ma limit czasu.
- Testy: E2E mobile-protocol-signature-offline-v1377 (zamknięcie po zapisie offline, pasek „Zapisz teraz”, zapis), mobile-protocol-record-unknown-v1378 (istniejący protokół → bez zapisu podpisu).

## 13.78
- Test iPhone 26.10.2026 (13.77, tryb samolotowy): w montażu otwartym bez internetu zamiast „Protokół” był przycisk „Sprawdź”, który nic nie robił — nie dało się wypełnić protokołu ani złożyć podpisu, więc ochrona podpisu z 13.77 była niedostępna dokładnie tam, gdzie jest potrzebna.
- Teraz bez internetu przycisk „Protokół” działa: okno informuje, że nie udało się sprawdzić, czy montaż ma już protokół, i że aplikacja sprawdzi to przed zapisem. Podpis, zachowanie podpisu i zapis po powrocie zasięgu działają jak w 13.77.
- Przed zapisem (z internetem) okno sprawdza, czy montaż nie ma już protokołu. Jeśli ma — nie udaje zapisu: pokazuje komunikat, a podpis zostaje w oknie (wcześniej przy istniejącym protokole nowy podpis przepadłby po cichu).
- Po powrocie internetu stan protokołu w karcie montażu sprawdza się sam (gdy okno protokołu jest zamknięte).
- Testy: E2E mobile-protocol-record-unknown-v1378 (Chromium + WebKit).

## 13.77
- Ochrona podpisu klienta (plan po audycie, poziom 1 — bez zmiany zasady „protokół zapisuje się z internetem”):
  - Bez internetu okno protokołu od razu informuje: „Brak internetu — protokół zapisze się dopiero po powrocie zasięgu. Podpis klienta zostanie zachowany w aplikacji. Nie zamykaj aplikacji.”
  - „Zapisz protokół” bez internetu nie czeka minuty na błąd — podpis zostaje, a protokół zapisuje się sam, gdy wróci zasięg (okno protokołu otwarte). Gdy zasięg zniknie w trakcie zapisu — to samo.
  - Zamknięcie okna z niezapisanym podpisem pyta o potwierdzenie. Podpis zostaje w pamięci aplikacji i wraca po ponownym otwarciu protokołu w tym montażu („Przywrócono niezapisany podpis klienta z …”) — tylko jeśli dane montażu, płatność i uwagi się nie zmieniły; inaczej potrzebny nowy podpis.
  - Podpis nie jest zapisywany w pamięci telefonu (dane osobowe) — po całkowitym zamknięciu aplikacji przepada. Zapis protokołu bez internetu (poziom 2) wymaga osobnej decyzji.
- Testy: E2E mobile-protocol-signature-offline-v1377 (Chromium + WebKit), smoke-protocol-signature-v1377.

## 13.76
- Pewne aktualizacje i praca bez internetu (plan po audycie). Po aktualizacji telefon od razu, jeszcze z internetem, pobiera całą nową wersję — wszystkie ekrany (Tabliczki, protokół, Diagnostyka…), a nie dopiero przy pierwszym otwarciu. Dzięki temu bez zasięgu otwiera się także ekran, którego pracownik po aktualizacji jeszcze nie otwierał.
- Bez internetu pliki aplikacji są odnajdywane w telefonie niezależnie od technicznego nagłówka odpowiedzi serwera (Vary). Wcześniej start bez sieci czasem kończył się „Nie udało się pobrać modułu aplikacji”, mimo że pliki były zapisane (test ×6: 2 niepowodzenia → po poprawce ×10: 0).
- Bezpieczna podmiana: nowa wersja przejmuje telefon dopiero, gdy pobierze się w całości. Przy przerwanym pobieraniu (słaby zasięg) zostaje poprzednia, kompletna wersja — aktualizacja ponowi się później. Telefon trzyma też jedną poprzednią wersję, zamiast kasować ją od razu.
- Lokalne bazy telefonu (zmiany zapisane bez internetu, kopia listy montaży) otwierane bez numeru wersji — jak kolejka zdjęć od 13.62. Powrót do starszej wersji aplikacji nie zablokuje pracy offline.
- Test iPhone 26.10.2026 (13.75, tryb samolotowy): otwarcie Diagnostyki dawało całkowicie biały ekran (ekran nie był zapisany w telefonie). Poza pełnym pobraniem wersji: gdy pliku ekranu nie da się wczytać, pojawia się komunikat „Ten ekran nie jest jeszcze zapisany w telefonie” zamiast białego ekranu, a reszta aplikacji działa dalej (telefon i komputer).
- Bez zmian w bazie na serwerze, zdjęciach i działaniu przycisków. Obszar chroniony (service worker) — wymagany test na iPhonie.
- Testy w CI (decyzja właściciela 26.10.2026): jedno automatyczne ponowienie testu, który nie przeszedł — pojedyncza wpadka serwera testowego nie wymaga powtarzania całego zestawu; test zaliczony dopiero za drugim razem jest oznaczany jako niestabilny, dwa niepowodzenia nadal blokują wdrożenie.
- Testy: E2E mobile-precache-offline-v1376 (prawdziwy brak sieci: start aplikacji, Diagnostyka i pierwsze otwarcie „Tabliczek”), mobile-lazy-screen-fallback-v1376 (zablokowany plik Diagnostyki → komunikat, aplikacja działa; Chromium + WebKit), mobile-indexeddb-newer-version-v1376 (baza z nowszej wersji → komentarz offline działa, wersja nieobniżona; także WebKit), smoke-sw-precache-v1376 (pobranie całości, przerwane pobranie, brak obrazka, sprzątanie cache).

## 13.75
- Kopia zapasowa w Cloudflare R2 włączona na stałe: codziennie ok. 01:20 baza danych (zaszyfrowana, z kontrolą sumy), zdjęcia, protokoły i podpisy (przyrostowo, bez usuwania i nadpisywania w kopii) oraz próba odtworzenia w izolowanym kontenerze — nigdy na produkcji. Nieudana kopia otwiera zgłoszenie w GitHubie z powiadomieniem dla właściciela. Próbna kopia z produkcji 26.10.2026: wszystkie etapy OK.
- Testy na silniku Safari (WebKit, profil iPhone'a) przy każdej zmianie: 14 scenariuszy (kolejka zdjęć, tabliczki bez internetu, szkice urządzeń, „Zapisz teraz”). Dwa scenariusze świadomie tylko w Chromium — ograniczenia środowiska testowego opisane w konfiguracji.
- Procedura bezpiecznego powrotu do starszej wersji (docs/PROCEDURA-WYCOFANIA.md, skrypt przygotowania wydania przywracającego) i mapa zgodności danych w telefonie.
- Bez zmian w działaniu aplikacji.

## 13.74
- Błąd zgłoszony 26.10.2026 (Kacper): po dodaniu komentarza pojawiał się komunikat „new row violates row-level security policy for table "notifications"”. Komentarz był zapisany, ale komunikat sugerował błąd — pracownik dodawał ten sam komentarz drugi raz.
- Przyczyna: zapis powiadomienia w aplikacji dla administratora prosił bazę o zwrot zapisanego wiersza, a pracownik może czytać tylko własne powiadomienia. Baza odrzucała cały zapis. Od 03.09.2026 nie zapisało się żadne powiadomienie „Nowy komentarz” ani „Nowe” (powiadomienia push działały osobno).
- Poprawka: powiadomienie zapisywane bez odczytu zwrotnego (bez zmian w bazie i jej zabezpieczeniach). Błąd powiadomienia po zapisanym komentarzu nie jest już pokazywany jako błąd komentarza (telefon i komputer).
- Testy: smoke-notifications-rls-v1374; przyczyna odtworzona na lokalnym PostgreSQL z tą samą regułą.

## 13.73
- Decyzja właściciela (26.10.2026): płatne AI odczytu tabliczek tylko wtedy, gdy czytnik telefonu sobie nie poradził.
- Gdy numer seryjny jest odczytany z kodu kreskowego (Code 128, nie EAN) i nadruk mu nie przeczy — AI nie jest wołane. Pole jest wypełnione, a gdy nadruk nie dał tego samego wyniku, nadal obowiązuje „Sprawdziłem numer SN znak po znaku”.
- AI jak dotąd, gdy czytnik nie odczytał numeru albo kod i nadruk się różnią.
- Nowy przycisk „Sprawdź przez AI” w oknie tabliczki — AI na wyraźne żądanie, gdy są wątpliwości.
- Ponowny odczyt tego samego zdjęcia nie płaci za AI drugi raz (wynik pamiętany do zamknięcia aplikacji).
- Diagnostyka: „AI tabliczek — ten telefon” — ile razy dziś i w ostatnich 7 dniach AI użyto, ile razy czytnik wystarczył.
- Testy: E2E mobile-nameplate-ai-saving-v1373 (kod kreskowy → 0 wywołań AI; „Sprawdź przez AI” → 1 wywołanie), smoke-nameplate-ai-saving-v1373.

## 13.72
- Decyzja właściciela (26.10.2026): po powrocie internetu na liście montaży pojawia się pasek „Niezapisane tabliczki: <klient> — Zapisz teraz”. Jedno dotknięcie zapisuje urządzenia i tabliczki wpisane bez internetu — bez szukania montażu i wchodzenia w „Tabliczki”.
- „Zapisz teraz” uruchamia dokładnie ten sam zapis co przycisk „Zapisz urządzenia i tabliczki”: gdy coś wymaga uwagi (potwierdzenie numeru SN, nietypowa para modeli, zmiana w montażu przez kogoś innego), formularz zostaje otwarty z informacją, co poprawić. Bez dotknięcia nic nie zapisuje się samo.
- Bez internetu pasek się nie pokazuje. Znika po udanym zapisie albo po „Odrzuć niezapisane dane”.
- Testy: E2E mobile-device-draft-save-now-v1372 (bez internetu → Zamknij okno → internet → „Zapisz teraz” → dane w systemie), smoke-device-drafts-v1371 rozszerzony.

## 13.71
- Test iPhone 26.10.2026: numery urządzeń wpisane bez internetu znikały po wejściu w „Tabliczki” i wyjściu bez zapisu. Teraz otwarcie formularza nie kasuje niezapisanych danych — znikają dopiero po udanym zapisie albo po świadomym „Odrzuć niezapisane dane”.
- Wyjście z formularza urządzeń z niezapisanymi zmianami pyta „Zamknąć bez zapisu?” z przyciskiem „Zamknij — zachowaj dane”; dane wracają przy następnym otwarciu urządzeń w tym montażu.
- Zgoda właściciela („Ok, działamy”, 26.10.2026): sam tekst urządzeń (modele i numery seryjne) jest zapisywany w pamięci telefonu, więc przetrwa zamknięcie aplikacji. Bez danych klienta i bez zdjęć — zdjęcia tabliczek po zamknięciu aplikacji trzeba dodać ponownie (decyzja z 13.66 bez zmian). Szkic jest przypisany do konta i wygasa po 14 dniach.
- Komunikat przy powtórzonym numerze seryjnym nie każe już uruchamiać SQL — mówi, że ten numer jest już zapisany (np. to samo urządzenie dodane dwa razy) i co zrobić. Przed zapisem aplikacja sama wykrywa dwa urządzenia z identycznymi numerami w jednym montażu.
- Testy: E2E mobile-device-draft-persistence-v1371 (dokładny scenariusz z testu: bez internetu → zamknij → internet → wejdź → wyjdź bez zapisu → wejdź → dane są; przeładowanie aplikacji; „Odrzuć”), smoke-device-drafts-v1371.

## 13.70
- Odczyt numeru SN tabliczki działa bez internetu. W 13.69 w trybie samolotowym odczytywał się tylko model (z EAN), a pole SN zostawało puste, bo czytnik kodu Code 128 i czytnik tekstu (OCR) pobierały swoje pliki z internetu w chwili odczytu.
- Po zalogowaniu z internetem aplikacja raz, w tle, zapisuje oba czytniki w telefonie (osobny, trwały cache — nie znika przy aktualizacji wersji). Później działają także w trybie samolotowym.
- Diagnostyka: nowa sekcja „Odczyt tabliczek bez internetu” — stan obu czytników i przycisk „Pobierz czytniki teraz”.
- Gdy czytniki nie są jeszcze zapisane, okno tabliczki bez internetu mówi, że trzeba raz otworzyć aplikację z internetem.

## 13.69
- Odczyt tabliczki bez internetu: zamiast pustych pól aplikacja wpisuje to, co odczytał czytnik telefonu (model ze słownika i numer SN), z ostrzeżeniem „Brak internetu — AI nie sprawdziła tabliczki. Porównaj z tabliczką znak po znaku”. Zaznaczenie „Sprawdziłem numer SN znak po znaku” pozostaje obowiązkowe.
- Gdy kod kreskowy i nadruk SN się różnią, w polu jest numer z kodu kreskowego, a oba odczyty są pokazane do porównania. Numer EAN nigdy nie trafia do pola SN.
- Bez internetu odczyt nie czeka już 60 s na AI — kończy się od razu po lokalnym czytniku. Gdy AI zwróci błąd przy włączonym internecie, rozbieżny numer też jest wpisywany z kodu kreskowego do sprawdzenia.

## 13.68
- Bez internetu przy zapisie urządzeń i tabliczek (oraz pełnej edycji montażu) zamiast samego komunikatu pojawia się okno „Brak internetu” z wyborem: „Zamknij okno” (powrót do aplikacji) albo „Zostań w formularzu”. Wcześniej po komunikacie trzeba było szukać zamykania formularza i potwierdzać „Zamknąć bez zapisu?”.
- „Zamknij okno” zachowuje wpisane urządzenia i zdjęcia tabliczek w pamięci otwartej aplikacji: po ponownym otwarciu „Urządzenia”/„Tabliczki” w tym montażu (z internetem) dane wracają z informacją „Przywrócono niezapisane dane” — wystarczy „Zapisz”. Nic nie trafia do pamięci telefonu; po całkowitym zamknięciu aplikacji szkic przepada. Udany zapis usuwa szkic.
- Test: mobile-offline-nameplates-all-roles — administrator „Zostań w formularzu” i zapis po powrocie internetu; pracownik „Zamknij okno”, ponowne otwarcie z przywróconymi danymi i zapis.

## 13.67
- Pierwsza strona (lista montaży): paski „Połączenie” i „Synchronizacja” znikają, gdy wszystko jest wysłane i jest internet. Pojawia się jeden krótki pasek tylko przy problemie (brak internetu, niewysłane zdjęcia lub zmiany, błędy, wysyłanie) — stuknięcie otwiera Centrum synchronizacji.
- Diagnostyka (stuknięcie numeru wersji): pełny stan połączenia i synchronizacji zawsze widoczny, wraz z Centrum synchronizacji i „Synchronizuj teraz”.

## 13.66
- Decyzja właściciela (25.10.2026): zdjęcia i tabliczki znamionowe tylko z internetem — u wszystkich (pracownik i administrator). Bez internetu aplikacja niczego nie zapisuje w pamięci telefonu i pokazuje komunikat: zrób zdjęcia aparatem telefonu i dodaj je z galerii, gdy będziesz mieć internet. Formularz urządzeń z wpisanymi danymi pozostaje otwarty.
- Z internetem zdjęcia wysyłają się od razu z pamięci formularza (bez lokalnej kolejki Safari, która gubiła pliki). Przy chwilowym zaniku zasięgu do 3 prób w ciągu kilku sekund; nieudane zdjęcie ma status „Nie wysłano” z przyciskiem „Wyślij”.
- Wycofany zapis urządzeń i tabliczek offline (13.63). Nowy montaż także wymaga internetu dla każdej roli.
- Bez zmian: status i komentarze zapisane bez internetu nadal wysyłają się same; stare zdjęcia z kolejki telefonu można wysłać lub usunąć w Centrum synchronizacji („Synchronizuj teraz”, „Usuń”, „Napraw kolejkę zdjęć”).
- Testy: harness 25/25 (S01, S05, S08, S09, S25 — RED na 13.65), E2E: mobile-resilience, mobile-offline-nameplates-all-roles, mobile-photo-queue-repair przepisane na nowe zachowanie.

## 13.65
- iPhone: zdjęcia zapisywane w telefonie jako surowe bajty zamiast pliku Safari (Blob/File w IndexedDB). Safari potrafił zgubić zawartość takiego pliku — wysyłał 0 B albo odczyt nigdy się nie kończył i kolejka stała jako „Wysyłane” bez żadnej próby wysyłki (przypadek administratora 25.10, 13.64). Starsze zdjęcia w kolejce są obsługiwane jak dotąd.
- Odczyt i kompresja zdjęcia mają limit czasu: nieczytelny plik dostaje „Zrób zdjęcie ponownie” po kilkunastu sekundach zamiast blokować kolejkę; kolejne zdjęcia wysyłają się normalnie.
- Centrum synchronizacji z przyciskiem „Synchronizuj teraz” widoczne także dla administratora; „Synchronizuj teraz” również w Diagnostyce.
- Testy: S23 (zapis bajtów) i S24 (zawieszony odczyt) — RED na 13.64, GREEN na 13.65 (24/24).

## 13.64
- iPhone: zdjęcia zapisane w telefonie (np. zrobione bez internetu) nie są już wysyłane jako puste pliki. Safari wysyłał plik odczytany z lokalnej bazy jako żądanie 0 B (HTTP 400 „No content provided”) — każde ponowienie kończyło się tak samo, a tabliczki i protokół pozostawały zablokowane. Przed wysyłką aplikacja odczytuje bajty zdjęcia do pamięci i wysyła je bezpośrednio.
- Pusty lub nieczytelny plik w telefonie dostaje jasny błąd „Zrób zdjęcie ponownie” zamiast nieskończonego ponawiania; do serwera nie trafia puste żądanie.
- Centrum synchronizacji: przycisk „Synchronizuj teraz” (zamiast „Wyślij wszystkie”) obejmuje także zdjęcia zawieszone jako „Wysyłane” — jeśli nic ich w tej chwili nie wysyła, wracają do kolejki od razu; wysyła też zmiany zapisane offline. Wstrzymanych starych zdjęć nie rusza.
- Testy: S20 (wysyłka bajtów po zapisie offline), S21 (pusty plik), S22 (Synchronizuj teraz przy zawieszonym „Wysyłane”) w mobile-photo-queue-compat-v1362 — RED na 13.63, GREEN na 13.64.

## 13.63
- Urządzenia i tabliczki znamionowe zapisuje bez internetu każdy, także administrator (przycisk „Urządzenia” / „Tabliczki”). Wcześniej konto administratora offline dostawało „Pełna edycja montażu wymaga połączenia z internetem”.
- Zmiany zapisane offline na koncie administratora wysyłają się automatycznie po powrocie internetu, bez wylogowania (synchronizacja zmian offline pomijała dotąd administratora). Ta sama kontrola konfliktów co u pracownika — niczego nie nadpisuje.
- Przy chwilowym błędzie sieci podczas zapisu tabliczek także administrator dostaje zapis w telefonie zamiast błędu.
- Pełna edycja danych montażu (klient, adres, termin) nadal wymaga internetu.
- Test: tests/e2e/mobile-offline-nameplates-all-roles-v1363.spec.js (administrator i pracownik).

## 13.62
- P0 iPhone: kolejka zdjęć otwiera bazę IndexedDB w wersji 3, 4 i przyszłych (najpierw bez numeru wersji, potem niedestrukcyjne podniesienie v1–v3 do v4). Telefony, które 22.10 uruchomiły 13.42–13.48, nie dostają już VersionError i znów zapisują oraz wysyłają zdjęcia i tabliczki; wersja bazy nigdy nie jest obniżana.
- Każde otwarcie kolejki ma limit czasu: zablokowana aktualizacja (inne okno WAWIS) zwraca czytelny błąd zamiast zawieszenia; błąd odczytu nie jest już pokazywany jako „Wszystko wysłane”.
- „Zapisano na telefonie” wyłącznie po zakończonej transakcji IndexedDB. Przy braku zapisu i działającym internecie zdjęcie wysyła się od razu z pamięci formularza; offline okno zostaje otwarte z właściwą przyczyną (brak miejsca / kolejka niedostępna) zamiast domyślnego „zwolnij miejsce”.
- Pełna edycja montażu nie zamyka już formularza, gdy zdjęcia tabliczek nie zostały ani zapisane w telefonie, ani potwierdzone na serwerze.
- Stare zdjęcia pozostawione w kolejce przez 13.42–13.48 (baza v4) NIE wysyłają się automatycznie po aktualizacji: są oznaczone w samym rekordzie jako wstrzymane i czekają na decyzję użytkownika w Synchronizacji („Wyślij stare zdjęcia” / „Usuń stare zdjęcia”, oba z potwierdzeniem). „Wyślij wszystkie” ich nie obejmuje. Nowe zdjęcia wysyłają się normalnie.
- Bezpieczny powrót: 13.62 nie podnosi baz v3 do v4, a nowe instalacje zakłada w v3 — ewentualny powrót do 13.61 nie zepsuje kolejnych telefonów.
- Nowa akcja „Napraw kolejkę zdjęć” (Synchronizacja pracownika i Diagnostyka): po dwóch wyraźnych potwierdzeniach usuwa wyłącznie lokalną bazę wawis-mobile-photo-queue i zakłada ją od nowa; sukces tylko po potwierdzonym usunięciu i ponownym odczycie pustej kolejki. Bez zmian montaży, urządzeń, protokołów, podpisów, sesji, innych kolejek i danych Supabase.
- Diagnostyka: kody PHOTO_QUEUE_* (VersionError, blokada, brak miejsca, błąd odczytu/zapisu, wynik naprawy) zamiast DIAGNOSTIC_UNCLASSIFIED.
- Po „Usuń stare zdjęcia” aplikacja odświeża się, żeby usunięte zdjęcia zniknęły także z widoku montażu (bez możliwości przypadkowego ponownego wysłania).
- Dokumentacja: CLAUDE.md — stałe instrukcje właściciela (upoważnienie, ochrona produkcji, relacja do AGENTS.md); AGENTS.md, CLOSURE-GATE.md i WAWIS-RULES.md bez zmian.
- Przebieg E2E na zbudowanej aplikacji ma fail-closed weryfikację raportu Playwright (scripts/verify-built-photo-queue-e2e.cjs: dokładnie 4 wykonane i zaliczone testy).
- Testy: tests/e2e/mobile-photo-queue-compat-v1362.spec.js (19 scenariuszy na rzeczywistych modułach i IndexedDB, w tym przypadki Pawła i Kacpra), tests/e2e/mobile-photo-queue-repair-v1362.spec.js i tests/e2e/mobile-photo-queue-legacy-hold-v1362.spec.js (pełna aplikacja). Dodatkowy przebieg testowy CI na zbudowanej aplikacji (vite build + preview, mock Supabase): .github/workflows/photo-queue-built-e2e.yml. Bez zmian backendu, Supabase, transportu uploadu, OCR, PDF i protokołów.

## 13.61
- Zaktualizowano ikonę PWA na ekranie początkowym iPhone'a na zaakceptowany wzór WAWIS z niebieskim pierścieniem. Oddzielono ikonę instalacyjną od loga firmowego.
- Odświeżono manifest i odwołania do ikon w HTML bez zmian synchronizacji, protokołów, PDF i backendu.

## 13.60
- Faktura VAT może zostać automatycznie powiązana z montażem po jego OID niezależnie od zmian danych nabywcy.
- Jeżeli Fakturownia pominie OID formularza, przygotowanie zapamiętuje wcześniejsze faktury z konta; na powrocie WAWIS wymaga jedynej nowej wystawionej faktury z tym samym opisem pozycji, wiarygodnym czasem i brakiem równoległej sesji wystawiania. Nie zgaduje w sytuacjach niejednoznacznych.
- Ręczne powiązanie po pełnym numerze faktury działa z innym nazwiskiem, adresem lub klientem Fakturowni, ale dokument musi istnieć, być wystawioną fakturą VAT i nie posiadać OID innego montażu. Zachowana blokada duplikatów i brak tworzenia nowych faktur podczas weryfikacji.
- Testy regresyjne mockują rzeczywistą funkcję Edge oraz oba scenariusze, z i bez zapisanego OID, w tym zmianę nabywcy.

## 13.59
- Naprawiono nieskuteczny wygląd przypomnienia w wersji 13.58 na rzeczywistym iPhonie: tekst zmieniał się, ale układ nadal był duży i pionowy.
- Dialog korzysta z osobnego wariantu bez .formModal/.modal/.row/.btn; wysokość, szerokość, marginesy i układ przycisków określa bezpośrednio komponent, nie zewnętrzny CSS.
- Dwa przyciski (44 px) pozostają obok siebie na iPhonie również na ekranie 320 px. Brak zmian w walidacji ukończenia i protokołu; pozostałe potwierdzenia bez zmian.
- Test Playwright: pomiar geometrii i CSS display:grid w dwóch rozmiarach ekranu + celowo konfliktowe klasy CSS oraz zachowanie „Jeszcze nie”.

## 13.58
- Kompaktowe okno przypomnienia o zakończeniu montażu po zapisaniu podpisanego protokołu na iPhonie; tytuł i dwa przyciski w jednym estetycznym panelu.
- „Jeszcze nie” i „Zakończ montaż” w jednym rzędzie, oba 44 px wysokości i na małych ekranach; skrócony tekst.
- Zmiana wyłącznie stylu i etykiety mobilnego dialogu: bez ingerencji w reguły ukończenia, backend, OCR, pliki PDF i inne modale.
- Playwright: geometria przycisków i zachowanie „Jeszcze nie” oraz istniejące przypadki kończenia dla Admin/Worker.

## 13.57
- Poprawiono regresję przypomnienia po zapisaniu podpisanego protokołu w mobilnym WAWIS 13.56: okno „Czy chcesz teraz zakończyć montaż?” było błędnie ukryte przed kontem Administrator.
- Okno działa teraz na iPhonie zarówno dla Administratora, jak i Pracownika przy montażu „W trakcie”, po potwierdzonym zapisie protokołu PDF i wyjściu z okna protokołu.
- „Jeszcze nie” zachowuje status, „Zakończ montaż” uruchamia niezmienioną walidowaną ścieżkę updateStatus. Brak automatycznego zakończenia, bez ponownego przypomnienia po samym otwarciu poprzedniego protokołu.
- Nowe testy Playwright: mobilny Administrator — oba przyciski oraz brak ponownego powiadomienia. Testy Pracownika z 13.56 pozostają.

## 13.56
- Po zapisaniu podpisanego protokołu PDF pracownik na iPhonie wraca do montażu i otrzymuje jednorazowe pytanie „Wszystkie wymagane kroki zostały wykonane. Czy chcesz teraz zakończyć montaż?”.
- „Jeszcze nie” pozostawia status „W trakcie”; „Zakończ montaż” uruchamia ten sam istniejący mechanizm zakończenia, z weryfikacją tabliczek i protokołu. Podpisanie i zapis protokołu samo nie zmienia statusu.
- Okno nie pojawia się przy samym otwarciu wcześniej zapisanego PDF, anulowanym zapisie, zakończonym montażu ani po zmianie wybranego montażu.
- Nowe testy mobilne Playwright sprawdzają anulowanie i potwierdzenie, zachowanie statusu oraz brak powtarzania okna. Bez zmian backendu, SMS, powiadomień, Fakturowni i generowania PDF.

## 13.55
- Mobilne tabliczki znamionowe: po 8-sekundowym timeout odczytu danych serwera WAWIS ponawia potwierdzenie dokładnie tych samych zdjęć i nie wyświetla natychmiast fałszywego błędu o brakujących tabliczkach.
- Gdy upload zgłosił błędy lub lokalne zdjęcia oczekujące, system wznawia tylko pliki, które nie zostały potwierdzone bieżącą ścieżką uploadu. Zachowuje niezmienne upload_key i storage_path oraz deduplikację dla tego samego zdjęcia.
- W przypadku braku internetu lub długotrwałej awarii zachowuje lokalną kolejkę i otwarty formularz. Nie omija wymaganych JW/JZ, blokady protokołu ani zakończenia zlecenia. Dodano testy timeout, retry, offline, przerwanego żądania i dokładnego dopasowania zdjęcia.
- Zmiana wyłącznie mobilnego zapisu zdjęć i wersji PWA, bez zmian backendu Supabase/Fakturowni, faktur VAT, podpisu i protokołu PDF. Poprawka fakturowania pozostaje w roboczym PR #401.

## 13.53
- Fakturownia: oprócz numeru drukowanego można podać `ID:584755572` w dotychczasowym formularzu awaryjnego powiązania; wywoływany jest odczyt `GET /invoices/{id}.json`.
- Po pobraniu dokumentu obowiązują dotychczasowe ścisłe kontrole: administrator, status montażu Zakończone, faktura VAT o statusie wystawionej, nabywca i NIP, kartoteka klienta z zapisanej próby wystawienia, OID niepowiązany z innym montażem, deduplikacja po ID w zabezpieczonym RPC.
- Nie tworzy nowych faktur ani nie modyfikuje dokumentów w Fakturowni; domyślna ścieżka wyszukiwania po numerze pozostaje dostępna.
- Zsynchronizowano kod Edge Function z działającą produkcyjną wersją 21 przed zmianą, by zachować wcześniejsze poprawki niewprowadzone do GitHuba.
- Dodano testy pozytywne i negatywne: ID, odmowa dla innego NIP/client_id/OID, faktury w szkicu oraz brak pobrania po numerze. Offline 13.49 i podpisy bez zmian.

## 13.52
- iPhone/Safari: pole podpisu od razu rysuje dokładnie w miejscu dotyku po obróceniu telefonu, bez konieczności „Wyczyść podpis”.
- Bufor canvas jest dopasowywany do bieżącej szerokości/wysokości CSS oraz DPR; ResizeObserver, resize/orientationchange i preflight przy pierwszym dotyku eliminują nieaktualne współrzędne.
- Już rozpoczęty podpis jest zachowywany bez zmiany proporcji przy resize; dopiero przycisk „Wyczyść podpis” świadomie resetuje bitmapę.
- Regresja: smoke inicjalizacji/resize i Playwright realnego canvas: zmiana szerokości → pierwsza kreska przy lewej krawędzi bez czyszczenia → kolejny resize zachowuje kreskę. Bez zmian PDF, OCR, Supabase, offline.

## 13.51
- iPhone, tryb poziomy: przyciski Wyczyść podpis i Zatwierdź podpis mają 44 px wysokości, mniejszą szerokość i są wyśrodkowane; nagłówek, opis oraz marginesy są kompaktowe.
- Więcej użytecznej wysokości pola podpisu na urządzeniach z dotykowym ekranem w poziomie do 600 px wysokości. Widok pionowy i pozostałe ekrany nie ulegają zmianie.
- Trwałe zabezpieczenie regresji smoke i Playwright: portret, poziom 844×390 oraz 667×375 px, dostępność obu przycisków, minimum 44 px i brak ucięcia pola podpisu.
- Bez zmian w podpisie, PDF, Supabase, Storage, offline 13.49, OCR, płatnościach i zdjęciach.

## 13.50
- Mobile: podpis klienta obrócony wskutek położenia telefonu jest automatycznie ustawiany poziomo przy generowaniu PDF, gdy wysokość obrazu znacznie przekracza szerokość.
- Przed zapisem PDF dostępne są podgląd orientacji, brak obrotu, obrót o 90° w prawo/w lewo i 180°. Oryginalny PNG w Supabase Storage pozostaje niezmieniony.
- Istniejące protokoły mogą ponownie użyć zachowanego podpisu i zachować starszą wersję PDF w historii, pod warunkiem spełnienia istniejących kontroli zgodności podpisywanych danych.
- Stała regresja `scripts/smoke-protocol-signature-orientation-v1350.mjs` oraz testy protokołów, Playwright i CI przed produkcją. Bez zmian offline 13.49, OCR, płatności, Supabase i struktury PDF.

## 13.38
- Mobilny Cennik: niższe białe karty nazw modeli — minimalna wysokość 48 → 44 px, padding pionowy 9 → 7 px.
- Tekst 13 px, liczniki, nazwy, rozwijanie, odstępy między kartami i tabele cen pozostają bez zmian. Dwuwierszowe nazwy nadal rozwijają się naturalnie, bez ucinania.
- Weryfikacja CSS, testy E2E iPhone 320/375/390/430 px, kontrola dotyku min. 44 px, przepełnienia i działania rozwijania.
- Bez zmian desktopu, Supabase, PUSH, protokołów i danych.

## 13.37
- Mobile / Cennik: dwie nazwy grup skrócono do „Rotenso Hiro Multi Jedn. Zew.” oraz „Rotenso Hiro Imoto Multi Jedn. Wew.”.
- Tylko wyświetlane etykiety są krótsze; nazwy danych źródłowych, 36 cen, stawka VAT, liczba jednostek, odstępy kart, rozmiary licznika, autozwijanie i menu są nietknięte.
- Lokalna adaptacja czcionki tylko dla dwóch grup Multi pozwala zmieścić je w jednym wierszu bez ucinania.
- Regresja na ekranach mobilnych 320/375/390/430 px, brak zawijania i overflow, niezmienione klikanie kart i menu.

## 13.36
- Mobilny Cennik: odstępy między modelami 10 → 7 px, karty niższe dzięki paddingowi 13 → 9 px przy zachowaniu minimum 48 px wysokości nagłówka.
- Nie zmieniono czcionki nazw (13 px), pełnych etykiet, modeli, ich kolejności ani cen. Liczniki pozycji zmniejszone 24 → 22 px.
- Długie nazwy pozostają wielowierszowe, bez obcinania; nie wymuszamy zmieszczenia całej listy na ekranie za cenę czytelności.
- Testy wizualne szerokości 320/375/390/430 px, wszystkich 10 grup, ich stref kliknięć i rozwijania.
- Desktop, menu czterech przycisków, backend, podpis, PDF oraz paliwo bez zmian.

## 13.35
- Mobile / Cennik: usunięto górny panel z nagłówkiem, opisem „Ceny po rabacie…” i wyszukiwarką.
- Lista modeli jest pierwszym elementem pod menu. Nie zmieniono wysokości kart ani odstępów między modelami.
- Zachowano wszystkie 10 grup, 36 pozycji, ceny netto i 8% VAT, automatyczne zwijanie oraz pełne napisy czterech przycisków.
- Testy: admin i pracownik widzą modele bez górnego panelu; sekwencja UKURA → IMOTO i istniejące regresje modułów.

## 13.34
- Mobile / Cennik: wszystkie 10 grup Rotenso domyślnie zwinięte.
- Kliknięcie jednego modelu otwiera go i automatycznie zwija poprzedni. Ponowne kliknięcie aktywnego modelu zamyka go.
- Wyszukiwanie nie otwiera już automatycznie grup. Bez zmian w cenach, VAT, rolach, menu mobilnym i desktopie.
- Testy: rzeczywista sekwencja kliknięć w Playwright (UKURA → IMOTO → ponowne IMOTO; filtry) oraz istniejący test 36 cen i VAT.

## 13.33
- Mobile: cennik Rotenso na podstawie pliku „2025 CENNIK KLIMA MONTAZ 2026.docx” — 36 pozycji z 10 grup, ceny netto po rabacie i obliczone brutto VAT 8%.
- Administrator: Montaże / Kontrahenci / Paliwo / Cennik w jednym rzędzie bez wielokropków i ucięć, pracownik: Montaże / Paliwo / Cennik. Wysokość przycisków minimum 44 px.
- Tabele czterokolumnowe z rozwijanymi grupami; dla Hiro liczba jednostek zamiast kubatury, pozostałe dane w m³, nie m².
- Tylko mobile: brak zmian desktopu, montaży, protokołów czy Supabase. Regresje szerokości 320–430 px, ról, kliknięć i obliczeń VAT.
- Smoke: `scripts/smoke-mobile-pricelist-v1333.mjs`. E2E: `tests/e2e/release-visual-checks.spec.js`.

## 13.32
- Mobile / podgląd protokołu: skrócona nazwa modelu, np. „Rotenso Imoto I26Xo R15” (bez mocy kW, bez nawiasów), mniejszy kwadrat JZ/JW.
- Drugi wiersz pokazuje „Jednostka Z/W · urządzenie N”; rewizja pozostaje w nazwie modelu, bez duplikatu.
- Numer seryjny S/N w oddzielnym wierszu o responsywnej czcionce, bez zawijania; nie zmieniano PDF ani danych źródłowych.
- Regresja układu: `scripts/smoke-mobile-protocol-layout-v984.cjs`.

## 13.31
- Mobile: szczegóły montażu — data i godzina ostatniego protokołu widoczne wyłącznie administratorowi; pracownik widzi tylko „Protokół zapisany”.
- Bez zmian w zapisie podpisów, statusie montażu i powiadomieniach PUSH. Test regresyjny ról w `scripts/smoke-mobile-ui-copy.cjs`.

## 13.30
- Supabase: PUSH tylko do administratora po podpisaniu i zapisaniu protokołu, bez konieczności kończenia montażu.
- Serwerowy trigger, prywatne zdarzenie z tokenem, ochrona przed duplikatami i retry. Interfejs pracownika bez zmian.

## 13.29
- Mobile: zapisywanie tabliczek po innym udanym zapisie nie blokuje się na przestarzałym stanie formularza; odczytywany jest aktualny stan z serwera, a nienakładające się zmiany są bezpiecznie scalane i weryfikowane atomowo.
- Mobile: kreator pobiera przy otwarciu aktualne modele i tabliczki, również zapisane w prywatnym bucketcie z pustym image_url; licznik wykorzystuje storage_path, a podgląd osobny podpisany URL.
- Utrzymane twarde zabezpieczenie przed nadpisaniem dwóch różnych zmian tego samego urządzenia; testy: scripts/smoke-nameplate-concurrency-v1329.mjs.

## 13.28
- Mobile: niezgodność Code 128 i OCR nadruku SN oraz wynik z jednego źródła najpierw kierują do AI, zamiast od razu żądać ręcznego sprawdzenia.
- Nowy tryb visual_only: AI nie otrzymuje numerów z dekodera ani podpowiedzi kodów kreskowych; serwer odrzuca te podpowiedzi również gdy klient je dośle.
- Automatyczne rozstrzygnięcie wyłącznie gdy wysoka pewność AI, jawny nadruk S/N w transkrypcji, brak niepewnych znaków i identyczny wynik jednego z niezależnych lokalnych czytników.
- Brak rozstrzygnięcia, konflikt lub awaria AI nadal wymagają korekty i potwierdzenia ręcznego. Bez automatycznego wyboru niepewnego numeru.
- Zachowane reguły kompletności JW/JZ i protokołu. Regresje pozytywne i negatywne dla trzeciego odczytu AI.

## 13.27
- Mobile: zawsze uruchamiaj OCR nadruku SN niezależnie od powodzenia odczytu Code 128; porównaj numery znak po znaku.
- Niezgodność numerów: pokaż obie wartości bez automatycznego wyboru; wymagaj ręcznego przepisania i potwierdzenia na podstawie zdjęcia.
- Jedno źródło/AI/słaby OCR: wymagana ręczna kontrola SN, bez fałszywej informacji o dwukrotnym potwierdzeniu.
- Zgodne Code 128 + wiarygodny OCR: automatyczny status potwierdzony; późniejsza ręczna zmiana numeru ponownie wymaga kontroli.
- Regresje jednostkowe i Playwright, wersjonowanie oraz cache mobilny. Bez migracji Supabase.

## 13.26
- Mobile: przy różnych seriach JW i JZ ostrzeżenie podczas weryfikacji tabliczki oraz jawne „Zapisz mimo ostrzeżenia” przy zapisie urządzeń.
- Zakończenie montażu na mobile i desktopie: osobne potwierdzenie niezgodnych serii, przy zachowaniu wymagań JW/JZ, zdjęć i protokołu.
- Ręczna zmiana modelu jednej jednostki nie nadpisuje istniejącego modelu drugiej jednostki.
- Testy regresji iPhone, shared completion validator, smoke. Bez migracji i zmian Supabase.

## 13.25
- Desktop: pierwsze otwarcie montażu po logowaniu nie może na stałe zatrzymać się na „Ładowanie zdjęć” / „Ładowanie komentarzy”.
- Spóźniony snapshot listy z etapu logowania nie może nadpisać zdjęć i komentarzy pobranych w międzyczasie; zachowana jest aktualna informacja o statusie montażu.
- Gdy rozruch sesji pominął pierwsze pobranie, aplikacja automatycznie powtarza je raz po zsynchronizowaniu wybranej karty.
- Żądanie nieodpowiadające na AbortSignal również kończy się po twardym limicie czasu, z istniejącym retry i komunikatem „Ponów”.
- Dodano test regresyjny nierozstrzygniętego zapytania i ścieżki pierwszego ładowania. Bez zmiany danych, przechowywania zdjęć ani mobilnego UI.

## 13.24
- Desktop: „Zdjęcia montażu” przy braku zdjęć pokazuje wyłącznie „Brak zdjęć”, bez długiego opisu tabliczek.
- Desktop: komunikaty o braku klientów w tabelach montaży odsunięte o 24 px od lewej krawędzi.
- Bez zmian logiki zapisu, mobilnej obsługi zleceń i bazy danych.

## 13.23
- Mobile: protokół dostępny w montażu „W trakcie” również dla administratora.
- W widoku administratora układ Edytuj/Urządzenia, Usuń/Protokół, Zamknij/Zakończ.
- Kolejność obowiązkowa: najpierw kompletna i zsynchronizowana dokumentacja tabliczek, potem aktywny „Protokół”, na końcu „Zakończ” po zapisaniu podpisu klienta.
- Mobilna akcja administratora przed zapisem statusu sprawdza zapisany protokół. Kontrola pracownika w bazie pozostaje aktywna.
- Bez zmian desktopu, OCR i bazy danych.

## 13.22
- Mobile: podpisy od tej wersji zapisujemy osobno jako prywatne PNG w Supabase, ze snapshotem podpisanych danych; starsze protokoły pozostają bez odzyskiwania podpisu.
- Zmiana tylko adresu umożliwia wydanie nowego PDF z zachowanym podpisem i datą pierwotnego podpisania; PDF zawiera oznaczenie korekty.
- „Podpisz ponownie” pozwala zastąpić zapisany podpis; anulowanie przywraca poprzedni.
- Zmiana danych klienta innych niż adres, płatności, uwag, urządzeń lub warunków wymaga nowego podpisu.
- Oryginalny PDF jest zachowywany, a poprzednie wersje można pobrać z historii protokołu.
- Nowa migracja `20261012141000_protocol_signature_address_correction_v1322.sql` jest wymagana przed wdrożeniem. Nowy test regresji podpisu, zachowania historii i starych protokołów.

## 13.21
- Mobile, Nowy montaż: administrator widzi „Komentarz administratora”; tekst i dyktowanie zapisują jobs.admin_note w operacji tworzenia montażu.
- Pracownik zachowuje zwykły „Komentarz” zapisywany do tabeli comments / „Komentarze i pytania”; administrator nie tworzy duplikatu w historii komentarzy.
- Pole „Wyczyść” działa na właściwym polu bieżącej roli. Edycja istniejącego montażu i desktop bez zmian; brak nowej migracji SQL.
- Trwałe smoke i E2E iPhone obu ról weryfikują routing, mikrofon, wyświetlanie i zapis; wymagana bramka Closure Gate, build oraz weryfikacja wdrożenia.

## 13.20
- Desktop, Montaże: w tabelach **W trakcie**, **Niezrealizowane** i **Zakończone** adres pod klientem nie zawiera kodu pocztowego, lecz zachowuje miejscowość, ulicę i numer domu.
- Korekta dotyczy wyłącznie renderowania trzech statusów: kod pocztowy pozostaje w danych, dokumentach i fakturach; widok **Nowe**, pozostałe moduły i mobile bez zmian.
- Regresja formattera desktopowego w `scripts/smoke-desktop-jobs-layout-width.cjs` sprawdza wszystkie trzy statusy, brak kodu, nazwy ulic zawierające liczby, puste adresy oraz niezmieniony status **Nowe**.

## 13.19
- Edycja montażu administratora na mobile: pionowe odstępy wierszy 8 → 6 px, a na wysokich ekranach 10 → 8 px, aby przycisk „Zapisz zmiany” miał więcej miejsca od dołu.
- Pole komentarza pozostaje na wysokości 120/128 px; nie zmieniono czcionek, szerokości i wysokości pozostałych pól, daty, mikrofonu, dodawania montażu ani konta pracownika.
- Zaktualizowano Playwright 390×700, 402×740, 390×844 i 430×932 z weryfikacją rzeczywistych odstępów, komentarza, przewijania i dostępności zapisu.

## 13.18
- Mobilna edycja istniejącego montażu administratora: skrócono pole komentarza o około jeden wiersz z 140 do 120 px, a na ekranach wyższych niż 860 px ze 148 do 128 px.
- Zachowano wygodne odstępy 8/10 px, rozmiary pól i czcionek, działanie mikrofonu, daty i zapisu; bez zmian w formularzu nowego montażu i koncie pracownika.
- Playwright: weryfikacja faktycznej wysokości komentarza, przewijania i dostępności zapisu na 390×700, 402×740, 390×844 i 430×932.

## 13.17
- Porównano mobilny formularz dodawania montażu (pola 36 px, odstępy ok. 6 px, komentarz 104 px) z edycją administratora. Usunięto nadpisanie do 3 px / 94 px na krótkich ekranach.
- Edycja administratora: odstępy między rzędami minimum 8 px i komentarz 140 px na każdym iPhonie; powyżej 860 px: 10 px i 148 px. Krótkie ekrany przewijają formularz zamiast go ściskać.
- Dodano test 402×740 i zmieniono test 390×700, zachowano 390×844 i 430×932. Bez zmian w nowym montażu, edycji pracownika, desktopie, danych i OCR.

## 13.16
- Poprawiono realną regresję wyglądu edycji montażu administratora: na wysokości CSS 741–860 px reguła kompaktowa nadpisywała zwiększony komentarz i odstępy z 13.15.
- Na iPhonie 390×844 odstępy 9 px, komentarz 140 px; powyżej 860 px: 10 px i 148 px; poniżej 741 px zachowane przewijanie.
- Playwright: kontrola geometrii, dostępnego zapisu i mikrofonu na 390×844; osobna kontrola 390×700 oraz istniejące 430×932. Bez zmian danych, uprawnień, desktopu i nowego montażu.

## 13.15
- Mobilna edycja istniejącego montażu administratora na wysokim iPhonie: odstępy pól 7 → 10 px, komentarz 124 → 148 px, większy odstęp od etykiety.
- Na krótszych ekranach zachowany sprawdzony, kompaktowy układ z przewijaniem; bez zmian pracownika, nowego montażu i desktopu.
- Test Playwright 430×932: mierzone odstępy, komentarz, brak ucięcia zapisu, klikalność i mikrofon; pozostałe regresje bez zmian.

## 13.14
- Mobile administrator / Edytuj montaż: usunięto dwa zbędne przyciski czyszczenia daty i komentarza. Bez kasowania istniejących danych.
- Pole komentarza wyższe na dużych iPhone'ach (124 px), zwiększone odstępy pól (7 px); niższe ekrany zachowują kompaktowy układ i dostęp do Zapisz zmiany.
- Mikrofon, edytowalna data iOS, zapis i role pozostają bez zmian. Rozszerzono test E2E administratora o brak obu przycisków.

## 13.13
- Mobile admin: pola edycji montażu 36px, font 13px, spójne z tworzeniem montażu, wyrównane odstępy i promienie.
- Mikrofon w górnym wierszu i obok komentarza administratora zastąpione tą samą ikoną wektorową 16px w przycisku 28px bez dużej ramki jak w formularzu dodawania.
- Data iOS i przycisk Wyczyść w jednym rzędzie; na niższych iPhone'ach oszczędniejsze pionowe odstępy i komentarz 94px, by formularz z zapisem mieścił się bez przewijania.
- Zachowano edycję NIP/telefonu, rozwijanie długiej nazwy, datę iOS, zapis, dyktowanie, pole komentarza i role.
- Playwright mierzy geometrię, czcionkę, widoczność, klikalność obu mikrofonów i nieprzesłonięty zapis.

## 13.12
- Mobile: mikrofon nowego montażu/nowego klienta 28 × 28 px, neutralna ikona wektorowa 16 px bez dużego tła i obramowania.
- Oszczędność pionowego miejsca nad komentarzem i przy zapisie, bez skracania obszaru tekstowego.
- Zachowano nagrywanie i dopisywanie komentarza, przycisk Wyczyść, obie role i desktop; testy geometrii iPhone.

## 13.11
- Dodano mikrofon obok „Komentarz” w mobilnym formularzu nowego montażu administratora oraz nowego klienta pracownika.
- Ponownie wykorzystano VoiceNoteButton, podgląd nagrywania i rozpoznawanie głosu z komentarza administratora.
- Dyktowany tekst dopisywany jest do worker_comment bez nadpisania istniejącego komentarza i bez zmiany uprawnień.
- Pole ma pełną szerokość; przycisk Wyczyść pozostaje dostępny; mikrofon wyłączany w trakcie zapisu.
- Nowe testy iPhone: obie role, okno nagrywania, anulowanie, pełna szerokość, symulowana transkrypcja.
- Bez zmian API, OCR, PDF, backendu, desktopu i zapisów zleceń.

## 13.10
- Usunięto z list mobilnych montaży przycisk „···” i powiązany dolny panel szybkich działań — duplikował czynności już dostępne gestami.
- Telefon i Nawigacja nadal pod przesunięciem w lewo; Tabliczki i Protokół pod przesunięciem w prawo.
- Usunięto 32-pikselową rezerwę szerokości na przycisk w górnym wierszu karty; nazwy i daty korzystają z odzyskanego miejsca.
- Zachowano płynne rozwijanie/zamykanie całych szczegółów z 13.09 i animacje sekcji.
- Playwright iPhone dla administratora i pracownika: brak menu i duplikatu, oba gesty, prawa, otwarcie tabliczek i animowane szczegóły.
- Bez zmian baz danych, OCR, PDF, SMS, PUSH i desktopu.

## 13.09
- Naprawiono główny problem widoczny na filmie z iPhone'a: po dotknięciu karty montażu całe szczegóły pod kartą były montowane od razu i znikały natychmiast przy zamykaniu.
- Szczegóły karty teraz otwierają i zamykają się animacją wysokości 0,52 s oraz przesunięciem i zanikiem. Zamykanie pozostawia zawartość na 590 ms tylko na czas przejścia, bez opóźniania stanu danych.
- Obsługiwane są zarówno kliknięcie karty, jak i zamknięcie ze szczegółów; usunięty problem jednokierunkowej animacji z 13.08.
- Playwright iPhone sprawdza faktyczne pośrednie wysokości przy otwieraniu/zamykaniu, zamknięcie po ponownym dotknięciu, brak utraty uprawnień i „Ogranicz ruch”.
- Bez zmian działania panelu szybkich akcji, gestów, Supabase, urządzeń, OCR, protokołu PDF, ról i desktopu.

## 13.08
- Na iPhonie rozwijanie i zwijanie urządzeń, zdjęć, komentarzy, monterów i notatek trwa około 0,44 s zamiast 0,26 s i pokazuje subtelne przesunięcie zawartości, zanikanie oraz obrót strzałki.
- Dłuższy czas utrzymania zawartości podczas zwijania jest zgodny z animacją, aby ukrycie w DOM nie urywało przejścia.
- Otwarcie całej karty ma czytelniejsze wejście około 0,38 s; gesty przesuwania, panel szybkich działań i formularze zachowują dotychczasowe działanie.
- Playwright mobile sprawdza przejścia w czasie, widoczność w trakcie animacji, zwijanie oraz „Ogranicz ruch” (prefers-reduced-motion).
- Bez zmian bazowych, OCR, PDF, SMS, Vercel projektu, ról i desktopu.

## 13.07
- Dodano panel szybkich działań wysuwany od dołu po dotknięciu „···” na mobilnej karcie montażu; zachowano dotychczasowe przesunięcia karty w obie strony.
- Akcje telefonu, nawigacji, tabliczek i protokołu używają istniejących ścieżek oraz dotychczasowej kontroli ról/statusów; dostęp do szczegółów montażu nie jest zastępowany.
- Płynne otwieranie i zamykanie sekcji urządzeń, zdjęć, komentarzy, monterów i notatki; ukryte elementy nie mogą otrzymać fokusu. Ustawienie systemowe ograniczonego ruchu wyłącza animacje.
- Nowe testy Playwright iPhone sprawdzają dialog, gest zamknięcia, uprawnienia, prawdziwy kreator tabliczek, rozwijanie, hit-test i brak poziomego przepełnienia; regresje 13.04–13.06 pozostają obowiązkowe.
- Zmiana mobilna bez modyfikacji Supabase, OCR, zapisów, PDF, push, service workera poza numerem cache i desktopu.

## 13.06
- Naprawiono blokowanie „Wstecz” / „Zamknij” w mobilnym kreatorze urządzeń: dialog odrzucenia zmian był renderowany pod kreatorem przy identycznym z-index.
- Potwierdzenie niezapisanych zmian ma teraz wyższą warstwę, pozostaje klikalne i nie omija ochrony przed utratą danych.
- Playwright na iPhone: gest w prawo → Tabliczki i zwykłe Tabliczki, nawigacja wstecz, Anuluj, Zamknij bez zapisu, rzeczywisty hit-test.
- Brak zmian logiki OCR, zapisu jednostek, uprawnień, Supabase i desktopu.

## 13.05
- Mobilna lista montaży: przesunięcie w prawo odsłania Tabliczki i Protokół; przesunięcie w lewo nadal daje Zadzwoń i Nawiguj.
- Tabliczki: istniejący kreator w trybie tabliczek, po pobraniu szczegółów zlecenia; Protokół: istniejący modal dopiero po sprawdzeniu zapisu protokołu.
- Zachowane blokady ról/statusów (m.in. pracownik nie edytuje zakończonych, administrator nie otwiera protokołu w trakcie), dotknięcie, przewijanie, brak zapisów przy samym geście.
- Nowe Playwright @mobile: gesty w obu kierunkach, obie role, ukończone zlecenie, uruchamianie prawdziwych okien, hit-test i geometria.

## 13.04
- Mobilna lista montaży: przeciągnięcie karty w lewo odsłania „Zadzwoń” i „Nawiguj”, w prawo chowa akcje.
- Bez zmiany statusu, zapisu zlecenia ani uprawnień; brak danych kontaktowych wyłącza daną akcję. Zwykły tap, pionowy scroll, karty z długimi nazwami i desktop pozostają bez zmian.
- Test Playwright iPhone dla administratora/pracownika, klikalności odsłoniętych akcji, przewijania, szerokości ekranu i braku mutacji danych.

## 13.03
- Mobilny administrator / Edytuj montaż: osobny mikrofon w nagłówku komentarza, sesja nagrywania z jawnym zakończeniem i dopisaniem transkrypcji do istniejącego tekstu.
- Komentarz 108 px na standardowym iPhonie (było 104 px); na ekranach niższych niż 781 px zachowana wysokość 104 px i przewijanie. Pełna szerokość pola bez zwężania.
- Rozszerzone testy regresyjne: izolacja do edycji istniejącego montażu administratora, dostępność mikrofonu i modalu, brak kolizji, kontrola wysokości oraz zgodność starszych testów. Pracownik, nowy montaż, desktop, OCR i protokoły bez zmian.

## 13.02
- Mobilna edycja administratora: przycisk rozpoznawania mowy ma tylko ikonę mikrofonu, z zachowaną etykietą dostępności; nagłówek bez nakładania tekstu.
- Nazwa klienta używa pola rozszerzającego wysokość do dwóch wierszy przy długim tekście bez zmian wartości w bazie. Telefon i NIP obok siebie w równych kolumnach z przerwą 8 px.
- Przerwy pionowe powiększono do 3 px; komentarz administratora ma 104 px, żeby cały formularz zmieścił się na ekranie iPhone’a. Na niższych ekranach przewijanie zabezpiecza dostęp do zapisu.
- Playwright kontroluje wysokość nazwy, proporcje pól telefon/NIP, kolizje nagłówka, dostępność mikrofonu i widoczność komentarza. Bez zmian uprawnień, zapisu, OCR, protokołu, pracownika, desktopu i tworzenia nowego montażu.

## 13.01
- Mobile / Administrator / Edytuj montaż: Nagłówek, Wprowadź głosowo i Zamknij w jednym wierszu; Telefon oraz NIP obok siebie; przycisk głosowy 32 px, pozostałe pola 32 px, font 13 px, odstępy 3 px.
- Komentarz administratora 104 px (wcześniej 54 px) — około dwukrotnie większe pole, z możliwością przewinięcia długiej treści i ręcznego powiększania.
- E2E iPhone weryfikuje układ w jednym ekranie i widoczność Zapisz zmiany. Na krótkich ekranach pozwalamy przewinąć formularz, bez obcinania zapisu. Pracownik, nowy montaż, desktop i działanie zapisu/daty bez zmian.

## 13.00
- Mobile / Administrator / Edytuj montaż: wysokość pól 38 → 34 px, przerwy 5 → 4 px, font treści pól 16 → 14 px, nagłówek 19 → 17 px. Przyciski, data, status, adres i komentarz mają spójne, mniejsze proporcje.
- Test Playwright na mobilnym ekranie weryfikuje rzeczywiste rozmiary, czcionki i brak overflow; regresja pracownika, desktopu i działania kalendarza pozostaje wymagana.
- Zmiany wyłącznie w CSS edycji administratora, bez migracji, modyfikacji danych i uprawnień.

## 12.99
- Mobile / Administrator / Edytuj montaż: pola obniżone z 44 px do 38 px, odstępy z 7 px do 5 px, przyciski i sekcje bardziej zwarte.
- Poprawka po zgłoszeniu, że 12.98 nadal wygląda prawie tak samo: wymagana jest kontrola rzeczywistych rozmiarów w przeglądarce, a nie samo wyszukiwanie reguł CSS.
- Playwright na iPhonie mierzy wysokość pól, przerwy między nimi, wysokość przycisków i daty, 16 px tekst oraz brak poziomego przepełnienia. Pracownik, tworzenie montażu, desktop i działanie natywnego kalendarza bez zmian.

## 12.98
- Mobile / Administrator / Edytuj montaż: pola o wysokości 44 px, odstępy 7 px zamiast dużych przerw, mniejsze marginesy i przyciski.
- Tekst pól 16 px zapobiega powiększaniu iOS; natywny kalendarz pozostaje interaktywny.
- Ściśle ograniczono CSS do mobilnej edycji administratora; formularz pracownika, nowy montaż i desktop bez zmian. Dodano kontrolę regresyjną.

## 12.97
- Mobile / Administrator / Edytuj montaż: usunięto z tego formularza osadzoną sekcję „Urządzenia w montażu” i listę „Instalatorzy (opcjonalnie)”; nie usunięto urządzeń ani zapisanych przypisań.
- Osobny kreator Tabliczki pozostaje dostępny z karty montażu. Data montażu jest wyśrodkowana także na iPhonie administratora z pełnowymiarowym, klikalnym natywnym polem iOS.
- Formularz mobilny pracownika i desktop bez zmian. Testy smoke, Playwright oraz release gate kontrolują izolację ról i przepływy połączonych modułów; brak migracji Supabase.

## 12.96
- iPhone / Pracownik / Edytuj montaż: właściwa wartość daty (np. 10 paź 2026) jest wyśrodkowana w pionie i w poziomie wewnątrz pola, zamiast u góry.
- Tylko dla mobilnej edycji pracownika: przezroczysty natywny input daty zapewnia pełny obszar dotyku i natywny kalendarz iOS, a warstwa aria-hidden wyświetla dokładnie tę samą wartość.
- Zmiana daty, jej wyczyszczenie i zapis zachowują istniejące działanie; administrator, formularz nowego montażu i moduł protokołu bez zmian.
- Test E2E mierzy środek wyświetlanej daty, obszar pola natywnego, zmianę i czyszczenie oraz izolację administratora. Brak migracji bazy i zmian uprawnień.

## 12.95
- Mobile pracownik: Edytuj i Zamknij w lewej kolumnie; Tabliczki, Protokół i Zakończ w prawej.
- Mobile pracownik: zwarta edycja danych klienta, wyrównane Data montażu / Wyczyść, przewijanie bez wyjścia poza ekran.
- Administrator: dotychczasowy układ przycisków i formularz edycji bez zmian, dzięki selektorom tylko dla pracownika.
- Protokół (obie role): placeholder Gotówka lub przelew; wartości opcji, zapis, płatności, PDF pozostają bez zmian.
- Test regresyjny musi sprawdzać geometrię oraz izolację ról. Brak migracji Supabase i zmian RLS.

## 12.94
- Mobile/start: sprawdzony profil użytkownika i lista montaży pobierają się równolegle; wolne zapytanie montaży nie zatrzymuje renderowania aplikacji po poprawnym uwierzytelnieniu.
- Dane poboczne nadal uruchamiają się po liście montaży; zachowane cache-first, ochrona ról, sesji i kolejki offline.
- Jeśli profil nie jest dostępny, po 7 sekundach pojawia się komunikat o wolnym serwerze i przycisk ponowienia bez wylogowania.
- Dodano test integracyjny opóźnionych montaży, opóźnionego profilu i błędu 504; standardowe kontrole CI / Playwright / Closure Gate są wymagane przed wdrożeniem.

## 12.93
- Mobilne szczegóły montażu: etykieta ADRES po lewej, treść adresu po prawej, jak w danych kontaktowych.
- Długi adres zawija się w prawej kolumnie bez obcinania i zachowuje klikalny link Google Maps.
- Zachowano niezmienione e-mail, telefon, datę i pozostałe moduły; test smoke i mobilny Playwright kontrolują układ i interakcje.

## 12.92
- Odporność CI: realny PostgreSQL 16 dla testów Codexa pobierany z publicznego ECR, zapasowo z Google mirror, bez pomijania testów przy awarii.
- Krótkie nazwy klientów bez zmian. Długie nazwy z jedną nazwą handlową w cudzysłowie lub jednoznacznym nawiasie prezentowane jako sama nazwa marki, np. ELEKTROMAT.
- Pozostałe długie nazwy: bez zgadywania marki; bezpieczne skracanie form prawnych i limit dwóch linii na mobilnej karcie, bez nachodzenia na datę.
- Nazwa źródłowa, wyszukiwanie, szczegóły, faktury i protokoły pozostają bez zmian. Test smoke z kontrprzykładami i Playwright: szerokość, klikalność i dane.

## 12.91
- Mobilne szczegóły montażu: pole ADRES jest umieszczone na osobnej linii i zawija pełną miejscowość oraz ulicę/numer, bez wielokropka i zmniejszania czcionki.
- Wiersz adresu automatycznie zwiększa wysokość; pozostaje klikalnym odnośnikiem do Google Maps.
- E-mail, telefon, data, kod pocztowy w danych źródłowych i inne moduły pozostają bez zmian.
- Test smoke i mobilny Playwright zabezpieczają długie adresy, geometrię oraz działanie sąsiednich pól.

## 12.90
- Skrócono tekst adresu na mobilnej liście montaży i w rozwiniętych szczegółach do „miejscowość, ulica i numer” bez kodu pocztowego.
- Link Google Maps nadal korzysta z pełnego adresu, a dane klienta, protokoły i faktury nie są zmieniane.
- Test Playwright sprawdza listę, szczegóły, pełny URL map, dopasowanie tekstu i widoczność sąsiednich danych.

## 12.89
- Rozszerzono automatyczny dobór testów na zmiany wyglądu dowolnego modułu: CSS, menu, tabele, przyciski, okna, przewijanie, karty i grafiki UI.
- Zmiana stylów wymusza Playwright dla mobilnej, desktopowej lub obu platform; UI CSS nie może przejść przez FAST/MICRO UI bez testów interakcyjnych.
- Scenariusze wizualne sprawdzają klikalność widocznych elementów przez hit-test, a nie wyłącznie ich obecność w DOM.
- Nowe pole `visual_surfaces` jest obowiązkowo sprawdzane przez niezależny runner i Closure Gate. Dodane testy negatywne selektora i aktualizacja polityki.
- Reguła dotyczy wszystkich modułów, nie tylko odczytu tabliczek. Brak zmian logiki biznesowej i migracji.

## 12.88
- Wprowadzono regułę testowania powiązanych przepływów między modułami: kreator→tabliczka/OCR→zapis, urządzenie→protokół, klient→faktura, SMS→historia, montaż→push.
- Zmiana w obszarze powiązanego przepływu (również CSS, scroll i z-index) wymusza jego grupy regresyjne i Playwright zamiast FAST UI/MICRO UI.
- Wzmocniono weryfikację release-impact.json o listę interaction_flows i negatywne testy, chroniące przed wyłączaniem dodatkowych testów.
- Zasada trwale zapisana w WAWIS-RULES, CLOSURE-GATE i RELEASE-CHECKLIST oraz pilnowana przez release-policy-gate.
- Zmiana samego procesu CI/testów — bez nowych funkcji produktu i migracji bazy.

## 12.87
- Ujednolicono ekran kadrowania tabliczek z jasnym motywem mobilnego formularza: białe nagłówek i stopka, jasne tło, granatowy tekst i niebieska akcja zapisu.
- Zachowano ciemną maskę wyłącznie na zdjęciu poza zaznaczonym kadrem; ostrzeżenia jakości zdjęcia i błędy są czytelne na jasnym tle.
- Testy CSS smoke i Playwright sprawdzają rzeczywiste kolory oraz wcześniejszy przepływ: galeria → kadr → odczyt/weryfikacja.
- Brak zmian logiki OCR/AI, bazy i zapisanych tabliczek.

## 12.86
- Naprawiono kolejność warstw: ekran weryfikacji tabliczki po kadrowaniu na iPhonie (z-index 13000) jest ponad formularzem urządzenia (9999), zamiast pod nim (1300). Kadrowanie i weryfikacja używają React Portal poza przewijanym/przycinanym kreatorem.
- Test Playwright sprawdza rzeczywiste `elementFromPoint` dla okna po wyborze z galerii; smoke blokuje ponowne ustawienie zbyt niskiej warstwy.
- Nie zmieniono OCR, AI, bazy ani zapisu zdjęć; test na fizycznym iPhonie pozostaje do potwierdzenia po wdrożeniu.

## 12.85
- Naprawiono poziome przepełnienie kreatora urządzeń MULTI-SPLIT na iPhonie dla długich nazw modeli JZ i JW.
- Zapewniono kurczliwe kolumny, skrócone długie etykiety, pionowy scroll treści, widoczne nagłówek i stopkę.
- Test Playwright na 375/390/414 px sprawdza rzeczywiste pozycje kart i przycisków w krokach 2 oraz 3.

## 12.84
- Administrator może usuwać pojedyncze JW w zestawie multi-split na desktopie i mobile, z potwierdzeniem i zachowaniem minimum dwóch JW.
- RPC transakcyjnie aktualizuje pola urządzeń, logiczne przypisanie tabliczek i ręczne potwierdzenia; nie przenosi plików pozostałych jednostek.
- Test `test:smoke:single-jw-delete` sprawdza uprawnienia, RPC i zachowanie JZ oraz pozostałych JW.

## 12.83
- Formularz nowej faktury w Fakturowni dostaje dodatkowy parametr `invoice[positions][0][quantity]=1` wraz z wcześniej wprowadzanymi nazwą usługi oraz stawką VAT.
- Użytkownik nadal sam uzupełnia cenę; WAWIS nie przekazuje ceny netto, brutto ani sumy faktury.
- Sposób płatności, status faktury, termin przelewu, identyfikator OID, snapshot faktur i wszystkie reguły automatycznego potwierdzania pozostają bez zmian.
- Dodano test regresyjny sprawdzający parametr ilości w rzeczywistym URL przygotowywanym przez Edge Function oraz utrzymano test zakazu wysyłania kwot i tworzenia dokumentów przez API.
- Brak migracji SQL i zmian w istniejących fakturach. Test w przeglądarce Fakturowni po wdrożeniu pozostaje EXTERNAL.

## 12.82
- Faktury firmowe: tożsamość nabywcy weryfikowana przez dwa zgodne, poprawne formalnie polskie NIP-y zamiast wymagania dosłownej zgodności nazw i adresów po pobraniu danych z GUS.
- Bez zmian w istniejącym serwerowym snapshotcie wystawiania, wymogu dokładnie jednej nowej faktury, statusu wystawiona VAT, client_id, OID oraz unikatowości powiązania ID faktury.
- Brak NIP-u na fakturze firmowej, inny NIP, NIP o błędnej sumie kontrolnej i NIP firmy u montażu prywatnego pozostają blokowane.
- Dla osób prywatnych nie zmienia się dotychczasowa ścisła weryfikacja nazwiska, ulicy/numeru, miejscowości i kodu pocztowego.
- Test end-to-end Edge z atrapą Fakturowni dla BRYLANT: WAWIS nazwa skrócona, Fakturownia pełna nazwa GUS i inny kod pocztowy, zgodny NIP — automatyczne potwierdzenie; negatywne przypadki.
- Bez zmian płatności, bez generowania testowych faktur. Ostateczny test z rzeczywistą fakturą administratora pozostaje EXTERNAL.

## 12.81
- Po skutecznym automatycznym odnalezieniu faktury WAWIS nie pobiera już listy kandydatów do ręcznego powiązania ani nie sprawdza ich ponownie w bazie.
- Po przygotowaniu wystawiania wykorzystujemy identyfikator klienta Fakturowni zapamiętany na serwerze, więc pomijamy zbędne wyszukiwanie kartoteki przez API.
- „Sprawdź wystawioną fakturę” i „Powiąż fakturę po numerze” pozostają działającymi funkcjami awaryjnymi, zwiniętymi pod subtelnym odnośnikiem „Opcje awaryjne”.
- Zachowany tryb awaryjny po błędzie: komunikaty, propozycje dokumentów i ręczne powiązanie są nadal dostępne dla administratora.
- Nie zmieniono zasad wykrywania jedynej nowej faktury VAT ani weryfikacji OID, danych nabywcy, daty wystawienia czy zakazu podwójnego przypisania.
- Nie zmieniono żadnych zasad płatności i nie wystawiano testowych faktur w Fakturowni.
- Wykonywalne testy nowej ścieżki i UI w stałych grupach CI; rzeczywisty pomiar czasu działania wymaga testu użytkownika po produkcyjnym wdrożeniu.

## 12.80
- Automatyczne potwierdzenie po powrocie z Fakturowni: pre-invoice snapshot zapisany po stronie serwera, przechowywany do 2h, działa po odświeżeniu.
- Tylko dokładnie jedna nowa wystawiona faktura VAT z tym samym nabywcą, client_id, datą utworzenia, bez obcego OID i powiązania z innym montażem, może zostać potwierdzona bez klikania.
- Gdy jest kilka nowych faktur, równoległy drugi montaż klienta, niekompletna lista albo zmienione dane: odmowa automatyczna i wyjaśnienie, pozostaje istniejące ręczne potwierdzanie.
- RLS: migrowana tabela prób wystawienia dostępna wyłącznie serwisowej Edge Function.
- Płatności bez zmian; zero wystawionych fikcyjnych faktur.
- CI: testy z atrapą dostawcy, Codex, regresje, Playwright, Closure Gate, build; rzeczywisty odbiór u użytkownika nadal EXTERNAL.

## 12.79
- Naprawiono regresję klienta bez external_id: brak dopasowania kartoteki Fakturowni nie blokuje odczytu wystawionych faktur.
- Porównanie danych nabywcy faktury z WAWIS: nazwa/osoba, ulica i numer, miejscowość/kod pocztowy, NIP.
- Brak OID: tylko propozycja numeru do zatwierdzenia; przy potwierdzeniu ponowne sprawdzenie faktury z API, a unikatowy invoice_id w SQL blokuje podwójne przypisanie.
- Ograniczona paginacja do ostatnich 30 dni, pełne szczegóły dokumentów po ID, zero modyfikacji faktur w Fakturowni.
- Brak zmian płatności. Test rzeczywistych faktur po wdrożeniu pozostaje EXTERNAL.

## 12.78
- Po braku OID WAWIS weryfikuje wystawione faktury właściwego klienta z ostatnich 30 dni.
- Faktury bez OID są pokazywane jako propozycje z numerem i datą; zatwierdzenie wymaga decyzji administratora, z ponownym sprawdzeniem przez Fakturownię.
- Wykluczone faktury obcego klienta, innego montażu, szkice, proformy i już powiązane dokumenty; ścisłe dopasowanie OID nadal automatycznie potwierdza dokument.
- Płatności bez zmian; żadnych testowych faktur ani modyfikacji istniejących dokumentów.
- Wykonywalne testy Edge Mock oraz pełna kontrola wydania; test na realnej fakturze pozostaje EXTERNAL.

## 12.77
- Fakturownia: po nieudanej kontroli OID pokazujemy administratorowi rzeczywistą przyczynę i umożliwiamy ponowienie.
- Powiązanie po numerze tylko dla zakończonego montażu; Edge Function sprawdza identyczny numer, wystawiony dokument VAT, autorytatywną kartotekę klienta po external_id oraz brak obcego OID.
- Zachowane SQL: jedna faktura nie może być powiązana z dwoma montażami; już potwierdzonego dokumentu nie można cofnąć.
- Testy wykonawcze z atrapą Fakturowni w obowiązkowej grupie CI, bez wystawiania dokumentów; realny test na kolejnych fakturach pozostaje EXTERNAL.
- Nie zmieniono żadnych zasad ani kodu płatności.

## 12.76
- Stabilizacja testu dwusesyjnego Codexa: kontener PostgreSQL uznawany jest za gotowy dopiero po udanym SELECT 1 we właściwej bazie fixture; pg_isready nie gwarantował jeszcze utworzenia bazy. Dodano wykonywalne scenariusze negatywne readiness do infra CI.
- Codex C7: panel mobilny sprawdza prawdziwy wynik refreshAll (ok/partial/fail/stale); desktop odróżnia brak wpisów od nieudanego odczytu i zachowuje ostatni poprawny widok oznaczony jako nieaktualny.
- Codex C8: przed importem App działa bezpieczny, ulotny rejestr etapów startu; w razie awarii pobrania modułu dostępny jest techniczny raport bez danych klientów, a normalny raport zawiera przefiltrowane czasy etapów.
- Codex C9: istniejące kolejki zdjęć i zmian offline są prezentowane tylko agregatami bieżącego konta, bez identyfikatorów, nazw plików, treści operacji i nowych kolejnych systemów synchronizacji.
- Codex C10: test PUSH opisuje przyjęcie przez usługę, a nie potwierdzenie wyświetlenia; aktywna subskrypcja nie jest już prezentowana jako pewna dostawa.
- Wykonywalny reproduktor Codexa C7–C10 i regresje obecnych pakietów 1–3 obowiązują w Closure Gate. Odbiór telefonu i autentyczne receipts pozostają EXTERNAL.

## 12.75
- Pakiet 3 audytu Codexa G1/G2: ujednolicono `groups` i `pr_groups` w Closure Gate, eliminując rozbieżność między deklarowanym a wykonywanym zakresem testów.
- Zmiany w mechanizmach Closure Gate uruchamiają pełne grupy regresji; współdzielone moduły wybierają testy desktop/mobile, a lokalne zmiany wymagają testów domenowych.
- Skrypty runnera i finalna bramka niezależnie wyznaczają zakres testów z diffu i odrzucają manipulację plikiem impact.
- W GitHub Actions checkout dokładnie SHA źródłowego PR; testy i E2E zapisują `git_head_sha`; Gate blokuje dowód innego commita (nadal weryfikuje run ID i GitHub SHA).
- Wymagany test negatywny Codexa: podszyte grupy, zmieniony zakres plików, nieaktualny HEAD, częściowe wyniki, szybka ścieżka CSS bez zbędnego Playwright/SQL.
- Aktywny ruleset repozytorium `Wawis` wymaga PR, aktualnego `targeted-checks` i zabrania nie-fast-forward/deletion; nie zmieniano konfiguracji GitHub.

## 12.74
- Codex P1 D8: own-only SELECT w tabeli app_diagnostic_events dla bezpiecznego idempotentnego UPSERT pracowników, bez dostępu do cudzych raportów; migracja produkcyjna i rebuild RLS.
- Codex P1 D2: ACK po identyfikatorze w kolejce pojedynczych wpisów, bez nadpisywania nowszych logów podczas await, ograniczenie nakładających się flush.
- Codex P1 D5: najstarsze niezsynchronizowane ostrzeżenia/błędy najpierw, maks. 300 lokalnych wpisów, ochrona niewysłanych błędów przed nowymi informacyjnymi, licznik utraconych.
- Stan synchronizacji ok/error/unavailable/unknown, brak fałszywego unavailable dla 42501 RLS. Zachowano zamknięty prywatny schemat z 12.73 i jej testy P0.
- Wymagane trwałe testy wykonawcze PostgreSQL RLS oraz race/retencji desktop/mobile w CI + dotychczasowe regre­sje.

## 12.73
- Pakiet 1 audytu Codexa: P0 D1 — zamknięty schemat lokalnych zdarzeń, bez swobodnych komunikatów błędów, stack trace, adresów klientów i tokenów w pamięci/eksporcie.
- P0 D3 — natychmiastowe powiązanie dziennika z potwierdzoną sesją; czyszczenie po wylogowaniu/przełączeniu konta, brak przepisywania cudzych zdarzeń podczas opóźnionej odpowiedzi serwera.
- Stary bufor nieposiadający wiarygodnego właściciela jest usuwany zamiast przypisywany innemu kontu; raport zachowuje bezpieczne kody i liczniki.
- Obowiązkowe testy wykonawcze RED/GREEN Codex D1/D3 dla desktop i mobile, uzupełniające stałe regresje oraz Closure Gate.
- Pozycje C3/C4 (RLS, współbieżne ACK, retencja) pozostają odrębnym pakietem 2.

## 12.72
- Ujednolicono techniczne kody błędów w centralnej Diagnostyce dla desktop i mobile. Zamiast `[object Object]` i niesprecyzowanych komunikatów pokazywany jest bezpieczny kod i opis, bez danych osobowych.
- Kody rozróżniają timeout PostgreSQL/odświeżania, problemy sieci, przerwane połączenia i wygasanie sesji. Dodano obowiązkowy test prywatności i klasyfikacji.
- Read-only audyt potwierdzeń PUSH pracowników: 4 aktywne subskrypcje, 0/4 potwierdzonych ostatnich wysyłek z tokenem; wdrożenie nie generuje nowych automatycznych PUSH.
- Historia poprzednich zdarzeń bez zmian; dostarczenie na telefony monterów pozostaje do potwierdzenia podczas realnej pracy.

## 12.71
- Mobilna wersja aplikacji jest przyciskiem otwierającym istniejący panel Diagnostyki bez nowej ikony i bez obciążania startu aplikacji.
- Powrót do montaży z panelu Diagnostyki; test PUSH dostępny tylko dla administratora.
- Test regresyjny nawigacji, obsługi raportu i budowania komponentów mobilnych.

## 12.69
- Odbiór audytu Codexa 12.65: testy wykonawcze oryginalnych scenariuszy i ewidencja granic dowodu.
- P2-01: naprawa oryginalnego testu `.order().range()` tabliczek.
- Wykonywalne testy Edge Fakturowni i PUSH.
- Zasada zgodności z testami Codexa obowiązuje kolejne wydania.

## 12.68
- Pakiet 3: weryfikacja odbiorców PUSH po stronie Edge na podstawie aktualnych monterów montażu.
- Atomowe rezerwacje wysyłki dla każdej aktywnej subskrypcji i zdarzenia zapobiegają równoległym duplikatom.
- Kolejne przypisanie po usunięciu i ponownym przypisaniu ma nowy numer zdarzenia.
- Kończenie montażu może zgłosić tylko właściwy kończący lub administrator.
- Testy SQL i regresyjne, odtwarzalna migracja.

## 12.67
- Pakiet 2: PostgreSQL blokuje zakończenie montażu bez jawnych modeli JW i JZ dla każdego urządzenia; administrator zachowuje wyjątek wyłącznie dla fizycznych zdjęć tabliczek.
- Testy: wykonanie scenariuszy JW/JZ i różnych typów jednostek zamiast samego sprawdzania ciągów w kodzie.
- SMS: pod modelem urządzenia w kolejce i liście wysłanych pojawia się numer cyklu przypomnienia; grupy wielu urządzeń z różnymi cyklami są odpowiednio opisane.
- Nie zmieniono logiki wysyłki, terminów ani istniejących statusów SMS.

## 12.66
- Pakiet 1: Fakturownia nie przypisuje klienta po samym adresie e-mail i przerywa niejednoznaczną synchronizację.
- Notatki administratora: optymistyczna kontrola współbieżnego zapisu przez istniejący RPC desktop/mobile.
- Paliwo: stały identyfikator dostawy oraz kontrola idempotencji po utracie odpowiedzi.
- Nowy test regresyjny i uzupełniony manifest rebuild.

## 12.65
- PUSH: log dostawy rozróżnia teraz wysłanie przez backend, odebranie payloadu przez Service Worker oraz udane wyświetlenie systemowego powiadomienia.
- Zaszyfrowany payload zawiera jednorazowy token potwierdzenia; w bazie przechowywany jest wyłącznie jego SHA-256.
- Nowa publiczna Edge Function przyjmuje wyłącznie potwierdzenia z poprawnym ID + tokenem i zapisuje je idempotentnie.
- Tracking nie blokuje samego powiadomienia: awaria receipt endpointu nie zatrzymuje `showNotification`.
- Mechanizm obejmuje PUSH montażów/komentarzy/testów oraz tankowań.
- Dodano regresję `scripts/smoke-push-delivery-receipts-v1265.mjs`.

## 12.64
- Mobile / Paliwo: duży stan zbiornika pozostaje zawsze widoczny dla administratora.
- Mobile: usunięto pomocniczą linię „Liczenie od … · start 5000,00 l”.
- Mobile: „Wydano do aut”, „Dostawy + start” i „Dodaj dostawę” przeniesiono do rozwijanego bloku „Szczegóły zbiornika”.
- „Historia zbiornika” pozostaje osobnym rozwijanym blokiem; desktop nie zmienia układu.
- Dodano regresję `scripts/smoke-fuel-tank-mobile-collapse-v1264.mjs`.

## 12.63
- Paliwo: licznik stanu zbiornika z początkiem 5000 l od 7 października 2026, 09:57.
- Każde nowe tankowanie pojazdu automatycznie zmniejsza stan zbiornika.
- Licznik, historia zbiornika i dostawy są dostępne wyłącznie dla administratora; pracownicy zapisują tylko własne tankowania pojazdów.
- Korekta/usunięcie tankowania automatycznie aktualizuje stan przez powiązany ruch magazynowy.

## 12.62
- P2/F06: trwała regresja wymaga pełnego, stronicowanego odczytu zdjęć, weryfikacji tabliczek i przypisań job_access.
- P2/F07: trwała regresja wymaga jawnego wyniku zmiany statusu zamiast traktowania UPDATE 0 rekordów jako sukces.
- P2/F08: trwała regresja wymaga stabilnego operation_id dla usunięcia po utracie odpowiedzi.
- P2/F09: trwała regresja wymaga kompletnego fresh rebuild obejmującego także aktywne migracje z migrations/current.
- Dodano reproduktor `scripts/smoke-p2-audit-closure-v1262.mjs`; poprawki są domykane w tej samej gałęzi release.

## 12.61
- P1/F03: tworzenie montażu dostaje trwały klucz operacji i fingerprint, aby utrata odpowiedzi po zapisie nie tworzyła duplikatu przy ponowieniu.
- P1/F04: zakończenie zlecenia ponownie sprawdza komplet JW/JZ i zgodność par single-split niezależnie od ścieżki, którą urządzenie zostało zapisane.
- P1/F05: administracyjny raport paliwa pobiera pełną historię stronicami i nie ucina starszych miesięcy na granicy 1000 rekordów.
- P1/F10: produkcyjny constraint płatności został potwierdzony jako poprawny; gotówka wymaga kwoty > 0, przelew może mieć kwotę pustą.
- Dodano trwały reproduktor `scripts/smoke-p1-data-integrity-v1261.mjs`.

## 12.60
- P0/F01: pracownik nie może bezpośrednim INSERT/UPDATE zmieniać administracyjnych pól faktury VAT; regułę egzekwuje trigger bazy.
- P0/F02: formularz Fakturowni dostaje OID konkretnego montażu, a weryfikacja potwierdza wyłącznie fakturę z tym samym OID i klientem.
- Dodano unikalność identyfikatora faktury Fakturowni między montażami oraz blokadę podmiany już potwierdzonej faktury.
- Dodano behawioralny test P0 obejmujący rolę Pracownik, dwa montaże jednego klienta i próbę podwójnego mapowania faktury.

## 12.59
- SMS: status `pending_approval` jest wyświetlany krótko jako „Oczekuje”.
- SMS: główna kolejka przy usuwaniu przekazuje wyłącznie identyfikatory `sms_log`; `row.id` urządzenia/zlecenia nie jest już wysyłane do RPC anulowania.
- Widok „Niewysłane” nadal używa `row.id` jako właściwego identyfikatora logu, więc jego usuwanie pozostaje bez zmian funkcjonalnych.
- Dodano trwały test behawioralny `scripts/smoke-sms-delete-identity-v1259.mjs`, który odtwarza fałszywy `NOT_FOUND` i kontroluje skrócony status.

## 12.58
- FINAL-SMS-01: otwarta historia SMS odświeża się po retry oraz po usuwaniu z „Niewysłane”; zamknięta historia nie powoduje dodatkowego odczytu
- GATE-01: Closure Gate porównuje dokładną listę wymaganych komend i dokładne przebiegi E2E; niekompletne lub zduplikowane evidence daje NO-GO
- GATE-02: fresh rebuild obejmuje cztery migracje 12.57 i automatycznie odrzuca pominięcie kolejnych migracji od wersji 20261006000000
- GATE-03: naprawiono egzekwowanie PENDING/WAITING i dodano negatywne testy pełnej polityki release
- GATE-04: nazwy/timestampy czterech migracji 12.57 w repo są zgodne z produkcyjnym supabase_migrations.schema_migrations
- dodano odtwarzalny native PostgreSQL harness z dwoma połączeniami, pg_backend_pid, pg_blocking_pids, BEGIN/COMMIT, jednym zwycięzcą i cleanupem
- dodano read-only verifier zgodności lokalnych migracji z produkcyjnym rejestrem
- 99 regresji, Playwright mobile+desktop, Closure Gate i production build przeszły w run 774

## 12.57
- dodano globalny Closure Gate dla całej aplikacji: trwałe testy regresyjne, kontrprzykłady, maszynowe dowody CI i fail-closed GO/NO-GO
- dodano REGRESSION-LEDGER.md, aby każde potwierdzone znalezisko miało stały reproduktor przed statusem CLOSED
- SMS-01: kolejne retry jest dozwolone po wcześniejszych provider-confirmed failures, jeśli nie istnieje sukces ani niejednoznaczna aktywna próba
- SMS-06: jobs.last_sms_* wskazuje najnowszą próbę operatora; starszy callback nie może przejąć bieżącego stanu
- SMS-02: frontend i licznik używają stabilnej tożsamości contractor/job/device przed numerem telefonu
- SMS-03: desktop i mobile pobierają komplet zleceń stronami po 500 rekordów; test obejmuje 1201 zleceń
- SMS-04: wynik częściowego usuwania jest raportowany po odświeżeniu, więc komunikat błędu nie znika
- SMS-05: po wysyłce i operacjach otwierających historię jawnie pobierana jest świeża strona 1 historii
- dodano behawioralny test A error → B error → C retry oraz aktualizacji bieżącej próby

## 12.56
- domknięto trzy pakiety poprawek audytu SMS: bezpieczeństwo wysyłki/retry, integralność historii i restore, paginację, bulk delete oraz lazy loading
- poprawiono rozdzielenie daty wysłania i doręczenia, zaznaczenia między stronami, odświeżanie urządzeń i poprawne zakresy paginacji
- wyrównano numer aplikacji z linią migracji backendu; od tej wersji numeracja aplikacji i migracji wraca do jednej sekwencji

## 12.41
- PDF protokołu: minimalnie zwiększono górny odstęp nad sekcjami „Potwierdzenie zapłaty”, „Uwagi” oraz „Informacje i ustalenia”.
- Odstępy zostały wyrównane do rytmu używanego przy sekcji „Realizacja zlecenia”.
- Brak zmian w Supabase i Edge Functions.

## 12.40
- Mobile: protokół ma opcjonalny, domyślnie zwinięty przycisk „Dodaj uwagę (opcjonalnie)” umieszczony przed potwierdzeniem klienta.
- Uwaga ma limit 300 znaków, można ją usunąć, a jej zmiana unieważnia wcześniejszy podpis klienta.
- Uwaga jest zapisywana razem z rekordem protokołu, odtwarzana przy ponownym otwarciu i drukowana w PDF.
- Migracja: `20261004092411_add_job_protocol_note_v1240.sql`.

## 12.39
- Mobilny start jest cache-first i pobiera listę montaży przed profilami, job_access i powiadomieniami.
- Odczyt kursora synchronizacji nie może już długo blokować startu; zapisany kursor jest używany bez dodatkowego RPC, a pierwszy odczyt ma krótki limit i możliwość przerwania.
- Katalog kontrahentów na mobile nie jest pobierany przy każdym wejściu do aplikacji — ładuje się dopiero przy formularzu montażu albo module Kontrahenci/Urządzenia.
- Brak zmian w schemacie Supabase i Edge Functions.

## 12.38
- Desktop: e-mail i telefon w karcie klienta są grupowane w jeden nierozdzielany wiersz kontaktowy.
- Pole e-mail elastycznie zajmuje pozostałą szerokość, zamiast wymuszać przeniesienie telefonu do kolejnego rzędu.
- Karta telefonu została zwężona do 126 px, z nieco mniejszą etykietą i wartością.
- Mobile bez zmian funkcjonalnych.

## 12.37
- Ponowienie SMS po statusie SMSAPI `UNDELIVERED` nie jest już blokowane tylko dlatego, że wcześniejsza nieudana próba ma `provider_message_id` lub `sent_at`.
- Blokada `group_already_sent` dotyczy teraz wyłącznie faktycznie aktywnych/skutecznych statusów `sent`, `provider_sent` i `delivered`.
- Historia SMS nie pokazuje surowego JSON-a callbacku SMSAPI; dla statusu 405 wyświetla czytelny komunikat o niedoręczeniu.
- Webhook SMSAPI zapisuje dla przyszłych błędów czytelny opis zamiast całego payloadu callbacku.
- Produkcyjnie potwierdzono w transakcyjnym teście, że bieżący niedostarczony wpis Wojciecha Markowskiego może przejść przez claim retry.
- Migracja: `20261003184000_sms_retry_after_undelivered_v1237.sql`.

## 12.36
- Hurtowo usunięto z aktywnej zakładki wszystkie stare rekordy SMS ze statusem `not_sent`, które nie miały `provider_message_id`, `sent_at` ani `delivered_at`.
- Po migracji produkcyjnej liczba takich starych aktywnych rekordów wynosi 0.
- W zakładce „Niewysłane” kliknięcie „Wyślij ponownie” pokazuje „Wysyłanie…” tylko na wierszu faktycznie wysyłanym.
- Pozostałe wiersze nie zmieniają napisu podczas pojedynczej wysyłki; globalna blokada nadal chroni przed równoległym podwójnym wysłaniem.
- Migracja: `20261003180500_sms_bulk_remove_old_unsent_v1236.sql`.

## 12.35
- Naprawiono świadome ponawianie SMS-a, który SMSAPI wcześniej przyjęło, ale później oznaczyło jako niedostarczony: kolejka kieruje taki rekord do bezpiecznej ścieżki retry zamiast do blokowanej wysyłki ręcznej.
- Retry statusu `error` jest dozwolone tylko wtedy, gdy istnieje `provider_message_id` i brak `delivered_at`; zachowane są zabezpieczenia przed podwójną wysyłką oraz ponowne sprawdzenie aktualnej zgody i numeru.
- Przy błędzie Edge Function frontend próbuje pokazać właściwy komunikat serwera zamiast ogólnego „Edge Function returned a non-2xx status code”.
- W kolejce rekord po nieudanym doręczeniu jest opisany jako „Niedostarczony”.
- Desktop: pole e-mail w karcie klienta wykorzystuje wolną szerokość, a telefon zachowuje kompaktową szerokość i jest odsunięty maksymalnie w prawo.
- Operacja produkcyjna: 757 widocznych starych wpisów „Niewysłane” oznaczono jako usunięte; bieżący niedostarczony SMS pozostawiono do ponowienia.
- Migracja: `20261003173500_sms_retry_confirmed_undelivered_v1235.sql`.

## 12.34
- Wyrównano widok „Historia wysyłek” SMS: dane są teraz pokazane w stałych kolumnach Klient / Telefon / Termin / Cykl / Data wpisu / Status.
- Status nie ucieka już na skraj ekranu, a karta historii nie powoduje niepotrzebnego rozszerzania układu ani poziomego przewijania.
- Na węższych ekranach historia przechodzi automatycznie w czytelny układ pionowy z podpisami pól.

## 12.33
- Naprawiono krytyczny błąd zbiorczych operacji SMS: checkbox w nagłówku zaznacza teraz tylko bieżącą stronę, a wybór jest czyszczony przy zmianie strony, widoku lub filtrów.
- Usuwanie i wysyłanie mają osobne stany pracy; podczas kasowania interfejs pokazuje „Usuwanie…”, a nie „Wysyłanie…”.
- Zbiorcza wysyłka i usuwanie wymagają potwierdzenia z podaniem liczby zaznaczonych pozycji.
- Usuwanie w widoku „Niewysłane” przekazuje wyłącznie dokładny identyfikator widocznego wpisu, bez rozwijania całej grupy historycznych logów.
- Edge Function odrzuca próbę jednorazowego usunięcia więcej niż 25 logów SMS.
- Przywrócenie pozycji omyłkowo oznaczonych jako usunięte podczas incydentu z 03.10.2026 wykonano osobno w bazie produkcyjnej.

## 12.32
- Naprawiono usuwanie wpisu ze statusem `error`: po kontakcie z SMSAPI rekord nie jest fizycznie kasowany, tylko otrzymuje stan `dismissed`, dzięki czemu znika z aktywnej kolejki bez utraty historii operatora.
- `provider_message_id`, `sent_at` i `error_message` pozostają zachowane dla wpisów wycofanych z listy.
- W zakładce „Niewysłane” dodano „Usuń” przy pojedynczym wpisie oraz „Usuń zaznaczone” dla operacji zbiorczej.
- Zaznaczenie niewysłanych obejmuje pozycje możliwe do usunięcia; „Wyślij zaznaczone” wysyła wyłącznie rekordy nadal kwalifikujące się do ponowienia.
- Frontend traktuje `dismissed` jako stan końcowy, więc wycofany błąd nie wraca po odświeżeniu.
- Migracja: `20261003055805_sms_dismiss_failed_and_delete_unsent_v1232.sql`.

## 12.31
- Przeniesiono panel „SMS testowy” z głównego widoku SMS do zakładki „Szablony SMS”.
- Panel jest wyświetlany pod ustawieniami modułu tylko w widoku `sms_templates`.
- Funkcja wysyłki testowej, autoryzacja administratora i Edge Function pozostają bez zmian.
- Rozszerzono regresję o kontrolę lokalizacji panelu.

## 12.30
- Dodano administracyjny tryb SMS testowego w `send-service-sms`; nadal wymaga zalogowanego administratora.
- Frontend przekazuje wyłącznie numer telefonu, a stała treść wiadomości kontrolnej jest definiowana po stronie serwera.
- Testowa wysyłka korzysta z produkcyjnego tokenu/nadawcy SMSAPI, ale nie tworzy klienta, zlecenia, claima ani wpisu `sms_log`.
- Tryb testowy nie rejestruje callbacku doręczenia, ponieważ nie ma rekordu serwisowego do aktualizacji.
- Dodano regresję `smoke-sms-test-v1230.cjs`, która sprawdza autoryzowany tryb testowy i brak zaszytego numeru w kodzie.

## 12.29
- Naprawiono warunkowe wywołanie `useMemo` w paginacji `SmsQueueTable`, `SmsUnsentCard` i `SmsSentThisMonthCard`; hook jest teraz wykonywany przed ewentualnym `return null`.
- Zawężono fallback `devices-fetch` do rozpoznanych błędów braku RPC (`PGRST202` / `42883`) lub tabeli `devices` (`42P01`).
- Usunięto ogólne dopasowania po frazach `function public` i `column`, które mogły maskować prawdziwe błędy Supabase.
- Rozszerzono smoke wspólnego kodu SMS o regresję kolejności hooków i bezpiecznego fallbacku.
- Bez zmian bazy, migracji i Edge Functions.

## 12.28
- SMS oczekujące na zatwierdzenie można zatwierdzić i wysłać z listy Niewysłane; ponowienie dobiera właściwą ścieżkę do statusu, z ochroną przed podwójnym kliknięciem i fałszywym potwierdzeniem wysyłki.
- Status pending_approval: Oczekuje na zatwierdzenie.
- Regresje: routing approval/retry_not_sent, rekord główny grupy, brak automatycznej wysyłki przy błędzie, odpowiedź z sentCount=0 oraz podwójne kliknięcie.

## 12.27
- Naprawiono przypadek, w którym dwa rekordy `pending_approval` tej samej grupy mogły spowodować wybranie starszego, niegłównego wpisu i komunikat o zastąpieniu pozycji.
- Kolejka SMS preferuje `reminder_group_primary=true`; przy tym samym priorytecie wybiera właściwy najnowszy wpis.
- Generator kolejki nie nadpisuje rekordu z potwierdzoną wysyłką i preferuje rekord główny przed technicznym duplikatem.
- Nie zmieniono zabezpieczeń przed ponowną wysyłką ani warunku wykrywania wiadomości już wysłanej.
- Poszerzono kolumnę „STATUS SMS” na desktopie, aby „Oczekuje na wysłanie” mieściło się czytelnie.
- Dodano test regresyjny dla duplikatu `pending_approval` z rekordem głównym.

## 12.26
- Pracownik widzi protokół klienta już dla zlecenia „W trakcie”.
- Przycisk „Zakończ” jest zablokowany do czasu zapisania podpisanego protokołu oraz spełnienia dotychczasowych wymagań tabliczek JW/JZ.
- Protokół może zostać zapisany i podpisany przed zakończeniem zlecenia; po zakończeniu nadal można go otworzyć i podpisać ponownie zgodnie z dotychczasowymi uprawnieniami.
- Baza odrzuca próbę przejścia pracownika do „Zakończone” bez poprawnego rekordu protokołu i istniejącego pliku PDF w Storage.
- Administrator nie ma nowego obowiązku protokołu i zachowuje ręczne zakończenie awaryjne.
- Dodano czytelny komunikat błędu `job_protocol_required`, test smoke 12.26 i aktualizację E2E mobile.

## 12.25
- Desktop SMS: usunięto automatyczne uruchamianie generatora kolejki równolegle z pierwszym snapshotem modułu.
- Pełna baza urządzeń jest dociągana dopiero po zakończeniu głównego odczytu SMS; do tego czasu używany jest lekki fallback z montaży.
- Równoległe identyczne snapshoty SMS są deduplikowane w obrębie klienta Supabase.
- Wejście do SMS nie pobiera już niepotrzebnie katalogu kontrahentów ani metryk Centrum 360.
- Błędy Supabase w panelu SMS są normalizowane do czytelnego komunikatu zamiast „[object Object]”.
- Kafle „Klienci na liście”, „Wysłane w tym miesiącu” i „Niewysłane” są ustawione w jednym rzędzie na desktopie.
- Dodano smoke regresyjny `smoke-sms-desktop-load-v1225.cjs`; mobile791 pozostaje bez zmian funkcjonalnych.

## 12.24
- Desktop: w sekcji „Zakończone” kolumna daty ma nagłówek „Data zakończenia” i pokazuje `completed_at`.
- Mobile: karta zakończonego montażu pokazuje datę zakończenia zamiast daty montażu.
- Pozostałe statusy nadal pokazują datę montażu bez zmiany dotychczasowego zachowania.
- Sortowanie po dacie używa daty zakończenia dla zakończonych zleceń.
- Starsze zakończone zlecenia bez `completed_at` pokazują „Brak daty”, bez mylącego fallbacku do daty montażu.
- Rozszerzono smoke test selekcji zleceń o desktop i mobile791.

## 12.23
SMS: zakładka „Niewysłane” i ręczne ponowienie.
- dodano osobny snapshot wszystkich logicznie niewysłanych przypomnień `not_sent`;
- pozycje są grupowane per klient/okno i dostępne w trzecim kaflu „Niewysłane”;
- administrator może wysłać ponownie jedną lub wiele zaznaczonych pozycji;
- retry jest wyłącznie ręczny i omija 62-dniowe okno tylko dla jawnie wybranego starego wpisu;
- przed ponowieniem backend ponownie sprawdza aktualny numer i zgodę SMS;
- stary wpis `not_sent` pozostaje nietknięty, a ponowienie tworzy nowy log powiązany przez `retry_of_log_id`;
- timeout/niepewny wynik pozostawia claim zablokowany i ukrywa pozycję przed kolejnym kliknięciem;
- callback SMSAPI potrafi odtworzyć retry po `idx -> claim_id`;
- usunięto napis o automatycznej wysyłce 7 dni przed terminem;
- status `pending_approval` jest opisany jako „Oczekuje na wysłanie”, nie „Zaplanowany”.

## 12.22
SMS: Etap 5 — historia, liczniki i kompatybilność legacy.
- naprawiono pusty licznik „Wysłane w tym miesiącu”: snapshot pobiera wszystkie skuteczne SMS-y z bieżącego miesiąca niezależnie od limitu historii;
- kolejka korzysta z osobnego zestawu logów aktywnego 62-dniowego okna, więc nie zależy od ostatnich 300 wpisów;
- historia pozostaje ograniczona do 300 najnowszych wpisów i nie wymaga pobierania całych 1336+ rekordów;
- devices ma jawne sms_consent=true i sms_reminder_enabled=true dla urządzeń legacy;
- stare urządzenie bez source_job_id, ale z kontrahentem, poprawnym numerem i włączonymi flagami SMS może ponownie wejść do kolejki;
- nieprawidłowe lub częściowe source_job_id nadal są blokowane przez walidację Etapu 3;
- generator i claim czytają aktualny numer kontrahenta dla legacy tuż przed wysyłką;
- kontrola produkcyjna wykazała dokładnie 9 klientów do obsługi po naprawie: 6 istniejących pending + 3 nowe, przy 94 aktywnych urządzeniach już obsłużonych skutecznym SMS-em.

## 12.21
SMS: Etap 4 — niezawodna wysyłka, API i webhook.
- claim przechowuje kontekst potrzebny do odzyskania wysyłki: grupę, log, kartę/urządzenie, numer, cykl, termin, klienta, treść i aktora;
- przed wywołaniem SMSAPI wykonywany jest serwerowy staging claima;
- SMSAPI dostaje `idx` wyprowadzony z `claim_id` oraz `check_idx=1`, co daje dodatkową ochronę przed ponownym zleceniem tej samej wiadomości;
- jednoznaczne odrzucenie SMSAPI jest odróżniane od timeoutu/5xx; tylko pewne odrzucenie zwalnia claim;
- timeout/5xx i brak jednoznacznego ID są traktowane jako wynik niepewny i pozostawiają claim zablokowany;
- akceptacja operatora jest utrwalana przez `record_service_sms_acceptance` razem z provider ID, dowodem wysyłki, logiem i statusem karty;
- webhook odczytuje `idx`, odzyskuje `claim_id` i przez `apply_sms_delivery_atomic_v2` może odtworzyć brakujący `sms_log` po awarii zapisu;
- frontend desktop/mobile oraz moduł legacy odrzucają również odpowiedzi `{ok:false}`, nawet bez błędu transportowego;
- generator ponawia tylko błędy bez dowodu wysyłki; rekordy z provider ID/sent_at/delivered_at nie wracają do kolejki;
- dodano smoke `sms-stage4` i rozszerzono test webhooka/Etapu 2.

## 12.20
SMS: Etap 3 — harmonogramy, daty, aktualny numer i zgoda.
- nowi klienci nadal zapisują `sms_consent=true` i `sms_reminder_enabled=true`; defaulty kolumn bazy zostały wyrównane do `true`;
- harmonogram przypomnienia jest liczony osobno dla każdego fizycznego urządzenia przed grupowaniem klienta;
- `source_job_id` obsługuje wariant `uuid::device-N`; brak prawidłowego powiązania z kartą nie oznacza już domyślnej zgody;
- daty końca miesiąca są domykane kalendarzowo (np. 31.03 -> 28/29.02), a 62-dniowe okno używa dni kalendarzowych w `Europe/Warsaw`;
- numer telefonu jest walidowany jako polski numer w formacie 48XXXXXXXXX;
- przed wysłaniem `claim_service_sms_group_v2` ponownie sprawdza w bazie aktualną zgodę, włączenie przypomnień, numer, urządzenie, kartę, cykl i bieżący termin;
- wysyłka nie ufa już numerowi ani terminowi zapisanym wcześniej w przeglądarce lub starej pozycji kolejki;
- generator odświeża oczekujące pozycje po zmianie numeru/terminu/grupy i pomija osierocone urządzenia;
- dodano smoke `sms-stage3` i rozszerzono testy grupowania oraz webhooka.

## 12.19
SMS: Etap 2 trwałych grup klienta.
- dodano `private.sms_reminder_groups` z trwałym `reminder_group_id`, anchor date i końcem 62-dniowego okna;
- historyczne logi zostały przypisane do grup metodą stałego anchoru, bez łańcuchowego łączenia;
- każdy trwały group ma jeden kanoniczny `sms_log` oznaczony `reminder_group_primary`;
- generator korzysta z `ensure_service_sms_group` i unique primary zamiast pairwise dedup;
- wysyłka używa `claim_service_sms_group`, więc dwa montaże/urządzenia tego samego klienta nie uzyskają dwóch niezależnych claimów;
- desktop i mobile rozpoznają zapisane granice grup i zachowują fallback anchored grouping dla starych danych;
- dodano regresję 1/60/120 dni oraz smoke `sms-durable-groups`.

## 12.18
SMS: Etap 1 ochrony historii.

- fizyczne kasowanie `sms_log` zostało zablokowane triggerem ochronnym;
- `admin_cleanup_sms_duplicate_logs` pozostaje kompatybilny, ale nie usuwa rekordów;
- zwykły odczyt modułu SMS i generator kolejki nie uruchamiają cleanupu;
- anulowanie używa atomowego `cancel_service_sms_log` i nie przepisuje klienta, telefonu, terminu ani treści z przeglądarki;
- anulowanie jest blokowane po utworzeniu claimu albo po pojawieniu się dowodu wysyłki;
- FK `sms_log.job_id` oraz `sms_log.device_id` korzystają z `ON DELETE SET NULL`, więc usunięcie źródła nie kasuje historii;
- dodano smoke test Etapu 1 i wersję 12.18.

## 12.17
- SMS: grupowanie przypomnień zostało rozszerzone z dokładnie tego samego terminu na 62-dniowe okno klienta (numer telefonu). Kilka urządzeń i różne cykle tego samego klienta tworzą jeden SMS; skuteczna wysyłka blokuje kolejne bliskie przypomnienia, a historia jest prezentowana jako jeden wpis. Dodano bezpieczny cleanup technicznych duplikatów bez kasowania historii wysłanych/doręczonych wiadomości oraz aktualizację Edge Function `generate-service-sms-queue`.

## 12.16
- Desktop: poprawiono wygląd zwiniętych sekcji „Urządzenia” i „Zdjęcia montażu” — kompaktowe paski, mocniejsza obwódka, większy chevron w osobnym badge’u i cały pasek klikalny; bez dodatkowych napisów. Mobile bez zmian funkcjonalnych.

## 12.15
- Desktop: zwężono kafelki danych klienta i dat, zastąpiono pełny napis osoby kończącej małym badge z inicjałami oraz dodano zwijanie Urządzeń i Zdjęć wyłącznie w zakończonych montażach. Pozostałe sekcje nie są zwijane. Mobile bez zmian funkcjonalnych.

## 12.14
- Desktop: scalono adres, kontakt i terminy w sekcji „Klient”; usunięto osobną kartę „Adres i termin”, a protokół przeniesiono bezpośrednio pod dane klienta. Mobile bez zmian funkcjonalnych.

## 12.13
- Desktop: pasek „Faktura VAT / Płatność / Wystaw fakturę” jest widoczny wyłącznie dla montaży ze statusem `Zakończone`.
- Statusy `Nowe`, `W trakcie` i `Niezrealizowane` nie pokazują już statusu faktury, metody płatności ani przycisku Fakturowni w szczegółach.
- Akcje zmiany statusu faktury, weryfikacji Fakturowni i otwarcia formularza faktury mają dodatkową blokadę logiczną przed zakończeniem montażu.
- W tabeli desktop kolumna `FV` pozostaje pusta dla niezakończonych montaży, zamiast pokazywać czerwony status „niewystawiona”.
- Mobile, Supabase schema, RLS i Edge Functions bez zmian.

## 12.12
- Desktop: zapamiętany `detailsLoadError` z poprzedniego wejścia nie blokuje już automatycznego pobrania szczegółów.
- Po ponownym otwarciu zlecenia stary komunikat błędu jest czyszczony i uruchamiany jest nowy cykl odczytu.
- Jeden cykl otwarcia może wykonać tylko jedną automatyczną próbę ładowania na poziomie widoku; wewnętrzny retry z 12.11 nadal działa, więc nie powstaje pętla zapytań.
- Przycisk „Ponów” pozostaje dostępny dopiero po faktycznie nieudanym bieżącym cyklu.
- Mobile, Supabase schema, RLS i Edge Functions bez zmian.

## 12.11
- Desktop: limit pojedynczego odczytu szczegółów montażu zwiększono z 7 s do 12 s.
- Po timeoutcie lub typowym błędzie sieciowym aplikacja automatycznie wykonuje drugą próbę po 1,5 s.
- Komunikat z ręcznym przyciskiem „Ponów” pojawia się dopiero po nieudanym automatycznym retry.
- Diagnostyka zapisuje zdarzenia `job.details.retry`, `job.details.recovered` i `job.details.failed`, aby odróżnić chwilowy lag od powtarzalnego problemu.
- Mobile, Supabase schema, RLS i Edge Functions bez zmian.

## 12.10
- Mobile: po otwarciu karty z zapisanymi szczegółami aplikacja pokazuje cache od razu i odświeża komentarze/zdjęcia w tle, aby zakończony montaż z nową historią komentarzy nie pozostawał błędnie zwinięty.
- Desktop: status „Faktura VAT”, metoda płatności i przycisk „Wystaw fakturę” są grupowane w jednym, niełamanym wierszu.
- Przycisk „Wystaw fakturę” ma neutralny biało-szary wygląd i nie używa mocnego niebieskiego tła ani ikony dokumentu.
- Po trwałym potwierdzeniu faktury w Fakturowni aplikacja czyści oczekującą kontrolę i nie wykonuje kolejnej automatycznej weryfikacji statusu tego montażu.
- Samo wejście w szczegóły montażu nie odpytuje API Fakturowni; kontrola dotyczy wyłącznie powrotu po otwarciu formularza dla niepotwierdzonej faktury.
- Mobile, Supabase schema, RLS i Edge Functions bez zmian.

## 12.09
- Poprawiono parametry wstępnego wypełnienia pozycji formularza Fakturowni z `positions_attributes` na `positions`.
- Nazwa pozycji i VAT są teraz przekazywane jako `invoice[positions][0][name]` oraz `invoice[positions][0][tax]`.
- Nie zmieniono działającego mapowania płatności, terminu ani statusu.
- Kliknięcie „Wystaw fakturę” nadal nie tworzy dokumentu przez API i nie przekazuje ceny ani ilości.

## 12.08
- Przycisk „Wystaw fakturę” nadal wyłącznie otwiera formularz Fakturowni; WAWIS nie tworzy dokumentu ani numeru faktury przez API.
- Formularz otrzymuje nazwę pozycji „Dostawa i montaż klimatyzatora marki …” na podstawie marki rozpoznanej w zapisanym modelu urządzenia; przy braku rozpoznania używany jest opis ogólny.
- Domyślna stawka VAT wynosi 23% dla kontrahenta z NIP oraz 8% dla osoby bez NIP; użytkownik może ją zmienić przed wystawieniem faktury.
- Płatność gotówką z protokołu ustawia gotówkę, status „opłacona” i brak terminu płatności.
- Płatność przelewem z protokołu ustawia przelew, status „wystawiona” i termin 3 dni.
- Prefill nie przekazuje ceny ani ilości.
- Dodano regresję pilnującą mapowania, braku kwot/ilości oraz zakazu automatycznego POST do endpointu tworzenia faktur.

## 12.07
- Poprawka bezpieczeństwa integracji GUS BIR: usunięto wartości kluczy dostępowych z testu regresyjnego.
- Test weryfikuje teraz wyłącznie, że Edge Function pobiera klucz dynamicznie z sekretu i nie ma klucza wpisanego na sztywno.
- Funkcjonalność lookupu NIP z 12.06 pozostaje bez zmian.
- Dotychczasowy klucz produkcyjny należy unieważnić/zmienić przed uruchomieniem integracji na żywo.
- Nowy klucz ma być zapisany wyłącznie jako sekret Supabase `GUS_BIR_API_KEY`.

## 12.06
- Dodano integrację z GUS REGON BIR do wyszukiwania firmy po NIP-ie.
- W nowym montażu desktop/mobile lokalna kartoteka kontrahentów ma pierwszeństwo; GUS jest odpytywany tylko wtedy, gdy NIP-u nie ma w WAWIS.
- GUS uzupełnia nazwę firmy, kod pocztowy, miejscowość oraz ulicę z numerem; telefon i e-mail pozostają danymi użytkownika.
- Ten sam lookup działa przy dodawaniu nowego kontrahenta.
- NIP jest sprawdzany lokalnie i na backendzie, łącznie z sumą kontrolną.
- Klucz produkcyjny nie trafia do frontendu ani repozytorium; Edge Function odczytuje go z sekretu GUS_BIR_API_KEY.
- Dodano regresję smoke dla bezpieczeństwa i okablowania GUS.

## 12.05
- Potwierdzenie nowej faktury przez API Fakturowni zapisuje trwałą flagę oraz identyfikator/numer faktury.
- Po potwierdzeniu status „Faktura VAT wystawiona” jest nieodwracalny z poziomu aplikacji.
- Ręczny przełącznik pozostaje dostępny przed potwierdzeniem Fakturowni.
- Blokada działa również po stronie bazy/RPC, więc starszy klient lub bezpośrednie wywołanie nie może cofnąć potwierdzonej faktury.
- Desktop pobiera i rozpoznaje stan potwierdzenia Fakturowni.
- Dodano test regresyjny dla nieodwracalnego statusu.

## 12.04
- Fakturownia: klient bez NIP jest oznaczany jako osoba prywatna (company=false).
- Dla osoby prywatnej imię i nazwisko są rozdzielane do pól wymaganych przez Fakturownię.
- Klient z NIP jest oznaczany jako firma (company=true).
- Dotyczy zarówno nowych klientów, jak i aktualizacji wcześniej zsynchronizowanej kartoteki.
- Dodano test regresyjny dla rozpoznawania osoby prywatnej po braku NIP.

## 12.03
- Desktop: kliknięcie „Wystaw fakturę” nadal tylko otwiera formularz Fakturowni i samo nie oznacza faktury jako wystawionej.
- Przed otwarciem formularza aplikacja zapamiętuje identyfikatory istniejących faktur danego klienta.
- Po powrocie do WAWIS aplikacja sprawdza Fakturownię i szuka nowej faktury VAT o statusie wystawiona / wysłana / opłacona / częściowo opłacona.
- Dopiero potwierdzona nowa faktura automatycznie ustawia „Faktura VAT wystawiona”.
- Ręczny przełącznik „Faktura VAT” pozostaje; ręczna decyzja administratora przerywa oczekującą automatyczną kontrolę.
- Nie ma zmian schematu bazy.

## 12.02
- Desktop: usunięto całkowicie sekcję „Instalatorzy (opcjonalnie)” z formularza dodawania/edycji montażu.
- Instalatorzy nadal mogą być przypisywani później z właściwego widoku montażu; zapis istniejących przypisań nie jest czyszczony przez samo ukrycie sekcji.
- Nowy formularz desktop jest bardziej zwarty: niższe pola, mniejsze odstępy i krótsze pole komentarza administratora.
- Mobile pozostaje bez zmian.
- Dodano test regresyjny pilnujący braku sekcji instalatorów na desktopie i zachowania jej w mobile.

## 12.01
- Desktop: pełny NIP wyszukuje istniejącego kontrahenta tak samo jak w mobile i uzupełnia jego dane.
- Desktop: JobFormModal dostaje Supabase, dzięki czemu lookup kodu pocztowego rzeczywiście wykonuje zapytanie.
- Desktop: kod pocztowy wyszukuje się automatycznie po krótkiej pauzie i jest od razu widoczny w kontrolowanym polu.
- Mobile: zachowano lookup po NIP i automatyczny kod pocztowy; nowa regresja pilnuje obu wersji jednocześnie.
- Dodano test funkcjonalny NIP oraz precyzyjny test okablowania Supabase dla obu formularzy.

## 12.00
- Mobile: pole NIP w formularzu nowego montażu bierze udział w wyszukiwaniu kontrahenta.
- Dokładny 10-cyfrowy NIP automatycznie wiąże jednoznaczny wpis z kartoteki i uzupełnia nazwę/adres/dane kontaktowe.
- Podpowiedzi kontrahentów reagują także na wpisywany NIP.
- Zmiana NIP po ręcznym wyborze innego kontrahenta nie nadpisuje przypadkiem jego kartoteki.
- Dodano test regresyjny lookupu NIP.

## 11.99
- Mobile: naprawiono automatyczne uzupełnianie kodu pocztowego — JobFormModal dostaje teraz klienta Supabase.
- To usuwa przypadek, w którym formularz wyglądał poprawnie, ale lookup kończył się lokalnie bez wykonania zapytania.
- Dodano regresję sprawdzającą przekazanie Supabase do formularza mobile.

## 11.98
- Mobile: usunięto wszystkie mikrofony przy pojedynczych polach formularza; pozostaje tylko górny przycisk „Wprowadź głosowo”.
- Mobile: pola danych klienta, NIP, miejscowości i kodu pocztowego są niższe i bardziej zwarte.
- Mobile: kod pocztowy jest wyszukiwany automatycznie po krótkiej pauzie po wpisaniu miejscowości/adresu, bez konieczności opuszczania pola.
- Pole kodu pocztowego jest kontrolowane przez stan React, więc wynik lookupu pojawia się od razu.

## 11.97
- Automatyczny kod pocztowy działa także po wpisaniu samej znanej miejscowości: po nieudanym dopasowaniu pełnego adresu aplikacja korzysta z wcześniej uzupełnionych adresów WAWIS.
- Pełny adres nadal ma pierwszeństwo i jest sprawdzany przez GUGiK UUG.
- Jednorazowy backfill starych danych zakończony: wszystkie zapisane miejscowości w montażach, kontrahentach i ich adresach mają kod pocztowy.
- Tymczasowa tabela backfillu i rozszerzenie pg_net użyte do masowego uzupełnienia zostały usunięte.

## 11.96
- Mobile: pole NIP ma teraz tę samą wysokość co pozostałe pola formularza.
- Mobile: kolejność adresu to ulica i numer, a niżej miejscowość + kod pocztowy w jednym rzędzie.
- Desktop i mobile automatycznie dobierają kod pocztowy przez oficjalną usługę GUGiK UUG.
- Kod pocztowy jest nadal zgodny ze starym modelem danych: zapisuje się razem z miejscowością, ale w formularzu jest pokazany osobno.
- Integracja Fakturowni przesyła kod pocztowy do pola `post_code` i samą miejscowość do pola `city`.
- Produkcyjna baza starych adresów jest jednorazowo uzupełniana kodami pocztowymi na podstawie miejscowości oraz ulicy/numeru.

## 11.95
- Desktop: dodano w górnym pasku montażu przycisk „Wystaw fakturę”.
- Dane klienta są synchronizowane do Fakturowni przez bezpieczną Supabase Edge Function.
- Dopasowanie klienta korzysta najpierw z `external_id`, a następnie z NIP-u i e-maila, aby ograniczyć duplikaty.
- Token API Fakturowni pozostaje wyłącznie w sekretach Supabase i nie trafia do przeglądarki.
- Kliknięcie przycisku nie tworzy faktury automatycznie ani nie zmienia statusu „Faktura VAT”; otwierany jest formularz Fakturowni z przygotowanym klientem.

## 11.94
- Desktop i mobile: formularz montażu/klienta ma opcjonalne pole NIP.
- Wybranie kontrahenta wczytuje jego zapisany NIP; zmiana klienta czyści niepasujący NIP.
- NIP zapisuje się przy kontrahencie, bez duplikowania go w tabeli montaży.
- Administrator może aktualizować NIP; pracownik może uzupełnić brakujący NIP klienta powiązanego z montażem, ale nie może nadpisać istniejącego innego NIP-u.
- Dodano bezpieczny RPC `save_job_contractor_nip`; rola anonimowa nie ma prawa wykonania.
- Zmiana przygotowuje dane klienta pod późniejszą integrację z Fakturownia.pl; bez integracji GUS/Fakturowni w tej wersji.

## 11.93
- Protokół PDF ma mniejsze pionowe odstępy w sekcjach „Realizacja zlecenia” i „Potwierdzenie zapłaty”.
- Zmniejszono odstęp pod tabelą urządzeń, bez zmiany nagłówka i kodu QR.
- Informacje RODO i zagospodarowania odpadów zachowują 9,4 pt, a przy ryzyku przejścia podpisu na drugą stronę automatycznie schodzą do 8,9 pt lub 8,5 pt.
- Generator rezerwuje miejsce na „Potwierdzenie klienta”, aby gęste protokoły z większą liczbą urządzeń mieściły się na jednej stronie A4, gdy pozwala na to treść.

## 11.92
- Zakończenie zlecenia wymaga teraz co najmniej jednego rzeczywiście zapisanego urządzenia JW/JZ.
- Mobile: przy pustym montażu przycisk „Zakończ” jest zablokowany i pojawia się komunikat „Najpierw dodaj urządzenie (JW/JZ)”.
- Mobile: usunięto fałszywy zielony komunikat sugerujący komplet tabliczek przy braku urządzeń.
- Administrator nadal może zakończyć montaż bez zdjęć tabliczek, ale dopiero po zapisaniu urządzenia.
- Desktop i backend stosują tę samą blokadę; Supabase zwraca czytelny błąd `job_devices_missing` przy próbie obejścia UI.
- Migracja produkcyjna `require_device_before_completion_v1192` została zastosowana.

## 11.91
- Protokół mobilny: „Potwierdzenie zapłaty” jest teraz zawsze aktywne i nie ma już przełącznika „Dodaj / Dodane”.
- Przy tworzeniu lub ponownej edycji protokołu formularz płatności od razu pokazuje Sposób płatności, Kwotę i Datę zapłaty.
- Zapis protokołu wymaga teraz wyboru Gotówka albo Przelew.
- Gotówka nadal wymaga kwoty > 0, a Przelew może być zapisany bez kwoty.
- Bez zmian Supabase, RLS i PDF poza tym, że nowe/edytowane protokoły zawsze zapisują wybrany sposób płatności.

## 11.90
- Mobile: naprawiono freeze po wyjściu z protokołu, gdy blokada przewijania strony pozostawała na `body/html`.
- Wspólny mechanizm blokowania strony dla mobilnych modali ma teraz licznik aktywnych blokad; zagnieżdżony ekran podpisu nie może już przywrócić starego `position: fixed` po zamknięciu protokołu.
- Obsługa klawisza Escape została odseparowana od efektu blokady strony, więc zmiana callbacku `onClose` nie zakłada blokady ponownie.
- Dodano E2E sprawdzający, że po otwarciu podpisu, zapisaniu protokołu i zamknięciu protokołu `body` oraz `html` nie pozostają zablokowane.
- Bez zmian Supabase, RLS, PDF i danych klientów.

## 11.89
- Protokół mobilny: całkowicie usunięto z interfejsu pole `Rodzaj` oraz wybór `Zapłacono całość / Wpłacono zaliczkę`.
- Podsumowanie płatności na telefonie nie pokazuje już rodzaju płatności.
- PDF: usunięto pole `Rodzaj` z sekcji płatności oraz z tekstu potwierdzenia klienta.
- Formularz płatności zawiera tylko `Sposób płatności`, `Kwota` i `Data zapłaty`.
- Pole daty jest wyśrodkowane pionowo i poziomo oraz ma wymuszony ciemny kolor zamiast niebieskiego stylu iOS.
- Oznaczenie `zł` przy kwocie zostało lekko obniżone.
- Bez zmian bazy i RLS; techniczne pole `payment_kind` pozostaje wyłącznie dla zgodności istniejącego schematu i nie jest widoczne w aplikacji ani PDF.

## 11.88
- Protokół mobilny: w sekcji płatności jako pierwsze jest teraz pole `Sposób płatności` z wyborem `Gotówka` / `Przelew`.
- Dla nowej płatności nie ma domyślnie zaznaczonej gotówki — monter świadomie wybiera sposób płatności.
- Pole `Kwota` znajduje się bezpośrednio pod sposobem płatności i oba pola zajmują pełną szerokość formularza.
- `Rodzaj` oraz `Data zapłaty` pozostają niżej, obok siebie.
- Bez zmian Supabase, RLS i PDF; obowiązują zasady 11.87: gotówka wymaga kwoty, przelew może być bez kwoty.

## 11.87
- Protokół mobilny: lista sposobów płatności została ograniczona do `Gotówka` i `Przelew`; usunięto `Karta` i `BLIK`.
- Przy `Przelewie` kwota jest opcjonalna. Puste pole albo wpisane `0` zapisuje brak kwoty (`NULL`), więc kwota nie jest pokazywana w podsumowaniu ani w PDF.
- Przy `Gotówce` kwota nadal musi być większa od zera.
- Desktopowy znacznik płatności pokazuje tylko `Gotówka`, `Przelew` albo `Nieokreślono`.
- Supabase: zaktualizowano constraint płatności tak, aby przelew mógł nie mieć kwoty i aby nowe płatności używały wyłącznie cash/transfer.

## 11.86
- Desktop / szczegóły montażu: obok znacznika `Faktura VAT` dodano znacznik `Płatność`, odczytywany bezpośrednio z danych zapisanych przez montera w protokole.
- `Gotówka` i `Przelew` mają czytelne, różne oznaczenia; brak zapisanej metody pokazuje `Nieokreślono`.
- Dla zgodności ze starszymi protokołami zachowano też poprawne wyświetlenie istniejących wartości `Karta` i `BLIK`, bez zmiany danych i bez zmiany formularza mobilnego.
- Bez zmian Supabase, RLS, Storage i logiki protokołu — desktop korzysta z istniejącego pola `jobs.payment_method`.

## 11.85
- Desktop / szczegóły montażu: przeniesiono klikany status `Faktura VAT` z sekcji `Klient` do górnego paska obok statusu zlecenia i daty montażu, w miejsce wskazane na ekranie.
- Zachowano dotychczasowe działanie: czerwony status oznacza `Niewystawiona`, zielony `Wystawiona`; kliknięcie nadal zapisuje zmianę w Supabase i od razu aktualizuje tabelę.
- Sekcja `Klient` wróciła do danych kontaktowych bez dodatkowej karty Faktura VAT.
- Zmiana wyłącznie w układzie desktopowym; bez zmian schematu bazy, RLS i funkcji mobilnej.

## 11.84
- Desktop / Montaże: dodano kolumnę `FV` z czerwonym kółkiem dla niewystawionej faktury VAT i zielonym dla wystawionej.
- W sekcji `Klient` administrator może kliknąć status `Faktura VAT` i przełączać `Niewystawiona / Wystawiona`; zapis jest trwały w Supabase i od razu aktualizuje tabelę.
- Pole i obsługa są wyłącznie w wersji desktopowej; mobilny payload i mobilny interfejs nie zostały zmienione.
- Dodano `jobs.vat_invoice_issued` z domyślną wartością `false` oraz admin-only RPC do zmiany statusu.
- Przy migracji 10 najnowszych zakończonych montaży według domyślnej kolejności desktopu pozostaje do ręcznego potwierdzenia, a wszystkie wcześniejsze zakończone montaże zostają oznaczone jako faktura VAT wystawiona.
- Dodano regresję 11.84 sprawdzającą UI desktop, brak pola na mobile, zapis RPC i regułę backfillu 10 najnowszych montaży.

## 11.83
- Tabliczki Rotenso: rozdzielono kod bazowy od rewizji. Nieznana jeszcze rewizja znanego modelu zachowuje dokładnie odczytane Rxx i nie dziedziczy EAN-u starszej wersji.
- Ścisły parser nie zamienia O/0, I/1, L/1, S/5 ani B/8. Tolerancyjne korekty OCR są oznaczane osobno i wymagają zgodnego wyniku co najmniej dwóch przebiegów przed automatycznym uznaniem.
- AI dostała zakaz zgadywania podobnych znaków, rewizji i mocy z samego numeru modelu. Nieznane znaki mają pozostać niepewne.
- Dla nowej rewizji parametry są dziedziczone tylko wtedy, gdy są identyczne we wszystkich znanych rewizjach danego kodu bazowego; przy różnicy pozostają puste i muszą pochodzić z tabliczki.
- Uzupełniono prefiks Aneru HP, poprawiono prefiks T jako Tenji oraz dodano Ukura H i Aneru HP do mobilnego katalogu wyboru.
- Walidacja Single uwzględnia potwierdzone wspólne agregaty: Teta/Teta Mirror, Elis/Elis Silver, Luve/Luve Black, Luve Pro/Luve Pro Black oraz Versu/Versu Cloth Stone/Versu Cloth Caramel. Versu Pure i Versu Mirror pozostają oddzielne.
- Oficjalne dane Roni R18 skorygowano bez zmiany EAN-ów: R35Xi/R35Xo = 3,4 kW, R50Xi/R50Xo = 5,1 kW. Korekta została zastosowana również w produkcyjnym katalogu Supabase.
- Dodano regresję dla wszystkich kodów bazowych katalogu z syntetyczną przyszłą rewizją R99: rewizja musi zostać zachowana, EAN ma pozostać pusty, a starsza rewizja nie może zostać podstawiona.
- Dodano regresje O/0 i X0/Xo: jeden skorygowany przebieg nie może automatycznie potwierdzić modelu.

## 11.82
- Protokół: przy chwilowym błędzie 5xx/timeout bezpieczne odczyty i idempotentny zapis płatności są automatycznie ponawiane jeden raz.
- Protokół: po naciśnięciu „Zapisz protokół” aplikacja natychmiast pokazuje etap operacji: płatność, tworzenie PDF i zapis PDF.
- Upload PDF nie jest ślepo ponawiany; dotychczasowe sprawdzenie niejednoznacznego zapisu pozostaje aktywne.
- Tabliczki: przy słabym lokalnym OCR uruchamiany jest bezpieczny fallback AI; akceptacja wymaga dokładnego modelu z katalogu i numeru seryjnego.
- Produkcyjny centralny katalog Rotenso zsynchronizowano do 215 zweryfikowanych rekordów.
- Dodano regresje dla retry, postępu zapisu protokołu i fallbacku tabliczki.

## 11.81
- Naprawiono przewijanie mobilnego protokołu klienta na iPhonie: przewija się teraz treść protokołu, a nie strona aplikacji pod pełnoekranowym oknem.
- Nagłówek oraz dolne przyciski protokołu pozostają stabilne, a tło jest blokowane na czas otwartego protokołu.
- Dodano test regresyjny pilnujący właściwego kontenera przewijania i blokady tła.

## 11.80
- Mobile-only: pełnoekranowy podgląd zdjęcia obsługuje pinch-to-zoom od 100% do 400%.
- Po powiększeniu zdjęcie można przesuwać jednym palcem; zmiana zdjęcia automatycznie resetuje zoom do 100%.
- Dodano przyciski − / + i wskaźnik procentowy; dotknięcie procentu przywraca 100%.
- Podwójne stuknięcie przełącza szybkie powiększenie do 250% i powrót do 100%.
- Podczas powiększenia boczne strefy przechodzenia między zdjęciami są wyłączone, żeby gest przesuwania nie zmieniał zdjęcia.
- Zachowano blokadę przewijania strony pod podglądem; zoom dotyczy wyłącznie zdjęcia, a nie całej aplikacji.
- Desktopowy PreviewModal i desktopowe style zdjęć nie zostały zmienione.
- Dodano smoke oraz rozszerzono mobilny E2E podglądu zdjęć o kontrolę zoomu.

## 11.79
- Audyt Kontrahentów / etap 6: wdrożono wyłącznie K12. K14 został świadomie wyłączony z zakresu — bez blokad transakcyjnych i bez nowych UNIQUE dla telefonu/e-maila/NIP.
- Ujednolicono normalizację tożsamości w desktop/mobile z istniejącym SQL: trim, redukcja wielokrotnych białych znaków i lowercase; polskie znaki pozostają częścią tożsamości, więc np. `Górski` i `Gorski` nie są automatycznie tym samym kontrahentem.
- Dodano osobną, łagodną normalizację wyszukiwania: ignoruje wielkość liter, nadmiarowe spacje i polskie znaki, dzięki czemu wyszukiwanie `Gorski` może znaleźć `Górski` bez uznawania ich za duplikat.
- Telefon jest normalizowany jednolicie w JS i SQL: polskie 9 cyfr, `48...`, `+48...` i `0048...` dają ten sam klucz `+48...`. Numery zagraniczne z jawnym `+` lub `00` zachowują kod kraju; numerów bez jednoznacznego prefiksu nie obcinamy ani nie zgadujemy.
- E-mail jest porównywany po trim + lowercase, NIP po samych cyfrach.
- Mobile i desktop wyszukują również po wszystkich dodatkowych adresach kontrahenta, nie tylko po adresie głównym.
- Zmieniono `normalize_contractors_phone(text)` i przebudowano zależny indeks `contractors_phone_lookup_idx`.
- Analiza produkcji przed migracją: 567 rekordów z telefonem, 6 istniejących grup współdzielonych numerów; nowa normalizacja nie tworzy dodatkowych grup konfliktowych.
- Dodano regresję K12 z identycznymi fixture dla desktop/mobile oraz statyczną kontrolę migracji SQL.

## 11.78
- Audyt Kontrahentów / etap 5: zamknięto K16, K19 i K21.
- K16 mobile: po rozwinięciu zapisanego kontrahenta aplikacja pobiera pełną listę urządzeń z istniejącego `admin_get_contractor_devices`, więc widoczne są również urządzenia `manual_import`, nie tylko urządzenia wyprowadzone z montaży.
- Odczyt urządzeń wykonywany jest wyłącznie dla aktualnie rozwiniętego klienta. Wynik jest związany z `contractorId`; przy błędzie pokazany jest jawnie oznaczony fallback z montaży.
- K19 desktop/mobile: katalog zachowuje poprzednią poprawną listę podczas odświeżania i po błędzie. Widoczny jest czas ostatniego udanego odczytu oraz ostrzeżenie „Dane mogą być nieaktualne”.
- Mobile otrzymał jawny przycisk „Odśwież”. Udany odczyt panelu aktualizuje również katalog używany przez formularz montażu; wejście do panelu może od razu wykorzystać snapshot już załadowany w App.
- K21: usunięto mieszanie limitowanego RPC z offsetowym SELECT-em o innym porządku. Nowy admin-only `admin_get_contractors_catalog()` zwraca cały katalog jako jeden atomowy JSON snapshot z kanonicznym porządkiem `lower(company_name), created_at DESC, id`.
- Dzięki pojedynczej wartości JSONB kompletność nie zależy od limitu 1000 wierszy PostgREST; eksport, liczniki i lokalna analiza duplikatów korzystają z pełnego katalogu zwróconego przez ten sam loader.
- Zachowano bezpieczny fallback do starego RPC wyłącznie na krótkie okno wdrożenia/rollbacku. Bez zmian RLS; nowy RPC nadal wymaga roli Administrator przez `current_user_is_admin()`.
- Dodano regresję K16/K19/K21 dla 1345 rekordów, braku offsetowego SELECT-u, manual_import i synchronizacji stanu App/panel.

## 11.77
- Audyt Kontrahentów / etap 4: zamknięto K13 i K11.
- K13 desktop: przy edycji istniejącego kontrahenta wspólny telefon lub e-mail jest teraz ostrzeżeniem, a nie blokadą zapisu. Tworzenie nowego kontrahenta zachowuje dotychczasową blokadę duplikatów.
- Przy edycji istniejącego kontrahenta blokujący pozostaje konflikt nazwy; telefon, e-mail i NIP są ostrzeżeniem. Tworzenie nowego rekordu nadal zachowuje pełną kontrolę duplikatów; nie osłabiono unikalności nazwy ani ochrony INSERT.
- Produkcyjny backend sprawdzono read-only: trigger duplikatów zwraca UPDATE bez blokady kontaktu, a unikalny indeks nazwy pozostaje aktywny.
- K11 desktop/mobile: import XLSX rozpoznaje eksportowaną kolumnę Status i zachowuje Aktywny/Nieaktywny; plik bez kolumny Status zachowuje kompatybilne domyślne true.
- Nieznany/pusty Status przy istniejącej kolumnie oraz błędny lub nietablicowy Adresy (JSON) są raportowane jako błąd konkretnego wiersza zamiast cichego pominięcia.
- Sformatowane, ale puste wiersze są odrzucane przed dodaniem wartości domyślnych.
- Parser zachowuje rzeczywisty numer wiersza z arkusza XLSX, także przy nieciągłych/pustych wierszach.
- Dodano smoke K11/K13 i E2E round-trip eksport→import dla desktopu i mobile. Bez migracji Supabase i bez zmian RLS.

## 11.76
- Audyt Kontrahentów / etap 3: K1 + K2 + K17 oraz decyzja biznesowa dla K23.
- K1 mobile: pełna edycja montażu zachowuje `contractor_address_id`; zmiana telefonu lub innych niezwiązanych pól nie przepina adresu dodatkowego na główny ani nie usuwa powiązania.
- Mobile przy świadomym wyborze kontrahenta zapisuje ID jego wybranego adresu; karta pozwala przełączyć się pomiędzy zapisanymi adresami. Historyczny montaż bez ID adresu pozostaje historycznym snapshotem i nie jest automatycznie dopinany do adresu głównego.
- K2: edycja urządzenia pochodzącego z montażu aktualizuje wyłącznie pola urządzeń oraz jawnie zmienioną datę montażu. Nie wysyła już nazwy klienta, telefonu, e-maila, miasta, ulicy ani lokalizacji z głównej karty kontrahenta.
- Próba zmiany kontrahenta urządzenia powiązanego z montażem jest odrzucana; zmianę właściciela należy wykonać na samym montażu.
- K17: drugi i kolejne wiersze fallbacku zachowują `source_job_id` z sufiksem `::device-N`, więc edycja urządzenia nr 2 nie trafia już w urządzenie nr 1.
- K23: zgodnie z decyzją biznesową okres przypomnień serwisowych jest stały i wynosi dokładnie 5 lat. Produkcyjny odczyt przed zmianą potwierdził, że wszystkie 146 montaży i 718 urządzeń mają już wartość 5.
- Aplikacja wysyła jawnie `p_service_reminder_years=5`, a migracja 11.76 blokuje w bazie inne wartości dla `jobs` i `devices` oraz wymusza 5 w `admin_upsert_device`.
- Dodano regresję etapu 3. Zmiana nie rozszerza RLS ani uprawnień.

## 11.75
- Audyt Kontrahentów / etap 2: zamknięto K8, K9 i K15 — ochrona draftu oraz odpowiedzi asynchronicznych.
- K8 desktop: odświeżenie montaży lub katalogu nie nadpisuje już aktywnego, niezapisanego formularza kontrahenta; draft jest inicjalizowany przy wejściu w edycję i pozostaje własnością użytkownika do zapisu/anulowania.
- K9 desktop/mobile: zapis i usuwanie unieważniają odczyty rozpoczęte przed mutacją. Po potwierdzonej mutacji lokalny wynik jest zachowywany i wykonywany jest jeden kontrolowany świeży odczyt; spóźniona odpowiedź nie może cofnąć UI.
- K15 desktop: zdalna lista urządzeń jest przypisana do konkretnego contractorId i ma jawny status idle/loading/ready/error. Po przełączeniu A→B urządzenia A natychmiast znikają i nie mogą zostać otwarte pod klientem B.
- Pusta poprawna odpowiedź urządzeń jest traktowana jako prawidłowe „0 urządzeń”; fallback z montaży jest używany dopiero przy rzeczywistym błędzie odczytu dla bieżącego klienta.
- Zachowano istniejącą ochronę przed odpowiedziami po zmianie konta i odmontowaniu komponentu.
- Dodano smoke regresyjny K8/K9/K15 oraz włączono go do grup desktop i mobile. Bez migracji Supabase i bez zmian RLS.

## 11.74
- Audyt Kontrahentów / K6: usuwanie wpisu `job-derived` nie kasuje już plików zdjęć przed potwierdzeniem usunięcia zlecenia.
- Kontrahenci desktop i mobile korzystają teraz z istniejącego produkcyjnego RPC `admin_delete_jobs_recoverable` z `p_only_unlinked=true`; warunek „montaż nadal bez kontrahenta” jest sprawdzany po stronie bazy.
- Zwykłe „Usuń kartę” w module Montaże również korzysta z tej samej odzyskiwalnej ścieżki RPC zamiast bezpośredniego DELETE.
- Pliki `job-photos` nie są usuwane podczas kasowania karty: trigger `archive_job_before_delete` zapisuje snapshot karty i rekordów zdjęć w prywatnym koszu, więc Storage musi pozostać dostępny do pełnego przywrócenia.
- Usunięto zależność kasowania wpisu z Kontrahentów od lokalnie załadowanej listy `jobs[].photos`.
- Produkcję sprawdzono read-only: RPC, trigger archiwizujący i polityka `retained_job_files_delete` są aktywne; legacy permissive policy dla DELETE zdjęć nie występuje.
- Dodano regresje dla obu ścieżek usuwania. Bez migracji Supabase i bez zmian RLS.

## 11.73
- Mobile/iPhone: zablokowano ręczne pomniejszanie i powiększanie całego interfejsu — aplikacja pozostaje w skali 100%.
- Viewport używa teraz `minimum-scale=1.0`, `maximum-scale=1.0` i `user-scalable=no`, przy zachowaniu `viewport-fit=cover` dla safe-area.
- Mobilny root dopuszcza zwykłe przewijanie w osi X/Y, ale nie udostępnia gestu pinch-zoom; specjalne obszary (np. podpis) zachowują własne `touch-action`.
- Dodano regresję pilnującą stałej skali viewportu na mobile.
- Bez zmian w Supabase, RLS, Storage, Edge Functions i danych.

## 11.72
- Mobile/logowanie: po poprawnym Auth aplikacja od razu przechodzi do widoku i pokazuje jawny stan „Ładowanie danych…”, zamiast wyglądać jak pusta lub zawieszona podczas wolnej odpowiedzi Supabase.
- Gdy telefon ma już lokalny snapshot albo świeże dane, podczas odświeżania widzi „Odświeżanie danych…” i zachowuje poprzedni poprawny stan.
- Chwilowy błąd/timeout pobierania danych po logowaniu jest automatycznie ponawiany do 3 razy co 3 sekundy; w trakcie ponawiania bez danych wskaźnik ładowania pozostaje widoczny.
- Dopiero po wyczerpaniu automatycznych prób bez żadnych użytecznych danych pojawia się komunikat błędu; przy istniejących danych retry pozostaje cichy.
- Mobilny listener Auth nie uruchamia już drugiego pełnego odświeżenia po SIGNED_IN; logowanie i przywracanie sesji mają własne pojedyncze pobranie.
- Przywracanie istniejącej sesji również pokazuje stan ładowania i korzysta z tej samej automatycznej obsługi przejściowych błędów.
- Dodano regresję dla widocznego ładowania, cache-first, retry oraz braku podwójnego SIGNED_IN refresh.
- Bez zmian w Supabase, RLS, Storage, Edge Functions i schemacie bazy.

## 11.71
- Mobile/protokół: pracownik może utworzyć pierwszy protokół także dla starszego zakończonego montażu bez `jobs.installer_ids`.
- Dla historycznego zlecenia pole „Monterzy” jest odtwarzane lokalnie z dawnej reguły sprzed 11.68: główny monter + historyczne przypisania/viewers.
- Ten fallback działa zarówno przy pierwszym protokole, jak i przy ponownym podpisie, ale nie zapisuje `installer_ids` do tabeli `jobs`.
- Usunięto blokadę „Monterzy wymagają potwierdzenia” oraz blokadę przycisków podpisu i zapisu pierwszego protokołu.
- Produkcyjne RLS z 11.47 już dopuszcza pracownika zespołu do INSERT/UPDATE protokołu zakończonego montażu, więc nie jest potrzebna nowa migracja Supabase.
- Dodano regresję pilnującą, że historyczny pierwszy protokół nie zostanie ponownie zablokowany.
- Bez zmian w Storage, Edge Functions i schemacie bazy.

## 11.70
- Mobile: przy zakończonym montażu pracownika usunięto mylący tekst `Zakończone · tylko podgląd`; karta nadal chroni zakończone dane zlecenia, ale zapisany protokół pozostaje edytowalny, możliwy do ponownego podpisania i wydruku.
- Zielony status zapisanego PDF pokazuje teraz `Ostatnia wersja protokołu · data, godzina`, dzięki czemu `signed_at` jest jednoznacznie rozumiane jako czas ostatniego zapisu/podpisu, a nie pierwszego utworzenia rekordu.
- Bez zmian w Supabase, RLS, Storage i Edge Functions.

## 11.69
- Protokół PDF: przy 3 lub większej liczbie kompletów urządzeń sekcja „Urządzenia i tabliczki” automatycznie przechodzi na dwie kolumny.
- JW i JZ tego samego urządzenia zawsze pozostają w tej samej kolumnie; dla 1–2 kompletów zachowano dotychczasowy układ pełnej szerokości.
- Podział kolumn jest balansowany liczbą wierszy, dzięki czemu większa liczba jednostek zajmuje mniej wysokości i „Potwierdzenie klienta” pozostaje na pierwszej stronie A4.
- Dodano rzeczywisty test renderowania PDF z trzema kompletami JW/JZ i kontrolę jednej strony.
- Starszy, już zapisany protokół można normalnie drukować, pobierać i wysyłać bez ostrzeżenia „Monterzy wymagają potwierdzenia”.
- Pracownik mający dostęp do zakończonego montażu może od razu wejść w „Uzupełnij protokół”, zmienić dane protokołu i podpisać go ponownie — bez oczekiwania na potwierdzenie monterów przez administratora.
- Przy ponownym generowaniu starego protokołu lista monterów jest odtwarzana lokalnie według historycznej reguły sprzed 11.68 (główny monter + dawne przypisania), bez automatycznego zapisywania tej listy do `jobs.installer_ids`.
- Potwierdzenie `installer_ids` pozostaje wymagane tylko przy tworzeniu pierwszego protokołu dla starszego montażu, który nie ma jeszcze zapisanego PDF.
- Backend nie wymaga nowej migracji: produkcyjna reguła z 11.47 już pozwala każdemu pracownikowi zespołu ponownie zapisać protokół zakończonego montażu.
- Mobile: spóźniona odpowiedź pełnego odświeżenia nie może już skasować komentarzy i zdjęć szczegółów załadowanych w międzyczasie; domyka to automatyczne rozwijanie historii komentarzy w zakończonych montażach.
- Bez nowych zmian RLS, Storage i Edge Functions.

## 11.68
- Monterzy: dodano jawne pole biznesowe `jobs.installer_ids`; techniczny dostęp przez `job_access` nie oznacza już automatycznie, że dana osoba była monterem.
- Nowe montaże zapisują potwierdzoną listę monterów od razu. Dla starszych montaży dawne przypisania są tylko podpowiedzią i wymagają jawnego potwierdzenia przed utworzeniem lub ponownym podpisaniem protokołu.
- Protokół PDF używa wyłącznie potwierdzonej listy `installer_ids`; twórca lub osoba mająca sam dostęp techniczny nie trafia do pola „Monterzy”.
- Usunięcie osoby z listy monterów nie odbiera jej automatycznie technicznego dostępu do montażu.
- C7 / współbieżność: pełna edycja zapisuje tylko pola rzeczywiście zmienione względem snapshotu z chwili otwarcia formularza.
- Backendowy zapis `save_job_concurrent_v1168` blokuje wiersz, sprawdza wartości bazowe zmienianych pól i zwraca konflikt zamiast nadpisywać świeższą zmianę z innego telefonu/desktopu.
- Dane montażu i zmiana listy monterów są zapisywane w jednej transakcji; desktopowy OCR urządzeń korzysta z tej samej kontroli konfliktu.
- Dodano czytelny komunikat konfliktu oraz regresję dla różnych pól, tego samego pola, technicznego dostępu i protokołu.
- Migracja produkcyjna: `job_installers_concurrency_v1168`. Bez zmian polityk RLS.

## 11.67
- C6 / desktop i mobile: po potwierdzonym INSERT nowego montażu błędy `job_access`, powiadomienia w aplikacji i PUSH nie są już zgłaszane jako błąd całego formularza.
- Nowy montaż zachowuje ID po sukcesie INSERT; etapy poboczne zwracają jawne ostrzeżenia. Dzięki temu ponowne kliknięcie „Zapisz” po awarii powiadomienia nie powinno tworzyć drugiego rekordu.
- Gdy nie uda się potwierdzić `job_access`, nie wysyłamy mylących powiadomień/PUSH i informujemy, że przypisania trzeba sprawdzić na istniejącym montażu.
- C8 / mobile: przed uploadem tabliczki wyliczana jest deterministyczna tożsamość i dokładna ścieżka Storage na bazie istniejącego mechanizmu upload key/fingerprint.
- Weryfikacja po timeout lub zakończeniu uploadu uznaje sukces tylko wtedy, gdy na serwerze istnieje dokładnie nowy plik; starsza tabliczka tej samej JW/JZ nie może już potwierdzić podmiany.
- Zachowano kolejkę offline, idempotentny upload i ponawianie bez tworzenia duplikatów.
- Bez migracji Supabase, zmian RLS, Storage i Edge Functions.

## 11.66
- Desktop i mobile: lista oraz odświeżenie pojedynczego montażu pobierają komplet istniejących pól płatności `payment_*`.
- Mobile/protokół: stary cache bez pól płatności jest doładowywany z `jobs` przed inicjalizacją formularza; brak pola nie jest już interpretowany jako „brak płatności”.
- Jeśli aktualnych danych płatności nie uda się pobrać, edycja/podpis protokołu pozostaje zablokowana zamiast tworzyć dokument na niepewnych danych.
- Po zapisaniu lub doładowaniu płatności aktualizowana jest zarówno otwarta karta montażu, jak i jego pozycja na liście.
- Zachowano istniejące znaczenie kwoty, rodzaju, sposobu i daty płatności; nie zmieniano mechanizmu podpisu ani przechowywania istniejących PDF.
- Bez migracji Supabase, zmian RLS, Storage i Edge Functions.

## 11.65
- Desktop i mobile: zapisany montaż korzysta z aktualnych pól `device_model` / `device_serial_number` jako źródła prawdy; stara lokalna tablica `job.devices` nie może już przesłonić świeżych danych z serwera.
- Świadomie wyczyszczone pola urządzeń pozostają puste i nie są odtwarzane ze starego cache ani samych tabliczek.
- Niezapisany formularz nadal używa lokalnej tablicy `devices`, więc bieżąca edycja wielu urządzeń i multisplitów pozostaje bez zmian.
- Edycja istniejącego montażu blokuje usunięcie JW ze środka listy; można usuwać tylko ostatnią JW, z dotychczasową kontrolą zapisanej tabliczki.
- Nowy, jeszcze niezapisany montaż nadal może usuwać JW ze środka i przenumerować lokalne dokumenty.
- Bez migracji Supabase, zmian RLS, Storage i Edge Functions.

## 11.64
- Mobile/offline: pełna edycja montażu bez internetu nie jest już zapisywana pozornie jako same urządzenia. Formularz pozostaje otwarty z wpisanymi danymi i informuje, że pełny zapis wymaga połączenia.
- Kolejka urządzeń i tabliczek offline nadal działa w trybie `serialOnlyMode`; chwilowy błąd sieci przy pełnej edycji nie zamienia się już w częściowy sukces.
- Konflikt statusu offline nie nadpisuje już karty odrzuconą lokalną wartością. Aplikacja przywraca potwierdzony stan serwera, a dla starszych wpisów bez zapisanego stanu serwera wraca do wartości bazowej.
- Synchronizacja zwraca identyfikatory montaży z konfliktem, odświeża ich podsumowania i pokazuje na karcie jasny komunikat o konflikcie.
- Bez zmian w Supabase, RLS, Storage, Edge Functions i schemacie bazy.

## 11.63
- PUSH / iPhone PWA: kliknięcie powiadomienia o konkretnym montażu otwiera ten montaż również wtedy, gdy aplikacja była już uruchomiona w tle na innym ekranie.
- Service Worker wysyła do aktywnego okna komunikat `WAWIS_OPEN_JOB` z `jobId`, a nawigacja URL pozostaje dodatkowym fallbackiem.
- Wznowienie aktywnego okna wykonuje nawigację przed `focus()`, a bezpośrednia wiadomość do aplikacji zabezpiecza przypadki, w których iOS nie wykona `navigate()`.
- Ujednolicono nazwę cache Service Workera do wersji 11.63 i rozszerzono smoke test deep-linków push.

## 11.62
- Protokół PDF: w polu „Monterzy” zamiast pełnych imion i nazwisk wyświetlane są wyłącznie inicjały przypisanych pracowników.
- Przykładowo: „Kacper Monterski” → „KM”, „Michał Instalator” → „MI”, „Piotr Wasik” → „PW”.
- Ta sama skrócona forma jest widoczna również w podglądzie protokołu przed zapisem.
- Bez zmian w danych zlecenia, przypisaniach pracowników, Supabase, RLS, zapisie protokołu i wysyłce e-mail.

## 11.61
- Mobile, edycja klienta: Administrator i Pracownik mogą zmieniać dane klienta w aktywnym montażu, a istniejąca kartoteka kontrahenta pozostaje podpięta i jest aktualizowana.
- Historyczny duplikat e-maila, telefonu lub NIP w bazie nie blokuje już aktualizacji istniejącego kontrahenta; blokada tworzenia nowych duplikatów nadal działa przy dodawaniu nowej kartoteki.
- Ręczna lub głosowa zmiana nazwy klienta podczas edycji nie odpina już `contractor_id`; dla starszych niepodpiętych montaży aplikacja bezpiecznie dopasowuje albo tworzy kontrahenta przez ograniczone RPC.
- Synchronizacja danych klienta z edytowanego montażu działa zarówno dla Administratora, jak i Pracownika, bez przyznawania bezpośredniego UPDATE do tabeli `contractors`.
- Unikalność nazwy kontrahenta pozostaje chroniona istniejącym indeksem; zmiana nie usuwa danych ani polityk RLS.

## 11.60
- Mobile, weryfikacja tabliczek Single: Teta i Teta Mirror są traktowane jako zgodne rodziny dla wspólnej jednostki zewnętrznej serii TO.
- Poprawiono fałszywą blokadę dla prawidłowych par Teta Mirror `TMxxXi + TOxxXo` oraz Teta `TAxxXi + TOxxXo`, niezależnie od tego, czy katalog opisze agregat TO jako „Teta”, czy „Teta Mirror”.
- Blokada niezgodnych rodzin pozostaje aktywna, np. Imoto + Ukura nadal nie może zostać potwierdzone jako poprawny zestaw Single.
- Bez zmian w Supabase, RLS, storage, OCR, zapisie zdjęć i protokole PDF.

## 11.59
- Zakończone montaże (mobile): sekcja „Monterzy” jest domyślnie zwinięta i można ją rozwinąć strzałką.
- Zakończone montaże (mobile): „Komentarze i pytania” są domyślnie zwinięte, gdy nie ma komentarzy; jeżeli komentarze istnieją, sekcja otwiera się automatycznie.
- Dla montaży aktywnych zachowanie sekcji „Monterzy” oraz „Komentarze i pytania” pozostaje bez zmian.

## 11.58
- Paliwo: dodano pojazd „Edward” bez numeru rejestracyjnego.
- Lista pojazdów i historia tankowań pokazują dla takiego pojazdu wyłącznie nazwę, bez pustego separatora „—”.
- Baza `fuel_vehicles` dopuszcza teraz `NULL` w `registration_number`; dotychczasowe numery rejestracyjne i ograniczenie unikalności pozostają bez zmian.
- Tankowania, przebieg, średnie spalanie i powiadomienia push działają dla „Edwarda” tak samo jak dla pozostałych pojazdów.

## 11.57
- Protokół PDF: w prawym górnym rogu nagłówka usunięto skrócone ID i datę „Podpisano”; w ich miejscu dodano czarno-białą kartę „Oceń nas w Google”.
- Kod QR jest generowany jako czysty, wektorowy wzór 49×49 z wysoką korekcją błędów i prowadzi do firmowego formularza opinii Google: `https://search.google.com/local/writereview?placeid=ChIJ5R1WPK4jF0cRPUfNSCXd1d4`.
- Sekcja „Realizacja zlecenia” pokazuje teraz tylko „Data montażu” i „Monterzy”; usunięto z PDF pola „Status”, „Zakończył” i „Zakończono”.
- Wysokość sekcji realizacji została zmniejszona z 64 do 42 pt, aby zostawić więcej miejsca dla większej liczby jednostek.
- Tekst „Potwierdzenie klienta” nadal korzysta z pełnej szerokości treści protokołu.
- Bez zmian w Supabase, RLS, zapisie protokołu, wysyłce e-mail i danych zlecenia.

## 11.56
- Mobile, protokół klienta: usunięto widoczne oznaczenie `PDF · Wersja testowa · <wersja>`.
- Udostępnianie protokołu używa teraz neutralnego tytułu `Protokół Wawis`.
- Mobile, szczegóły montażu: usunięto czerwony panel `Nie można zakończyć zlecenia`, listę brakujących JZ/JW i przycisk `Dodaj brakujące tabliczki`.
- Przycisk `Zakończ` nadal jest zablokowany, dopóki wymagane tabliczki nie są kompletne; zabezpieczenie logiczne po stronie akcji pozostaje bez zmian.
- Wejście do kreatora tabliczek odbywa się przez istniejący przycisk `Tabliczki`.
- Zaktualizowano smoke i E2E, aby wymagały braku czerwonego panelu oraz zachowania blokady zakończenia.
- Bez zmian w Supabase, RLS, danych i układzie PDF.

## 11.55
- Mobile, podpis klienta: canvas korzysta z rozdzielczości Retina co najmniej 2× i do 4× `devicePixelRatio`, dzięki czemu kreska jest ostrzejsza na iPhonie.
- Ruch palca wykorzystuje `getCoalescedEvents()` tam, gdzie Safari je udostępnia, więc szybkie ruchy nie gubią punktów.
- Zamiast prostych odcinków podpis jest rysowany krzywymi kwadratowymi Béziera przez punkty pośrednie, co usuwa kanciaste załamania.
- Grubość kreski zmienia się łagodnie zależnie od prędkości ruchu i nacisku, z zachowaniem bezpiecznego zakresu 1,65–3,25 CSS px.
- Przy eksporcie przycinania zachowywane są delikatne piksele antyaliasingu do progu 252, a skalowanie obrazu działa w jakości `high`.
- Kliknięcie/kropka bez ruchu również jest poprawnie rejestrowane.
- PDF, zapis protokołu, Supabase, RLS i wysyłka e-mail pozostają bez zmian.

## 11.54
- Mobile, protokół klienta: poprawiono właściwe zachowanie po `Uzupełnij protokół`.
- Po rozbudowaniu formularza sekcja `Potwierdzenie klienta` jest przewijana przez `scrollIntoView` tak, aby jej dolna krawędź była widoczna tuż nad przyklejonym dolnym paskiem przycisków.
- Wysokość sticky footera jest mierzona w runtime; do przewinięcia dodawany jest 16 px zapasu, dzięki czemu dół karty nie chowa się pod przyciskami.
- Pozycja jest ponawiana po 140 ms, aby iOS/Safari nie cofnęły jej podczas końcowego układania formularza.
- Test E2E nie sprawdza już sztucznego `scrollTop`; sprawdza bezpośrednio geometrię: dół sekcji ma znajdować się 10–24 px nad górną krawędzią footera.
- Bez zmian w PDF, podpisie klienta, Supabase, RLS i e-mailu.

## 11.53
- Mobile, protokół klienta: po `Uzupełnij protokół` docelowa pozycja to 50 CSS px przed absolutnym końcem przewijania.
- Porównanie dwóch zrzutów użytkownika wykazało stałe przesunięcie treści o 123 px obrazu, co odpowiada około 50 CSS px na iPhonie.
- 11.52 jechała do maksymalnego `scrollTop`, dlatego pierwsze zdjęcie nadal różniło się od ręcznie ustawionej pozycji z drugiego zdjęcia.
- Regresja E2E wymaga teraz dokładnie tej pozycji, zamiast absolutnego dołu.
- Bez zmian w PDF, podpisie klienta, Supabase, RLS i e-mailu.

## 11.52
- Mobile, protokół klienta: po naciśnięciu `Uzupełnij protokół` formularz jest przewijany do absolutnego dołu.
- Aplikacja po przebudowaniu widoku wybiera ten element, który faktycznie ma największy możliwy zakres przewijania: modal albo overlay Safari.
- Pozycja końcowa jest ustawiana ponownie po krótkim opóźnieniu, aby iOS scroll anchoring nie cofnął formularza z dołu.
- Regresja E2E wymaga teraz, aby po `Uzupełnij protokół` `scrollTop` był równy maksymalnemu możliwemu przewinięciu.
- Bez zmian w PDF, podpisie klienta, zapisie protokołu, Supabase, RLS i wysyłce e-mail.

## 11.51
- Mobile, protokół klienta: po naciśnięciu `Uzupełnij protokół` pozycja przewinięcia jest stabilizowana po przebudowaniu formularza.
- Ekran cofa się o rzeczywistą wysokość nagłówka kreatora (około 48 px na iPhonie), co odpowiada docelowemu układowi ze zgłoszenia zamiast zatrzymywać się zbyt nisko.
- Korekta wykonywana jest po dwóch klatkach renderowania i bez animacji, żeby iOS nie nadpisywał pozycji podczas zmiany wysokości formularza.
- Dodano regresję E2E kontrolującą zmianę `scrollTop` przy przejściu z zapisanego protokołu do edycji.
- Bez zmian w PDF, podpisie klienta, zapisie protokołu, Supabase, RLS i wysyłce e-mail.

## 11.50
- Naprawiono fałszywy zielony status `Potwierdzone 2/2` na desktopowej liście Montaże po wcześniejszym usunięciu urządzeń/tabliczek.
- Przy pełnym odświeżeniu poprawna pusta odpowiedź z Supabase jest teraz stanem autorytatywnym i czyści stare `nameplatePhotosMeta` oraz `nameplateVerifications` z lokalnej migawki.
- Stary status jest zachowywany tylko wtedy, gdy zbiorczy odczyt tabliczek jest jeszcze w toku albo chwilowo niedostępny; po prawidłowej odpowiedzi serwera cache nie może już przywrócić usuniętych urządzeń.
- Naprawiono również możliwość pozostania starej flagi brakującej tabeli ręcznych potwierdzeń po późniejszym prawidłowym odczycie.
- Dodano regresję 11.50: cache 2/2 + autorytatywna pusta odpowiedź serwera musi dać pustą listę statusu.

## 11.49
- Po potwierdzeniu działania druku PDF przez Phomemo dodano niewielki bezpieczny margines wydruku.
- Cała zawartość każdej strony PDF jest skalowana do 98% i pozostaje wyśrodkowana na prawdziwej stronie A4.
- Daje to około 3 mm dodatkowego zapasu u góry i u dołu oraz około 2 mm po bokach, bez zmiany układu dokumentu.
- Celem jest usunięcie delikatnego obcięcia górnej i dolnej krawędzi widocznego na wydruku M832.
- Ścieżka 11.48 pozostaje bez zmian: `Drukuj protokół` nadal otwiera prawdziwy PDF w podglądzie iOS/Safari, a nie PNG.

## 11.48
- Zmieniono mobilną akcję `Drukuj protokół`: zamiast konwertować PDF do PNG i wysyłać obraz przez Web Share, aplikacja otwiera zapisany protokół jako prawdziwy plik PDF w osobnym podglądzie iOS/Safari.
- PDF jest otwierany przez krótko ważny podpisany adres prywatnego pliku z bucketu `job-protocols`; plik nie staje się publiczny.
- Okno podglądu otwierane jest bezpośrednio po kliknięciu, zanim aplikacja pobierze podpisany URL, dzięki czemu iOS nie powinien blokować go jako popupu.
- Celem testu jest uzyskanie tego samego systemowego arkusza udostępniania, w którym Phomemo pojawia się dla PDF otwartego z aplikacji Pliki.
- `Zapisz PDF w telefonie` i wysyłka e-mail pozostają bez zmian. Stary renderer PNG pozostaje w kodzie jako funkcja techniczna, ale `Drukuj protokół` go nie wywołuje.
- Bez zmian w Supabase schema/RLS, samym PDF-ie i danych klienta.

## 11.47
- Naprawiono ponowne podpisanie istniejącego protokołu przez innego pracownika zespołu.
- RLS wcześniej pozwalał zapisać protokół tylko administratorowi albo pracownikowi zapisanym w `jobs.completed_by`; UI jednocześnie pozwalał wszystkim pracownikom otwierać zakończone montaże i wejść w ponowny podpis.
- `current_user_can_finalize_job()` nadal wymaga statusu `Zakończone`, ale nie wymaga już zgodności z `completed_by`.
- UPDATE istniejącego `job_protocols` jest dozwolony każdemu pracownikowi zespołu dla zakończonego montażu; nowa wersja protokołu zostaje przypisana do aktualnie zalogowanego pracownika.
- Polityka Storage korzysta z tej samej funkcji, więc ponowny upload PDF nie kończy się już `new row violates row-level security policy for table objects`.
- Migracja `protocol_resign_shared_staff_v11.47` została zastosowana produkcyjnie i zweryfikowana na dokładnym przypadku Kacper → montaż zakończony przez Michała.

## 11.46
- Druk do Phomemo nadal używa wyłącznie PNG; PDF pozostaje tylko źródłem zapisanym w WAWIS.
- Po potwierdzeniu w Phomemo, że PNG 1800 px otwiera się jako 115 × 163 mm, szerokość renderowanego PNG zwiększono do 3307 px przy zachowaniu starego renderera PNG z 10.59.
- Współczynnik wynika bezpośrednio z ekranu Phomemo: 210 / 115 ≈ 1,826; 1800 × 1,826 ≈ 3287 px. Używamy 3307 px, aby trafić w pełną szerokość A4 z niewielkim zapasem.
- Nie przywrócono ścieżki PDF do udostępniania; do navigator.share trafia jeden plik image/png.
- Bez zmian w protokole PDF, Supabase, RLS, Storage i danych klientów.

## 11.45
- Cofnięto błędną próbę druku PDF z 11.44. Phomemo M832 nie jest dostępne w menu iPhone'a dla PDF.
- Przywrócono dokładną ścieżkę druku PNG z wersji 10.59, zamiast kolejnych wariantów opartych na nowych założeniach.
- `Drukuj protokół` ponownie pobiera zapisany PDF, renderuje go do pojedynczego PNG 1800 px szerokości i udostępnia wyłącznie ten obraz do Phomemo.
- Przywrócono także dokładny sposób renderowania strony przez osobny canvas, bez optymalizacji dodanej później dla dokumentu jednostronicowego.
- Testy blokują powrót do ścieżki PDF oraz wymagają identycznego mechanizmu PNG jak w działającym wydaniu 10.59.
- Bez zmian w treści protokołu PDF, Supabase, RLS, Storage i danych klientów.

## 11.44
- Naprawiono druk pełnej strony A4 w Phomemo M832 przez zmianę podstawowej ścieżki z obrazu PNG na oryginalny zapisany PDF A4.
- `Drukuj protokół` pobiera zapisany PDF i przekazuje go do menu udostępniania iPhone'a jako plik `application/pdf` z nazwą `.pdf`.
- Phomemo otwiera dokument w trybie drukowania dokumentów, dzięki czemu nie osadza protokołu jako mniejszego obiektu około 115 × 163 mm wewnątrz strony A4.
- Konwersja PDF → PNG pozostaje wyłącznie awaryjnym fallbackiem dla urządzeń, które nie potrafią udostępnić PDF.
- Test zapisu protokołu wymusza teraz PDF jako pierwszą metodę i blokuje przypadkowy powrót do PNG jako ścieżki podstawowej.
- Bez zmian w samym PDF protokołu, Supabase, RLS, Storage, danych klientów i podpisach.

## 11.43
- Naprawiono regresję wydruku protokołu w Phomemo M832 widoczną jako około 115 × 163 mm zamiast pełnego A4.
- Przywrócono sprawdzony wcześniej rozmiar renderowanego obrazu 1800 px; ten wariant był używany, gdy pojedynczy obraz trafiał do Phomemo jako pełnowymiarowy wydruk.
- Usunięto błędne założenie z testu, że fizyczny rozmiar w Phomemo można wyliczyć z pikseli przy stałym 400 DPI; Phomemo skaluje importowany obraz po swojemu.
- Test pilnuje teraz rozmiaru wejściowego 1800 px i proporcji A4, a nie sztucznego przeliczenia DPI.
- PDF pozostaje bez zmian; zmiana dotyczy wyłącznie obrazu PNG tworzonego do drukowania w Phomemo.
- Bez zmian w Supabase, RLS, Storage, PUSH i danych klientów.

## 11.42
- Naprawiono zapis protokołu na koncie pracownika po błędzie `AbortError: Supabase request timeout after 12000 ms`.
- Zwykłe requesty REST do Supabase nie są już globalnie przerywane po 12 s; limit 45 s wraca dla REST, 6 s pozostaje dla podpisywania zdjęć, a 30 s dla transferu Storage.
- Zapis protokołu bez włączonego potwierdzenia zapłaty pomija pusty UPDATE zakończonego zlecenia.
- Przy rzeczywistej zmianie płatności pracownik, który zakończył zlecenie, może zapisać wyłącznie pola płatności; trigger nadal blokuje zmianę pozostałych pól zakończonej karty.
- Surowy timeout Supabase jest mapowany na czytelny komunikat i diagnostykę `protocol.save.timeout`.
- Dodano regresje timeoutu REST oraz zapisu protokołu bez płatności.

## 11.41
- W zwykłej edycji danych klienta na koncie pracownika usunięto sekcję „Urządzenia w montażu”; urządzenia i tabliczki pozostają dostępne przez osobny przycisk „Tabliczki”.
- Administrator nadal zachowuje pełną sekcję urządzeń podczas edycji montażu.
- Poprawiono wiersz „Data utworzenia” w mobilnych szczegółach pracownika: etykieta ma osobną szerszą kolumnę, a data jest wyrównana do prawej i nie nachodzi na napis.
- Dodano regresje pilnujące obu zmian.
- Bez zmian Supabase, RLS, Storage i Edge Functions.

## 11.40
- Pracownik mobilny może otworzyć edycję aktywnego montażu i uzupełnić lub poprawić dane klienta: nazwę, telefon, e-mail, miejscowość oraz ulicę/numer.
- Edycja pracownika nadal nie udostępnia pól administratora; zapis pracownika nie wysyła pól takich jak komentarz administratora, główny monter ani ustawienia administracyjne SMS.
- Zakończone zlecenia pozostają zablokowane dla edycji pracownika, aby zapisany protokół PDF nie rozjechał się z danymi po podpisie.
- Naprawiono pomniejszony wydruk protokołu w Phomemo M832: obraz drukowany ma szerokość 3307 px, co odpowiada 210 mm przy 400 DPI i przywraca pełny format A4 210 × 297 mm.
- Jednostronicowy protokół A4 renderuje się bez dodatkowego dużego canvasa, aby ograniczyć zużycie pamięci podczas przygotowania wydruku.
- Rozszerzono regresje o widoczność edycji klienta dla pracownika oraz fizyczny rozmiar A4 obrazu przekazywanego do Phomemo.
- Bez zmian w schemacie Supabase, RLS, Storage i Edge Functions.

## 11.39
- Naprawiono ryzyko wysypania karty Safari podczas mobilnego odczytu tabliczki znamionowej.
- Czytnik kodów nie utrzymuje już jednocześnie pełnego zestawu dużych canvasów podczas prostowania i kolejnych wariantów obrazu.
- Mobilny odczyt kodów i lokalny OCR pracują na obrazie ograniczonym do 1800 px.
- OCR numeru seryjnego i modelu przygotowuje kolejne kadry dopiero w momencie danego przebiegu zamiast trzymać wszystkie duże obrazy naraz.
- Bufor kadrowania zdjęcia jest zwalniany natychmiast po zapisaniu wykadrowanego pliku.
- Zachowano pełną logikę rozpoznawania EAN/SN/modelu, walidację JZ/JW oraz fallback AI.
- Dodano test skali pamięciowej: zdjęcie 8064×6048 nie może tworzyć mobilnego canvasa większego niż 1800 px.
- Analiza incydentu: nowe zlecenie utworzone przez Michała zapisało się w bazie, ale nie powstał żaden rekord zdjęcia tabliczki i nie dotarł żaden event diagnostyczny z jego konta, co jest zgodne z ubiciem karty Safari przed zapisem/telemetrią.

## 11.38
- W mobilnym kroku 2 dla Single sekcje tabliczek JZ i JW zostały przeniesione nad dane urządzenia.
- Po wykonaniu i potwierdzeniu zdjęć użytkownik widzi poniżej pola Marka i Model, które mogą zostać automatycznie uzupełnione przez odczyt tabliczki.
- Pole „Moc” zostało usunięte z mobilnego ekranu danych urządzenia; odczytany model nadal może zawierać moc, np. „Imoto 3,5 kW (I35Xo R14)”.
- Ten sam układ „tabliczka najpierw, dane niżej” zastosowano w ekranie pojedynczej jednostki Multi.
- Ręczna korekta Marka/Model pozostaje dostępna jako awaryjna ścieżka.
- Walidacja zgodności modeli JZ/JW w Single z 11.37 pozostaje aktywna.

## 11.37
- Dla urządzeń typu Single dodano kontrolę zgodności rodziny modelu między JZ i JW.
- Zestaw z różnymi rodzinami, np. JZ Imoto + JW Ukura, nie może zostać potwierdzony jako poprawny Single.
- Przy drugim zdjęciu tabliczki aplikacja pokazuje czerwony komunikat o niezgodnym zestawie i blokuje „Potwierdź”.
- Przy zapisie całego kreatora wykonywana jest druga kontrola, która blokuje także starsze lub ręcznie zmienione niespójne dane.
- Multi-split pozostaje bez zmian — różne modele JW i osobny agregat JZ są nadal dozwolone.
- Dodano test logiki oraz E2E sprawdzający, że Imoto + Ukura nie może zostać zapisane jako Single.

## 11.36
- Pod tytułem „Sprawdź tabliczkę” dodano krótki, mocno wyróżniony opis wymaganej jednostki.
- Dla JZ ekran pokazuje: „Zdjęcie tabliczki JZ — jednostka zewnętrzna”.
- Dla JW ekran pokazuje: „Zdjęcie tabliczki JW — jednostka wewnętrzna”.
- Napis jest większy i bardziej kontrastowy niż w 11.35, ale bez dodatkowej długiej instrukcji, więc ekran pozostaje kompaktowy.
- Test E2E kontroluje treść, wielkość wyróżnionej informacji oraz brak dodatkowego przewijania.

## 11.35
- Mobilny ekran „Sprawdź tabliczkę” został przeniesiony z ciemnego motywu na jasny, zgodny z resztą aplikacji.
- Zmniejszono tytuł i podtytuł, przycisk zamknięcia, badge metody odczytu oraz podgląd zdjęcia.
- Pola Model i Numer seryjny są niższe i mają mniejszą typografię; stan zablokowany ma jasne, czytelne kolory.
- Komunikaty błędu, ostrzeżenia i wskazówki mają mniejszy padding i font, dzięki czemu ekran zajmuje mniej miejsca w pionie.
- Dolne przyciski „Zrób zdjęcie ponownie” / „Wpisz ręcznie” i „Potwierdź” zostały obniżone do kompaktowych rozmiarów.
- Dodano test E2E na iPhonie, który sprawdza jasny motyw, rzeczywiste wysokości elementów oraz brak zbędnego przewijania w scenariuszu „Nie wykryto tabliczki”.

## 11.34
- Naprawiono przyczynę zbyt wysokich kafli w mobilnym kreatorze: `.mobileDeviceWizardBody` nie rozciąga już automatycznych wierszy siatki na całą wolną wysokość ekranu.
- Krok 1 zachowuje kompaktowe karty Single/Multi zamiast rozciągać je pionowo.
- Krok 2 zachowuje docelowe wysokości pól Marka/Model/Moc oraz niskich przycisków zdjęcia i galerii.
- Krok 4 zachowuje kompaktową kartę urządzenia, a „Dodaj kolejne urządzenie” pozostaje małym przyciskiem dopasowanym do treści.
- Dodano test Playwright na profilu iPhone 14, który mierzy rzeczywiste wymiary elementów i blokuje wydanie, jeśli kafle/przyciski ponownie się rozciągną.

## 11.33
- Na mobilnym ekranie podsumowania zmniejszono wysokość karty „Urządzenie 1”, jej padding, ikonę, typografię i badge Single/Multi.
- „Dodaj kolejne urządzenie” jest teraz kompaktowym przyciskiem dopasowanym do treści zamiast szerokiego, wysokiego panelu.
- W sekcjach tabliczek obniżono wysokość przycisków „Zrób zdjęcie” i „Galeria” do 34 px oraz zmniejszono ich padding.
- Zmniejszono także padding i wysokość nagłówka kompaktowej sekcji tabliczki.
- Logika urządzeń, zdjęć, OCR i zapisu pozostaje bez zmian.

## 11.32
- Mobilny nagłówek „Dodaj urządzenie” jest mniejszy i zawsze pozostaje w jednym wierszu.
- Karty wyboru Single/Multi zostały obniżone, a ich tytuły, opisy, ikony i kontrolki zmniejszone.
- W kroku danych urządzenia zmniejszono wysokość i padding pól Marka/Model/Moc oraz ich typografię i ikony.
- Zmniejszono także chip trybu i odstępy w mobilnym kreatorze, bez zmiany logiki wyboru urządzeń, tabliczek ani zapisu.
- Test smoke pilnuje jednoliniowego nagłówka i nowych kompaktowych wymiarów.

## 11.31
- Naprawiono fałszywe przejście do AI dla zwykłych produktów z poprawnym kodem EAN, np. butelki lub opakowania.
- Sam EAN nie jest już uznawany za dowód tabliczki znamionowej.
- EAN pozostaje wiarygodnym sygnałem tylko wtedy, gdy rozwiązuje się do dokładnego modelu z katalogu albo towarzyszą mu niezależne cechy tabliczki, np. MODEL, ROTENSO, napięcie, czynnik chłodniczy lub kod modelu.
- Dodano regresję sprawdzającą, że sam EAN nie otwiera fallbacku AI, a EAN rozwiązany do modelu nadal działa prawidłowo.

## 11.30
- Zaostrzono mobilną bramkę wykrywania tabliczki przed uruchomieniem AI.
- Surowy wynik dekodera, pojedynczy numer seryjny oraz ogólne słowa typu UNIT/INPUT/OUTPUT nie są już samodzielnym dowodem obecności tabliczki.
- Numer seryjny może otworzyć fallback AI tylko wtedy, gdy pochodzi z zaufanego dekodera lub wielokrotnego, pewnego OCR i jednocześnie ma niezależny kontekst tabliczki (np. MODEL, wartość techniczna lub kod modelu).
- Zachowano szybkie przejście dla poprawnego EAN-u, dokładnego modelu z katalogu i charakterystycznego tekstu tabliczki.
- Rozszerzono regresję o fałszywy barcode/SN i technicznie wyglądający szum, żeby zdjęcie „byle czego” nie mogło ponownie przejść do AI.

## 11.29
- Pole „Data zapłaty” w mobilnym protokole nie używa już ogólnej klasy `.input`, która na iOS pozwalała natywnemu kontrolkowi rozszerzyć się poza kartę.
- Dodano własną ramkę `protocolPaymentDateShell` o wysokości 38 px i szerokości 100%, identycznej z polem „Gotówka”.
- Natywny `input[type=date]` jest zamknięty wewnątrz ramki, ma wyzerowany natywny appearance i nie może przekroczyć jej szerokości ani wysokości.
- E2E na iPhone 14 porównuje teraz bezpośrednio szerokość i wysokość daty z polem „Gotówka” oraz sprawdza, że natywny input mieści się w ramce.

## 11.28
- Zmniejszono wysokość i odstępy pól w sekcji potwierdzenia zapłaty.
- Selecty „Rodzaj” i „Sposób płatności” mają mniejszy font i bardziej kompaktową ramkę.
- Pole „Data zapłaty” ma mniejszy font, wysokość 38 px, wycentrowaną wartość i zabezpieczenie przed wyjściem poza ramkę na iOS.
- Zmniejszono odstępy i padding całej sekcji płatności.
- E2E na iPhone 14 sprawdza wysokości/fonty oraz to, że pole daty mieści się poziomo w formularzu.
- Naprawiono wyścig startowy kolejki zdjęć: użytkownik jest oznaczany jako „kolejka odtworzona” dopiero po zakończonym restore i ponownym sprawdzeniu aktualności sesji.

## 11.27
- Po wejściu w mobilny protokół widok automatycznie przewija się do dolnej części formularza, gdzie znajdują się potwierdzenie zapłaty i podpis klienta.
- Automatyczne przewinięcie działa przy każdym nowym otwarciu protokołu i nie zmienia danych zlecenia ani PDF.
- Przełącznik „Dodaj” przy potwierdzeniu zapłaty ma stałą szerokość minimalną i nie łamie tekstu na dwie linie.
- Dodano E2E na iPhone 14 sprawdzający początkową pozycję protokołu oraz nowrap przycisku „Dodaj”.

## 11.26
- Usunięto z protokołu PDF kolumnę STATUS oraz wartości „Zapisana w systemie”, „Zapisana na telefonie” i podobne.
- Mobilny podgląd protokołu również nie pokazuje statusu przechowywania tabliczki.
- W sekcji urządzeń pozostają wyłącznie: JW/JZ, typ jednostki, dokładny model, rewizja Rxx i numer seryjny S/N.
- Status tabliczki pozostaje wewnętrzną informacją aplikacji i nie trafia do dokumentu klienta.

## 11.25
- Protokół klienta pokazuje przy każdej jednostce jej rodzaj: JW/JZ oraz opis „jednostka wewnętrzna/zewnętrzna”.
- Do protokołu trafia dokładny model zapisany po weryfikacji tabliczki, w tym rewizja R14/R15/Rxx.
- Każda JW/JZ ma na protokole własny numer seryjny S/N z ustrukturyzowanych danych urządzenia.
- Stary nieustrukturyzowany numer seryjny nie jest przypisywany automatycznie do JW ani JZ, żeby uniknąć błędnego protokołu.
- Zmieniono układ sekcji „Urządzenia i tabliczki” w PDF i mobilnym podglądzie, aby długie S/N pozostały czytelne.
- Render fixture PDF wymaga poprawnego przypisania SN i rewizji do właściwej jednostki.

## 11.24
- Mobile przed uruchomieniem AI sprawdza, czy lokalny odczyt znalazł jakiekolwiek wiarygodne ślady tabliczki znamionowej.
- Brak kodu/EAN, modelu, sensownego SN i charakterystycznego tekstu technicznego kończy odczyt lokalnie komunikatem „Nie wykryto tabliczki”.
- Dla zdjęcia bez śladów tabliczki endpoint AI nie jest wywoływany.
- Takiego zdjęcia nie można zaakceptować przez ręczne wpisanie modelu/SN; instalator musi wykonać nowe zdjęcie tabliczki.
- Dodano E2E ze zdjęciem „czegokolwiek”, które potwierdza 0 wywołań /api/read-nameplate-ai.

## 11.23
- Lokalny OCR numeru seryjnego rozpoznaje teraz etykiety `S/N`, `SN` oraz typowy wariant OCR `5/N`.
- Nowy odczyt tabliczki na mobile startuje z pustym modelem i numerem seryjnym; nie pokazuje starych danych urządzenia jako wyniku nowego zdjęcia.
- Jeżeli lokalny OCR i AI nie odczytają pola, instalator musi wpisać je ręcznie przed potwierdzeniem.
- Dodano regresję, która odrzuca EAN jako numer seryjny i testuje realistyczną tabliczkę Rotenso I35Xi R14.

## 11.22
- Mobilne zdjęcie tabliczki po kadrowaniu jest automatycznie odczytywane tym samym lokalnym mechanizmem, którego używa desktop.
- Jeżeli lokalny odczyt nie daje kompletnego modelu i numeru seryjnego, aplikacja automatycznie uruchamia istniejący odczyt AI.
- Instalator porównuje model i numer seryjny ze zdjęciem; dopiero „Potwierdź” dołącza tabliczkę do zlecenia.
- Potwierdzony odczyt aktualizuje właściwą JZ/JW oraz zapisuje na zdjęciu ocr_status=approved i ocr_checked_at.
- Odczyt AI dla roli Pracownik jest ograniczony do konkretnego, dostępnego i niezakończonego montażu.
- Desktopowy czytnik tabliczek i jego ręczny przycisk AI pozostają bez zmian.

## 11.21
- Kliknięcie w powiadomienie PUSH dotyczące montażu otwiera teraz bezpośrednio właściwe zlecenie, zamiast kończyć na ekranie startowym.
- Deep-link `?jobId=...` przechodzi przez wspólną nawigację zleceń: czyści wyszukiwanie, ustawia status zlecenia (np. `Zakończone`), wybiera właściwą stronę listy i otwiera szczegóły.
- Po obsłużeniu linku parametr `jobId` jest usuwany z adresu, więc późniejsze odświeżenia danych nie resetują filtrów ani nie otwierają ponownie tej samej karty.
- Dodano regresję `test:smoke:push-job-deeplink`; bez zmian w bazie, RLS, danych klientów i Edge Function PUSH.

## 11.20
- Mobilne odzyskiwanie miniaturek zapisuje zwykłe próby i fallback do oryginału jako ostrzeżenia; `photo.thumbnail.load.failed` pozostaje wyłącznie dla rzeczywistej porażki po wyczerpaniu odzyskiwania.
- Po skutecznym odzyskaniu zapisywane jest informacyjne `photo.thumbnail.load.succeeded`, więc centralna Diagnostyka nie zawyża liczby błędów.
- Desktopowa Diagnostyka administratora pokazuje stan PUSH wszystkich profili: ON/brak, liczbę aktywnych i historycznych subskrypcji, etykiety urządzeń i ostatnią aktywność.
- Polityka odczytu `push_subscriptions` pozwala administratorowi na techniczny odczyt zespołu, zachowując pracownikowi dostęp wyłącznie do własnych rekordów.
- Zoptymalizowano 13 polityk RLS wskazanych przez Supabase Advisor przez initPlan dla `auth.uid()` i stałych helperów.
- Usunięto trzy identyczne indeksy: `idx_devices_contractor_id`, `idx_devices_installation_date` i `idx_jobs_contractor_id`; pozostawiono odpowiadające im indeksy `*_idx`.
- Odebrano `anon` i `authenticated` bezpośrednie EXECUTE do funkcji triggerowych `reject_zero_byte_photo_storage`, `guard_completed_job_nameplates_after_photo_mutation` i `lock_job_for_photo_mutation`.
- Uporządkowano dokumentację bieżącego PUSH po tankowaniu i dodano regresję `test:smoke:v1120-stability`.

## 11.19
- Mobilny podgląd pełnego zdjęcia blokuje pozycję strony na czas otwarcia modalu.
- Na iPhone/iOS blokowane są jednocześnie przewijanie `body`, przewijanie elementu głównego oraz overscroll/rubber-band tła.
- Przesunięcie palcem po zdjęciu lub ciemnym tle podglądu nie przesuwa już karty montażu pod spodem.
- Po zamknięciu podglądu aplikacja wraca dokładnie do poprzedniej pozycji przewinięcia.
- Zmiana dotyczy wyłącznie podglądu zdjęć; dane, Supabase, RLS i Storage pozostają bez zmian.

## 11.18
- Zachowano rozmiar białego badge inicjałów instalatora z 11.17.
- Zmniejszono wyłącznie rozmiar liter inicjałów.
- Badge został lekko podniesiony w prawym dolnym rogu miniatury.
- Pełna data pod zdjęciem oraz układ 4 miniaturek w rzędzie pozostają bez zmian.
- Bez zmian w danych, Supabase, RLS i Storage.

## 11.17
- Znacznik inicjałów instalatora na mobilnej miniaturze został przeniesiony do prawego dolnego rogu zdjęcia.
- Badge jest jeszcze mniejszy niż w 11.16.
- Tło badge jest białe, a litery czarne; pozostawiono delikatną obwódkę i cień dla czytelności.
- Pełna data pod zdjęciem oraz układ 4 miniaturek w rzędzie pozostają bez zmian.
- Bez zmian w danych, Supabase, RLS i Storage.

## 11.16
- Zmniejszono znacznik inicjałów instalatora na mobilnej miniaturze: mniejsza wysokość, szerokość, padding i czcionka.
- Znacznik został przesunięty niżej od górnej krawędzi zdjęcia, żeby wyglądał proporcjonalniej.
- Pełna data pod zdjęciem i układ 4 kolumn pozostają bez zmian.
- Bez zmian w danych, Supabase, RLS i Storage.

## 11.15
- W mobilnym kafelku zdjęcia pełna data `DD.MM.RR` zajmuje cały wiersz pod miniaturą i jest wyśrodkowana.
- Dwuliterowe inicjały instalatora zostały przeniesione do małego znacznika w prawym górnym rogu zdjęcia, dzięki czemu data i inicjały nie konkurują już o szerokość.
- Na desktopie dotychczasowy układ metadanych pozostaje bez zmian.
- Bez zmian w danych, Supabase, RLS, Storage i logice zdjęć.

## 11.14
- Pod mobilnymi miniaturami zdjęć pełna krótka data `DD.MM.RR` i dwuliterowe inicjały instalatora mieszczą się w jednym wierszu.
- Zmniejszono czcionkę metadanych zdjęcia do 10,5 px, ograniczono odstęp między datą i inicjałami oraz usunięto wielokropki z tych dwóch pól.
- Rozmiar miniaturek i układ czterech zdjęć w rzędzie pozostają bez zmian.
- Bez zmian w danych, Supabase, RLS, Storage i logice zdjęć.

## 11.13
- W mobilnych zleceniach o statusie `Zakończone` i `Niezrealizowane` sekcja `Zdjęcia` jest domyślnie zwinięta.
- Nagłówek pokazuje liczbę zwykłych zdjęć, np. `Zdjęcia (4)`, oraz przycisk rozwijania i ponownego zwijania.
- Po rozwinięciu działają te same miniatury, podgląd, usuwanie i przyciski Aparat/Galeria co dotychczas.
- W statusach `Nowe` i `W trakcie` zdjęcia pozostają domyślnie rozwinięte.
- Bez zmian w bazie danych, RLS, Storage, PUSH i logice synchronizacji zdjęć.

## 11.12
- Pobieranie mobilnych szczegółów montażu ma dwie automatyczne próby zamiast natychmiastowego przejścia do przycisku `Ponów` po pierwszym zerwaniu połączenia.
- Każda próba odczytu zdjęć i komentarzy ma krótki limit 3,2 s; chwilowy `Load failed`/timeout uruchamia świeży request po 0,5 s.
- Automatyczne sprawdzanie protokołu nie startuje już równolegle z pobieraniem zdjęć i komentarzy, więc nie dokłada trzeciego requestu do Supabase podczas otwierania karty.
- Odczyt protokołu również ma automatyczne ponowienie, a techniczny `AbortError: Supabase request timeout...` jest zastąpiony czytelnym komunikatem i bezpiecznym przyciskiem ponowienia.
- Dane montażów, zdjęcia, RLS i Storage pozostają bez zmian.

## 11.11
- Mobilny klient Supabase kończy zwykłe zawieszone żądania po 12 s zamiast po 45 s, a lekkie podpisywanie prywatnych zdjęć po 6 s zamiast po 90 s.
- Realny transfer plików Storage zachowuje osobny limit 30 s, żeby wolniejsze LTE nie przerywało poprawnych uploadów.
- Jeżeli pierwsze podpisanie miniatury nie powiedzie się, aplikacja w tle od razu próbuje świeżego linku do oryginalnego zdjęcia zamiast zostawiać pusty kafelek do ponownego logowania.
- Dotychczasowy mechanizm odświeżania uszkodzonej lub wygasłej miniatury nadal działa, ale jego najgorszy czas oczekiwania został skrócony z dziesiątek sekund do kilku sekund na próbę.
- Zmiana nie modyfikuje danych, RLS ani plików zdjęć w Supabase.

## 11.10
- Po kliknięciu innego klienta na mobilnej liście ekran automatycznie przewija się do początku nowo otwartej karty.
- Przewinięcie następuje dopiero po zamknięciu poprzednich szczegółów i zakończeniu zmiany układu, więc użytkownik nie trafia już w środek lub na dół nowego montażu.
- Ponowne kliknięcie aktualnie otwartej karty nadal wyłącznie ją zamyka i nie zmienia pozycji ekranu.
- Bez zmian w danych, Supabase, PUSH, zdjęciach oraz logice zapisu montażu.

## 11.09
- Dolna nazwa klienta w mobilnych szczegółach montażu jest wyśrodkowana na szerokości karty.
- Zmniejszono napis i wysokość przycisku `Dodaj komentarz`, aby nie dominował nad komentarzami pracowników.
- Nagłówek `Urządzenia i tabliczki` zachowuje dotychczasowy rozmiar.
- Zmiana dotyczy wyłącznie mobilnego wyglądu; bez zmian w danych, Supabase, PUSH i logice zapisu.

## 11.08
- Nazwa klienta w mobilnych szczegółach ma teraz taką samą wielkość jak nazwa na karcie montażu na liście.
- Adres jest wyśrodkowany w kolumnie wartości tak samo jak e-mail i numer telefonu.
- W komentarzach usunięto zbędny napis `Komentarz`; autor pozostaje po lewej, a mniejszy przycisk `Usuń` znajduje się w tym samym wierszu po prawej.
- Zmniejszono czcionkę treści, padding i wysokość kafelków komentarzy bez zmiany ich danych ani działania.
- Bez zmian w Supabase, danych produkcyjnych, rolach, PUSH, zdjęciach i logice zapisu.

## 11.07
- Po zapisie tabliczek aplikacja zawsze odczytuje ich rekordy ponownie z serwera i porównuje każdą właśnie dodaną tabliczkę JZ/JW.
- Zielony stan lokalny ani zakończony upload pliku nie zamykają już kreatora, jeśli w bazie brakuje choć jednego oczekiwanego rekordu zdjęcia.
- Przy niepełnym potwierdzeniu kreator pozostaje otwarty, pokazuje jednoznaczny komunikat i pozwala ponowić zapis bez utraty wybranych zdjęć.
- Poprawka wynika z analizy montażu Ptasia 4; nie zmienia danych, RLS ani schematu Supabase.

## 11.06
- W kreatorze urządzeń krok pośredni ma teraz nazwę `Dalej do podsumowania`, a właściwy zapis `Zapisz urządzenia i tabliczki`, żeby pracownik nie pomylił przejścia między ekranami z zapisaniem zdjęć.
- Po udanym zapisie pojawia się jednoznaczne potwierdzenie, a kreatora nie można ręcznie zamknąć w trakcie zapisywania danych i tabliczek.
- Tabliczki nadal można zapisywać przy statusie `Nowe`; status `W trakcie` pozostaje wymagany dopiero do zakończenia montażu.
- Rozszerzono regresję kreatora mobilnego; bez zmian w Supabase, RLS, mechanizmie uploadu zdjęć i danych produkcyjnych.

## 11.05
- Mobilny przełącznik PUSH pokazuje zielone `ON` zgodnie z preferencją użytkownika, gdy iPhone ma przyznaną zgodę systemową, także podczas chwilowej synchronizacji lub automatycznej naprawy subskrypcji.
- Chwilowy brak pełnego stanu technicznego `ready` nie jest już błędnie przedstawiany jako ręczne `OFF`.
- Ręczne wyłączenie, brak konfiguracji, brak obsługi oraz systemowa blokada powiadomień nadal pokazują rzeczywisty stan `OFF`.
- Akcja przełącznika korzysta z tej samej interpretacji co jego wygląd, więc zielone `ON` wyłącza PUSH zamiast ponownie próbować go włączać.
- Dodano regresję `smoke-push-display-v1105.cjs`; bez zmian w Supabase, RLS, Edge Functions i danych produkcyjnych.

## 11.04
- E-mail i adres w mobilnych szczegółach są mierzone względem faktycznej szerokości kolumny danych.
- Czcionka pozostaje w normalnym rozmiarze, gdy wartość mieści się w jednym wierszu, i zmniejsza się płynnie wyłącznie przy przepełnieniu.
- Minimalny czytelny rozmiar wynosi 10,5 px; dopiero skrajnie długa wartość jest skracana wielokropkiem.
- Dopasowanie jest przeliczane po zmianie danych, załadowaniu fontów oraz zmianie szerokości ekranu.
- Dodano mobilny test Playwright weryfikujący zachowanie na profilu iPhone 14.
- Bez zmian w Supabase, danych klientów, rolach, PUSH i logice urządzeń.

## 11.03
- W zakończonym montażu komentarz administratora jest domyślnie zwinięty i można go rozwinąć jednym dotknięciem nagłówka.
- W aktywnych montażach komentarz administratora pozostaje od razu otwarty.
- E-mail i telefon są wyśrodkowane w prawej kolumnie danych.
- Dodatkowo zmniejszono wysokość wierszy e-mail, telefon, adres i data bez łamania wartości na kolejne linie.
- Dodano mobilną regresję Playwright sprawdzającą stan komentarza, wyśrodkowanie oraz rzeczywistą wysokość wierszy na profilu iPhone 14.
- Bez zmian w Supabase, danych klientów, rolach, PUSH, zdjęciach i logice urządzeń.

## 11.02
- Rozdzielono mobilny układ danych kontaktowych od układu dat, zamiast wymuszać jedną szerokość etykiety na wszystkich wierszach.
- Pełny adres e-mail otrzymał własną szerokość i rozmiar tekstu dopasowany do ekranu iPhone'a; pozostaje w jednej linii bez ucięcia.
- Etykietę `Data montażu` skrócono do `Data`, dzięki czemu nie łamie się na dwa wiersze.
- Zmniejszono wysokość i odstępy wierszy danych, pięciu kart urządzeń oraz przycisków pod listą.
- Bez zmian w Supabase, danych klientów, rolach, PUSH, zdjęciach i logice urządzeń.

## 11.01
- Poprawiono realny układ mobilnych szczegółów na szerokości iPhone'a po weryfikacji zrzutów z produkcji.
- Pełny adres e-mail mieści się w jednym wierszu zamiast kończyć wielokropkiem; zwężono kolumnę etykiet i dopasowano wielkość danych.
- Zmniejszono wysokość wierszy danych, kart urządzeń, odstępy między urządzeniami oraz przyciski akcji pod listą.
- Zagęszczono nagłówek i treść komentarza administratora bez zmiany danych ani logiki aplikacji.
- Zmiana jest CSS-only; bez zmian w Supabase, rolach, PUSH, protokołach i logice biznesowej.

## 11.00
- Zmniejszono pionowe odstępy i paddingi w mobilnych szczegółach montażu, aby karta zajmowała mniej miejsca bez utraty czytelności.
- E-mail, telefon i adres pozostają w jednym wierszu; przy skrajnie małej szerokości dłuższa wartość jest bezpiecznie skracana wielokropkiem zamiast łamać układ.
- Nazwa urządzenia, typ `Single-split`, strzałka i przycisk usuwania pozostają w jednym wierszu na typowych ekranach telefonu.
- Zagęszczono sekcje urządzeń, zdjęć, monterów, komentarzy i statusu z zachowaniem bezpiecznych pól dotykowych.
- Zmiana jest ograniczona do mobilnych szczegółów zlecenia; bez zmian w danych, Supabase, rolach, PUSH i logice biznesowej.

## 10.99
- Wyłączono PUSH w wersji desktopowej: desktop nie inicjalizuje już hooka PUSH ani nie pokazuje przełącznika.
- Wszystkie aktywne subskrypcje Windows na produkcji zostały bezpiecznie dezaktywowane; mobilne subskrypcje iPhone/Android pozostają bez zmian.
- Testowe powiadomienie z Diagnostyki desktopowej nadal może wysłać test do aktywnych urządzeń administratora, ale nie tworzy subskrypcji na komputerze.
- Dodano regresję `smoke-desktop-push-disabled-v1099.cjs` i zachowano mobilne ON/OFF z wersji 10.98.
- Bez zmian w RLS, schemacie danych i Edge Functions.

## 10.98
- Naprawiono mylący stan PUSH przy starcie aplikacji: aktywna subskrypcja nie jest już chwilowo pokazywana jako OFF tylko dlatego, że trwa pierwsza synchronizacja.
- Ostatni potwierdzony stan PUSH jest zapisywany per użytkownik i urządzenie w trwałym cache, więc po ponownym uruchomieniu aplikacji znany stan ON/OFF pojawia się od razu.
- Jeżeli urządzenie nie ma jeszcze żadnego potwierdzonego stanu, kontrolka pokazuje neutralne „…” / „PUSH · sprawdzanie” i jest chwilowo nieaktywna zamiast udawać OFF.
- Ręczne OFF z 10.97 nadal ma pierwszeństwo i jest pokazywane od razu; po każdej synchronizacji cache jest aktualizowany rzeczywistym stanem subskrypcji.
- Dodano regresję `smoke-push-initial-state-v1098.cjs`; bez zmian w Supabase, RLS i Edge Functions.

## 10.97
- Przycisk PUSH jest ponownie rzeczywistym przełącznikiem ON/OFF na telefonie i desktopie.
- Włączenie PUSH odbywa się wyłącznie po świadomym dotknięciu przycisku; usunięto automatyczne wymuszanie zgody przy pierwszym geście użytkownika.
- Wyłączenie dezaktywuje subskrypcję po stronie serwera oraz próbuje usunąć lokalną subskrypcję przeglądarki.
- Preferencja OFF jest zapisywana osobno dla użytkownika na danym urządzeniu i blokuje automatyczną samonaprawę PUSH po odświeżeniu.
- Ponowne ON tworzy lub synchronizuje subskrypcję i zachowuje dotychczasowe zabezpieczenia własności endpointu.
- Dodano regresję `smoke-push-toggle-v1097.cjs`; bez zmian w schemacie bazy, RLS i Edge Functions.

## 10.96
- Zdjęcia i tabliczki o rozmiarze 0 B są odrzucane po stronie aplikacji mobilnej i desktopowej przed zapisem rekordu.
- Dodano bazowy trigger, który blokuje INSERT/UPDATE `photos`, jeśli wskazany obiekt `job-photos` istnieje, ale ma 0 bajtów.
- Jeśli serwer wykryje pusty obiekt po uploadzie mobilnym, aplikacja próbuje usunąć uszkodzony obiekt i nie uznaje zdjęcia za zapisane.
- Oczyszczono 7 pustych rekordów, które miały prawidłowe zamienniki; pozostałe 6 pustych tabliczek w 5 zleceniach oznaczono do ponownego wgrania.
- Dodano regresję `smoke-photo-zero-byte-v1096.mjs` do grupy testów zdjęć.
- Bez zmian w RLS, rolach użytkowników i logice protokołów.

## 10.95
- Mobile, protokół klienta: po naciśnięciu `Drukuj lub wyślij` ekran automatycznie przewija się do rozwiniętej sekcji akcji, zamiast pozostawać w poprzednim miejscu.
- Sekcja `Drukuj lub wyślij` zachowuje odstęp nad przyklejonym dolnym paskiem, dzięki czemu `Drukuj protokół`, wysyłka e-mail i `Zapisz PDF w telefonie` są od razu widoczne.
- Dodano regresję E2E sprawdzającą, że po rozwinięciu sekcja akcji znajduje się nad dolnym paskiem.
- Bez zmian logiki generowania PDF, podpisu klienta, wysyłki e-mail, Supabase i uprawnień.

## 10.94
- PUSH zakończenia zlecenia pokazuje w tytule osobę, która je zakończyła, np. `Kacper Monterski zakończył zlecenie`.
- Treść powiadomienia zawiera klienta, adres i godzinę zamiast ogólnego komunikatu „Masz nowe zdarzenie...”.
- Przydzielenia montaży i komentarze również zachowują przygotowaną szczegółową treść.
- Nadal działa ochrona odbiorcy oraz generacji subskrypcji w Service Workerze; nie zmieniono modelu uprawnień ani bazy danych.

## 10.93
- Mobile: przycisk `Potwierdź ręcznie` pod JZ/JW ma szerokość dopasowaną do treści, jest wyśrodkowany i zachowuje maksymalny limit szerokości ekranu.
- Zmiana jest CSS-only i korzysta ze ścieżki wydania MICRO UI; bez zmian logiki, Supabase, uprawnień ani danych.

## 10.92
- Produkcyjny mobilny entrypoint ładuje teraz faktyczne arkusze hardeningu szerokości 10.90/10.91 oraz końcowy guard 10.92; wcześniej poprawka 10.91 istniała w repo, ale nie była dołączona przez używany na telefonie `src/main.jsx`.
- Mobilna lista montaży ma wymuszoną kolumnę `minmax(0, 1fr)`, a rozwinięte szczegóły i komentarz administratora nie mogą zwiększyć szerokości viewportu.
- Administrator może zakończyć aktywne zlecenie bez zdjęć tabliczek znamionowych i bez ręcznego potwierdzania JZ/JW.
- Pracownik nadal musi posiadać komplet rzeczywistych zdjęć wymaganych tabliczek; backend egzekwuje ten warunek.
- Ręczne potwierdzanie tabliczek pozostaje opcjonalną funkcją administracyjną, ale nie jest warunkiem zakończenia przez administratora.
- Dodano kontrprzykłady RED 10.91 dla brakującego produkcyjnego importu CSS i admin-bypassu.

## 10.91
- Mobilna karta szczegółów nie może poszerzać viewportu nawet przy długim adresie/e-mailu.
- Administrator na mobile może jawnie potwierdzić ręcznie każdą JZ/JW bez zdjęcia i cofnąć potwierdzenie.
- Zakończenie zlecenia przez administratora wymaga dla każdej JZ/JW zdjęcia albo ręcznego potwierdzenia; pracownik nadal wymaga zdjęć.
- Dodano regresję Playwright dla overflow i kontraktu ręcznych potwierdzeń.

## 10.90
- Mobilne szczegóły montażu nie rozszerzają już ekranu przy długim adresie, e-mailu lub innych wartościach; treść zawija się wewnątrz karty.
- Administrator może z widoku mobilnego i desktopowego zakończyć aktywny montaż po ręcznym potwierdzeniu każdej brakującej tabliczki JZ/JW.
- Backend uznaje ręczne potwierdzenia wyłącznie dla administratora; pracownik nadal musi mieć rzeczywiste, zapisane zdjęcia wymaganych tabliczek.
- Dodano regresje blokujące powrót mobilnego overflow oraz obejście wymogu tabliczek przez pracownika.

## 10.89
- N7: repozytorium zawiera deterministyczny zestaw plików rebuild Supabase odtwarzający zweryfikowany backend stagingowy.
- Pracownik może odczytywać dane kontrahenta potrzebne do obsługi montaży.
- Pracownik może przez kontrolowaną ścieżkę montażu aktualizować nazwę klienta, telefon, e-mail oraz adres główny; dodatkowe adresy i pola administracyjne pozostają zachowane.
- Bezpośredni INSERT/UPDATE/DELETE tabeli contractors nie został otwarty dla pracownika; usuwanie kontrahenta pozostaje wyłącznie administracyjne.
- Dodano regresję pilnującą zakresu worker update i blokady bezpośrednich zapisów.



## 10.88
- N2: backendowy guard blokuje zakończenie zlecenia bez kompletnego zestawu tabliczek JW/JZ, również dla multi-split, i serializuje mutacje zdjęć z przejściem do statusu Zakończone.
- N3: zapis i zastępowanie protokołu używa własnej tożsamości operacji oraz CAS po oczekiwanym storage_path; konkurencyjna zmiana kończy się PROTOCOL_WRITE_CONFLICT zamiast fałszywego sukcesu.
- N4: jedna logiczna próba tankowania ma trwały UUID używany przez INSERT, reconciliation i retry, co eliminuje duplikaty po utraconej odpowiedzi lub reloadzie.
- N5: wysyłka protokołu e-mailem zachowuje trwały requestKey, stosuje timeout i Idempotency-Key oraz pojednuje niejednoznaczny wynik providera przed ponowieniem.
- Dodano RED→GREEN regresję na audytowanym SHA 10.84 i zaktualizowano historyczne testy tak, aby wymagały mocniejszych kontraktów CAS/idempotencji zamiast starego zachowania.

## 10.87
- F4: Service Worker jest trwałym źródłem porządku kontekstu PUSH; SET/CLEAR używają właściciela i ownership_generation, a spóźnione komendy starego konta nie mogą przywrócić A ani usunąć B.
- F10: getSubscription, subscribe i unsubscribe mają ograniczony czas zarówno na mobile, jak i desktopie; desktop ma dodatkowy guard generacji synchronizacji.
- F11: bezpośredni zapis push_subscriptions przez anon/authenticated został zastąpiony kontrolowanymi RPC; cleanup 404/410 zapisuje tombstone i sprawdza owner/lifecycle/generation przed dezaktywacją.
- N8: smoke-audit-fixes-v1087 najpierw odtwarza dokładne błędy z audytowanego SHA 10.84, a następnie wymaga kontraktu naprawionego 10.87.

## 10.86
- F3: spóźniona weryfikacja SIGNED_OUT nie może wylogować nowszej sesji — desktop i mobile.
- F5: restore/resume/upload kolejki zdjęć offline są izolowane właścicielem i generacją sesji.
- F8: requestId należy do faktycznego fetchu, nie do późniejszego caller-a dołączającego do Promise.
- F9: kursor synchronizacji przesuwa się dopiero po potwierdzonym trwałym snapshotcie; błąd zapisu pozostaje retryable.
- Regresja smoke-audit-fixes-v1086.mjs jest częścią obowiązkowej grupy infra.



## 10.85
- F12/N9: fail-closed Playwright runners, wymagany production build w PR gate, cross-platform ZIP i poprawki CRLF/Windows.
- N1: OCR AI ufa wyłącznie chronionej roli `profiles.role`.
- N6: uwierzytelniony callback SMSAPI, monotoniczne statusy i kontrola błędów zapisu.
- N7-A: repo zawiera baseline żywych guardów produkcyjnych oraz aktualny kod `send-service-sms`.

## 10.84
- F5: pojedyncze loadery summary/szczegółów i podpisywanie miniaturek używają tokenu generacji sesji; spóźniona odpowiedź konta A nie zmienia stanu konta B,
- F7: fallback polling odświeża również otwarte szczegóły zlecenia, więc zgubione zdarzenie Realtime komentarza lub zdjęcia zostaje naprawione bez ponownego logowania,
- F8: pełne i przyrostowe odświeżenia korzystają ze wspólnego monotonicznego numeru requestu; po każdym await starszy wynik jest odrzucany przed zmianą stanu lub kursora,
- F9: update kursora app-snapshots wykonuje GET i warunkowy PUT w jednej transakcji IndexedDB readwrite i nie może odtworzyć starego snapshotu,
- dodano regresję 10.84 oraz realny test Chromium wyścigu app-snapshots/kursora; wersja domyka F1–F13 ostatniego audytu.

## 10.83
- F12: obowiązkowa bramka PR uruchamia teraz rzeczywiste testy Playwright wskazane przez klasyfikator ryzyka, zamiast ograniczać się do testów konfiguracji,
- F3/F4: przełączenie konta i spóźnione operacje Auth/PUSH nie mogą przywrócić kontekstu poprzedniego użytkownika ani jego generacji,
- F10: lifecycle PUSH ma ograniczony czas wykonania i nie blokuje bez końca restore ani logout,
- F11: unieważnione lifecycle PUSH są zachowywane w prywatnej historii tombstone, dzięki czemu bardzo spóźniony sync nie może reaktywować starego właściciela endpointu,
- F6: push po tankowaniu zawiera recipientUserId i subscriptionGeneration, ma neutralną treść oraz wyłącza wygasły endpoint wyłącznie przy zgodności właściciela i generacji,
- dodano regresje A→B, timeout lifecycle, historię tombstone oraz realny Playwright mobile/desktop; finalny build produkcyjny jest częścią kontroli wydania.

## 10.82
- F1: bloker otwartego modala jest stabilny między rerenderami Reacta, a callback reloadu ponownie sprawdza aktywne blokady przed przeładowaniem,
- F2: formularz tankowania oraz komentarze desktop/mobile chronią realny draft i trwający zapis przed aktualizacją oraz zamknięciem karty,
- F13: beforeunload jest oddzielony od samego faktu otwarcia modala i działa tylko przy dirty/saving state,
- formularze montażu używają istniejącej detekcji zmian jako źródła warningu beforeunload, a czysty podgląd PDF nie ostrzega bez potrzeby,
- protokół zachowuje ochronę podczas edycji/podpisu/zapisu i czyści stan dirty po udanym zapisie,
- dodano regresję Node oraz rzeczywisty test Playwright obejmujący rerender formularza, późny bloker, paliwo i komentarz inline.

## 10.81
- dodano wspólny guard wymuszonego reloadu po zmianie wersji i Service Workerze,
- otwarty AppModal na mobile i desktop odracza aktualizację do bezpiecznego zamknięcia,
- protokół z podpisem oraz formularze montażu są chronione przed utratą niezapisanej pracy,
- po zamknięciu ostatniego modala oczekująca aktualizacja wykonuje dokładnie jeden reload,
- dodano regresję v10.81 dla wielu blockerów, beforeunload i odroczonego reloadu.

## 10.80
- Generacja sesji na mobile i desktop blokuje odpowiedzi wystartowane dla poprzedniego konta.
- Timeout mobilnego Supabase obejmuje odczyt body po otrzymaniu nagłówków HTTP.
- Aktualizacja operacji offline używa jednej transakcji IndexedDB `readwrite`.
- Dodano behawioralne regresje A→B i body-timeout oraz test Chromium wyścigu IndexedDB.

## 10.79
- Feed przyrostowy obejmuje wszystkie montaże widoczne dla każdego pracownika, także gdy nie jest przypisany do zlecenia.
- Automatyczne Nowe → Niezrealizowane po 30 dniach wykonuje baza przez Supabase Cron, a nie telefon podczas odczytu.
- Desktop i mobile nie wykonują już zapisu statusu przy ładowaniu listy.

## 10.78
- P0/F2: własność endpointu PUSH jest synchronizowana atomowo w PostgreSQL z advisory lock i blokadą aktywnego właściciela.
- P0/F3: każdy push ma odbiorcę i generację endpointu; Service Worker odrzuca wiadomości starego konta/generacji, a treść systemowa nie zawiera adresu ani danych klienta.
- P1/F4: logout unieważnia trwający sync, tworzy tombstone i spóźnione sync/disable nie mogą reaktywować ani wyłączyć endpointu nowego konta.
- P2/F9: pending cleanup ma trwałą kolejkę, backoff i retry przy loginie, online oraz healthcheck.
- P2/F10: dodano regresję 10.78 dla recipient/generation guard, durable retry oraz źródeł atomowego RPC; atomowy model DB został dodatkowo sprawdzony na produkcyjnym PostgreSQL w transakcji ROLLBACK.
- PUSH jest rejestrowany tylko w zainstalowanej aplikacji/PWA; zwykła przeglądarka nie tworzy nowych subskrypcji.
- Release: Google Drive i obowiązkowy ZIP usunięto z bramki; po merge blokuje wyłącznie zielony deployment Vercela, a live version/SW jest kontrolą pomocniczą.

## 10.77
- P0: po utraconej odpowiedzi/timeout zapisu protokołu pusty readback nie powoduje już usunięcia nowego PDF.
- P0: analogicznie zdjęcie licznika przy tankowaniu pozostaje w Storage przy niejednoznacznym wyniku INSERT.
- Dodano regresję odtwarzającą commit DB następujący dopiero po pustym readbacku dla PDF i paliwa.
- Zaktualizowano wcześniejszy test 10.74: bezpieczeństwo danych ma pierwszeństwo przed automatycznym cleanupem osieroconych plików.

## 10.76
- aplikacja mobilna dezaktywuje endpoint PUSH przed usunięciem sesji Auth i wykonuje lokalne `PushSubscription.unsubscribe()`,
- awaria sieci przy logout zapisuje minimalny retry w `localStorage`; po następnym logowaniu ten sam endpoint może przejść z konta A na B tylko przy zgodności endpointu, `p256dh` i `auth`,
- jeśli lokalny unsubscribe się udał, stare konto jest czyszczone po sieci zamiast przypisywania starego endpointu do nowego konta,
- desktop/przeglądarka nie są częścią tej zmiany,
- dodano test źródłowy i Playwright dla awarii sieci oraz przejścia A→B.

## 10.75
- Kolejka statusów i danych urządzeń zastępuje poprzednią operację w jednej transakcji IndexedDB; błąd zapisu wycofuje całość i pozostawia poprzedni wpis.
- Mobilny klient Supabase ma realny AbortController timeout: 45 s dla zwykłych requestów i 90 s dla Storage.
- Timeout i AbortError są traktowane jako przejściowy błąd sieciowy, więc synchronizacja oraz zdjęcia wracają do retry zamiast blokować sesję.
- Niejednoznaczny commit po zerwanym requestcie jest bezpieczny dzięki istniejącej idempotencji synchronizacji i uzgadnianiu zdjęć po stałej ścieżce Storage.
- Dodano regresję źródłową timeoutu oraz mobilny test Playwright z wymuszonym QuotaExceededError, który potwierdza rollback atomowej transakcji IndexedDB.

## 10.74
- Naprawiono zapis protokołów PDF: przy utraconej lub niejednoznacznej odpowiedzi po INSERT/UPDATE aplikacja najpierw odczytuje rekord i nie usuwa nowego pliku, dopóki nie potwierdzi braku zapisu.
- Przy zastępowaniu protokołu stary PDF jest usuwany dopiero po potwierdzeniu, że rekord wskazuje na nowy plik.
- Naprawiono analogiczny scenariusz zdjęcia licznika przy tankowaniu; uzgodnienie odbywa się po unikalnej ścieżce `odometer_photo_path`.
- Dodano test regresji v10.74 dla udanego commitu z utraconą odpowiedzią, błędu odczytu kontrolnego i jednoznacznie nieudanego zapisu.

## 10.73
- lewy skrajny odstęp mobilnego paska zmniejszono do 1 px; prawa krawędź pozostaje 2,5 px, a odzyskane miejsce zwiększa odstępy pomiędzy kontrolkami.

## 10.72
- skrajne odstępy mobilnego paska zmniejszono z 6 px do 2,5 px (około 60%); rozmiary ikon pozostają bez zmian, a odzyskane miejsce trafia pomiędzy kontrolki.
- realny test geometrii na profilu iPhone 14 potwierdza równe skrajne odstępy około 2,5 px oraz większe, równe przerwy wewnętrzne.

## 10.71
- skrajne odstępy mobilnego paska zmniejszono z 12 px do 6 px; ikony zachowują dotychczasowy rozmiar, a dodatkowa przestrzeń trafia pomiędzy kontrolki.

## 10.70
- mobilny górny pasek akcji używa deterministycznej siatki sześciu kolumn zamiast flex/space-between; realny test geometrii iPhone potwierdza równy odstęp po lewej i prawej stronie, w tym przy PW.
- Dodano rzeczywisty test Playwright na profilu iPhone 14, który mierzy lewy i prawy odstęp oraz równomierność przerw między elementami.

## 10.69
- mobilny pasek akcji ma prawy odstęp wymuszony na ramce nagłówka; PW jest odsunięte od prawej krawędzi bez zmiany odstępu samym marginesem przycisku.

## 10.68
- mobilny pasek akcji ma stabilny prawy margines; PW nie przylega do prawej krawędzi, a rozstaw elementów pozostaje równy.

## 10.67
- Mobile: prawy odstęp paska akcji ma 24 px, dzięki czemu przycisk PW jest wyraźnie odsunięty od prawej krawędzi.
- iPhone/PWA: aplikacja sprawdza produkcyjny app-version.json po powrocie z tła i automatycznie odświeża nowszą wersję.
- Vercel: automatyczne Preview są blokowane dla wszystkich gałęzi roboczych, także release/* i runner/*; automatyczny deploy pozostaje wyłącznie dla main.
- Vercel: dodatkowy guard odrzuca build, jeśli środowisko nie jest production albo commit nie pochodzi z main.
- Bezpieczeństwo wydania pozostaje wielowarstwowe: klasyfikacja FAST/TARGETED/CRITICAL, release gate, finalny ZIP, backup Drive i post-deploy evidence.

## 10.66
- iPhone/PWA: aplikacja sprawdza produkcyjne app-version.json po powrocie z tła i automatycznie przeładowuje nowszą wersję.
- Dodano cache-busting i cache: no-store dla kontroli wersji.
- Zachowano poprawkę 24 px prawego odstępu PW z 10.65.

## 10.65
- Mobile: prawy odstęp całego paska akcji zwiększono do 24 px, dzięki czemu PW jest wyraźnie odsunięte od krawędzi.
- Usunięto nieskuteczny dodatkowy margin samego PW; pozycję wymusza teraz padding kontenera.
- Zmiana wyłącznie CSS, profil FAST UI.

## 10.64
- Mobile: odsunięto przycisk inicjałów użytkownika (np. PW) o dodatkowe 6 px od prawej krawędzi paska akcji.
- Pozostałe przyciski, szerokości i układ jednej linii pozostają bez zmian.
- Zmiana dotyczy wyłącznie CSS mobile i korzysta z profilu FAST UI; bez zmian w danych, Supabase i logice aplikacji.

## 10.63
- Dodano automatyczny klasyfikator zmian porównujący gałąź release z produkcyjnym main.
- FAST UI obsługuje bezpieczne zmiany CSS i statycznych assetów: tylko mały zestaw smoke testów, jeden build, weryfikacja paczki i bez Playwrighta.
- TARGETED obsługuje zmiany funkcjonalne frontendu: uruchamia tylko powiązane grupy regresji i E2E dla właściwej platformy.
- CRITICAL obejmuje backend, Supabase, bezpieczeństwo, synchronizację, push i samą infrastrukturę wydawania: zachowuje pełne testy oraz E2E mobile i desktop.
- Finalny build, verify:bundle, verify:release, ZIP, backup Drive i kontrola produkcji pozostają obowiązkowe dla każdego produkcyjnego wydania.
- PR checks korzystają z tego samego klasyfikatora, więc kolejne drobne poprawki będą sprawdzane znacznie szybciej bez obniżenia kontroli krytycznych zmian.

## 10.62
- Dodano po 8 px wewnętrznego odstępu po lewej i prawej stronie jednoliniowego nagłówka mobilnego.
- Zmniejszono slot numeru wersji z 48 px do 40 px, czyli do szerokości standardowych przycisków paska.
- Inicjały użytkownika (np. PW) nie przylegają już do prawej krawędzi i cały pasek ma bardziej równy rytm.
- Dodano regresyjny smoke test pilnujący bocznych odstępów i szerokości pola wersji.
- Desktop, dane, Supabase i logika aplikacji pozostają bez zmian.

## 10.61
- Wprowadzono gałęzie release/v<WERSJA>; main jest przeznaczony wyłącznie dla gotowych wydań.
- PR uruchamia szybkie grupy regresji dobrane do zmienionych plików zamiast pełnego zestawu testów.
- Finalne wydanie wykonuje każdą grupę regresji, Playwright, build, verify i pakowanie tylko jeden raz.
- Regresje pogrupowano na jobs, photos, protocol, roles, push, fuel, nameplates oraz obszary platformowe.
- verify:release sprawdza integralność wydania zamiast historycznych fragmentów implementacji i literalnych tekstów UI.
- Vercel ma twardy deploy gate wymagający finalnego zielonego runu, zweryfikowanego ZIP na Google Drive i oznaczenia ready_for_main.
- Post-deploy tworzy dowód z rzeczywistego app-version.json, Service Workera i diagnostyki Supabase zamiast ręcznych flag true/false.
- Podbicie wersji automatycznie aktualizuje także cache Service Workera, a repo zawiera CODEOWNERS i instrukcję ochrony main.

## 10.60
- pracownik mobilny może edytować każdy aktywny montaż, także gdy nie jest do niego przypisany; przypisanie instalatora jest informacją organizacyjną, a nie blokadą dostępu,
- pracownik tworzący nowy montaż może od razu wybrać głównego technika i dodatkowych instalatorów,
- wszyscy pracownicy mogą w aktywnym montażu zmieniać dane robocze, dodawać komentarze i zdjęcia oraz zarządzać listą instalatorów,
- zakończone montaże pozostają zablokowane dla zwykłych pracowników, aby chronić podpisaną dokumentację i protokoły,
- RLS Supabase dla jobs/job_access oraz zdjęć i komentarzy korzystających z helperów dostępu został rozszerzony na cały zespół pracowników,
- push o przypisaniu i zakończeniu montażu nie wymaga już wcześniejszego przypisania wykonującego pracownika,
- dodano regresję testową test:smoke:worker-shared-job-edit.

## 10.59
- uzupełnij opis zmian dla wersji 10.59

## 10.58
- uzupełnij opis zmian dla wersji 10.58

## 10.57
- uzupełnij opis zmian dla wersji 10.57

## 10.56
- uzupełnij opis zmian dla wersji 10.56

## 10.54
- Mobile / nowy montaż: formularz jest wyraźnie bardziej kompaktowy; zmniejszono pola danych klienta, status, mikrofony, komentarz i przycisk zapisu.
- `Zamknij` i `Wprowadź głosowo` są obok siebie w jednym rzędzie.
- `Data montażu` ma zwarty poziomy układ z mniejszym polem daty i przyciskiem `Wyczyść`.

## 10.53
- Mobile / nowy montaż: pole komentarza jest zwykłym komentarzem autora montażu dla każdego twórcy, także administratora.
- Specjalny `Komentarz administratora` pozostaje tylko przy edycji istniejącego zlecenia przez administratora.

## 10.26
- Mobile / pracownik: moduł „Paliwo” jest produkcyjnie dostępny z menu obok „Montaże”; pracownik może dodawać tankowania i widzi własną historię.
- Mobile / administrator: usunięto moduł „Urządzenia” z mobilnego przełącznika; urządzenia pozostają dostępne na desktopie.
- Paliwo: dodano ostrzeżenie i wymagane potwierdzenie, gdy kolejne tankowanie następuje po mniej niż 100 km od poprzedniego przebiegu.
- Desktop / Paliwo: dodano raport miesięczny floty z liczbą tankowań, litrami, kilometrami i średnim spalaniem dla każdego samochodu oraz całej floty.
- Desktop / Paliwo: administrator może poprawić litry i przebieg błędnego tankowania.
- Korekta zachowuje pierwotnego autora i czas wpisu oraz zapisuje pierwotne wartości, czas korekty, osobę korygującą i liczbę korekt.
- Baza pilnuje, aby poprawiony przebieg nie był niższy od poprzedniego ani wyższy od następnego tankowania.

## 10.25
- Paliwo: pojemność baków ustawiana na desktopie dla każdego auta.
- Paliwo: blokada tankowania ponad pojemność baku po stronie aplikacji i Supabase.
- Paliwo desktop: ostrzeżenie o nietypowo wysokim spalaniu względem wcześniejszej średniej.

## 10.24

- Mobile / Paliwo: usunięto instrukcyjny tekst pod nagłówkiem „Tankowania”, aby odzyskać miejsce na ekranie.
- Desktop: tekst instrukcyjny pozostaje bez zmian.
- Brak zmian w logice zapisu tankowań, przebiegów, spalania i powiadomień push.

## 10.23
- Dodano push do administratora po udanym zapisaniu tankowania przez pracownika.
- Treść powiadomienia zawiera pracownika, samochód z numerem rejestracyjnym, ilość paliwa i stan licznika.
- Tankowanie zapisane przez administratora nie generuje powiadomienia.
- Wydzielono osobną Edge Function `send-fuel-entry-push`, aby nie zmieniać istniejącej funkcji powiadomień o montażach.
- Funkcja weryfikuje zalogowanego użytkownika oraz `created_by` wpisu tankowania i odrzuca próbę wysłania push dla cudzego wpisu.
- Log `fuel_entry:<id>` chroni przed ponownym dostarczeniem tego samego tankowania do administratora.
- Błąd wysyłki push jest diagnostyczny i nie cofa poprawnie zapisanego tankowania.
- Brak nowej migracji SQL; wymaga wdrożenia Edge Function `send-fuel-entry-push`.
- Service worker używa cache `wawis-app-shell-v10.23`.

## 10.22
- Dodano na desktopie kolumnę „Śr. spalanie” w tabeli „Tankowania według samochodu”.
- Spalanie jest liczone automatycznie przy założeniu, że każde tankowanie odbywa się do pełna.
- Pierwszy zapis przebiegu stanowi wyłącznie punkt początkowy; wynik spalania pojawia się od drugiego tankowania danego auta.
- Średnia jest ważona łącznym dystansem: suma litrów z kolejnych pełnych tankowań / suma przejechanych kilometrów × 100.
- Wiersz „Wszystkie samochody” pokazuje średnie spalanie całej floty liczone z prawidłowych odcinków poszczególnych aut.
- Wersja mobilna pozostaje bez zmian i nie pokazuje statystyk spalania.
- Brak nowej migracji Supabase.
- Service worker używa cache `wawis-app-shell-v10.22`.

## 10.21
- Na desktopie sekcja „1. Nowe tankowanie” jest domyślnie zwinięta, aby nie zajmowała miejsca, gdy administrator tylko przegląda historię.
- Dodano przycisk „Rozwiń/Zwiń” z `aria-expanded`; pełny formularz pojawia się dopiero po rozwinięciu.
- Mobile pozostaje bez zmian: formularz tankowania jest od razu rozwinięty.
- Nie zmieniono walidacji przebiegu ani danych Supabase.
- Service worker używa cache `wawis-app-shell-v10.21`.

## 10.20
- Naprawiono pierwszy zapis przebiegu dla samochodu: brak wcześniejszego stanu licznika nie jest już zamieniany na `0 km`.
- Pierwszy przebieg może być dowolnym prawidłowym stanem początkowym, np. 12 000 km, 100 000 km lub 125 400 km, bez kontroli różnicy względem zera.
- Od drugiego tankowania nadal działa blokada cofnięcia przebiegu, potwierdzenie większego skoku i wymóg zdjęcia przy różnicy powyżej 5 000 km.
- Backendowa walidacja już poprawnie pomijała kontrolę dla pierwszego wpisu, więc wersja 10.20 nie wymaga nowej migracji SQL.
- Service worker używa cache `wawis-app-shell-v10.20`.

## 10.19
- Zablokowano zapis przebiegu niższego niż ostatnia wartość danego samochodu.
- Skok powyżej 2 000 km wymaga dodatkowego potwierdzenia z pokazaniem poprzedniej wartości, nowej wartości i różnicy.
- Ręczny skok powyżej 5 000 km jest blokowany do czasu poprawienia wartości lub dołączenia zdjęcia licznika.
- Dodano bazowy, wspólny dla całej floty ostatni przebieg; pracownik korzysta z niego do walidacji, ale nadal nie widzi wpisów innych osób.
- Dodano zabezpieczenie bazy przed cofnięciem licznika i przed skokiem ponad 5 000 km bez zdjęcia.
- Administrator na desktopie widzi tabelę samochodów z liczbą tankowań, sumą litrów oraz ostatnim tankowaniem.
- Kliknięcie samochodu filtruje historię; zestawienie nie jest wyświetlane w aplikacji mobilnej.
- Service worker używa cache `wawis-app-shell-v10.19`.

## 10.18
- Dodano dwa sposoby podania przebiegu: domyślne wpisanie ręczne albo zdjęcie z odczytem OCR/OpenAI.
- Ręczny wpis tankowania nie wymaga zdjęcia i nie wykonuje zbędnej operacji w prywatnym magazynie plików.
- Historia rozróżnia wpis ręczny bez zdjęcia od ręcznej korekty wyniku widocznego na zdjęciu.
- Usunięto z widoku sekcję „Flota firmowa” służącą do dodawania i ukrywania pojazdów; istniejąca flota pozostaje na liście wyboru.
- Uporządkowano numerację widoku do dwóch sekcji: nowe tankowanie oraz historia tankowań.
- Nie zmieniono zasad dostępu: pracownik widzi własne wpisy, administrator wszystkie.
- Service worker używa cache `wawis-app-shell-v10.18`.

## 10.17
- Usunięto Diagnostykę z górnego menu aplikacji mobilnej; moduł pozostaje w desktopowym panelu administratora.
- Dodano flotę: Doblo `SZA 6149G`, Doblo `SZA 0673A`, Vivaro `SZA 60398`, podnośnik `EL 8GP61` i Master `KR 9UH22`.
- Udostępniono mobilny moduł Paliwo pracownikom.
- Pracownik może dodawać tankowania i odczytywać zdjęcia licznika wyłącznie we własnym katalogu.
- Reguły RLS ograniczają historię pracownika do wpisów utworzonych przez jego konto; administrator widzi całość.
- Tylko administrator może zarządzać flotą, edytować lub usuwać wpisy i usuwać dowody zdjęciowe.
- Widok administratora pokazuje nazwisko osoby tankującej, a widok pracownika jest opisany jako „Moje tankowania”.
- Service worker używa cache `wawis-app-shell-v10.17`.

## 10.16
- Dodano lokalny OCR licznika uruchamiany przed połączeniem z OpenAI.
- Lokalny wynik jest uznawany tylko po wykryciu oznaczenia ODO/TOTAL oraz zgodnym odczycie w wielu przebiegach lub wyjątkowo wysokiej pewności.
- Odczyty TRIP, pojedyncze wyniki o zwykłej pewności oraz nieczytelne zdjęcia automatycznie przełączają analizę na OpenAI.
- Lokalny OCR ma 30-sekundowy limit czasu, dzięki czemu nie może bezterminowo zablokować formularza.
- Formularz pokazuje bieżący etap analizy oraz źródło zaakceptowanego wyniku: OCR, OpenAI albo korekta.
- Źródło odczytu jest zapisywane przy tankowaniu i pokazywane w historii.
- Service worker używa cache `wawis-app-shell-v10.16`.

## 10.15
- Zastąpiono domyślne ręczne pole przebiegu zdjęciem licznika wykonywanym aparatem telefonu.
- Dodano odczyt AI, który akceptuje wyłącznie główny licznik ODO/TOTAL, a odrzuca licznik dzienny TRIP i niejednoznaczne ujęcia.
- Przed zapisem wyświetlane są zdjęcie, odczytana liczba kilometrów i pewność rozpoznania; użytkownik musi je wizualnie potwierdzić.
- Pozostawiono awaryjną korektę błędnego odczytu, oznaczaną zerową pewnością AI.
- Zdjęcia licznika są kompresowane i zapisywane w prywatnym bucketcie z RLS wyłącznie dla administratora.
- Historia tankowań pozwala otworzyć dowód zdjęciowy za pomocą krótkotrwałego podpisanego adresu.
- Dodano diagnostykę modułu `fuel` dla odczytu, zapisu i otwierania zdjęcia oraz test regresyjny zabezpieczeń.
- Service worker używa cache `wawis-app-shell-v10.15`.

## 10.14
- Dodano testowy moduł `Tankowania` dostępny wyłącznie dla administratora na telefonie i komputerze.
- Formularz zapisuje numer rejestracyjny, ilość paliwa i pełny stan licznika, a dokładną datę i godzinę nadaje automatycznie serwer.
- Administrator może sam dodać numery rejestracyjne do listy testowej oraz czasowo ukrywać pojazdy na liście wyboru.
- Dodano historię 100 ostatnich tankowań z możliwością usuwania wpisów testowych i kontrolą, aby licznik nie cofał się względem poprzedniego zapisu.
- Utworzono osobne tabele `fuel_vehicles` i `fuel_entries` z walidacją danych, indeksami oraz RLS blokującym każdą operację osobom bez roli administratora.
- Błędy modułu trafiają do diagnostyki z oznaczeniem modułu `fuel`; udany zapis nie jest oznaczany jako błąd.
- Dodano test regresyjny dostępu, automatycznego czasu, walidacji i zabezpieczeń bazy.
- Service worker używa cache `wawis-app-shell-v10.14`.

## 10.13
- Poprawiono klasyfikację błędów i ostrzeżeń, aby jeden wpis nie był liczony w obu kategoriach.
- Usunięto fałszywe alarmy powodowane przez techniczne pola udanych operacji, np. `failedCount: 0`.
- Identyczne zdarzenia są grupowane i pokazywane z liczbą powtórzeń, np. `console.warn ×4`.
- Domyślny widok oraz liczniki obejmują ostatnie 24 godziny, a starsze wpisy są dostępne w zwijanej historii.
- Każde nowe zdarzenie zapisuje wersję aplikacji, platformę i techniczny moduł źródłowy bez danych klienta.
- Dodano bezpieczną migrację pola `diagnostic_module` oraz zgodność aplikacji ze starszym schematem podczas wdrażania.
- Dodano test regresyjny klasyfikacji, grupowania, zakresu czasu i rozpoznawania modułów.
- Service worker używa cache `wawis-app-shell-v10.13`.

## 10.12
- Dodano automatyczne ponowne podpisanie linku miniatury po błędzie jej załadowania.
- Niedziałający link jest usuwany z pamięci aplikacji i `sessionStorage`, aby nie wracał przy kolejnej próbie.
- Jeśli ponowiona miniatura również nie działa, aplikacja używa podpisanego linku do oryginalnego zdjęcia.
- Po nieudanym odzyskaniu pozostaje klikalny przycisk otwierający pełne zdjęcie zamiast stale uszkodzonej ikony obrazka.
- Dodano ciche zdarzenie diagnostyczne `photo.thumbnail.load.failed` z etapem odzyskiwania i liczbą prób, bez danych klienta.
- Dodano test regresyjny pamięci podpisanych URL-i, wymuszonego odświeżenia i podłączenia fallbacku w mobilnym widoku.
- Service worker używa cache `wawis-app-shell-v10.12`.

## 10.11
- Dodano limity czasu dla kolejnych etapów zapisu protokołu oraz limit całkowity 45 sekund, aby oczekiwanie na Supabase nie mogło bezterminowo blokować aplikacji mobilnej.
- Po sukcesie, błędzie i przekroczeniu czasu ekran protokołu jest zawsze ponownie odblokowywany, a użytkownik otrzymuje czytelny komunikat pozwalający ponowić zapis.
- Usunięto dodatkowe pobieranie protokołu po udanym zapisie; potwierdzony rekord wraca teraz bezpośrednio z operacji `insert` lub `update`.
- Przekroczenie czasu zapisuje w cichej diagnostyce zdarzenie `protocol.save.timeout` z etapem operacji i limitem czasu, bez danych klienta.
- Dodano test symulujący nigdy niekończący się upload oraz kontrolę braku dodatkowego odczytu po zapisie.
- Service worker używa cache `wawis-app-shell-v10.11`.

## 10.10
- Dodano trwały kursor zmian, zapisywany po każdym poprawnie obsłużonym wpisie synchronizacji.
- Pięciominutowe zabezpieczenie Realtime pobiera tylko zmienione zlecenia; pełny refresh pozostaje bezpiecznym fallbackiem dla instalacji bez nowej migracji.
- Kolejka operacji offline odzyskuje wygasłe blokady, stosuje backoff i potwierdza wykonanie stabilnym identyfikatorem po stronie serwera.
- Kolejka zdjęć przechowuje przygotowany plik i etap uploadu, dzięki czemu po przerwaniu nie kompresuje zdjęcia ponownie i uzgadnia stałą ścieżkę bez duplikatów.
- Dodano centralną, cichą diagnostykę bez danych klientów oraz jej podgląd w desktopowym module administratora.
- Dodano trwałą kolejkę kopii i funkcję kopiującą zdjęcia oraz protokoły do prywatnych bucketów w drugim projekcie Supabase.
- Dodano jawne GRANT, RLS i administracyjne ograniczenia odczytu dla nowych tabel.
- Service worker używa cache `wawis-app-shell-v10.10`.

## 10.09
- Powiększono tekst informacji o przetwarzaniu danych osobowych i zagospodarowaniu odpadów z 9 pt do 9,4 pt.
- Powiększono podpis klienta w protokole przy zachowaniu jego naturalnych proporcji oraz miejsca na pieczątkę instalatora.
- Zwiększono grubość kreski podpisu na ekranie telefonu z 2,2 px do 2,8 px, aby podpis był czytelniejszy na wydruku termicznym.
- Przesunięto początek głównej treści o 4 pt w górę, wykorzystując lepiej wysokość strony A4.
- Kontrolny protokół z dwiema jednostkami i potwierdzeniem płatności pozostaje na jednej stronie A4.
- Service worker używa cache `wawis-app-shell-v10.09`.

## 10.08
- Usunięto oznaczenie `WERSJA TESTOWA` z prawego górnego rogu protokołu PDF.
- Po prawej stronie pola podpisu klienta dodano osobną linię i opis `Pieczątka i podpis instalatora`.
- Wyśrodkowano nagłówek informacji o przetwarzaniu danych osobowych.
- Wyśrodkowano nagłówek zagospodarowania odpadów.
- Zachowano pełniejsze wykorzystanie A4, większą czcionkę, jedną stronę dokumentu i czarny kolor druku.
- Service worker używa cache `wawis-app-shell-v10.08`.

## 10.07
- Zmniejszono marginesy sekcji protokołu PDF do 12 pt, czyli około 4,2 mm.
- Powiększono wszystkie teksty protokołu, a nie tylko sekcję informacji i ustaleń.
- Tekst RODO i zagospodarowania odpadów zwiększono do 9 pt z interlinią 10,3 pt.
- Powiększono nagłówek firmy, dane klienta, realizację, urządzenia, płatność, potwierdzenie klienta i stopkę.
- Powiększono pole podpisu klienta przy zachowaniu proporcji oraz pustej prawej części na podpis pracownika i pieczątkę.
- Wykorzystano wolną wysokość strony, zachowując typowy protokół na jednej stronie A4.
- Service worker używa cache `wawis-app-shell-v10.07`.

## 10.06
- Zmniejszono zewnętrzne marginesy kart protokołu PDF z 32 pt do 16 pt, czyli do około 5,6 mm.
- Poszerzono wszystkie sekcje i obszary tekstu, zachowując bezpieczny obszar wydruku A4.
- Zwiększono czcionkę informacji o przetwarzaniu danych i zagospodarowaniu odpadów z 6,55 pt do 8 pt oraz podniesiono jej interlinię.
- Powiększono czcionki danych klienta, realizacji, urządzeń, płatności, nagłówków i stopki.
- Zagęszczono wyłącznie pionowe odstępy, aby typowy protokół nadal mieścił się na jednej stronie A4.
- Zachowano czarną czcionkę, proporcjonalny podpis klienta po lewej i wolną prawą połowę na podpis pracownika oraz pieczątkę.
- Service worker używa cache `wawis-app-shell-v10.06`.

## 10.05
- Dodano automatyczne przycinanie białych marginesów z obrazu podpisu klienta.
- Podpis jest skalowany w PDF z zachowaniem naturalnych proporcji zamiast wymuszania rozmiaru 240 × 32 punkty.
- Zwiększono wysokość pola podpisu i wyśrodkowano podpis nad jego linią.
- Przy ponownym otwarciu podpisu jego podgląd również zachowuje proporcje.
- Zachowano czarną czcionkę protokołu oraz pustą prawą stronę na podpis pracownika i pieczątkę.
- Dodano test obliczeń proporcjonalnego skalowania podpisu.
- Service worker używa cache `wawis-app-shell-v10.05`.

## 10.04
- Ustawiono wszystkie teksty protokołu PDF na czarny kolor pod wydruk termiczny Phomemo M832.
- Wzmocniono etykiety danych zlecenia i realizacji, nagłówki tabel, dane płatności, status tabliczki, teksty prawne, potwierdzenie klienta i stopkę.
- Zachowano układ podpisu klienta po lewej stronie oraz puste miejsce na podpis pracownika i pieczątkę.
- Dodano automatyczny test zabraniający jasnych i kolorowych tekstów w generatorze protokołu.
- Service worker używa cache `wawis-app-shell-v10.04`.

## 10.03
- Przeniesiono podpis klienta na lewą połowę sekcji potwierdzenia, bezpośrednio nad jego opisem.
- Skrócono linię podpisu do lewej części dokumentu.
- Prawą połowę pozostawiono pustą na ręczny podpis pracownika i pieczątkę.
- Usunięto powtórzoną datę spod podpisu; data podpisania pozostaje w nagłówku protokołu.
- Dodano test źródłowy pilnujący tego układu i zaktualizowano kontrolny render PDF.
- Service worker używa cache `wawis-app-shell-v10.03`.

## 10.02
- Zapisany protokół PDF jest podczas drukowania renderowany w pamięci telefonu do obrazu PNG.
- Phomemo otrzymuje wyłącznie obraz, ponieważ test na M832 potwierdził obsługę obrazów z menu udostępniania iPhone'a.
- Wszystkie strony PDF są łączone pionowo w jeden obraz przeznaczony do wydruku na rolce.
- Plik wydruku nie jest zapisywany w `Zdjęciach`, `Plikach` ani `Pobranych`.
- Dodano ładowany dopiero podczas drukowania renderer PDF.js w wersji 5.4.394.
- Service worker używa cache `wawis-app-shell-v10.02`.

## 10.01
- Przycisk mobilny ma nazwę `Drukuj protokół` i przekazuje do systemowego menu iPhone'a wyłącznie plik PDF.
- Usunięto tytuł i tekst z pakietu udostępniania, aby Phomemo nie wybierało funkcji nieobsługiwanej przez M832.
- Usunięto awaryjne pobieranie PDF-u z akcji drukowania; dokument nie zapisuje się pracownikowi w telefonie.
- Brak obsługi bezpośredniego przekazania PDF jest zgłaszany czytelnym komunikatem.
- Service worker używa cache `wawis-app-shell-v10.01`.

## 10.00
- Usunięto z nagłówka desktopowego Centrum 360 powielone małe pole `Szukaj… Ctrl K`.
- Usunięto sąsiedni, niepotrzebny przycisk `Dzisiaj`.
- Zachowano główne globalne wyszukiwanie klienta, telefonu, adresu, modelu i numeru seryjnego.
- Naprawiono przejście z wyniku typu `Kontrahent`: moduł otwiera listę zamiast pustego widoku.
- Wyszukany klient jest automatycznie zaznaczany i od razu pokazuje się jego panel szczegółów.
- Nie zmieniono mobilnej paginacji, zwijanych kart urządzeń ani kontroli tabliczek.
- Service worker używa cache `wawis-app-shell-v10.00`.

## 9.99
- Usunięto prefiks `Przez:` z nazwiska osoby kończącej zlecenie w widoku mobilnym.
- Wymuszono wyświetlanie imienia i nazwiska wykonawcy w jednej linii.
- Zwężono mobilne przyciski paginacji do 28 × 30 px, a wielokropek do 9 px.
- Cały układ `‹ 1 2 3 … ostatnia ›` pozostaje w jednym rzędzie również przy stronach środkowych, gdzie występują dwa wielokropki.
- Krytyczne style paginacji są dołączone do jej komponentu, aby zmiana nie była blokowana przez stary cache arkusza CSS na iPhonie.
- Zwijane karty urządzeń oraz kontrola kompletu tabliczek z wersji 9.98 pozostają bez zmian.
- Service worker używa cache `wawis-app-shell-v9.99`.

## 9.98
- Poszerzono lewą kolumnę mobilnego wiersza `ZAKOŃCZONO` i dodano wymuszony odstęp od daty.
- Data zakończenia oraz wiersz `Przez: [pracownik]` są wyśrodkowane w prawej części.
- Karty `Urządzenie 1`, `Urządzenie 2` itd. są domyślnie zwinięte po otwarciu zlecenia.
- Każde urządzenie można rozwinąć niezależnie przez dotknięcie jego nagłówka; przycisk `Usuń` pozostaje osobną akcją administratora.
- Zwijanie nie zmienia sprawdzania kompletu tabliczek ani blokady zakończenia zlecenia.
- Service worker używa cache `wawis-app-shell-v9.98`.

## 9.97
- Nazwa firmy i `Piotr Wasik` są wyświetlane w jednym wierszu nagłówka protokołu.
- Adres połączono z NIP-em, a telefon, e-mail i stronę WWW umieszczono w jednym wierszu.
- Usunięto REGON z protokołu powykonawczego.
- Zmniejszono i wyrównano pionowe odstępy w kartach danych zlecenia, realizacji i płatności.
- Zwiększono czcionkę informacji o przetwarzaniu danych osobowych i ustalenia dotyczącego odpadów, zachowując typowy protokół na jednej stronie A4.
- Service worker używa cache `wawis-app-shell-v9.97`.

## 9.96
- Dodano kartę `Protokół klienta` w desktopowych szczegółach zakończonego zlecenia administratora.
- Desktop pobiera istniejący wpis z `job_protocols` i pokazuje datę podpisania zapisanego PDF.
- Dodano pełnoekranowy podgląd PDF osadzony w aplikacji.
- Dodano standardowy wydruk z przeglądarki oraz firmową wysyłkę do klienta z `biuro@wawis.pl`.
- Wysyłka korzysta z istniejącej Edge Function `send-job-protocol-email`, więc pracownik ani administrator nie używa prywatnej skrzynki.
- Brak prawidłowego e-maila klienta bezpiecznie wyłącza przycisk wysyłki.
- Nie zmieniono schematu bazy ani mobilnego tworzenia, płatności i podpisu protokołu.
- Service worker używa cache `wawis-app-shell-v9.96`.

## 9.95
- Zwężono mobilne kafelki paginacji do 30 × 32 px i zmniejszono odstępy między nimi do 3 px.
- Dodano osobne klasy aktywnego widoku mobilnego, aby reguły nie były nadpisywane przez starszy układ paginacji.
- Wymuszono jeden rząd strzałek, numerów stron i wielokropka bez zawijania.
- Dodano 14 px odstępu między etykietą `Zakończono` a kolumną danych.
- Data zakończenia oraz wykonawca są wyśrodkowane w prawej kolumnie.
- Test produkcyjnego builda sprawdza obecność aktywnych klas i końcowych reguł CSS 9.95.
- Service worker używa cache `wawis-app-shell-v9.95`.

## 9.94
- Zmniejszono mobilne przyciski paginacji i zablokowano ich zawijanie do drugiego rzędu.
- Mobilna paginacja pokazuje najwyżej trzy sąsiednie numery stron, zachowując skróty do pierwszej i ostatniej strony.
- Data montażu oraz data zakończenia są wyrównane do prawej strony w szczegółach zlecenia.
- Wykonawca zakończenia jest pokazywany w osobnej linii, bez nachodzenia daty na etykietę `Zakończono`.
- Service worker używa cache `wawis-app-shell-v9.94`.

## 9.93
- Naprawiono natywne pole `Data zapłaty` na iPhonie: jego ramka nie wychodzi już poza prawą krawędź karty potwierdzenia zapłaty.
- Formularz płatności i wszystkie jego pola mają jawne ograniczenie szerokości oraz `box-sizing: border-box`, dlatego padding pola daty mieści się wewnątrz dostępnego miejsca.
- Zachowano czcionkę 16 px zapobiegającą automatycznemu przybliżaniu formularza przez Safari.
- PDF, podpis klienta, zapis płatności, druk i wysyłka pozostają bez zmian.
- Service worker używa cache `wawis-app-shell-v9.93`.

## 9.92
- Usunięto z PDF sekcję `Dokumentacja zapisana w aplikacji`, która powtarzała dane dostępne już w zleceniu.
- Zwężono pionowy układ danych zlecenia, płatności i podpisu, zachowując czytelność wydruku A4 dla Phomemo M832.
- Dodano poprawioną, skróconą informację o przetwarzaniu danych osobowych opartą na art. 6 i 13 RODO; dokument nie przedstawia realizacji umowy jako zgody klienta i nie zawiera nieaktualnej zapowiedzi powołania inspektora.
- Dodano ustalenie dotyczące zagospodarowania odpadów na podstawie art. 3 ust. 1 pkt 32 ustawy o odpadach.
- Podpis klienta potwierdza zakończenie montażu, ewentualną płatność i akceptację ustalenia dotyczącego odpadów.
- Usunięto z PDF zdanie o niezastępowaniu faktury lub paragonu.
- Service worker używa cache `wawis-app-shell-v9.92`.

## 9.91
- Pola kwoty, rodzaju płatności, sposobu płatności i daty w mobilnym protokole używają czcionki 16 px.
- iPhone nie powinien już automatycznie przybliżać całego formularza po dotknięciu pola kwoty ani pozostawiać widoku w powiększonej skali po wpisaniu wartości.
- Nie zablokowano ręcznego powiększania aplikacji; poprawka dotyczy wyłącznie automatycznego zoomu pól formularza w Safari/WebKit.
- Układ, zapis płatności, podpis, PDF, druk i wysyłka pozostają bez zmian.
- Service worker używa cache `wawis-app-shell-v9.91`.

## 9.90
- Usunięto z mobilnego formularza protokołu informację `Nie zastępuje faktury, paragonu ani innego dokumentu księgowego`.
- Nagłówek `Potwierdzenie klienta` pozostał, ale usunięto opis potwierdzania zakończenia montażu i danych płatności.
- Przed złożeniem podpisu nie są już pokazywane teksty `Brak podpisu klienta` ani opis osobnego, nieruchomego ekranu; pozostaje sam przycisk `Podpis klienta`.
- Po złożeniu podpisu nadal jest widoczny jego status, a działanie podpisu, zapisu PDF, płatności, druku i wysyłki nie zostało zmienione.
- Service worker używa cache `wawis-app-shell-v9.90`.

## 9.89
- Zapisany protokół bez płatności nie pokazuje już pustej sekcji zawierającej wyłącznie nagłówek `Potwierdzenie zapłaty`.
- Sekcja płatności pojawia się podczas uzupełniania protokołu albo wtedy, gdy płatność została rzeczywiście zapisana i ma podsumowanie.
- Przycisk `Zmień protokół` otrzymał czytelniejszą nazwę `Uzupełnij protokół`, ponieważ prowadzi do danych płatności i podpisu klienta.
- Zapis PDF, płatność, podpis, druk Phomemo i firmowa wysyłka pozostają bez zmian.
- Service worker używa cache `wawis-app-shell-v9.89`.

## 9.88
- Uproszczono dolną część mobilnego formularza protokołu bez zmian w samym PDF i sposobie zapisu płatności.
- Usunięto opis „Opcjonalnie dodawane do tego samego protokołu PDF” spod nagłówka potwierdzenia zapłaty.
- Usunięto komunikat „Potwierdzenie zapłaty nie zostanie dodane do protokołu”, gdy opcja płatności jest wyłączona.
- Usunięto stałe i chwilowe komunikaty o konieczności ponownego podpisu po zmianie danych; pozostawiono status podpisu oraz przycisk otwierający osobny ekran podpisu.
- Zachowano przełącznik `Dodaj`, pola kwoty, rodzaju, metody i daty, ponowne podpisanie zmienionego dokumentu oraz wszystkie funkcje wersji 9.87.
- Service worker używa cache `wawis-app-shell-v9.88`.

## 9.87
- Mobile pracownika i administratora: akcja e-mail nie otwiera już Outlooka, Mail ani prywatnej skrzynki telefonu.
- Przycisk `Wyślij z biuro@wawis.pl` wywołuje nową zabezpieczoną Edge Function `send-job-protocol-email`, która pobiera prywatny PDF i wysyła go jako załącznik z firmowego adresu.
- Serwer ponownie sprawdza sesję, dostęp użytkownika do zlecenia, status `Zakończone`, powiązanie protokołu ze zleceniem i zgodność odbiorcy z adresem klienta zapisanym w zleceniu.
- Dodano idempotentny skrypt `supabase/setup-job-protocol-email-v9.87.sql` oraz tabelę `job_protocol_email_log` z RLS, rejestrem nadawcy, odbiorcy, pracownika, statusu i identyfikatora dostawcy.
- Wysyłka używa Resend z kluczem przechowywanym wyłącznie w sekretach Supabase; domena `wawis.pl` musi być zweryfikowana przed uruchomieniem produkcyjnym.
- Dodano klucz idempotencji dostawcy, blokadę ponownej wysyłki przez 30 sekund, limit PDF 10 MB i bezpieczne kodowanie danych klienta w treści wiadomości.
- Menu systemowe telefonu pozostało wyłącznie przy druku w Phomemo; zapis PDF nadal działa bez zmian.
- Dodano test jednostkowy, test zabezpieczeń funkcji, test SQL oraz mobilny scenariusz E2E pracownika wysyłającego protokół z biuro@wawis.pl.
- Service worker używa cache `wawis-app-shell-v9.87`.

## 9.86
- Mobile pracownika i administratora: na zakończonym zleceniu pozostaje jeden przycisk `Protokół`; pobieranie, e-mail i druk są dostępne dopiero wewnątrz protokołu.
- Dodano opcjonalne potwierdzenie zapłaty z kwotą, rodzajem wpłaty, metodą i datą. Dane są zapisywane w zleceniu przez idempotentny skrypt `supabase/setup-job-payment-confirmation-v9.86.sql`.
- Zmiana danych po zapisaniu dokumentu unieważnia poprzedni podpis i wymaga ponownego podpisania przez klienta przed zastąpieniem PDF.
- Przycisk `Drukuj lub wyślij` rozwija akcje `Drukuj w Phomemo`, `Wyślij e-mailem` i `Zapisz PDF w telefonie`, bez dokładania przycisków do karty zlecenia.
- Druk w Phomemo przekazuje PDF do systemowego menu udostępniania telefonu, z którego można wybrać aplikację Phomemo i drukarkę M832.
- PDF otrzymał jasny, oszczędny układ do druku termicznego, okrągły znak `W`, pełne dane firmy oraz opcjonalną sekcję potwierdzenia zapłaty.
- Dodano test zapisu płatności, wymiany istniejącego protokołu, układu mobilnego oraz jednostronicowy wzorzec PDF z płatnością.
- Service worker używa cache `wawis-app-shell-v9.86`.

## 9.85
- PDF protokołu używa oryginalnego logo WAWIS znajdującego się w aplikacji.
- W nagłówku dodano pełne dane firmy: WAWIS Chłodnictwo i Klimatyzacja, Piotr Wasik, ul. Rolnicza 40, 42-400 Zawiercie, tel. 606 553 984, biuro@wawis.pl, NIP 6492040094 i REGON 240887046.
- Usunięto z nagłówka tekst „Potwierdzenie zakończenia montażu”; w jego miejscu znajdują się teraz dane kontaktowe i rejestrowe firmy.
- Zachowano jedną stronę A4, dane zlecenia, urządzenia, dokumentację, podpis klienta oraz oznaczenie wersji testowej.
- Generator ma awaryjny znak WAWIS na wypadek chwilowej niedostępności pliku logo.
- Service worker używa cache `wawis-app-shell-v9.85`.

## 9.84
- Mobile: uporządkowano ekran protokołu — dane zlecenia mają stały układ etykieta–wartość, a urządzenia są pokazane jako osobne karty bez zlewających się kolumn.
- Zmniejszono i ujednolicono typografię, odstępy, komunikat wersji testowej oraz podsumowanie zdjęć na wąskich ekranach iPhone'a.
- Podpis klienta przeniesiono z przewijanej treści protokołu do osobnego, pełnoekranowego okna bez przewijania i bez przesuwania podczas rysowania.
- Podpis wymaga osobnego zatwierdzenia; po powrocie protokół pokazuje jego status i pozwala go zmienić przed zapisaniem PDF.
- Testy wydania sprawdzają pełną wysokość nieruchomego ekranu, blokadę przewijania, zatwierdzenie podpisu oraz wynikowy CSS i JavaScript.
- Service worker używa cache `wawis-app-shell-v9.84`.

## 9.83
- Mobile: ekran protokołu przebudowano na sprawdzonej pełnoekranowej obudowie kreatora „Dodaj urządzenie”.
- AppModal protokołu zawiera teraz jeden główny element `.mobileDeviceWizard`, zamiast wielu bezpośrednich sekcji podatnych na ogólne reguły `.modal`.
- Nagłówek, przewijany środek i przyciski na dole działają według tego samego układu co kreator urządzeń.
- Zachowano podpis, generowanie PDF, zapis, pobranie i wysyłkę e-mail; testy sprawdzają również wynikowy CSS i JavaScript.
- Service worker używa cache `wawis-app-shell-v9.83`.

## 9.82
- Mobile: protokół został całkowicie odłączony od ogólnej klasy `.modal` używanej przez podgląd zdjęć; stare reguły nie mogą już ustawić jego zawartości w jednym rzędzie ani nadać jej ciemnego tła.
- Dodano osobną klasę układu protokołu i widoczny numer uruchomionej wersji w jego nagłówku.
- Po aktywacji nowego Service Workera aplikacja automatycznie przeładowuje stronę, ograniczając pozostawanie telefonu na starej paczce po aktualizacji.
- Test wizualny wersji mobilnej otwiera protokół i sprawdza rzeczywisty układ okna, a kontrola `dist` sprawdza wynikowy CSS i JavaScript.
- Service worker używa cache `wawis-app-shell-v9.82`.

## 9.81
- Mobile: naprawiono ekran protokołu, którego zawartość na iPhonie była nadpisywana przez stare globalne style klasy `.modal` i układała się jedna na drugiej.
- Protokół otrzymał końcowy, odseparowany układ: białe tło, pionowy przepływ treści, kontrolowane przewijanie i prawidłowe marginesy bezpiecznego obszaru iPhone'a.
- Safari nie może już automatycznie powiększać tekstu wewnątrz protokołu, a pole podpisu zachowuje pełną szerokość oraz wysokość 170 px.
- Podgląd zdjęć i pozostałe okna aplikacji zachowują dotychczasowe działanie.
- Dodano test wydania pilnujący kolejności i odporności stylów protokołu.
- Service worker używa cache `wawis-app-shell-v9.81`.

## 9.80
- Mobile pracownika i administratora: nowy formularz klienta/montażu automatycznie wstawia bieżącą lokalną datę urządzenia do pola `Data montażu`.
- Data jest obliczana przy każdym otwarciu nowego formularza, a użytkownik nadal może ją ręcznie zmienić albo wyczyścić.
- Edycja istniejącego montażu zachowuje jego zapisaną datę i nie zastępuje jej bieżącym dniem.
- Dodano test wydania obejmujący lokalną datę, świeży formularz oraz brak zmiany wzorca i istniejących danych.
- Service worker używa cache `wawis-app-shell-v9.80`.

## 9.79
- Mobile pracownika i administratora: przycisk `Utwórz protokół` jest dostępny wyłącznie na zleceniu, które ma już status `Zakończone`; protokół nie uczestniczy w zakończeniu i nie może go zablokować.
- Po podpisie klienta PDF jest zapisywany w prywatnym bucketcie `job-protocols` i wiązany ze zleceniem w tabeli `job_protocols`.
- Na zakończonej karcie z zapisanym dokumentem pojawiają się akcje `Pobierz protokół` i `Wyślij e-mailem`; iPhone przekazuje PDF do systemowego menu udostępniania, a przeglądarka bez obsługi udostępniania otwiera e-mail z siedmiodniowym linkiem.
- Dodano idempotentny skrypt `supabase/setup-job-protocols-v9.79.sql`, prywatny dostęp RLS wyłącznie dla administratora i użytkowników mających dostęp do danego zlecenia oraz blokadę tworzenia protokołu dla niezakończonego zlecenia.
- Protokół pozostaje opcjonalny i testowy; pracownik nie musi go tworzyć, a numery seryjne nadal nie trafiają do PDF.
- Test wydania sprawdza kolejność zakończenie → protokół, zapis i późniejsze pobranie, obsługę e-maila, RLS, brak numerów seryjnych oraz rzeczywiste renderowanie jednostronicowego PDF.
- Service worker używa cache `wawis-app-shell-v9.79`.

## 9.78
- Mobile pracownika i administratora: w szczegółach każdego zlecenia dodano opcjonalny przycisk `Protokół TEST`.
- Protokół pokazuje wyłącznie dane dostępne w karcie zlecenia: klienta, kontakt, adres, termin, status, monterów, modele JW/JZ, stan zdjęć tabliczek i liczbę pozostałych zdjęć.
- Klient może podpisać się palcem w pełnoekranowym oknie na telefonie, wyczyścić podpis i utworzyć PDF; na iPhonie aplikacja korzysta z systemowego udostępniania pliku, a w pozostałych przeglądarkach pobiera PDF.
- Funkcja jest testowa i nieobowiązkowa: nie blokuje zakończenia zlecenia, nie zmienia jego statusu i nie zapisuje protokołu ani podpisu w Supabase.
- Numery seryjne nie są pokazywane w protokole, ponieważ administrator uzupełnia je później na podstawie zdjęć tabliczek.
- Dodano osadzone czcionki z polskimi znakami oraz test wydania pilnujący uprawnień, opcjonalności i braku zapisu do backendu.
- Service worker używa cache `wawis-app-shell-v9.78`.

## 9.77
- Wersja wyłącznie techniczna, bez zmian graficznych i bez nowej migracji SQL.
- Desktop i mobile: zapis statusu, notatki, komentarza, przypisania pracownika, danych urządzenia i zdjęć odświeża tylko zmieniony montaż lub jego szczegóły; pełne przeładowanie listy pozostaje przy dodaniu/usunięciu montażu oraz jako pięciominutowy fallback.
- PUSH: zdarzenia `focus`, `pageshow` i `visibilitychange` korzystają z jednej kontroli w oknie 10 minut; start aplikacji i powrót internetu nadal wymuszają natychmiastową kontrolę.
- PUSH: zwykła kontrola subskrypcji wykonuje jeden odczyt rekordu zamiast sekwencji odczyt–zapis–odczyt, a `last_seen_at` jest podtrzymywane najwyżej raz na 6 godzin; samonaprawa brakującego lub wygasłego endpointu pozostaje aktywna.
- Centrum 360: centralne liczniki, dane kolejki SMS i urządzeń mają współdzielony cache 5 minut oraz deduplikację równoległych zapytań.
- Mobile offline: synchronizacja korzysta z aktualnego kontekstu bez przebudowy callbacku po każdej zmianie listy; timer 45 s działa tylko wtedy, gdy faktycznie czekają zdjęcia lub operacje.
- Service worker używa cache `wawis-app-shell-v9.77`.

## 9.76
- Mobile pracownika: przy tworzeniu nowego klienta/montażu można wybrać `Nowe`, `W trakcie` albo `Zakończ od razu`.
- `Zakończ od razu` wymaga kompletu tabliczek; serwer zapisuje zlecenie jako `W trakcie`, a zakończenie jest wykonywane automatycznie dopiero po potwierdzeniu wszystkich tabliczek w Supabase, z zachowaniem PUSH do administratora.
- Pracownik może teraz rozpocząć także zlecenie ze statusu `Nowe` (`Nowe` → `W trakcie`), a `Niezrealizowane` → `W trakcie` nadal działa jako `Rozpocznij ponownie`.
- Test nowego wyboru statusu pracownika jest częścią pełnego i mobilnego procesu wydania.
- Brak zmian w wyglądzie desktopu i brak nowej migracji SQL.

## 9.75
- Desktop i mobile: odświeżanie listy montaży jest odseparowane od pobierania profili, powiadomień i szczegółów; świeża lista może pojawić się mimo chwilowego 500/504 w pobocznych danych.
- Desktop: Realtime dla `jobs` odświeża pojedynczy montaż, a zdjęcia i komentarze odświeżają wyłącznie szczegóły otwartej karty; pełny fallback działa co 5 minut i nie uruchamia się ponownie przy samym `SUBSCRIBED`.
- Desktop i mobile: pobieranie zdjęć/komentarzy jednego montażu ma limit 7 s; po przekroczeniu limitu spinner kończy się i pojawia się ręczne `Ponów` zamiast automatycznej pętli retry.
- Desktop i mobile: metadane zdjęć i komentarze są renderowane przed generowaniem signed URL miniatur; miniatury 400 px są podpisywane w tle, a pełny obraz nadal dopiero po kliknięciu.
- Desktop i mobile: nieudane odświeżenie szczegółów w tle nie ukrywa wcześniej poprawnie załadowanych zdjęć i komentarzy.
- Mobile: dodano taki sam limit szczegółów, błąd lokalny z `Ponów`, deferred thumbnails i lazy loading miniatur jak na desktopie, bez zmian w kolejce/offline uploadu.
- Auth desktop i mobile: chwilowy 500/504 nie jest dowodem wylogowania; retry przywracania sesji jest ograniczony do 30 s, a wylogowanie lokalne nie czeka bez końca na wolny endpoint Auth.
- Service worker: cache aplikacji podbity do `wawis-app-shell-v9.75`.
- Brak nowej migracji SQL i brak zmian w RLS/Storage; v9.75 zmienia logikę klienta i odświeżania.

## 9.74
- Mobile: lista montaży pobiera się jako pierwsza i niezależnie od profili, powiadomień oraz pozostałych danych.
- Mobile: po poprawnym pobraniu listy chwilowy 500/504 w Auth/profilach nie usuwa ani nie zasłania świeżych montaży.
- Mobile: niespodziewane SIGNED_OUT jest weryfikowane przed wylogowaniem; timeout Auth nie czyści lokalnej sesji.
- Mobile: ręczne Odśwież najpierw pobiera montaże, a synchronizację zdjęć/kolejki uruchamia później w tle.
- Service worker: nowy cache aplikacji dla 9.74.

## 9.73
- Bezpieczne usuwanie błędnego urządzenia: tabliczki pozostałych urządzeń nie są już przenoszone ani zmieniane w Storage.
- Zdjęcia tabliczek mają jawne przypisanie photo_kind / device_index / unit_ref w tabeli photos; wszystkie dotychczasowe tabliczki zostały zbackfillowane.
- Po usunięciu urządzenia kolejne urządzenia są logicznie przenumerowane przez metadane, a ich fizyczne pliki pozostają bez zmian.
- Plik usuwanego urządzenia jest kasowany tylko wtedy, gdy żaden pozostały rekord już go nie używa.
- Dodano zgodność ochronną z v9.72 na czas przejścia.

## 9.72
- Administrator: bezpośrednie usuwanie błędnie dodanego urządzenia z sekcji „Urządzenia i tabliczki” na mobile i desktopie.
- Usunięcie czyści tabliczki JZ/JW oraz ręczne potwierdzenia wybranego urządzenia.
- Przy usunięciu urządzenia ze środka listy pozostałe urządzenia i ich tabliczki są automatycznie przenumerowywane.
- Backend: dodano admin-only RPC admin_delete_job_device; aktualizacja jobs automatycznie synchronizuje tabelę devices.

## 2026-08-26 — 9.71
- Mobile: zdarzenia Realtime dla jobs/job_access odświeżają tylko zmienione zlecenie zamiast całego refreshAll.
- Mobile: zdjęcia i komentarze nadal odświeżają wyłącznie szczegóły otwartego zlecenia.
- Mobile: usunięto duplikujące pełne odświeżenie przy SUBSCRIBED oraz ograniczono globalny fallback do 5 minut.
- Mobile: po focus/visibility pełny refresh jest wykonywany tylko po dłuższej przerwie; otwarte zlecenie odświeża się niezależnie.
- Mobile: wszystkie równoległe pełne refreshAppData współdzielą jedno zapytanie in-flight.
- Mobile: automatyczne przywracanie sesji korzysta z cichego refreshu, a retry po błędzie przejściowym nie uderza w serwer co 5 s tylko co 30 s.
- Mobile: usunięto czterokrotny post-upload retry szczegółów 1,2/5/12/20 s; został jeden debounced fallback dla konkretnego zlecenia.
- Kolejka/offline, kompresja i mechanizm PUSH pozostają bez zmian.

## 9.70
- PUSH jest obowiązkowy: usunięto możliwość wyłączania na desktopie i mobile; mobilny wskaźnik jest stały, zielony i pokazuje ON.
- Przy każdym wejściu, powrocie do aplikacji, odzyskaniu internetu i cyklicznym healthchecku aplikacja sprawdza oraz naprawia subskrypcję PUSH.
- Jeśli zgoda systemowa jest już przyznana, brakująca subskrypcja jest odtwarzana automatycznie bez pytania użytkownika.
- Jeśli serwer oznaczy endpoint jako wygasły po 404/410, aplikacja usuwa starą subskrypcję, tworzy nowy endpoint i ponownie zapisuje go w Supabase.
- Dla nowego urządzenia z permission=default aplikacja prosi o jednorazową zgodę przy pierwszym geście użytkownika (wymóg iOS/Web Push).
- Starsze wywołanie funkcji wyłączającej nie dezaktywuje PUSH; dla zgodności próbuje utrzymać aktywną subskrypcję.

## 2026-08-25 — 9.69
- Mobile: pobieranie zdjęć z serwera działa tak jak na desktopie — miniatury 400 px w szczegółach, pełny obraz dopiero po kliknięciu.
- Mobile: signed URL-e zdjęć mają cache w sessionStorage i deduplikację równoległych zapytań.
- Mobile: reload szczegółów montażu deduplikuje równoległe żądania, a realtime nie używa już pollingu co 10 s ani łańcucha 4 retry.
- Kolejka/offline po stronie mobile pozostała bez zmian.

# Wawis v9.68

- Desktop: usunięto serię ponowień szczegółów po 1,2 / 5 / 12 / 20 s; Realtime wykonuje jedno zdebounce’owane odświeżenie otwartego zlecenia.
- Desktop: zdjęcia i komentarze otwartego zlecenia odświeżają się niezależnie od globalnego `refreshAll()`.
- Desktop: przy otwieraniu zlecenia generowany jest wyłącznie signed URL miniatury 400 px; pełny signed URL powstaje dopiero po kliknięciu zdjęcia lub uruchomieniu odczytu tabliczki.
- Desktop: dodano blokadę równoległych zapytań o ten sam signed URL oraz blokadę równoległych `reloadJobDetails(jobId)`.
- Desktop: cache signed URL działa również w `sessionStorage` i zachowuje linki po zwykłym odświeżeniu strony przez bezpieczne okno około 55 minut.
- Mobile: logika zdjęć i Realtime pozostaje bez zmian; zmieniono wyłącznie numer wersji.

# Wawis v9.62

- Baza: v9.59 + poprawka stabilnego stanu PUSH po odświeżeniu.
- Desktop: przycisk „Odczytaj kody” zachowuje EAN/Code128 jako źródła potwierdzone.
- Jeśli kod kreskowy numeru seryjnego nie zostanie rozpoznany, uruchamia się wąski lokalny odczyt tylko pola z oznaczeniem `SN:`.
- Numer odczytany z nadruku jest automatycznie wpisywany jako „Do sprawdzenia”, a nie jako potwierdzony kod kreskowy.
- Mobile i układ desktopu pozostają bez zmian względem bazy 9.59.

## 9.59
- Mobile: ujednolicone wysokości małych kontrolek i badge’y.
- Mobile: lżejsze cienie i delikatniejsze obramowania kart/paneli.
- Mobile: wyrównany spacing między nagłówkiem, ikonami statusów, pierwszą kartą i kolejnymi kartami.
- Bez zmian logiki i układu aplikacji.


## 9.53 — mobilny widok Montaży: lżejszy i bardziej kompaktowy
- Zmniejszono etykietę wersji do dyskretnego `v9.53` w górnym rzędzie panelu.
- Zachowano układ akcji `+ / odśwież / D` dla administratora oraz brak diagnostyki u pracownika.
- PUSH pozostaje w dolnym rzędzie obok użytkownika, ale zajmuje mniej miejsca.
- Zmniejszono pastylki statusu na kartach i odstępy wewnątrz kart.
- Uproszczono ramki i cienie oraz zmniejszono puste przestrzenie między nagłówkiem, ikonami statusów i listą.
- Pozycja zaakceptowanych badży liczników na ikonach statusów pozostaje bez zmian.
## 9.42
- mobile: przebudowano wyłącznie górny panel Montaży na izolowany, dwurzędowy układ liczony pod szerokość telefonu,
- admin: pierwszy rząd mieści wersję, `+`, synchronizację, `D` i mini-przełącznik PUSH; drugi rząd zawiera mały filtr i użytkownika,
- pracownik: ten sam kompaktowy układ bez diagnostyki `D` i bez osobnego przycisku wylogowania; dodatkowe moduły administracyjne nadal nie są pokazywane,
- tytuł aktywnego statusu jest mniejszy i wyśrodkowany, a oryginalne cztery kolorowe grafiki statusów pozostały bez zmian,
- mobilna karta listy nie dodaje dodatkowych bocznych wcięć, dzięki czemu panel wykorzystuje pełną dostępną szerokość i nie powinien zawijać PUSH/filtra,
- brak zmian desktopu, bazy, Supabase, RLS, zdjęć, synchronizacji i logiki zleceń.

## 9.39
- desktop i mobile: po rozpoznaniu sesji aplikacja pokazuje ostatnią lokalną kopię profilu i listy montaży, zanim zakończy się pełny odczyt z Supabase,
- aktualne dane są zawsze pobierane normalnie z Supabase i automatycznie zastępują lokalny snapshot,
- dyskretny status `Odświeżanie` informuje o trwającej synchronizacji bez blokowania ekranu,
- kolejne identyfikatory odświeżeń chronią stan React przed spóźnioną, starszą odpowiedzią serwera,
- zapis snapshotu porównuje `server_fetched_at_ms`, dlatego starsza lokalna kopia nie może zastąpić nowszej,
- desktopowy snapshot pomija zdjęcia i komentarze szczegółowe; ich pobieranie i wszystkie zapisy pozostają bez zmian,
- dodano test `test:smoke:cache-first-refresh`; brak zmian logowania, SQL, tabel, RLS, uprawnień, Storage, zdjęć i Edge Functions.

## 9.38
- mobile/pracownik: ostatnio pobrane karty montaży, komentarze i dane urządzeń są przechowywane w IndexedDB osobno dla każdego konta i dostępne po utracie internetu,
- komentarze, dane urządzeń/numerów seryjnych oraz żądanie zakończenia montażu mają trwałą kolejkę offline; zdjęcia i tabliczki korzystają z istniejącej kolejki plików,
- automatyczna synchronizacja działa po zdarzeniu `online`, cyklicznie w tle oraz po ręcznym użyciu przycisku synchronizacji,
- kolejność synchronizacji chroni zakończenie montażu: najpierw zdjęcia tabliczek, potem urządzenia i komentarze, na końcu status po serwerowej weryfikacji kompletu tabliczek,
- zapis komentarza ma identyfikator UUID generowany na telefonie, co zapobiega podwójnym komentarzom podczas ponowień,
- zmiany statusu i urządzeń mają kontrolę konfliktu względem stanu bazowego; aplikacja nie nadpisuje późniejszej zmiany administratora,
- Centrum synchronizacji pokazuje razem zdjęcia i zmiany danych, obsługuje ręczne ponowienie oraz odrzucenie lokalnej zmiany w konflikcie,
- dodano cache aplikacji w istniejącym `push-sw.js`; wcześniej uruchomiona aplikacja i załadowane moduły mogą wystartować bez sieci,
- ręczna ikona odświeżenia uruchamia bezpieczną synchronizację zamiast twardego przeładowania strony,
- tworzenie nowego klienta bez internetu jest jawnie blokowane, aby nie tworzyć konfliktów i duplikatów kontrahentów,
- wylogowanie usuwa lokalny snapshot kart, natomiast kolejki robocze pozostają przypisane do identyfikatora właściwego użytkownika,
- dodano test `test:smoke:mobile-full-offline`; brak migracji SQL, zmian tabel, RLS i Edge Functions.

## 9.37
- desktop i mobile: komentarz zapisany przez pracownika uruchamia powiadomienie push do wszystkich administratorów z aktywną subskrypcją,
- kliknięcie powiadomienia otwiera kartę właściwego montażu; treść komentarza nie jest umieszczana w systemowym powiadomieniu,
- Edge Function sprawdza zalogowanego autora, rekord komentarza, zgodność `job_id` oraz dostęp przez głównego montera lub `job_access`, zanim użyje klucza serwisowego do wysyłki,
- komentarze administratora nie generują push, a typ logu `job_comment:<comment_id>` zabezpiecza przed podwójną wysyłką tego samego komentarza do tego samego administratora,
- nieudana wysyłka push nie cofa zapisanego komentarza ani istniejącego powiadomienia wewnątrz aplikacji,
- dodano test `test:smoke:comment-admin-push` dla desktopu, mobile, kontroli dostępu, antyduplikacji i odporności zapisu na awarię push,
- brak migracji SQL; po publikacji aplikacji trzeba ponownie wdrożyć Edge Function `send-assignment-push`.

## 9.36
- desktop i mobile: galeria `Zdjęcia montażu` oraz galeria tabliczek znamionowych mają osobne listy nawigacji,
- naprawiono przypadek, w którym tabliczki były poprawnie ukryte wśród miniaturek, ale pojawiały się po użyciu strzałki `następne` lub `poprzednie`,
- otwarcie zwykłego zdjęcia przekazuje do podglądu wyłącznie zwykłe zdjęcia, a otwarcie tabliczki przy JZ/JW wyłącznie tabliczki,
- podgląd obsługuje teraz także awaryjne adresy `signed_url`, `original_image_url` i `local_preview_url`,
- zmiana zlecenia czyści aktywny podgląd i kontekst galerii, aby zdjęcia nie mieszały się między kartami,
- brak migracji SQL, zmian Supabase, Edge Functions, Storage i RLS.

## 9.35
- desktop administratora: kreator `Urządzenia` został zwężony z 700 px do maksymalnie 540 px i otrzymał spokojny, neutralny wygląd premium,
- naprawiono rzeczywistą przyczynę szerokich pasów po bokach: wewnętrzny `.mobileDeviceWizard` wypełnia teraz 100% modalu mimo globalnego centrowania `.modal`,
- promień zewnętrznego okna zmniejszono do 18 px, a nagłówek ma kompaktowe kwadratowe przyciski cofnięcia i zamknięcia,
- karta urządzenia ma 78 px, przycisk dodania 40 px, a boczne odstępy obszaru roboczego 18 px,
- jaskrawy niebieski przycisk zapisu zastąpiono grafitowym; pozostałe akcenty są neutralne, a zieleń pozostaje wyłącznie przy poprawnym statusie tabliczek,
- mobile, Supabase, SQL, Edge Functions, Storage i RLS pozostają bez zmian.

## 9.34
- desktop administratora: przebudowano wygląd okna `Urządzenia` otwieranego z akcji `Dodaj / edytuj urządzenia i tabliczki`,
- usunięto wymuszoną wysokość kreatora, która przy jednym urządzeniu tworzyła dużą pustą białą powierzchnię; wysokość dopasowuje się teraz do treści, a dłuższe etapy zachowują przewijanie,
- modal ma profesjonalną hierarchię powierzchni: biały nagłówek i stopkę, jasnoszare tło robocze oraz oddzielne białe karty urządzeń,
- karta urządzenia, status tabliczek, oznaczenie Single/Multi i ikona zostały uporządkowane; dodano dyskretny stan najechania,
- `Dodaj kolejne urządzenie` jest kompaktowym przyciskiem 48 px zamiast dużego pustego panelu,
- główna akcja ma etykietę `Zapisz urządzenia` i wyraźny niebieski styl; mobilny kreator zachowuje dotychczasowy wygląd i etykietę `Zapisz montaż`,
- brak migracji SQL, zmian Supabase, Edge Functions, Storage i RLS.

## 9.33
- błędy Supabase `500`, `502`, `503`, `504`, timeouty i chwilowe problemy z połączeniem pokazują komunikat `Serwer chwilowo przeciążony — spróbuj ponownie`, zamiast technicznego komunikatu mogącego sugerować błąd autoryzacji,
- klasyfikacja działa wspólnie dla logowania, przywracania sesji, odświeżania danych oraz zapisów montaży, kontrahentów i urządzeń na desktopie i mobile,
- aplikacja zachowuje lokalnego użytkownika podczas przejściowej awarii i automatycznie ponawia przywracanie danych co 5 sekund; stan jest czyszczony dopiero po rzeczywistym zdarzeniu `SIGNED_OUT`,
- błędy `401/403`, wygaśnięty JWT, RLS i brak uprawnień pozostają odrębnymi błędami autoryzacji,
- zapisanie montera nie jest już cofane ani oznaczane jako nieudane tylko dlatego, że osobna wysyłka push chwilowo się nie udała,
- brak migracji SQL, zmian Edge Functions, Storage i RLS.

## 9.32
- desktop/tabliczki: lokalny odczyt nadrukowanego modelu korzysta teraz z pełnego wbudowanego katalogu 214 pozycji EAN i 213 unikalnych kodów modeli Rotenso, zamiast ograniczać się do pojedynczych reguł,
- typowe pomyłki obrazu `S/5`, `O/0`, `I/1`, `L/1`, `B/8`, `Z/2`, `G/6` oraz dodatkowe odstępy są korygowane wyłącznie przez dopasowanie do potwierdzonego kodu katalogowego,
- `ES50Xi R17` i warianty odczytu `ESSOXi`, `ES5OXi`, `ES5 0X1` uzupełniają `Rotenso`, `Elis Silver 5,0 kW`, JW i powiązany EAN `5905567614293`,
- pozycja katalogowa może zostać zaakceptowana po jednym jednoznacznym dopasowaniu nawet przy niskiej ogólnej pewności OCR; nadal nie są zapisywane wartości spoza katalogu,
- dodano szerszy wariant przygotowania obrazu dla nadruków modelu w górnej lewej części etykiety,
- numer seryjny nadal pochodzi wyłącznie z Code 128/39, a `Odczytaj kody` nie uruchamia OpenAI,
- brak migracji SQL, zmian Edge Functions, Storage i RLS.

## 9.31
- desktop/tabliczki: niebieski przycisk `Odczytaj kody` po odczycie EAN/Code 128 uruchamia lokalne rozpoznawanie wyłącznie krótkiego, nadrukowanego kodu modelu Rotenso,
- lokalny odczyt działa bez OpenAI i bez fioletowego przycisku AI; wynik jest przyjmowany tylko po dopasowaniu do słownika oraz dwóch zgodnych przebiegach albo jednym przebiegu o wysokiej pewności,
- przypadek `EO50Xo R17` uzupełnia `Rotenso`, `Elis 5,0 kW`, moc `5,0 kW` i jednostkę zewnętrzną JZ; typowe pomyłki obrazu `EOSOXo` / `EO5OXo` są korygowane wyłącznie po pewnym dopasowaniu słownikowym,
- lokalny odczyt nie analizuje i nie zapisuje numeru seryjnego — SN nadal pochodzi wyłącznie z Code 128, dzięki czemu nie wracają dawne pomyłki szerokiego OCR,
- funkcja dotyczy tylko desktopowego okna tabliczki; mobile pozostaje bez OCR,
- brak migracji SQL, zmian Edge Functions, Storage i RLS.

## 9.30
- desktop/tabliczki/AI: dokładny kod modelu Rotenso jest teraz wyszukiwany nie tylko w polu `model_code`, ale też w pełnej transkrypcji i notatkach analizy AI,
- etykiety takie jak `EO50Xo R17` uzupełniają automatycznie `Rotenso`, `Elis 5,0 kW`, typ jednostki zewnętrznej i moc `5,0 kW`, nawet gdy AI umieści kod w `raw_text`,
- instrukcja analizy obrazu wymusza sprawdzenie krótkiego nadruku nad kodem kreskowym i zapis kodów Xi/Xo/Xm do pola modelu,
- numer seryjny odczytany z Code 128 nadal ma pierwszeństwo i nie jest mieszany z modelem ani EAN-em,
- brak migracji SQL i brak zmian w Supabase Storage lub Edge Functions.

## 9.29
- desktop administratora: dodano w szczegółach montażu akcję `Dodaj / edytuj urządzenia i tabliczki`,
- desktop: akcja otwiera ten sam kreator Single/Multi, modeli, mocy i zdjęć tabliczek co workflow mobilny,
- desktop: dodano bezpośredni zapis zdjęć tabliczek do prywatnego bucketu `job-photos` w katalogu `nameplates`,
- desktop: formularz edycji ładuje istniejące tabliczki i zachowuje je podczas dopisywania kolejnych urządzeń/JW,
- mobile administratora: akcja `Urządzenia` otwiera istniejący kreator urządzeń i tabliczek; pracownik zachowuje akcję `Tabliczki`,
- brak migracji SQL i brak zmian Edge Functions.

## 9.28
- desktop/tabliczki: dodano automatyczne prostowanie obrazu po nieudanym standardowym odczycie kodów kreskowych,
- czytnik próbuje kąty od -18° do +18° co 3°, w wariancie normalnym i kontrastowym,
- retry działa dla uniwersalnego lokalnego dekodera, natywnego BarcodeDetector i lokalnego dekodera EAN-13,
- standardowy szybki odczyt pozostaje pierwszy; prostowanie uruchamia się wyłącznie, gdy nadal brakuje EAN lub SN,
- brak OCR i brak automatycznego AI — `Odczytaj przez AI` pozostaje ręczną opcją awaryjną.

## 9.27
- desktop i mobile: kolejne nagranie komentarza administratora dopisuje tekst do istniejącego komentarza zamiast go zastępować; każde nagranie trafia do nowej linii.

## 9.25
- desktop: dodano `VoiceNoteButton` przy polu `Komentarz administratora` w formularzu nowego i edytowanego zlecenia,
- mikrofon jest stałą prawą kolumną pola komentarza, a rozpoznany tekst zapisuje się bezpośrednio do `admin_note`,
- sesja głosowa używa istniejącego okna `Nagrywanie komentarza` i przycisku `Zakończ nagrywanie`,
- komunikat o braku obsługi wskazuje Chrome/Edge na komputerze,
- mobile bez zmian funkcjonalnych; brak SQL i zmian Supabase.

## 9.24
- desktop administratora / Montaże: po otwarciu szczegółów zlecenia lewa lista i prawy panel mają niezależne przewijanie pionowe,
- lewy panel przechwytuje pionowe kółko myszy przed wewnętrznym `tableWrap`, więc lista przewija się również wtedy, gdy kursor znajduje się bezpośrednio nad tabelą,
- wysokość split-view została ograniczona do bieżącego viewportu (`100dvh`), aby obszar przewijania nie wychodził pod dolną krawędź ekranu,
- prawy panel szczegółów zachowuje własny scroll; mobile bez zmian.

## 9.23
- nowy/edytowany montaż: usunięto z formularza przełączniki `Zgoda na SMS` i `Aktywne przypomnienia`; oba ustawienia są zapisywane automatycznie jako włączone, bez klikania,
- usunięto stały opis `Mów naturalnie, bez komend i bez podawania nazw pól`, aby skrócić mobilny formularz; samo dyktowanie i okno `Zakończ i sprawdź` pozostają bez zmian,
- nie zmieniono historycznych rekordów w bazie; wymuszenie `true` działa dla nowych i ponownie zapisywanych zleceń,
- dodano test `test:smoke:mobile-new-job-sms-defaults`.

## 9.22
- mobile administrator: naprawiono realny układ formularza zamiast kolejnego nadpisania media-query; komentarz korzysta z tego samego `voiceFieldRow` co pola Miejscowość/Ulica,
- mikrofon komentarza jest stałą drugą kolumną 44 px po prawej stronie textarea,
- puste akcje `Wyczyść datę` i `Wyczyść komentarz` są ukryte, dzięki czemu formularz jest krótszy i czytelniejszy,
- data ma własną ramkę `installationDateInputShell`; natywny `input[type=date]` nie dziedziczy już ogólnego `.input`, co eliminuje wychodzenie prawego zaokrąglenia poza modal na iOS,
- krytyczny layout ma zabezpieczenie zarówno w JSX, jak i końcowym bloku CSS poza media-query.

## 9.21
- mobile administrator: przebudowano `Komentarz administratora` na stabilny układ `pole + mikrofon`, dzięki czemu mikrofon nie spada już pod pole i pozostaje po prawej stronie jak przy `Miejscowość`,
- komentarz został dodatkowo obniżony do kompaktowych 2 wierszy, przy zachowaniu modalu `Nagrywanie komentarza` i przycisku `Zakończ nagrywanie`,
- sekcja `Data montażu` ma etykietę i `Wyczyść datę` w jednym kompaktowym wierszu,
- pole `input[type=date]` ma osobne ograniczenia szerokości dla iOS (`inline-size`, `max-inline-size`, `appearance:none`), aby prawa krawędź i zaokrąglenie nie wychodziły poza modal,
- bez zmian: instalatorzy są ukryci przy dodawaniu nowego zlecenia i dostępni dopiero przy edycji.

## 9.20
- mobile administrator: pole `Komentarz administratora` w nowym/edytowanym montażu jest niższe i bardziej kompaktowe, a mikrofon znajduje się po prawej stronie pola,
- dyktowanie komentarza administratora otwiera jawne okno `Nagrywanie komentarza` z podglądem rozpoznawanego tekstu i przyciskiem `Zakończ nagrywanie`,
- po zakończeniu nagrywania rozpoznany tekst jest wpisywany bezpośrednio do komentarza administratora,
- podczas tworzenia nowego montażu ukryto sekcję `Instalatorzy (opcjonalnie)`; sekcja pozostaje dostępna przy edycji istniejącego zlecenia,
- dodano test `test:smoke:mobile-new-job-comment`.

## 9.19
- mobile administrator: Diagnostyka została schowana pod kompaktowym przyciskiem `D` obok przeładowania; menu zawiera test push na bieżący telefon i pobranie raportu,
- mobile administrator: `Komentarz administratora` można wprowadzić głosowo przez mikrofon przy polu komentarza,
- mobile pracownik: dodano przycisk `+` i formularz dodania nowego klienta/zlecenia,
- zlecenie utworzone przez pracownika ma wymuszony status `Nowe` i `main_technician_id = null`; pracownik-twórca nie jest ustawiany jako główny monter,
- twórca dostaje tylko wpis `job_access`, aby mógł widzieć utworzone zlecenie do czasu decyzji administratora o obsadzie,
- dodawanie kontrahenta przez pracownika korzysta z ograniczonej funkcji `worker_create_or_get_contractor_for_job` SECURITY DEFINER; funkcja nie udostępnia katalogu kontrahentów ani prywatnych danych istniejących klientów,
- dodano test `test:smoke:mobile-worker-add-client`.

## 9.18
- mobile administrator: dodano jawny panel `Diagnostyka` pod sekcją Push; test konkretnego telefonu i raport diagnostyczny nie są już ukryte pod ikoną dokumentu w nagłówku,
- nagłówek administratora ma tylko dwie akcje (`Dodaj`, `Przeładuj`), dzięki czemu wersja ma więcej miejsca i układ pozostaje równy na iPhonie,
- mobilna synchronizacja Web Push nie zapisuje już `push_subscriptions` bezpośrednio z klienta; używa uwierzytelnionej Edge Function,
- naprawiono przypadek jednego iPhone'a używanego kolejno na różnych kontach: backend może przepisać istniejący endpoint do aktualnie zalogowanego użytkownika tylko po potwierdzeniu zgodności `p256dh` i `auth`,
- wyłączanie subskrypcji także przechodzi przez backend i weryfikuje klucze urządzenia,
- nie poluzowano RLS tabeli `push_subscriptions`,
- Edge Function `send-assignment-push` zaktualizowano do obsługi `sync_subscription` i `disable_subscription`, zachowując `push_test`, `job_completed` i `job_assigned`,
- dodano test `test:smoke:push-mobile-reassignment`.

## 9.17
- push: `Push aktywne` oznacza teraz aktywną subskrypcję potwierdzoną także po stronie Supabase, a nie tylko lokalny wpis w PushManager,
- przy wejściu/powrocie do aplikacji automatycznie odświeżane są endpoint, klucze, `is_active` i `last_seen_at` bieżącej subskrypcji,
- desktopowa Diagnostyka administratora otrzymała testowe powiadomienie push do jego aktywnych urządzeń bez zamykania zlecenia,
- mobilna ikona Diagnostyki administratora otwiera menu z testem push na dokładnie bieżący telefon oraz pobraniem raportu,
- Edge Function `send-assignment-push` obsługuje admin-only zdarzenie `push_test` i opcjonalne filtrowanie konkretnego endpointu,
- `job_completed` ma kontrolowany retry odczytu statusu po stronie Edge Function oraz retry klienta tylko dla HTTP 409,
- wynik testu push jest zapisywany w `push_delivery_log` jako typ `push_test`,
- dodano test `test:smoke:push-reliability` do pełnego, mobilnego i desktopowego release runnera,
- brak nowej migracji SQL; należy ponownie wdrożyć Edge Function `send-assignment-push`.

## 9.16
- mobile administrator: przy tworzeniu nowego montażu z przycisku `+` usunięto całą sekcję `Urządzenia w montażu`, typy single/multi, modele, numery seryjne i zdjęcia tabliczek,
- nowy montaż zapisuje się bez danych urządzeń; puste domyślne pola nie są zapisywane jako urządzenie,
- urządzenia i tabliczki pozostają dostępne po utworzeniu montażu: przy edycji istniejącego zlecenia oraz w osobnym kreatorze tabliczek,
- nie zmieniono blokady zakończenia zlecenia wymagającej zdjęć tabliczek JW/JZ,
- desktop pozostaje bez zmian,
- dodano test `test:smoke:mobile-new-job-no-devices` do pełnego i mobilnego release runnera,
- brak nowej migracji SQL.

## 9.15
- mobile administrator: przebudowano górny pasek tak, aby wersja i akcje nie zawijały się ani nie przesuwały względem siebie,
- menu modułów na iPhonie ma cztery równe kolumny i ograniczone skalowanie tekstu, co usuwa nachodzące napisy,
- dodano `viewport-fit=cover` i obsługę `safe-area-inset-*`, aby menu nie wchodziło pod systemowy pasek iOS,
- usunięto osobną ikonę wylogowania administratora; kliknięcie pola z nazwą administratora wylogowuje,
- pracownik zachowuje własną ikonę wylogowania, ponieważ kliknięcie jego nazwy ma inną funkcję,
- przycisk odświeżania wykonuje teraz rzeczywiste `window.location.reload()` zamiast niewidocznego dla użytkownika samego pobrania danych przez `refreshAll()`,
- dodano test `test:smoke:mobile-admin-header`, również do pełnego i mobilnego release runnera,
- brak nowej migracji SQL.

## 9.14
- dodano `jobs.completed_at` i `jobs.completed_by` oraz trigger zapisujący rzeczywistą chwilę i autora przejścia do statusu `Zakończone`,
- administrator widzi datę i godzinę zakończenia w szczegółach zlecenia zarówno na desktopie, jak i w widoku mobilnym,
- historyczne zlecenia zakończone przed 9.14 nie dostają sztucznej daty; brak dokładnego czasu jest jawnie oznaczony,
- po przejściu do `Zakończone` aplikacja wywołuje push `job_completed`; nieudany push nie cofa zakończenia,
- istniejąca Edge Function `send-assignment-push` została rozszerzona o bezpieczną obsługę zakończeń i wysyła systemowy web push do aktywnych subskrypcji administratorów,
- Edge Function weryfikuje status zlecenia w bazie oraz dostęp pracownika do wskazanego montażu,
- dodano ochronę przed ponownym wysłaniem tego samego push po tej samej chwili zakończenia,
- nowy SQL: `job-completion-tracking-v9.14.sql`; wymaga również ponownego wdrożenia Edge Function `send-assignment-push`,
- dodano test `test:smoke:job-completion`.

## 9.13
- desktopowa lista Montaże otrzymała kolumnę `Tabliczki` pomiędzy `Monter` i `Data montażu`,
- status jest agregowany dla wszystkich oczekiwanych JZ/JW: zielone `Potwierdzone`, czerwone `Niepotwierdzone` z licznikiem oraz neutralne `Brak urządzeń`,
- administrator może ręcznie potwierdzić konkretną JZ/JW również bez zdjęcia; ręczne potwierdzenie można cofnąć,
- zatwierdzony status zdjęcia (`photos.ocr_status = approved`) i ręczne potwierdzenie są równorzędne tylko dla desktopowego statusu administracyjnego,
- dodano tabelę `nameplate_manual_verifications` z unikalnością `job_id + device_index + unit_ref` i admin-only RLS,
- lista montaży pobiera lekki metadane tabliczek i ręcznych potwierdzeń bez pobierania obrazów,
- mobile nie korzysta z ręcznych potwierdzeń, więc obowiązek zdjęć przed zakończeniem montażu pozostaje nienaruszony,
- dodano test `test:smoke:desktop-nameplate-verification-status` dla single, multi, braku zdjęcia i ręcznego potwierdzenia.

## 9.12
- desktop: całkowicie usunięto lokalny OCR/Tesseract z odczytu tabliczek znamionowych oraz zasoby `public/ocr/`,
- interfejs odczytu tabliczki ma tylko dwie ścieżki: **Odczytaj kody** i **Odczytaj przez AI**,
- czytnik kodów nie używa już tekstowego fallbacku: EAN-13 oraz Code 128/39 mogą pochodzić wyłącznie z rzeczywistego dekodera kodów kreskowych,
- AI odczytuje nadrukowaną markę, model, moc i opcjonalnie SN/EAN, przy czym twardy EAN/SN z kodu kreskowego ma pierwszeństwo,
- model Rotenso odczytany przez AI uzyskuje status potwierdzonego wyłącznie po dokładnym dopasowaniu do katalogu; niepotwierdzony model AI jest blokowany przed automatycznym zapisem,
- zachowano rozdzielenie PC/EAN od SN oraz walidację Xi/JW, Xo/JZ i Xm/JZ dla całego katalogu 214 kodów,
- przebudowano testy regresyjne tabliczek pod architekturę barcode + AI bez lokalnego OCR,
- brak nowej migracji SQL; mobile bez zmian.

## 9.11
- desktop: dodano drugi profil tabliczki bez obowiązkowego EAN-u — nadrukowany kod modelu + Code 128 jako numer seryjny,
- dodano skupiony OCR górnej części etykiety (`scanDesktopNameplateModelCode`), który nie szuka dowolnego tekstu, tylko dokładnego kodu obecnego w katalogu Rotenso,
- model może zostać automatycznie przyjęty po dwóch zgodnych przebiegach OCR albo po jednym odczycie o wysokiej pewności,
- ograniczone korekty OCR `X1 -> Xi` oraz `X0 -> Xo` są dozwolone wyłącznie wtedy, gdy wynik odpowiada dokładnemu modelowi z katalogu,
- brak EAN-u nie uruchamia już pełnego fallbacku ani nie blokuje wyniku, jeśli model i SN są kompletne,
- kod modelu Rotenso nie może zostać zaklasyfikowany jako numer seryjny Code 128,
- dodano test `test:smoke:desktop-nameplate-layout-profiles` z realnym przypadkiem `R35Xi R18 / 140201BFT7N28261B000931`,
- zachowano wcześniejsze zabezpieczenia PC/EAN vs SN oraz Xi/JW, Xo/JZ, Xm/JZ dla 214 kodów,
- brak nowej migracji SQL; mobile bez zmian.

## 9.10
- desktop: dodano uniwersalny dekoder EAN-13/Code 128 oparty na `barcode-detector` 3.2.1 / ZXing WebAssembly, uruchamiany przed natywnym `BarcodeDetector`,
- skanowanie obejmuje kilka zachodzących pasów tabliczki, aby niezależnie łapać górny PC/EAN i dolny kod SN,
- `universal_barcode` i `native_barcode` mają pierwszeństwo przy numerze seryjnym przed OCR,
- automatyczny OCR SN nie może już zapisać pojedynczego lub urwanego kandydata; wymagany jest identyczny wynik z co najmniej dwóch przebiegów OCR przy jawnej etykiecie SN/Serial,
- usunięto z UI fallback wybierający najdłuższy ciąg alfanumeryczny z surowych detekcji,
- dodano test `test:smoke:desktop-nameplate-universal-reader` z przypadkiem `5905567600791 / 540S25420034B110171916` i błędnym fragmentem `0034B110171918`,
- zachowano pełną walidację 214 kodów Rotenso oraz poprawki JW/JZ z 9.09,
- brak nowej migracji SQL; mobile bez zmian funkcjonalnych.

## 9.09
- desktop OCR: EAN z fallbacku OCR jest akceptowany wyłącznie z pola `PC/EAN`, `EAN` lub `GTIN`; usunięto globalne wyszukiwanie 13-cyfrowych okien w całym tekście tabliczki,
- desktop barcode: `printed_text` z `SN` oraz numeryczny `Code 128` nie mogą zostać awansowane do EAN-13,
- naprawiono błąd `target.unitRef === 'JZ'` przy rzeczywistej wartości `jz`, który mógł zapisywać JZ jako `indoor` w centralnym katalogu,
- klasyfikacja urządzenia opiera się najpierw na kodzie modelu: `Xi=JW`, `Xo=JZ`, `Xm=JZ`, a dopiero potem na polu `unit_type`,
- oficjalny wbudowany katalog Rotenso jest źródłem nadrzędnym dla znanych EAN-ów i nie może być nadpisany przez `confirmed_scan`,
- dodano test `test:smoke:desktop-nameplate-ean-separation` z realnymi przypadkami I35Xi/I35Xo i kontrolą wszystkich 214 kodów Rotenso,
- dodano idempotentny SQL `nameplate-product-catalog-repair-official-v9.09.sql` przywracający 183 aktualne oficjalne wpisy centralnego katalogu,
- mobile bez zmian.

## 9.08
- desktop: w formularzu „Nowy montaż / zlecenie” usunięto sekcję dodawania urządzeń; nowe zlecenie zapisuje klienta, adres, status, datę, komentarz administratora i instalatorów bez wymuszania danych urządzenia,
- desktop: sekcja urządzeń pozostaje dostępna przy edycji istniejącego montażu, więc starsze dane i ręczna korekta urządzeń nie zostały usunięte,
- desktop: menu boczne zostało lekko zagęszczone — tekst pozycji zmniejszono z 18 px do 17 px, pozycje z 58 px do 52 px oraz zmniejszono odstępy i ikony, aby ograniczyć pionowe przewijanie na niższym ekranie,
- mobile: bez zmian funkcjonalnych i wizualnych,
- brak nowej migracji Supabase.

## 9.07

- usunięto płatny fallback `MediaRecorder -> /api/transcribe-client-voice -> OpenAI` z głosowego wprowadzania danych klienta,
- dyktowanie klienta korzysta wyłącznie z natywnego `SpeechRecognition`/`webkitSpeechRecognition` dostępnego w przeglądarce,
- Chrome i Edge na desktopie oraz Safari na iPhonie pozostają obsługiwane, jeżeli przeglądarka udostępnia rozpoznawanie mowy,
- Firefox i inne przeglądarki bez Web Speech pokazują jasny komunikat o użyciu Chrome/Edge zamiast wysyłania nagrania do płatnego API,
- usunięto `api/transcribe-client-voice.js`; `OPENAI_API_KEY` pozostaje wyłącznie dla ręcznego odczytu tabliczek przez AI,
- parser 9.05 oraz poprawki naturalnego dyktowania 19/19, telefonu i e-maila pozostają bez zmian,
- brak nowej migracji Supabase.

## 9.06

**Głosowe dane klienta także na desktopie**

- `Wprowadź głosowo` działa na desktopie, nie tylko na iPhonie,
- Chrome/Edge używają natywnego Web Speech, gdy jest dostępne,
- Firefox i inne przeglądarki bez `SpeechRecognition` korzystają z `MediaRecorder` i serwerowej transkrypcji,
- dodano endpoint `api/transcribe-client-voice.js`, zabezpieczony ważną sesją Supabase,
- fallback używa istniejącego `OPENAI_API_KEY` oraz domyślnie modelu `gpt-4o-mini-transcribe`,
- nagrania nie są zapisywane w Supabase ani Storage,
- mikrofony przy pojedynczych polach również mają fallback desktopowy,
- komunikaty o błędach mikrofonu nie są już opisane wyłącznie jako błędy Safari/iPhone,
- brak nowej migracji Supabase.

## 9.05

**Naturalne głosowe wprowadzanie danych bez komend**

- usunięto wymóg wypowiadania nazw pól typu `telefon`, `e-mail`, `miasto` i `ulica`,
- telefon jest wykrywany jako osobny, spójny numer 9-cyfrowy lub `+48`, zamiast zbierania wszystkich cyfr z całej wypowiedzi,
- realny błąd z 9.04 (`19/19` + `600 700 909` → `1919600700909`) ma dedykowany test regresyjny,
- naturalny ciąg `Jan Nowak Polna 19 przez 19 Zawiercie ... 600 700 909` jest rozbijany bez etykiet pól,
- e-mail jest rozpoznawany po `małpa/@` i `kropka`; niepełny adres jest pozostawiany pusty zamiast zgadywania,
- Web Speech prosi Safari o maksymalnie 5 alternatyw i wybiera wariant najlepiej pasujący do danych klienta,
- dodano ostrzeżenie w podglądzie, gdy e-mail nie został rozpoznany pewnie,
- brak nowej migracji Supabase.

## 9.04

**Stabilizacja głosowego wprowadzania danych klienta na iPhonie**

- pełne dyktowanie działa jako sesja kończona ręcznie przyciskiem `Zakończ i sprawdź`, zamiast kończyć formularz po pierwszej frazie zwróconej przez Safari,
- po automatycznym zakończeniu fragmentu przez Safari aplikacja ponawia nasłuchiwanie i łączy kolejne fragmenty w jeden tekst,
- dodano podgląd tekstu `Usłyszano do tej pory` podczas aktywnego mikrofonu,
- usunięto ponowne uruchamianie pojedynczego mikrofonu przed pełnym zakończeniem poprzedniej instancji, co ogranicza `audio-capture`,
- parser rozumie `19 przez 19`, `19/19`, `łamane przez`, `ukośnik` i `slash`,
- z frazy `Jan Nowak ulica Polna 19 przez 19 Zawiercie ... telefon 600 700 909` poprawnie wydziela klienta, ulicę, numery, miejscowość i telefon,
- dodano e-mail do pełnego dyktowania i osobny mikrofon przy polu e-mail, w tym zamianę `małpa`, `kropka` i literowanych końcówek,
- brak nowej migracji Supabase.

## 9.03

**Głosowe wprowadzanie danych klienta**

- dodano `Wprowadź głosowo` w formularzu montażu/zlecenia oraz w formularzu kontrahenta,
- jedna wypowiedź może uzupełnić nazwę klienta / firmy, telefon, kod pocztowy, miejscowość, ulicę, numer domu i numer lokalu,
- rozpoznane dane trafiają najpierw do edytowalnego podglądu i wymagają kliknięcia `Zastosuj dane`,
- dodano osobne mikrofony przy nazwie klienta, osobie kontaktowej, telefonie, miejscowości i ulicy,
- parser obsługuje polskie cyfry wypowiadane pojedynczo w numerze telefonu oraz adresy w formacie `12/4`,
- dodano czytelne komunikaty dla braku zgody na mikrofon, braku mowy, problemu z siecią i niedostępnej funkcji przeglądarki,
- kod pocztowy jest składany z miejscowością, a numer domu/lokalu z ulicą, więc wersja nie wymaga zmiany schematu Supabase,
- dodano test `test:smoke:client-voice` do pełnego, mobilnego i desktopowego procesu wydania.

## 9.02
- przeprowadzono pełny audyt oficjalnego katalogu 2026/2027 Systemy klimatyzacji Rotenso,
- dodano wszystkie 183 unikalne bieżące EAN-y jednostek wewnętrznych i zewnętrznych z głównego katalogu: split pokojowe, split komercyjne, multi HP/S/N-Line i agregaty Unico,
- zachowano 31 starszych rewizji i potwierdzonych aliasów, aby nadal rozpoznawać urządzenia już zamontowane,
- łączny wbudowany katalog wzrósł do 214 kodów,
- dodano pełny idempotentny seed Supabase `nameplate-product-catalog-full-current-v9.02.sql`, plik CSV i raport audytu,
- skorygowano moce agregatów Hiro zgodnie z aktualnym katalogiem (m.in. H120 12,3 kW, HN70 7,5 kW, HN90 9,4 kW, HN120 11,8 kW),
- brak zmian w mobile, OCR, zdjęciach, komentarzach i schemacie bazy.

## 9.01

- Uzupełniono katalog o Teta Mirror TM35Xi R16 (oficjalny EAN i potwierdzony alias z etykiety logistycznej).
- Dodano komplet aktualnych agregatów Rotenso Hiro Multi: S-Line, N-Line i HP-Line.
- Dodano idempotentny seed SQL tylko z nowymi pozycjami.
- Brak zmian w mobile, zdjęciach, komentarzach i schemacie bazy.

## 9.00

**Stabilizacja mobilnego zapisu tabliczek**

- modal zdjęć zamyka się natychmiast po potwierdzonym zapisie lub bezpiecznym zapisaniu w kolejce;
- pełne odświeżenie zlecenia odbywa się w tle i nie blokuje pracownika;
- zapis danych i upload mają limit 15 s, a lekka weryfikacja serwera 8 s;
- po timeoutcie modal zamyka się tylko wtedy, gdy zdjęcia są już potwierdzone na serwerze;
- każdy etap zapisu trafia do raportu diagnostycznego;
- brak zmian w OCR, desktopie, wyglądzie, klientach i Supabase.

## 8.99

**Automatyczny OCR wyłącznie brakującego numeru seryjnego**

- po kliknięciu `Odczytaj EAN / Code 128` EAN, model i numer seryjny są traktowane jako niezależne wyniki,
- gdy EAN i model są już rozpoznane, ale Code 128 nie zwróci numeru seryjnego, aplikacja automatycznie uruchamia lokalny OCR tylko dla obszaru nadruku `SN`,
- uzupełniony numer seryjny jest oznaczony źródłem `Automatyczny lokalny OCR nadruku SN` i wymaga porównania znak po znaku,
- pełny OCR `PC/EAN`, `SN` i modelu uruchamia się tylko wtedy, gdy brakuje również EAN-u lub dokładnego modelu,
- AI nadal uruchamia się wyłącznie ręcznie po kliknięciu,
- dodano regresję pilnującą osobnego fallbacku numeru seryjnego,
- brak zmian w mobile, zdjęciach, komentarzach, klientach, adresach i Supabase; brak nowego SQL.

## 8.98

**Centrum synchronizacji zdjęć na telefonie**

- status połączenia i zdjęć w nagłówku pracownika jest klikalny i otwiera centrum synchronizacji,
- centrum pokazuje lokalne, wysyłane i błędne zdjęcia z opisem tabliczki/zdjęcia, klientem, adresem, datą, liczbą prób oraz komunikatem błędu,
- dodano ponowienie pojedynczego zdjęcia oraz ręczne `Wyślij wszystkie`, obejmujące także pozycje wcześniej oznaczone jako błąd,
- dodano przejście bezpośrednio z wpisu kolejki do właściwego zlecenia,
- lista i licznik kolejki są filtrowane do aktualnie zalogowanego pracownika,
- zapisano lokalnie czas ostatniej poprawnej synchronizacji,
- pobieranie szczegółów zlecenia nie zmienia już statusu kolejki zdjęć,
- zachowano IndexedDB, deduplikację, stały identyfikator uploadu i blokadę równoległego wysyłania,
- dodano test `test:smoke:mobile-photo-sync-center` oraz scenariusz Playwright otwierający centrum dla zdjęcia offline,
- brak zmian w OCR, desktopie, komentarzach, klientach, adresach i Supabase; brak nowego SQL.

## 8.97

**Raport diagnostyczny i obowiązkowa kontrola prawdziwego wyglądu**

- dodano w desktopowym menu administratora moduł `Diagnostyka` z pobieraniem technicznego raportu JSON,
- na telefonie dodano kompaktowy przycisk pobierania raportu w górnym pasku listy zleceń,
- raport zawiera wersję aplikacji, środowisko przeglądarki, stan połączenia, wykorzystanie pamięci, ostatnie błędy i mobilne podsumowanie kolejki zdjęć,
- raport maskuje tokeny, adresy URL, e-maile, telefony, adresy, komentarze, zdjęcia, nazwy plików i dane klientów,
- diagnostyka zapisuje ostrzeżenia, błędy JavaScript, odrzucone Promise oraz przejścia online/offline,
- dodano rzeczywiste testy Playwright pełnej aplikacji mobile i desktop, sprawdzające obecność CSS, przepełnienie poziome, geometrię kluczowych kolumn oraz skrajne rozmiary tekstu,
- oba workflow GitHub Actions zapisują screenshoty kontrolne jako artefakty, a release jest blokowany, gdy screenshot nie powstanie lub ma nieprawidłowy format/wymiary,
- screenshoty kontrolne i raporty Playwright nie trafiają do końcowego ZIP-a aplikacji,
- brak zmian w OCR, zdjęciach, komentarzach, klientach, adresach oraz Supabase; brak nowego SQL.

## 8.96

**Automatyczny lokalny fallback dla EAN, modelu i numeru seryjnego**

- usunięto zależność desktopowego czytnika kodów od skryptu ZXing pobieranego z zewnętrznego CDN,
- dodano własny lokalny dekoder EAN-13 pracujący na przygotowanych wariantach obrazu,
- gdy natywny czytnik i lokalny dekoder nie dadzą kompletu danych, aplikacja automatycznie uruchamia lokalny Tesseract dla nadruków `PC/EAN`, `SN` i kodu modelu,
- OCR toleruje typowe pomyłki znaków w EAN-ie, ale akceptuje wynik dopiero po poprawnej sumie kontrolnej EAN-13,
- numer seryjny z nadruku jest wpisywany automatycznie i oznaczany jako wymagający porównania znak po znaku,
- dokładny EAN nadal natychmiast uzupełnia markę, model i moc z wbudowanego lub centralnego katalogu,
- dodano diagnostykę pokazującą, który lokalny czytnik uzyskał wynik,
- odczyt ma limit 80 sekund, a zamknięcie okna anuluje również automatyczny worker OCR,
- dodano test `test:smoke:desktop-nameplate-automatic-fallback` oraz fixture zgłoszonej tabliczki `RO35Xi R14` (`5905567601132`, `540V9839703A70010130182`),
- brak zmian w mobile, zdjęciach, komentarzach, adresach klientów i Supabase; brak nowego SQL.

## 8.95

**Rozszerzony katalog EAN Rotenso — 92 potwierdzone jednostki**

- dodano wbudowany katalog 92 EAN-ów Rotenso dla rodzin Imoto, Ukura, Revio, Mirai, Teta, Roni, Elis, Luve, Versu i Fresh,
- katalog rozróżnia jednostki wewnętrzne i zewnętrzne, rewizje R14–R18, rodzinę, kod modelu i moc,
- wbudowany katalog działa natychmiast także wtedy, gdy Supabase nie odpowiada lub migracja centralnego katalogu nie została jeszcze wykonana,
- dla znanego EAN-u marka, model i moc są wpisywane natychmiast przed zapytaniem sieciowym do Supabase,
- centralna pozycja Supabase nadal ma pierwszeństwo i może poprawić lub rozszerzyć wbudowane dane,
- dodano pełny plik `wawis-katalog-ean-rotenso-v8.95.csv` oraz przycisk „Pobierz katalog Rotenso” w desktopowym OCR,
- dodano idempotentny seed `nameplate-product-catalog-rotenso-seed-v8.95.sql` dla istniejących baz,
- dodano walidację unikalności, sumy kontrolnej EAN-13 oraz zgodności `Xi = JW` / `Xo = JZ`,
- zachowano automatyczne uczenie katalogu po ręcznym zatwierdzeniu nowego kodu,
- brak zmian w mobile, zdjęciach, komentarzach, adresach klientów i pozostałych funkcjach desktopu.

## 8.94

**Podgląd zdjęcia i numer seryjny nie znikają po odczycie kodów**

- naprawiono resetowanie modala OCR po automatycznym odświeżeniu podpisanego URL zdjęcia przez Supabase,
- obszar roboczy jest teraz resetowany tylko po przejściu do innego rekordu zdjęcia, a nie po zmianie czasowego adresu tego samego pliku,
- zdjęcie pozostaje widoczne podczas i po sprawdzaniu EAN w centralnym katalogu,
- numer seryjny z Code 128 jest wpisywany natychmiast, przed zapytaniem do katalogu EAN,
- dodano awaryjne wybranie numeru seryjnego z nie-EAN-owych wyników kodów,
- dodano czytelny komunikat zamiast pustego szarego pola, gdy podgląd faktycznie nie może się załadować,
- dodano test `test:smoke:desktop-nameplate-source-persistence`,
- brak zmian w mobile, danych montażu, zdjęciach źródłowych, komentarzach, adresach klientów i Supabase; brak nowego SQL.

## 8.93

**Odporny i nieblokujący odczyt tabliczki na desktopie**

- okno OCR otwiera się natychmiast bez automatycznego uruchamiania ciężkich operacji,
- EAN/Code 128, lokalny OCR nadruku i AI są uruchamiane osobnymi przyciskami,
- pobranie zdjęcia, katalog EAN, czytniki kodów, OCR i AI mają limity czasu,
- zamknięcie okna anuluje worker lokalnego OCR, a spóźnione wyniki są ignorowane,
- brak nowego SQL.

## 8.92

**Centralny katalog EAN/GTIN tabliczek znamionowych**

- dodano katalog produktów w Supabase i bezpieczny import CSV/XLSX,
- desktop sprawdza katalog przed lokalnym słownikiem,
- nowe powiązanie EAN zapisuje się dopiero po ręcznym zatwierdzeniu przez administratora,
- brak katalogu nie blokuje zwykłego OCR,
- migracja: `nameplate-product-catalog-v8.92.sql`.

## 8.91

**Odczyt starszych tabliczek Rotenso i kontrola JZ/JW**

- dodano mapowanie EAN `5905567600821` do `Rotenso Imoto 5,0 kW (I50Xo R14)`,
- gdy EAN/Code 128 nie daje kompletu danych, przycisk odczytu kodów uruchamia lokalny OCR nadruku modelu i numeru seryjnego,
- numer seryjny odczytany z nadruku jest oznaczony jako wymagający sprawdzenia znak po znaku,
- dodano kontrolę typu jednostki: model z `Xo` nie zostanie wpisany do `JW`, a model z `Xi` nie zostanie wpisany do `JZ`,
- dla nieznanego EAN aplikacja pokazuje jasny komunikat zamiast pozostawiać puste pola bez wyjaśnienia,
- rozszerzono test `test:smoke:desktop-nameplate-ai-barcode`,
- brak zmian w aplikacji mobilnej, komentarzach, zdjęciach, adresach klientów i Supabase; brak nowego SQL.

## 8.90

**Odporne usuwanie komentarzy na desktopie**

- naprawiono modal usuwania komentarza, który mógł pozostawać bez końca na stanie `Trwa...`,
- po potwierdzonym usunięciu komentarza okno zamyka się od razu, a pełne odświeżenie danych działa w tle,
- usuwanie komentarza i odświeżanie otrzymały limity czasu; po problemie sieciowym przycisk nie pozostaje zablokowany,
- usunięcie jest idempotentne: jeżeli komentarza nie ma już w bazie, aplikacja traktuje operację jako zakończoną,
- dodano test `test:smoke:comment-delete-resilience` dla timeoutu, ponownego usunięcia oraz nieblokującego odświeżania,
- nie zmieniono wyglądu aplikacji, zdjęć, tabliczek, danych klientów ani schematu Supabase.

## 8.89

**Szerszy status i podgląd tabliczki po kliknięciu wiersza**

- rozwinięto działającą tabelę z 8.88 bez zmiany pozostałych części aplikacji,
- usunięto osobną kolumnę `Akcje`, dzięki czemu tabela lepiej wykorzystuje szerokość iPhone’a,
- kolumna `Status` jest szersza, nagłówek nie łamie się, a zielone potwierdzenie ma większy odstęp od opisu tabliczki,
- cały wiersz JZ/JW jest klikalny: zapisana tabliczka otwiera podgląd, błąd uruchamia ponowienie, a brak otwiera edycję urządzeń,
- zachowano osadzenie krytycznych stylów razem z komponentem; nie zmieniono głównego CSS, zdjęć, kolejki offline, desktopu ani Supabase,
- nie ma nowej migracji SQL.

## 8.88

**Naprawa rzeczywistego renderowania tabeli urządzeń na iPhonie**

- wersja powstała na stabilnej bazie 8.86; zachowuje wiele adresów klienta z 8.81 i naprawę synchronizacji zdjęć z 8.82,
- przebudowano wyłącznie mobilną sekcję `Urządzenia i tabliczki` na pięciokolumnowy układ: `Urządzenie`, `Model / moc`, `Tabliczka`, `Status`, `Akcje`,
- krytyczny CSS tej sekcji jest teraz importowany jako moduł JavaScript i osadzany przez komponent `JobDetailsPanel`, dlatego aktualizacja układu nie zależy od starej kopii `styles.css` zapisanej w cache iPhone’a,
- JZ ma niebieskie, a JW zielone oznaczenie; model, status synchronizacji, stan i przycisk są osobnymi komórkami,
- dodano test blokujący wydanie, jeżeli tabela ponownie zależy od zewnętrznego arkusza CSS albo traci pięć kolumn,
- nie zmieniono logiki zdjęć, kolejki offline, desktopu ani Supabase; nie ma nowej migracji SQL.

## 8.86

**Awaryjne przywrócenie stabilnej aplikacji**

- wycofano wadliwe zmiany wizualne z wersji 8.83–8.85; kod funkcjonalny wraca do stabilnej bazy 8.82,
- zachowano obsługę wielu adresów klienta oraz naprawę synchronizacji i duplikowania tabliczek,
- przywrócono ładowanie aplikacji i obu mobilnych arkuszy CSS w jednym `Promise.all` przed uruchomieniem Reacta,
- dodano minimalny styl awaryjny w `index.html`, aby brak głównego CSS nie mógł ponownie wyświetlić surowej strony z fontem szeryfowym,
- dodano test `test:smoke:mobile-style-bootstrap` oraz kontrolę CSS w produkcyjnym katalogu `dist`.

## 8.81
- Jeden kontrahent może mieć teraz wiele adresów, każdy z własną nazwą, miastem, ulicą, notatką i oznaczeniem adresu głównego.
- Na karcie kontrahenta dodano zarządzanie adresami: dodawanie, usuwanie i wybór adresu głównego. Lista oraz podgląd pokazują główną lokalizację i liczbę pozostałych adresów.
- Formularz nowego/edytowanego montażu pozwala wybrać konkretny adres klienta albo użyć opcji `+ Dodaj nowy adres klienta`; nowa lokalizacja zapisuje się jednocześnie na karcie kontrahenta.
- Zlecenie zachowuje własny snapshot `city/street/location` oraz `contractor_address_id`, dlatego późniejsza edycja lub usunięcie adresu klienta nie zmienia danych historycznego montażu.
- Edycja danych kontaktowych kontrahenta nie nadpisuje już miasta i ulicy we wcześniej zapisanych zleceniach.
- Dodano migrację `contractor-addresses-v8.81.sql`, która tworzy listę adresów w `contractors`, przenosi dotychczasowy pojedynczy adres do listy i dodaje `contractor_address_id` do `jobs`.
- Dodano test `test:smoke:contractor-addresses` oraz rozszerzono test automatycznego tworzenia kontrahenta o adres i identyfikator lokalizacji.
- Eksport i import XLSX zachowuje pełną listę adresów klienta w kolumnie `Adresy (JSON)`, a globalne wyszukiwanie znajduje klienta po każdym zapisanym adresie i notatce lokalizacji.
- Wersja mobilna pracownika nadal pokazuje jeden, konkretny adres przypisany do zlecenia; nie zmieniono przebiegu pracy ze zdjęciami ani tabliczkami.

## 8.80
- Wersja techniczna bez zmian funkcjonalnych aplikacji i bez zmian schematu Supabase.
- Zaktualizowano mobilny Playwright do aktualnego statusu `Zakończone · tylko podgląd`.
- Usunięto martwy moduł `Serwisy`: nieużywane komponenty, moduł danych, stare panele 360 i dwie wycofane migracje SQL.
- Usunięto stary endpoint `api/send-assignment-email.js`; aktywny test pilnuje, że zależność od Resend nie wróci.
- Usunięto osierocony test wizualny desktopu bez baseline’ów, zdublowany alias roli, zastąpiony test ZIP-a, sprzeczny test modułu Serwisy, dwa stare testy kadrowania OCR oraz nieużywane grafiki testowe.
- Wartościowe kontrole myszy, uchwytów kadru, jasnego modalu i mocniejszego OCR przeniesiono do aktywnego `test:smoke:desktop-nameplate-ocr`.
- Desktopowy release runner uruchamia prawdziwy `test:e2e:desktop` oraz istniejące testy destrukcyjnych polityk RLS, Centrum 360, dashboardu, białego ekranu tabliczki i AI/kodów.
- Dodano mobilny E2E trwałej kolejki: zdjęcie zapisane offline przetrwa przeładowanie aplikacji, a po odzyskaniu internetu trafia do systemu i znika z IndexedDB.
- Dodano mobilny E2E zakończonego zlecenia: pusta sekcja komentarzy jest ukryta, natomiast istniejąca historia pozostaje widoczna.

## 8.79
- Dodano osobny workflow GitHub Actions `.github/workflows/mobile-release-checks.yml` dla aplikacji mobilnej.
- Po każdym pushu do `main`, zmianie w pull requeście do `main` oraz ręcznym uruchomieniu workflow instaluje zależności z publicznego npm i Chromium dla Playwright.
- Workflow uruchamia istniejący `release:mobile` bez automatycznego podbijania wersji, dzięki czemu wszystkie mobilne smoke testy, `verify:release`, build i `verify:bundle` wykonują się po dwa razy, a na końcu powstaje sprawdzony ZIP.
- `RELEASE-RESULT.md`, paczka ZIP oraz diagnostyka Playwright po błędzie są zapisywane jako artefakty GitHub Actions.
- Podsumowanie zadania oznacza wersję jako `ZIELONY` po pełnym sukcesie albo `CZERWONY` po dowolnym błędzie i ostrzega, żeby czerwonej wersji nie publikować.
- Dodano test `test:smoke:mobile-ci`, który zabezpiecza konfigurację workflow i jego obecność w końcowej paczce ZIP.
- Poprawiono przestarzałe oczekiwanie głównego smoke testu dla aktualnego nagłówka `Zdjęcia montażu`, aby CI nie zgłaszało fałszywego błędu.
- Uaktualniono smoke Multi-Split do obecnego, bezpiecznego numerowania JW z wartością awaryjną `unitOffset + 1`.
- Naprawiono zachowanie spacji podczas wpisywania wielowyrazowego modelu urządzenia w formularzu; spacja nie znika w trakcie pisania, a końcowy zapis nadal normalizuje brzegi wartości.
- Nie dodano nowych modułów ani zmian schematu Supabase; poza poprawką wpisywania spacji zakres 8.79 jest techniczną automatyzacją kontroli wydań.

## 8.78
- Dodano projektowy plik `.npmrc` z publicznym rejestrem `https://registry.npmjs.org/`, zależnościami opcjonalnymi oraz wyłączonym `audit` i `fund`.
- Skrypt `prepare:deps` wymusza ten sam publiczny rejestr dla uruchamianych komend npm, także wtedy, gdy środowisko ma ustawiony inny rejestr globalny.
- Dodano test `test:smoke:npm-registry`, który kontroluje konfigurację, wymuszenie rejestru podczas przygotowania builda i obecność `.npmrc` w paczce ZIP.
- Nie zmieniono funkcji aplikacji mobilnej, desktopu administratora ani schematu Supabase.

## 8.77
- Zmiana dotyczy wyłącznie aplikacji mobilnej pracownika; desktop administratora i schemat Supabase pozostają bez zmian.
- Na zakończonym zleceniu po załadowaniu szczegółów całkowicie pusta sekcja `Komentarze i pytania` nie jest już wyświetlana.
- Jeżeli zakończone zlecenie ma choć jeden komentarz, sekcja pozostaje widoczna wraz z pełną historią.
- Na aktywnych zleceniach pole dodawania komentarza działa jak dotychczas, a w trakcie pobierania szczegółów zachowano komunikat `Ładowanie komentarzy…`.
- Rozszerzono test regresyjny `test:smoke:mobile-ui-copy` o kontrolę warunkowego renderowania sekcji komentarzy.

## 8.76
- Zmiana dotyczy wyłącznie aplikacji mobilnej; desktop administratora i schemat Supabase pozostają bez zmian.
- Na zakończonej karcie montażu pracownik widzi jeden status `Zakończone · tylko podgląd` zamiast trzech powtarzających się komunikatów o blokadzie edycji, zdjęć i komentarzy.
- Usunięto powtórzone nagłówki `Tabliczki znamionowe` / `Tabliczka znamionowa` w kreatorze urządzeń, ponieważ właściwy podpis nadal znajduje się bezpośrednio przy polu zdjęcia.
- Skrócono puste stany w szczegółach montażu do `Brak urządzeń.`, `Brak zdjęć.`, `Ładowanie zdjęć…` i `Ładowanie komentarzy…`.
- Usunięto stałą instrukcję o wymaganych tabliczkach z podsumowania kreatora. Blokada zakończenia i komunikat o brakujących tabliczkach nadal pojawiają się w chwili, gdy są potrzebne.
- Statusy operacyjne zdjęć `Zapisano na telefonie`, `Wysyłanie`, `Zapisano w systemie` i `Błąd wysyłania` pozostają bez zmian.
- Dodano test regresyjny `test:smoke:mobile-ui-copy`.

## 8.75
- Wyłącznie desktop administratora: usunięto automatyczne zgadywanie rodzin Rotenso na podstawie podobnej litery z lokalnego OCR.
- Dodano dokładny odczyt kodów EAN-13 i Code 128: najpierw natywny czytnik przeglądarki, a następnie zapasowy ZXing. Kod EAN `5905567606366` jest dokładnie mapowany na Rotenso Ukura U50Xi R15 5,0 kW.
- Dodano przycisk „Odczytaj przez AI”; zdjęcie trafia do bezpiecznej funkcji serwerowej Vercela, a klucz OpenAI nie jest umieszczony w przeglądarce.
- Każde pole pokazuje źródło wyniku: EAN/kod kreskowy, analiza AI albo wpis ręczny.
- Dane są zapisywane do bazy wyłącznie po kliknięciu „Zatwierdź i zapisz”.
- Mobilna aplikacja pracownika pozostaje bez OCR-u i bez analizy AI.

## 8.71
- Desktop OCR: widok modalny został zmniejszony i uporządkowany, aby nie zasłaniał niemal całego ekranu i nie dawał wrażenia czarnego bocznego menu.
- Desktop OCR: dodane kadrowanie zdjęcia tabliczki przed ponownym odczytem OCR (lewo, góra, szerokość, wysokość) z widoczną ramką kadru.
- Desktop OCR: poprawiony lewy panel zdjęcia oraz bardziej kompaktowy układ przycisków i pól po prawej stronie.
- Mobile: bez zmian funkcjonalnych.

## 8.69
- Desktop: nowe główne miejsce pracy z OCR-em po otwarciu tabliczki — duże zdjęcie po lewej stronie, dane i wynik OCR po prawej stronie.
- Desktop: dodane przyciski Obróć, Powiększ, Pomniejsz, Popraw kontrast, Odczytaj ponownie i Zatwierdź wewnątrz widoku OCR.
- Desktop: dodane pole Moc w panelu danych OCR oraz większe pole Wynik OCR do porównania ze zdjęciem.
- Mobile: bez zmian funkcjonalnych.

## 8.68
- Wyłącznie desktop administratora: dodano osobną ocenę pewności OCR przy polach `Producent`, `Model` i `Numer seryjny`.
- Zielony status oznacza wysoką pewność, pomarańczowy `Warto sprawdzić`, a czerwony `Brak odczytu` lub `Podejrzany wynik`.
- Ocena modelu wykorzystuje zgodność kolejnych przebiegów OCR i słownik modeli Rotenso; numer seryjny uwzględnia długość, zgodność prób oraz potwierdzenie kodem kreskowym, jeżeli przeglądarka go odczyta.
- Każde pole ma własny procent i krótką wskazówkę, co należy sprawdzić przed zatwierdzeniem.
- Ręczna zmiana wartości ustawia pomarańczowy status `Warto sprawdzić`, ponieważ poprawność zależy wtedy od porównania ze zdjęciem.
- Zapis nadal następuje wyłącznie po ręcznym zatwierdzeniu administratora; nie dodano automatycznego zapisu ani nowej migracji Supabase.
- Mobilna aplikacja pracownika pozostaje bez OCR-u i bez zmian funkcjonalnych.
- Rozszerzono test `test:smoke:desktop-nameplate-ocr` o trzy poziomy pewności dla każdego pola.

## 8.67
- Przebudowano desktopową kartę urządzeń: każda JZ/JW pokazuje razem model, numer seryjny, tabliczkę oraz status OCR.
- Po zatwierdzeniu OCR status zdjęcia jest zapisywany w bazie jako `approved` przez migrację `desktop-nameplate-ocr-status-v8.67.sql`.
- Tabliczki nie są dublowane w zwykłej galerii zdjęć montażu; aplikacja mobilna pozostaje bez OCR-u.

## 8.66
- Dodano jedno globalne pole wyszukiwania na górze desktopowej aplikacji administratora.
- Wyszukiwanie obejmuje jednocześnie montaże, kontrahentów i urządzenia po nazwie klienta, telefonie, adresie, modelu, numerze seryjnym, numerze zlecenia oraz monterze.
- Wyszukiwarka ignoruje wielkość liter, polskie znaki i separatory w telefonach lub numerach seryjnych.
- Wyniki mają czytelne oznaczenia `Montaż`, `Kontrahent` i `Urządzenie`; kliknięcie przenosi bezpośrednio do właściwego rekordu.
- Dodano obsługę klawiatury: `Ctrl+K`, strzałki, Enter i Escape.
- Funkcja jest dostępna wyłącznie w desktopowym shellu administratora; kod aplikacji mobilnej pozostaje bez zmian funkcjonalnych.
- Dodano test regresyjny `test:smoke:desktop-global-search` i włączono go do pełnego oraz desktopowego release runnera.

## 8.65
- Dodano OCR wyłącznie do desktopowej wersji administratora. Mobilna aplikacja pracownika nadal nie ładuje ani nie pokazuje OCR-u.
- Przy zapisanych zdjęciach tabliczek JZ/JW w desktopowych szczegółach montażu pojawia się przycisk `Odczytaj OCR`.
- OCR działa lokalnie w przeglądarce na komputerze z własnymi plikami Tesseract; zdjęcie tabliczki nie jest wysyłane do zewnętrznej usługi OCR.
- Wynik nie zapisuje się automatycznie. Administrator widzi zdjęcie, poziom pewności, producenta, model, numer seryjny i surowy tekst, może poprawić każde pole i dopiero zatwierdzić zapis.
- Dane są przypisywane do jednostki wynikającej ze ścieżki zdjęcia: właściwego urządzenia oraz konkretnej `JZ`, `JW1`–`JW5`.
- Po zatwierdzeniu model i/lub numer seryjny są zapisywane do pól urządzeń w montażu oraz synchronizowane z modułem `Urządzenia` przez istniejący RPC.
- Desktopowy parser urządzeń został ujednolicony z mobilnym formatem modeli JZ/JW, dzięki czemu OCR może zachować osobny model każdej jednostki w zestawie Multi.
- Dodano regresyjny test `test:smoke:desktop-nameplate-ocr`; test potwierdza także, że akcja OCR nie występuje w interfejsie mobilnym.

## 8.64
- Zmiana dotyczy wyłącznie aplikacji mobilnej; desktop i schemat Supabase pozostają bez zmian.
- Dodano trwałą kolejkę zdjęć opartą o IndexedDB. Po dodaniu zdjęcia do montażu plik jest zapisywany na telefonie przed próbą wysłania, więc utrata internetu, zamknięcie karty lub ponowne uruchomienie aplikacji nie usuwa oczekujących fotografii.
- Każde zdjęcie pokazuje jeden z trzech podstawowych stanów: `Zapisano na telefonie`, `Wysyłanie` albo `Zapisano w systemie`. Trwały błąd ma czytelny status `Błąd wysyłania` i przycisk `Wyślij ponownie`.
- Po odzyskaniu internetu aplikacja automatycznie wznawia lokalną kolejkę; dodatkowo próbuje ponownie co 45 sekund, gdy połączenie jest dostępne.
- Tabliczka zapisana tylko na telefonie nie jest uznawana za gotową do zakończenia zlecenia. Status `Zakończone` wymaga potwierdzonego zapisu wszystkich tabliczek JZ/JW w Supabase.
- Dodano lokalną kontrolę jakości wykadrowanej tabliczki bez OCR: wykrywanie możliwego poruszenia/nieostrości, zbyt ciemnego zdjęcia, mocnego odblasku, zbyt małej tabliczki w kadrze oraz niskiej rozdzielczości. Pracownik może poprawić kadr, ponowić zdjęcie albo świadomie wybrać `Zapisz mimo to`.
- Nad pełnym katalogiem modeli Rotenso dodano sekcje `Ostatnio używane` i `Najczęściej wybierane`. Historia jest kontekstowa dla Single/Multi i JZ/JW oraz przechowywana lokalnie na danym telefonie.
- Dodano testy regresyjne trwałej kolejki offline, kontroli jakości bez OCR i historii modeli Rotenso.

## 8.63
- Naprawiono blokadę zakończenia zlecenia na telefonach pracowników z komunikatem `Nie udało się sprawdzić zdjęć tabliczek`.
- Kontrola przed zakończeniem nie pobiera już całych szczegółów zlecenia, komentarzy ani signed URL wszystkich zdjęć. Wykonuje lekkie zapytanie wyłącznie do tabeli `photos` i sprawdza metadane tabliczek JZ/JW.
- Dla przejściowych błędów sieciowych dodano dwa automatyczne ponowienia odczytu.
- Jeżeli lekki odczyt chwilowo się nie powiedzie, aplikacja może użyć ostatniego zsynchronizowanego stanu wyłącznie wtedy, gdy każda wymagana tabliczka ma prawdziwy `storage_path` z Supabase, nie jest lokalną kolejką i nie ma statusu błędu/wysyłania.
- Sam status `Zakończone` nadal jest zapisywany w Supabase; brak rzeczywistego połączenia przy zapisie nie zostanie ukryty.
- Dodano test regresyjny `test:smoke:nameplate-finish-verification`.

## 8.62
- Naprawiono krytyczny błąd kadrowania tabliczek znamionowych na iPhonie. Globalna reguła CSS zmniejszała każdy obraz do 40%, podczas gdy ramka kadrowania pozostawała liczona względem innego obszaru; zapisywał się więc inny fragment zdjęcia niż zaznaczony przez pracownika.
- Ramka kadrowania jest teraz pozycjonowana względem rzeczywistego prostokąta wyświetlonego obrazu i aktualizowana przez `ResizeObserver` po zmianie rozmiaru lub orientacji ekranu.
- Usunięto globalny selektor `img` z reguł modala zdjęć, aby nie wpływał na kadrowanie i inne obrazy aplikacji.
- Pełny podgląd zdjęcia w mobile i desktopie pokazuje cały zapisany kadr (`object-fit: contain`) bez dodatkowego obcinania.
- Tabliczki znamionowe w desktopowej galerii mają osobną klasę i są wyświetlane w całości zamiast przez `object-fit: cover`.
- Wykadrowane tabliczki nie są już ponownie kompresowane ustawieniami zwykłych zdjęć (1800 px / 0,78), dzięki czemu drobny druk zachowuje jakość pliku z kadrowania (do 2200 px / 0,90).
- Dodano test regresyjny `test:smoke:nameplate-rendering`.
- Uwaga: tabliczki zapisane wcześniej jako błędne wycinki nie mogą zostać automatycznie odzyskane; trzeba je wykonać ponownie po wdrożeniu wersji 8.62.

## 8.61
- Wyłącznie mobile: rozszerzono kontekstowe menu Rotenso do pełnego bieżącego katalogu urządzeń używanego przez instalatora: modele ścienne, konsolowe, kasetonowe, kanałowe, przypodłogowo-podsufitowe oraz agregaty Multi Hiro N/S/HP.
- Dodano wyszukiwarkę modeli Rotenso i podział listy na czytelne kategorie, żeby pełny katalog nie tworzył jednej długiej, nieczytelnej listy.
- Po wyborze konkretnego modelu menu mocy pokazuje wyłącznie moce przypisane do tej rodziny. Zmiana modelu czyści niepasującą wcześniejszą moc.
- Dla jednostki zewnętrznej JZ w trybie Multi dostępne są wyłącznie agregaty Hiro N, Hiro S i Hiro HP wraz z ich właściwymi wariantami mocy.
- Zachowano pozycję `Inny model` i `Inna moc`, więc starsze lub nietypowe urządzenie nadal można wpisać ręcznie.

## 8.60
- Naprawiono produkcyjny zapis montaży bez numerów seryjnych. Stary indeks `devices_serial_number_key` traktował pustą wartość jako unikalny numer i blokował drugie urządzenie komunikatem `duplicate key value violates unique constraint`. Dodano idempotentny skrypt `devices-empty-serial-hotfix-v8.60.sql`, który zachowuje unikalność faktycznie wpisanych numerów, ale pozwala na wiele pustych numerów. Mobilna aplikacja pokazuje teraz czytelny komunikat z nazwą wymaganego hotfixa zamiast surowego błędu PostgreSQL.

## 8.59
- Wyłącznie mobile: po wykonaniu lub wybraniu zdjęcia tabliczki otwiera się ekran `Dopasuj kadr`. Pracownik może przesunąć ramkę, zmienić jej rozmiar czterema narożnikami, ponowić zdjęcie i zapisać wyłącznie wykadrowaną tabliczkę. OCR pozostaje wyłączony.

## 8.58
- Wyłącznie mobile: przebudowano sekcję `Urządzenia i tabliczki` w szczegółach montażu na pełnoszerokie, czytelne karty urządzeń.
- Każda JZ/JW jest pokazywana w jednym wierszu razem z modelem i przyciskiem `Dodaj`, `Otwórz`, `Ponów` albo stanem `Wysyłanie…`.
- Zdjęcia tabliczek nadal nie mają miniaturek na liście i otwierają się dopiero po kliknięciu.
- Usunięto z widoku szczegółów duże szare bloki tabliczek, osobne przyciski `Usuń tabliczkę` oraz historyczny komunikat `Stary zapis numeru seryjnego`.
- Każda karta urządzenia pokazuje status `Komplet tabliczek dodany` albo dokładną liczbę brakujących tabliczek.
- Kliknięcie `Dodaj` otwiera ograniczony mobilny kreator urządzeń i tabliczek; blokada zakończenia zlecenia bez kompletu JZ/JW pozostaje bez zmian.

## 8.57
- Zmiana dotyczy wyłącznie aplikacji mobilnej; desktop pozostaje bez zmian.
- Dodano uproszczony kreator urządzeń dla pracownika z czterema czytelnymi etapami i dużymi przyciskami dotykowymi.
- Pierwszy krok pozwala wybrać `Single` (`1 JZ + 1 JW`) albo `Multi` (`1 JZ + 2–5 JW`).
- Dodano kontekstowe menu wyboru marki, modelu i mocy. Słownik startowy obejmuje marki Rotenso, LG, Gree i Midea, a dla Rotenso szybkie rodziny Ukura, Imoto, Teta i Hiro. Każde pole pozwala również wpisać inną wartość ręcznie.
- W Single wspólny wybór marka/model/moc uzupełnia komplet JZ/JW, a tabliczki JZ i JW są fotografowane osobno.
- W Multi jednostka zewnętrzna i każda JW mają osobny ekran danych oraz własną tabliczkę; można dodać do pięciu JW.
- Dodano ekran podsumowania wszystkich urządzeń w montażu oraz przycisk `Dodaj kolejne urządzenie`, dzięki czemu jeden montaż może zawierać kilka kompletów Single/Multi.
- Niepełny zestaw urządzeń i zdjęć można zapisać i uzupełnić później. Zakończenie zlecenia nadal jest blokowane po stronie interfejsu i ponownie weryfikowane z serwera, dopóki brakuje tabliczki JZ albo którejkolwiek JW.
- Zdjęcia pozostają ukryte i otwierają się dopiero po kliknięciu pozycji tabliczki. OCR oraz skanowanie numerów seryjnych nadal nie są używane.
- Zaktualizowano smoke, E2E iPhone 14 i weryfikator wydania pod nowy kreator.

## 8.56
- Zmiana dotyczy wyłącznie aplikacji mobilnej; desktop pozostaje bez zmian.
- Zdjęcia tabliczek nie są już stale wyświetlane jako miniatury. Każda JZ/JW ma kompaktową pozycję `Tabliczka znamionowa`, a fotografia otwiera się dopiero po kliknięciu.
- Pracownik nie może zakończyć zlecenia bez kompletu wymaganych tabliczek: jednej dla każdej JZ i każdej JW. Przycisk `Zakończ` jest nieaktywny, karta pokazuje listę braków, a funkcja zmiany statusu wykonuje ponowne sprawdzenie świeżych danych z Supabase. Gdy połączenie nie pozwala potwierdzić zdjęć, zakończenie również jest blokowane.
- Uproszczono formularz pracownika: pola modelu i numeru seryjnego są ukryte, a pracownik ustawia jedynie single/multi, liczbę JW i wykonuje zdjęcia.
- Dodano możliwość dołożenia kolejnego kompletu JZ/JW oraz dodatkowych jednostek wewnętrznych w trybie tabliczek.
- Przy częściowym błędzie wysyłki okno pozostaje otwarte, poprawnie wysłane zdjęcia są zachowane, a pracownik ponawia wyłącznie brakujące fotografie.
- Zapisane zdjęcia są rozpoznawane po ponownym otwarciu formularza. Zmiana układu urządzeń jest blokowana, jeśli kolidowałaby z już zapisanymi tabliczkami.
- Zachowano naprawę nierozłącznego parowania modelu i numeru każdej JW z wersji 8.55.

## 8.55
- Zmiana dotyczy wyłącznie aplikacji mobilnej; desktop pozostaje bez zmian.
- Usunięto OCR tabliczek znamionowych, automatyczne rozpoznawanie modeli i numerów oraz zależności Tesseract/ZXing. Zdjęcie tabliczki jest teraz źródłem prawdy.
- Dla jednostki zewnętrznej JZ i każdej jednostki wewnętrznej JW dodano osobne, proste przyciski `Aparat` i `Galeria`. Model oraz numer seryjny można wpisać ręcznie, ale są opcjonalne.
- Naprawiono nierozłączne parowanie danych Multi-Split. Puste pole JW1 nie usuwa pozycji ani nie przesuwa modelu lub numeru JW2 do JW1.
- Przebudowano szczegóły montażu: każda JZ/JW ma własną kartę z modelem, numerem seryjnym i przypisanym zdjęciem tabliczki.
- Widok potrafi odtworzyć liczbę jednostek także dla realizacji zapisanej wyłącznie ze zdjęciami tabliczek.
- Zaktualizowano smoke i E2E iPhone 14 pod ścieżkę bez OCR, osobne zdjęcia JZ/JW oraz regresję parowania JW1/JW2.

## 8.54
- Naprawiono mobilny OCR dla jednostki wewnętrznej Rotenso Teta `TA50Xi R17`, którą aplikacja błędnie przedstawiała jako Sole `S50Xi R17` lub Aneru `A50Xi R17`.
- Przyczyną było wybieranie pierwszego, krótszego prefiksu z pełnego zdjęcia i odrzucenie dokładniejszego przebiegu, w którym `TA50Xi` było zapisane jako `TASOXY` — Tesseract zamienił małe `i` na `Y`.
- Dodano osobne, wąskie przebiegi OCR lewej części wiersza modelu oraz obsługę pomyłki `i/Y` wyłącznie w pozycji znacznika jednostki `Xi`.
- Przy konflikcie kilku przebiegów pełny, dwuliterowy prefiks `TA` ma pierwszeństwo przed skróconym `T`, `A` albo `S`.
- Uzupełniono oficjalne EAN jednostek wewnętrznych i zewnętrznych Teta R17 dla mocy 2,6, 3,5, 5,2 i 7,0 kW. `TA50Xi R17` jest zapisywane jako `Teta 5,2 kW`, zgodnie ze specyfikacją producenta.
- Dodano rozpoznanie kodu produktu `M0251112574670` jako dodatkowe potwierdzenie modelu z przesłanej etykiety.
- Dodano fotografię regresyjną przygotowaną z przekazanego zrzutu oraz prawdziwy E2E OCR na profilu iPhone, który blokuje ponowne pojawienie się nazw Sole i Aneru.
- Zmiana dotyczy wyłącznie aplikacji mobilnej. Nie zmieniono desktopu ani schematu Supabase.

## 8.53
- Usunięto dynamiczny import `tesseract.js`, który na mobilnym Safari mógł zakończyć się błędem `Importing a module script failed.` po przebudowaniu albo podmianie plików aplikacji.
- Biblioteka OCR jest teraz dostarczana razem z aplikacją i ładowana na żądanie ze stałego adresu `/ocr/tesseract.min.js`; worker, modele językowe oraz rdzenie WASM nadal działają całkowicie lokalnie.
- Gdy uruchomienie OCR chwilowo się nie powiedzie, aplikacja nie traci wybranego zdjęcia. Pokazuje zrozumiały polski komunikat oraz przycisk `Spróbuj ponownie`, który analizuje ten sam plik bez otwierania aparatu.
- Dodano zabezpieczenie interfejsu przed pokazaniem surowych komunikatów Safari o imporcie modułu.
- Dodano mobilny E2E na profilu iPhone 14, który celowo blokuje pierwsze ładowanie biblioteki, potwierdza obsługę błędu, ponawia skan i sprawdza pełne dane `Rotenso`, `Hiro S 6,2 kW (H60Xm3 R15)` oraz SN `540S26038044B130150075`.
- Smoke i weryfikator wydania kontrolują obecność lokalnego runtime OCR i brak dawnego dynamicznego importu.
- Zmiana dotyczy wyłącznie aplikacji mobilnej. Nie zmieniono desktopu ani schematu Supabase.

## 8.52
- Naprawiono mobilny OCR, który potrafił przypisać producenta `LG` do tabliczki Rotenso `I35Xi R14`. Przyczyną było traktowanie przypadkowego, dwuliterowego fragmentu szumu jako wiarygodnej nazwy producenta.
- Samotne `LG` bez etykiety producenta i bez charakterystycznego modelu LG nie jest już akceptowane. Jawne `MANUFACTURER: LG` oraz rozpoznawalne rodziny LG, np. Artcool, nadal działają.
- Rozszerzono zapasowe rozpoznawanie Rotenso z kodu EAN. `5905567600791` przywraca `Rotenso`, `Imoto 3,5 kW (I35Xi R14)` oraz typ jednostki wewnętrznej nawet wtedy, gdy OCR uszkodzi napis modelu.
- Dodano również mapowanie EAN dla wcześniej używanych etykiet `I35Xo R14`, `RO50Xi R14` i `TO35Xo R16`; istniejące mapowania agregatów Hiro pozostają aktywne.
- Dodano fotografię regresyjną z przekazanego zrzutu, mobilny E2E iPhone oraz smoke sprawdzający fałszywe `LG`, właściwe Rotenso z EAN i prawdziwą tabliczkę LG.
- Zmiana dotyczy wyłącznie aplikacji mobilnej i lokalnego OCR. Nie zmieniono desktopu ani schematu Supabase.

## 8.51
- Naprawiono mobilny OCR dla przesłanej etykiety agregatu Rotenso `H60Xm3 R15`: aplikacja zachowuje prefiks `540S` i wpisuje pełny numer `540S26038044B130150075`, zamiast samej końcówki.
- Dodano niższy, wąski przebieg OCR obejmujący cały wiersz `SN` na zdjęciu wybranym z galerii, gdy tabliczka zajmuje tylko część fotografii całego pudełka.
- Parser składa czteroznakowy prefiks numeru oddzielony przez OCR od dalszego ciągu. Nie łączy przy tym krótkiej, błędnej końcówki z osobno odczytanym pełnym numerem.
- Dla rozpoznanej tabliczki Rotenso korygowane są jednoznaczne pomyłki cienkiego druku w długim numerze: `0` odczytane jako `I/O` w prefiksie oraz `1` odczytane jako `I/L` w cyfrowej części po oznaczeniu serii. Litera `S` w prefiksie `540S` pozostaje literą.
- Zniekształcony przez OCR krótki kod modelu, np. `HB60XM3`, jest odrzucany jako kandydat na numer seryjny.
- Dodano fotografię regresyjną `H60Xm3 R15`, test E2E na profilu iPhone 14 oraz smoke dla pełnego numeru, podzielonego prefiksu i odrzucania kodu modelu.
- Zmiana dotyczy wyłącznie aplikacji mobilnej i lokalnego OCR. Nie zmieniono desktopu ani schematu Supabase.

## 8.50
- Mobilny skaner sprawdza teraz nie tylko zgodność `Xi/Xo` z polem `JW/JZ`, ale również zgodność agregatu z typem urządzenia `Single-Split/Multi-Split`.
- W polu JZ systemu Multi-Split akceptowane są rozpoznane agregaty Rotenso Hiro z oznaczeniami `H…Xm`, `HN…Xm` i `HHP…Xm` oraz zgodne starsze warianty Multi ze słownika. Agregaty pojedynczego splitu, np. Teta `TO50Xo R16`, są blokowane z jasnym ostrzeżeniem.
- Działa też kontrola odwrotna: agregatu Multi-Split nie można wstawić do karty Single-Split. Każda jednostka zewnętrzna `Xo` nadal jest blokowana w polach jednostek wewnętrznych `JW`.
- Końcówka agregatu `m2–m5` jest porównywana z liczbą JW w karcie. Przykładowo `HN50Xm2` można zapisać z maksymalnie dwiema JW, ale zapis z trzema JW zostanie zatrzymany.
- Kontrola jest wykonywana w skanerze przed wstawieniem danych oraz ponownie przy zapisie formularza. Chroni to również po ręcznej zmianie modelu albo typu urządzenia po skanowaniu.
- Smoke obejmuje poprawne i błędne kombinacje jednostki, systemu i liczby JW. E2E iPhone sprawdza `TO50Xo → Multi`, `HN50Xm2 → Multi 2×JW`, blokadę `HN50Xm2 → Multi 3×JW`, `H50Xm3 → Multi 3×JW`, `H50Xm2 → Single` oraz `TO50Xo → JW`.
- Zmiana dotyczy wyłącznie aplikacji mobilnej. Nie zmieniono desktopu ani schematu Supabase.

## 8.49
- Mobilny słownik Rotenso otrzymał zamknięty katalog 113 wskazanych kodów jednostek zewnętrznych. Obejmuje bieżące i starsze oznaczenia `Xo/Xoa`, agregaty Multi-Split `Xm2–Xm5` oraz wcześniejsze generacje `W/V/O`.
- Każdy kod jest teraz kojarzony z producentem Rotenso, rodziną, mocą i typem jednostki zewnętrznej. Przykładowo `I26Xo` daje `Imoto 2,6 kW`, `H50Xm3` daje `Hiro S 5,3 kW`, `HHP70Xm3` daje `Hiro HP 7,9 kW`, a `UO140Xoa` daje `Unico 14,1 kW`.
- Rozdzielono rodziny Hiro S (`H`), Hiro N (`HN`) i Hiro HP (`HHP`). Zachowano liczbę obsługiwanych jednostek wewnętrznych wynikającą z końcówki `m2–m5`.
- Dodano rozpoznawanie rodzin ze starszych tabliczek: Kasi (`K…O`), Sole (`S…O`) oraz generacji `W/V` dla Ukura, Imoto, Versu, Mirai, Elis, Roni i Hiro.
- Rozszerzono parser bieżących jednostek wewnętrznych o rodziny komercyjne Tenji CC (`TCC`), Tenji CS (`TCS`), Jato (`J`), Nevo (`N`), Aneru (`A`) i Aneru AN (`AN`). Oznaczenia `Xi` nadal są klasyfikowane jako JW, a `Xo/Xoa` jako JZ.
- Uzupełniono warianty mocy `3,4 kW`, `7,3 kW` oraz rodzinne mapowanie kodu `160` na `15,2 kW` dla Tenji CS, Jato i Nevo, aby kody bieżących JW nie dostawały ogólnej, błędnej mocy `16,0 kW`.
- Smoke ma literalną listę wszystkich 113 zatwierdzonych kodów. Dla każdego sprawdza rozpoznanie producenta, rodziny, mocy, oznaczenie `outdoor` i zabezpieczenie przed pomyleniem kodu modelu z numerem seryjnym. Dodano też reprezentatywne testy bieżących kodów JW.
- Zmiana dotyczy wyłącznie aplikacji mobilnej i lokalnego parsera OCR. Nie zmieniono desktopu ani schematu Supabase.

## 8.48
- Mobilny słownik Rotenso rozpoznaje agregaty Multi-Split `H…Xm2–Xm5` jako Hiro S oraz `HN…Xm2–Xm5` jako Hiro N. Dla przesłanych etykiet `H50Xm2 R15` i `HN50Xm2 R15` uzupełnia producenta, model, moc i liczbę możliwych jednostek wewnętrznych.
- Dodano rozpoznawanie EAN modeli `H50Xm2 R15` i `HN50Xm2 R15` jako bezpieczny fallback, gdy kreski zasłaniają litery kodu modelu. Kody kreskowe są odczytywane lokalnie przez ZXing; EAN nadal nie może zostać pomylony z numerem seryjnym.
- OCR wykonuje osobne, bezstratne i progowe odczyty cienkiego wiersza SN. Dla kilku wyników tej samej długości uzgadnia znak po znaku większościowo, co naprawia pomyłki `0/9` oraz `8/B` widoczne na małej etykiecie agregatu `HN50Xm2`.
- Parser składa numer seryjny przecięty przez OCR na dwa wiersze i odzyskuje cyfrę `5` odczytaną jako `S` na początku długiego SN. Dzięki temu fotografia `I35Xi` zwraca pełne `540U1053004A4170171065`, a nie tylko końcówkę numeru.
- Dodatkowy wąski kadr górnego wiersza odzyskuje pełny kod `I35Xi R14`. Gdy słabsze zdjęcie mimo to da skróconą postać `I135X`, słownik nadal bezpiecznie odzyskuje co najmniej `Rotenso Imoto 3,5 kW (I35Xi)` bez dopisywania niewidocznej rewizji.
- Dodano trzy rzeczywiste fotografie regresyjne oraz E2E iPhone 14 dla `H50Xm2`, `HN50Xm2` i `I35Xi`. Każdy test sprawdza producenta, model, pełny SN i brak komunikatu `Słaby odczyt`.
- Zmiana dotyczy wyłącznie wersji mobilnej. Nie zmieniono desktopu ani schematu Supabase.

## 8.47
- Naprawiono `scripts/ensure-build-deps.cjs` na Windows: zamiast uruchamiać nieistniejące w tym kontekście polecenie `npm`, runner korzysta z `npm_execpath` przekazanego przez `npm.cmd` i uruchamia `npm-cli.js` bieżącym Node.
- Dodano bezpieczny fallback `npm.cmd` dla Windows oraz zachowano dotychczasowe `npm` dla Linux/macOS. Naprawia to błąd `spawnSync npm ENOENT` podczas `npm.cmd run build` i `npm.cmd run preview`.
- Dodano test `test:smoke:windows-npm-runner`, który sprawdza oba warianty Windows oraz wariant Unix. Test został dołączony do pełnego, mobilnego i desktopowego runnera wydania, więc jest wykonywany dwukrotnie.
- README zawiera aktualne komendy PowerShell dla builda i podglądu w trybie mock. Nie zmieniono interfejsu, danych ani logiki aplikacji mobilnej.

## 8.46
- W mobilnym formularzu pracownika rozdzielono dotychczasowy wspólny model urządzenia na `Model jednostki zewnętrznej` oraz `Model jednostki wewnętrznej`.
- Dla systemu single-split karta zawiera jeden model JW i jeden numer seryjny JW obok oddzielnego modelu oraz numeru JZ.
- Dla systemu multi-split każda jednostka wewnętrzna `JW1–JW5` ma własne pole modelu oraz własne pole numeru seryjnego. Dodawanie, usuwanie i zmiana typu urządzenia utrzymują oba zestawy pól w tej samej kolejności.
- Skan tabliczki JZ aktualizuje wyłącznie model i numer agregatu. Skan tabliczki JW aktualizuje wyłącznie model i numer wybranej jednostki wewnętrznej, dzięki czemu odczyt `Xi` nie nadpisuje już modelu `Xo`.
- Modele są zapisywane w istniejącym polu `device_model` w czytelnym formacie `JW1: … | JW2: … | JZ: …`; nie dodano tabeli ani migracji Supabase. Stary pojedynczy model pozostaje obsługiwany jako model jednostki zewnętrznej.
- Mobilna karta szczegółów pokazuje oddzielnie model JZ oraz modele JW. Ograniczony zapis pracownika nadal nie pozwala zmieniać klienta, statusu, komentarza administratora ani przypisań.
- Dane mock split i Multi-Split otrzymały osobne modele jednostek, a wersja klucza lokalnego została zwiększona, aby zestaw testowy odświeżył się automatycznie.
- Smoke sprawdza parser i zapis modeli, w tym identyczne modele kilku JW, zgodność wsteczną oraz zachowanie numeracji przy pustym modelu JW1. E2E iPhone 14 sprawdza osobne modele split oraz edycję modelu JW2 w Multi-Split z trzema jednostkami.
- Zmiana dotyczy wyłącznie aplikacji mobilnej. Desktop pozostaje bez zmian.

## 8.45
- Dodano mobilną kontrolę zgodności typu jednostki z polem formularza. Oznaczenie `Xi` jest traktowane jako jednostka wewnętrzna `JW`, a `Xo` jako jednostka zewnętrzna `JZ`.
- Jeżeli pracownik zeskanuje `Xi` przy polu `JZ` albo `Xo` przy polu `JW`, skaner wyświetla czerwone ostrzeżenie, wyłącza przycisk zatwierdzenia i nie wpisuje producenta, modelu ani numeru seryjnego do niewłaściwej jednostki.
- Niejednoznaczne i nierozpoznane oznaczenia nadal można zatwierdzić po ręcznej kontroli; blokada działa tylko wtedy, gdy OCR pewnie rozpozna przeciwny typ jednostki.
- Do mobilnego trybu mock dodano klienta `Klient Testowy Multi-Split` w statusie `W trakcie`, przypisanego do pracownika. Karta zawiera jeden agregat `JZ` i trzy jednostki wewnętrzne `JW1–JW3`.
- Zmieniono wersję klucza lokalnych danych mock, aby nowa karta testowa pojawiła się automatycznie także po wcześniejszym korzystaniu z Vercel Preview.
- E2E iPhone 14 sprawdza blokadę `Xi → JZ`, brak wpisania numeru do złego pola, widoczność trzech pól JW na karcie Multi-Split oraz dodanie i synchronizację zdjęcia dla tej realizacji.
- Smoke obejmuje obie strony walidacji (`Xi → JZ` i `Xo → JW`), komplet danych mock i okablowanie nowych testów. Zmiana dotyczy wyłącznie aplikacji mobilnej; desktop i schemat Supabase pozostają bez zmian.

## 8.44
- Naprawiono mobilny OCR dla przesłanej fotografii Rotenso `RO50Xi R14`. Dodatkowy precyzyjny kadr wiersza `SN` z właściwym trybem segmentacji odczytuje pełne `540V4020005A6130130004`, zamiast samej końcówki `30004` albo skróconego `0005A6130130004`.
- Parser traktuje krótki wynik po etykiecie `SN` jako możliwy fragment: jeżeli inny przebieg OCR znalazł dłuższy poprawny ciąg zakończony tym fragmentem, wybierany jest pełny numer. EAN i kod modelu nadal nie są uznawane za numer seryjny.
- Przycisk `Skanuj` ma na telefonie wysokość maksymalnie 36 px, szerokość 60–82 px i SVG o stałych wymiarach. Natywne pola plików mają atrybut `hidden`, więc Safari nie pokaże surowych przycisków `Wybierz plik`, nawet gdy arkusz stylów załaduje się z opóźnieniem.
- Skaner otrzymał własny arkusz ładowany razem z komponentem oraz awaryjne style bezpośrednie modalu: białe, nieprzezroczyste tło, szerokość do 440 px i wysokość mieszczącą się w ekranie iPhone'a.
- Na niezakończonej karcie montażu pracownik widzi akcję `Numery seryjne`. Otwiera ona ograniczony formularz tylko z modelem i numerami JW/JZ; zapis aktualizuje wyłącznie pola urządzeń, bez zmiany danych klienta, statusu, komentarza administratora ani przypisań.
- Smoke obejmuje naprawę fragmentu SN, zabezpieczenia CSS/HTML oraz ograniczoną akcję pracownika. E2E iPhone 14 używa rzeczywistej przesłanej fotografii `RO50Xi R14`, sprawdza pełny numer i osobny zapis numerów przez konto pracownika.
- Zmiana dotyczy wyłącznie aplikacji mobilnej. Desktop oraz schemat bazy danych pozostały bez zmian.

## 8.43
- Rozszerzono mobilny słownik Rotenso niezależnie od czterech dostarczonych fotografii. Dodano rozpoznawanie kodów Mirai (`M`), Fresh (`FH`), Luve (`LE/LO`), Luve Black (`LB`), Luve Pro (`LEP/LOP`), Luve Pro Black (`LBP`), Versu Mirror (`VM`), Versu Pure (`VP`), Versu Cloth Stone/Caramel (`VCS/VCC`), wspólnych agregatów Versu (`VO`), Elis/Elis Silver (`E/EO/ES`) i Teta Mirror (`TM`).
- Poprawiono wcześniejsze przypisanie prefiksu `RO`: według kart katalogowych Rotenso `R…` oznacza Roni, natomiast `RO…` oznacza Revio. Przykładowe `RO50Xi R14` jest teraz prawidłowo zapisywane jako `Revio 5,0 kW`.
- Dodano moce `2,7`, `3,6`, `6,8`, `7,1`, `9,0`, `10,5`, `12,0`, `14,0` i `16,0 kW` oraz obsługę dwu- i trzycyfrowych kodów mocy. Parser nadal zachowuje `Xi/Xo` i rewizję `Rxx`.
- Parser przyjmuje wyłącznie moce istniejące w słowniku. Naprawiono wykryty przez rzeczywisty E2E przypadek, w którym OCR odczytywał `I35Xo` jako `H135Xo` i tworzył błędne 13,5 kW; wynik jest teraz odzyskiwany jako `Imoto 3,5 kW`.
- Współdzielone jednostki zewnętrzne są celowo opisywane rodziną bazową (`Luve Pro`, `Versu`, `Teta`, `Elis`) bez zgadywania wariantu obudowy jednostki wewnętrznej.
- Smoke sprawdza reprezentatywne kody wszystkich dodanych rodzin i odrzucanie kodu modelu jako numeru seryjnego. Mobilny E2E iPhone 14 sprawdza Luve Pro Black, mimo że tej tabliczki nie było w przekazanych fotografiach.
- Zmiana dotyczy wyłącznie aplikacji mobilnej. Nie zmieniono desktopu, schematu bazy ani sposobu zapisu zdjęć.

## 8.42
- Mobilny skaner nie osadza już dużego podglądu wideo. `Zrób zdjęcie` otwiera natywny tylny aparat iPhone'a przez `capture="environment"`, a `Wybierz zdjęcie` systemową bibliotekę; ekran wyboru jest jasny, kompaktowy i mieści się bez przewijania.
- Dodano słownik oznaczeń Rotenso: `I` = Imoto, `U` = Ukura, `UH` = Ukura H, `H/HN` = Hiro/Hiro N, `R/RO` = Roni i `T/TA/TO` = Teta. Odczyt zachowuje moc, wariant `Xi/Xo` oraz rewizję `Rxx`.
- Parser rozpoznaje model nawet bez napisu `MODEL`, gdy na etykiecie występuje sam kod, np. `I35Xo R14`, `RO50Xi R14`, `I35Xi R14` albo `TO35Xo R16`, i automatycznie ustawia producenta `Rotenso`.
- Lokalny OCR wykonuje dodatkowe przebiegi na obszarach etykiety. Numery EAN, czynniki `R32/R290` i parametry techniczne nie są traktowane jako SN; wynik pozostaje edytowalny i nadal wymaga potwierdzenia pracownika.
- Zdjęcie wykonane natywnym aparatem lub wybrane z galerii nadal można zapisać jako dokumentację właściwej jednostki JZ/JW. Interfejs pokazuje wyłącznie `Producent`, `Model` i `Numer seryjny (SN)` oraz wskaźnik pewności.
- Dodano smoke dla rodzin Rotenso i test E2E na profilu iPhone 14 z rzeczywistą fotografią etykiety `I35Xo R14`; test potwierdza `Rotenso`, `Imoto 3,5 kW (I35Xo R14)` oraz SN `540U1053005A4210170225`. Zmiana dotyczy wyłącznie mobile; desktop i baza danych pozostają bez zmian.

## 8.41
- Mobilne przyciski `Skanuj` przy JZ i JW mają mniejszą ikonę 15 px, wysokość 38 px i pozostają obok pola numeru także dla jednostki wewnętrznej, zamiast zajmować cały wiersz.
- Podgląd aparatu zmieniono z wysokiego pionowego kadru na zwarty kadr 16:9 o wysokości 176–224 px. Zmniejszono nagłówek, odstępy, podgląd zdjęcia, komunikaty i przyciski skanera.
- Naprawiono przezroczyste tło modalu skanera oraz przewijanie jego nagłówka. Przed zrobieniem zdjęcia aplikacja pokazuje tylko aparat, przyciski i krótką wskazówkę, bez pustych pól wyniku.
- Wynik OCR zawiera dokładnie trzy edytowalne pola: producent, model i numer seryjny. Usunięto listę alternatywnych numerów oraz podgląd pełnego surowego tekstu OCR.
- Jawne etykiety `SN`, `S/N`, `SERIAL NO`, `NUMER SERYJNY` mają bezwzględne pierwszeństwo dla numeru seryjnego, a `MODEL/TYPE` dla modelu. Linie modelu i parametrów technicznych nie są już proponowane jako numer seryjny.
- Parser odcina od modelu kolejne pola tej samej linii, m.in. `PRODUCT CODE`, napięcie, moc, czynnik i masę. Dodano przypadki testowe z modelem `UO-12HRFN8-QRC8`, właściwym SN i rozpraszającymi danymi.
- Rozszerzono mobilne smoke oraz E2E iPhone 14 o wymiary aparatu i przycisków, białe tło modalu, brak wyników przed zdjęciem, dokładnie trzy pola oraz pierwszeństwo `MODEL` i `SN`. Zmiana dotyczy wyłącznie wersji mobilnej; desktop pozostaje bez zmian.

## 8.40
- Mobilny skaner pokazuje procentowy wskaźnik pewności OCR w trzech poziomach: wysoki, średni i słaby. Przy słabym odczycie wyświetla ostrzeżenie, aby pracownik sprawdził producenta, model i numer seryjny przed zatwierdzeniem.
- Dodano słownik modeli popularnych producentów klimatyzacji oraz bezpieczne dopasowanie typowych pomyłek OCR (`0/O`, `1/I`, `5/S`, `8/B`). Korekta jest widoczna w skanerze, a wynik pozostaje edytowalny.
- Wykadrowaną tabliczkę można zapisać jako dokumentację urządzenia. Plik trafia przez istniejącą prywatną kolejkę zdjęć do `job-photos/<montaż>/nameplates/` i ma oznaczenie urządzenia oraz jednostki JZ/JW, bez nowej tabeli i bez migracji Supabase.
- Mobilny formularz przechowuje zdjęcia tabliczek do momentu zapisu montażu, poprawnie przenumerowuje je po zmianie urządzeń/JW i wysyła dopiero po uzyskaniu ID nowego montażu.
- Panel szczegółów oznacza zapisane fotografie etykietą `Tabliczka urządzenia`, aby odróżnić je od zwykłych zdjęć montażu.
- Rozszerzono smoke i mobilny E2E iPhone 14 o słaby OCR, automatyczną korektę modelu, dwa zdjęcia tabliczek JZ/JW, ścieżki prywatnego magazynu i widoczność oznaczeń po zapisie. Zmiana dotyczy wyłącznie aplikacji mobilnej; desktop pozostaje bez zmian.

## 8.39
- Mobilny skaner tabliczki otwiera podgląd tylnego aparatu bezpośrednio w aplikacji i pokazuje wyraźną ramkę prowadzącą, w której pracownik umieszcza całą tabliczkę znamionową.
- Przycisk `Zrób i wykadruj` wycina środkowy fragment obrazu zgodny z proporcjami ramki. Do OCR trafia mniejszy, skupiony na tabliczce kadr; awaryjnie nadal można wybrać gotowe zdjęcie.
- OCR rozpoznaje w jednym przebiegu producenta, model i numer seryjny. Obsługiwane są etykiety polskie i angielskie oraz lista najczęściej spotykanych producentów klimatyzacji.
- Pracownik widzi trzy edytowalne pola kontrolne. `Wstaw dane` łączy producenta z modelem w istniejącym polu modelu urządzenia i zapisuje numer do właściwego pola JZ albo JW, bez zmiany schematu bazy.
- Rozszerzono smoke o parser pełnej tabliczki i geometrię kadrowania. E2E iPhone 14 sprawdza ramkę, producenta/model/numer, zapis JZ/JW i rzeczywisty lokalny OCR testowej tabliczki.
- Zmiana dotyczy wyłącznie wersji mobilnej; desktop i produkcyjna baza Supabase pozostają bez zmian.

## 8.38
- W mobilnym formularzu montażu dodano przycisk `Skanuj` przy numerze seryjnym jednostki zewnętrznej oraz przy każdej jednostce wewnętrznej single-split i multi-split.
- iPhone otwiera tylny aparat przez `capture="environment"`, pokazuje podgląd zdjęcia i postęp odczytu, a następnie proponuje do pięciu najbardziej prawdopodobnych numerów.
- OCR działa lokalnie w przeglądarce przez ładowany dopiero podczas skanowania silnik Tesseract.js. Worker, rdzeń WebAssembly i dane językowe są częścią aplikacji, więc zdjęcie tabliczki nie jest wysyłane do obcej usługi.
- Rozpoznany numer nie jest wpisywany automatycznie bez kontroli: pracownik może wybrać wynik, poprawić go ręcznie i zatwierdzić przyciskiem `Wstaw numer`; interfejs przypomina o typowych pomyłkach `0/O`, `1/I` i `5/S`.
- Dodano smoke ekstrakcji numerów i kompletności lokalnych plików OCR oraz E2E na profilu iPhone 14. E2E sprawdza pola JZ/JW, a rzeczywisty OCR odczytuje z testowej tabliczki numer `ACSN-8X72-004918`.
- Zmiana dotyczy wyłącznie wersji mobilnej; desktop i produkcyjna baza Supabase pozostają bez zmian.

## 8.37
- Wersja mobilna pracownika pokazuje kompaktowy wskaźnik jakości połączenia (`Dobre`, `Średnie`, `Słabe`, `Brak internetu`) oraz status zdjęć (`Synchronizacja`, `Zsynchronizowane`, `Błąd`, `Czeka na internet`).
- Status zdjęć reaguje na pobieranie szczegółów, upload, ponowienie nieudanej wysyłki i usunięcie zdjęcia; błędy nie są przedstawiane jako sukces.
- Dodano prawdziwy E2E Playwright z profilem iPhone 14 oraz dwiema niezależnymi sesjami w jednym kontekście: pracownik dodaje zdjęcie, administrator widzi je po synchronizacji, pracownik usuwa zdjęcie, a test potwierdza zniknięcie w obu sesjach.
- Mock Supabase mobile przechowuje wspólne dane w `localStorage`, osobne logowania w `sessionStorage` i emituje zmiany realtime między kartami, dzięki czemu test odwzorowuje dwa urządzenia bez dotykania produkcyjnej bazy.
- `release:mobile` uruchamia dwa razy smoke wskaźnika, smoke okablowania E2E i pełny `test:e2e:mobile`, a potem dwa razy verify/build/verify:bundle. Naprawiono też podbijanie i weryfikację `src/mobile791/version.js`. Desktop pozostaje bez zmian.

## 8.36
- Dodano osobny runner `npm run release:mobile` oraz podgląd planu `npm run release:mobile:dry-run`. Mobilny flow wykonuje dwa pełne przebiegi smoke, verify, build i `verify:bundle`, a następnie tworzy i sprawdza ZIP.
- Do mobilnego i pełnego runnera podłączono komplet aktualnych testów zdjęć: realtime, prywatny bucket i signed URL, kompresję, RLS uploadu, zachowanie miniatury oraz synchronizację między urządzeniami.
- Naprawiono osierocony `smoke-mobile-private-photos.cjs`: test sprawdza aktualną architekturę, w której `App.jsx` przekazuje `getSignedPhotoUrl` i `supabaseUrl` bezpośrednio do `loadJobDetailsData`, oraz dostał komendę w `package.json`.
- Zaktualizowano bazowy `smoke-auth-refresh`, aby sprawdzał obecną, bezpieczną ścieżkę usuwania zdjęcia: wynik `deleteJobPhoto` oraz wymuszone ciche przeładowanie szczegółów po poprawnym usunięciu.
- `verify:release` sprawdza teraz, czy numer w `RELEASE-RESULT.md` jest zgodny z `app-version.json`. Runner inicjalizuje raport dla bieżącej wersji, a przed pakowaniem zapisuje finalny raport, dzięki czemu ZIP zawiera wynik właściwego wydania.
- Zmiana jest wyłącznie techniczna i mobilna; nie zmieniono funkcji ani wyglądu aplikacji oraz nie zmieniono widoku desktopowego.

## 8.35
- Synchronizacja zdjęć: poprawiono działanie między urządzeniami. Zmiany w tabeli `photos` przez realtime wymuszają teraz nie tylko ogólne odświeżenie listy, ale też ciche `reloadJobDetails(..., { force: true, background: true })` dla aktualnie otwartej karty montażu.
- Awaryjne odświeżanie zdjęć: dodano odpytywanie otwartej karty montażu co 10 sekund oraz sekwencję ponowień po realtime/uploadzie po 1.2 s, 5 s, 12 s i 20 s, żeby zdjęcie dodane przez pracownika pojawiło się u administratora bez wylogowania i ponownego logowania.
- Usuwanie zdjęć: po skasowaniu aplikacja wymusza tło synchronizacji bieżącego montażu, a mobilny cache trzyma lokalny blob po uploadzie tylko krótko, żeby nie blokować znikania usuniętych zdjęć. Dodano smoke `test:smoke:photo-cross-device-sync`.

## 8.34
- Hotfix mobilny: po dodaniu zdjęcia miniatura nie znika już z karty montażu, gdy Supabase/Storage zwróci signed URL z krótkim opóźnieniem albo realtime odświeży szczegóły za wcześnie.
- Wersja mobilna: po udanym uploadzie lokalny podgląd zostaje zachowany do czasu cichego przeładowania szczegółów bieżącego montażu; aplikacja nie wymaga wylogowania i ponownego logowania, żeby zobaczyć świeże zdjęcie.
- Wersja mobilna: scalanie szczegółów montażu chroni świeżo wysłane zdjęcia przed nadpisaniem pustym stanem cache; dodano smoke `test:smoke:mobile-photo-visibility-sync`. Desktop bez zmian.

## 8.33
- Wersja mobilna: usunięto z kart zdjęć techniczną informację o procencie kompresji, np. `zmniejszone o 81% przed wysłaniem`, bo nie jest potrzebna pracownikowi po uploadzie.
- Wersja mobilna: kompresja zdjęć nadal działa przed wysłaniem, a w stanie lokalnym zostają techniczne metadane `upload_saved_percent`, ale UI pokazuje tylko statusy kolejki `wysyłanie / wysłano / błąd`.
- Zaktualizowano smoke `test:smoke:mobile-photo-compression`, żeby pilnował, że kompresja pozostaje ukryta w UI i nie wraca napis `photoCompressionNote`; desktopowy moduł zdjęć bez zmian.

## 8.32
- Hotfix mobilny: upload zdjęcia używa teraz ID aktualnie zalogowanego użytkownika z `supabase.auth.getUser()`, żeby `uploaded_by` było zgodne z `auth.uid()` wymaganym przez RLS.
- Hotfix mobilny: błędy RLS przy zdjęciach nie powinny już wyskakiwać jako surowy czarny alert; kolejka pokazuje czytelny status `błąd` z informacją, co zrobić dalej.
- Dodano SQL `mobile-photo-upload-rls-v8.32.sql` oraz kopię w `supabase/migrations/`, żeby w razie blokady po stronie bazy odtworzyć polityki uploadu zdjęć dla przypisanych pracowników i administratorów.
- Dodano smoke `test:smoke:mobile-photo-upload-rls`, który pilnuje użycia `auth.uid()`, polskiego komunikatu RLS i jawnych GRANT-ów w SQL; desktopowy moduł zdjęć bez zmian.

## 8.31
- Wersja mobilna: zdjęcia z aparatu/galerii są przygotowywane przed wysłaniem — maksymalnie 1800 px na dłuższym boku i JPG w jakości 78%, żeby upload był szybszy na telefonie.
- Wersja mobilna: kompresja działa w istniejącej kolejce zdjęć, więc lokalna miniatura pojawia się od razu, a dopiero potem telefon zmniejsza plik i wysyła go w tle.
- Wersja mobilna: jeżeli kompresja nie zmniejszy pliku albo przeglądarka nie odczyta formatu, aplikacja bezpiecznie wysyła oryginał zamiast blokować pracownika.
- Wersja mobilna: smoke `test:smoke:mobile-photo-compression` pilnuje limitu 1800 px, jakości 78%, wysyłki przygotowanego pliku oraz braku zmian w desktopowym module zdjęć.

## 8.30
- Wersja mobilna: dodano kolejkę zdjęć po stronie telefonu — po wyborze zdjęcia od razu pojawia się lokalna miniatura w karcie montażu.
- Wersja mobilna: wysyłka zdjęć działa w tle i pokazuje status przy miniaturze: `wysyłanie`, `wysłano` albo `błąd`, bez blokowania karty i bez pełnego `refreshAll` po każdym zdjęciu.
- Wersja mobilna: gdy upload przerwie internet albo Supabase zwróci błąd, zdjęcie zostaje w karcie ze statusem `błąd` i przyciskiem `Ponów`; można je też usunąć z lokalnej kolejki.
- Wersja mobilna: zdjęcia z galerii/aparatu są wysyłane po kolei, żeby słabsze LTE nie próbowało wysyłać kilku dużych plików naraz.

## 8.29
- Wersja mobilna: odświeżanie listy montaży nie pobiera już komentarzy i zdjęć dla wszystkich zleceń; szczegóły są doczytywane tylko dla aktualnie otwartej karty.
- Wersja mobilna: po dodaniu zdjęcia karta aktualizuje miniaturę lokalnie i odświeża tylko szczegóły bieżącego montażu, bez ciężkiego przeładowania całej aplikacji.
- Wersja mobilna: dodanie lub usunięcie montera działa optymistycznie w UI, a push o przypisaniu nie blokuje podświetlenia montera.
- Wersja mobilna: logowanie i przywracanie sesji nie dubluje pełnych odświeżeń danych, a wylogowanie czyści lokalną sesję natychmiast i nie czeka na wolną odpowiedź sieci.

## 8.28
- Desktop-only: poszerzono lewy sidebar administratora z referencyjnego layoutu do `324px`, żeby dolna karta profilu mieściła pełną nazwę użytkownika i rolę bez ucinania.
- Dopracowano dolny profil w sidebarze: tekst użytkownika nie jest obcinany elipsą, a układ karty ma trochę więcej miejsca przy tym samym desktopowym stylu.
- Nie zmieniano desktopowych tabel, paneli modułów ani proporcji `Montaże` / `Kontrahenci` / `Urządzenia`; widok mobilny `src/mobile791` bez zmian.

## 8.27
- Desktop-only: zamrożono widok mobilny `src/mobile791` i nie zmieniano jego komponentów, styli ani logiki.
- Przejrzano i opisano strukturę projektu w `DESKTOP-STRUCTURE.md`: osobno desktop `src/`, mobile `src/mobile791/` oraz pliki wspólne/konfiguracyjne.
- Ujednolicono desktopowy layout administratora: sidebar, nagłówki, toolbary, tabele i panele boczne mają wspólne zmienne, cienie, promienie, odstępy i proporcje.
- Uspójniono moduły `Montaże`, `Kontrahenci` i `Urządzenia`: lista po lewej oraz panel szczegółów po prawej korzystają z tych samych proporcji, sticky nagłówków i podświetlenia wybranego wiersza.
- Dodano smoke `test:smoke:desktop-unified-layout`, który pilnuje rozdzielenia desktop/mobile oraz obecności wspólnego desktopowego chrome.

## 8.26
- Desktop/Montaże: przy zapisie montażu formularz wykrywa istniejącego kontrahenta po telefonie, e-mailu albo nazwie i zamiast blokady duplikatu pokazuje okno decyzji.
- Dodano opcję `Podłącz istniejącego klienta`, która przypina montaż do znalezionej kartoteki bez tworzenia duplikatu i bez ruszania zdjęć, komentarzy ani urządzeń.
- Dodano opcję `Nadpisz dane klienta`, która aktualizuje wskazanego kontrahenta danymi z formularza montażu przez istniejące RPC `admin_upsert_contractor`, zachowując notatki, NIP i osobę kontaktową z dotychczasowej kartoteki.
- Dodano smoke `test:smoke:job-contractor-conflict` oraz podpięto go do desktopowego release flow; widok mobilny `src/mobile791` bez zmian.

## 8.25 - 2026-05-15
- Hotfix tylko dla widoku mobilnego/pracownika: zdjęcia montażu z prywatnego bucketu `job-photos` są teraz ładowane przez signed URL zamiast publicznych linków.
- Mobilny upload zdjęć zapisuje `storage_path` i pusty `image_url`, zgodnie z nowszym mechanizmem prywatnych zdjęć 8.x.
- Desktop z wersji 8.23 nie został funkcjonalnie zmieniony.

## 8.24 - 2026-05-15

- Połączono aplikację w jedną paczkę: desktop/admin ładuje kod bazowy z wersji 8.23.
- Widok mobilny/telefoniczny ładuje kod bazowy z wersji 7.91.
- Dodano przełącznik startowy w `src/main.jsx`, który wybiera wariant po szerokości ekranu i typowym telefonicznym user-agencie.
- Podbito widoczną wersję aplikacji do 8.24 w `app-version.json`, `package.json`, `package-lock.json`, `src/version.js` i `src/mobile791/version.js`.
- Naprawiono kontrolę Supabase GRANT: `public.service_orders` ma jawny GRANT dla `authenticated` i `service_role`.

## 8.23
- desktop/kontrahenci: usunięto kolumnę `NIP` z głównej tabeli, żeby zwęzić lewą listę i oddać miejsce prawemu panelowi szczegółów klienta.
- desktop/urządzenia: zwężono kolumnę `Klient` w tabeli urządzeń mniej więcej o jedną czwartą i poszerzono prawy panel szczegółów.
- desktop/panele: ujednolicono proporcje split layoutu Kontrahentów i Urządzeń do szerszego prawego panelu; mobile i baza bez zmian.
- smoke: rozszerzono `test:smoke:desktop-cross-module-panels` o kontrolę braku kolumny NIP i nowych szerokości paneli.

## 8.22
- Kontrahenci desktop: dodano układ tabela po lewej + panel szczegółów po prawej z sekcjami dane klienta, adres, kontakt, powiązane montaże, urządzenia i historia SMS.
- Urządzenia desktop: dodano panel szczegółów urządzenia z powiązanym klientem, montażem, statusem, historią SMS oraz wyróżnianiem braków danych.
- Kalendarz desktop: dodano stabilniejszy układ z osobnym przewijaniem kalendarza i prawego panelu dnia oraz sticky nagłówkiem wybranego dnia.
- Dodano smoke test pilnujący nowych desktopowych paneli w Kontrahentach, Urządzeniach i Kalendarzu.

## 8.21

- Ujednolicono status w prawym panelu szczegółów montażu z badge statusu z tabeli Montaże.
- Usunięto z górnej belki panelu szybkie akcje: `Zadzwoń`, `SMS`, `Mapa` i `Kalendarz`.
- W górnej belce panelu zostały tylko praktyczne akcje: `Edytuj` i `Zamknij`.
- Zmiany dotyczą wyłącznie desktopowego modułu Montaże; mobile i baza bez zmian.

## 8.20

- desktop/montaże: prawy panel szczegółów montażu dostał przyklejoną górną belkę z klientem, statusem, datą i szybkimi akcjami: `Edytuj`, `Zadzwoń`, `SMS`, `Mapa`, `Kalendarz` i `Zamknij` zależnie od dostępnych danych.
- desktop/montaże: szczegóły montażu uporządkowano w czytelne karty/sekcje: `Klient`, `Adres i termin`, `Urządzenia`, `Komentarz administratora`, `Zdjęcia`, `Monterzy`, `Komentarze i pytania` oraz `Zarządzanie`.
- desktop/montaże: wybrany wiersz w tabeli ma mocniejsze podświetlenie i lewy akcent, żeby było jasne, którego klienta dotyczy prawy panel.
- smoke/release: dodano `test:smoke:desktop-job-details-polish` i wpięto go do release runnera; zmiana nie dotyka mobile ani bazy danych.

## 8.19
- desktop/montaże: po kliknięciu klienta lewa tabela i prawy panel szczegółów pracują jako dwa niezależne panele przewijania; przewijanie szczegółów nie przesuwa już listy montaży.
- desktop-only: zmiana jest ograniczona do administratora na desktopie i aktywuje się tylko wtedy, gdy otwarty jest panel szczegółów montażu; widok mobilny pozostaje bez zmian.
- smoke: dodano `test:smoke:desktop-jobs-split-scroll` i wpięto go do release runnera, żeby pilnować tego układu w kolejnych wersjach.

## 8.18
- cleanup: usunięto stare podglądy/prototypy `preview-v4.html` i `preview-v4.pdf` oraz nieużywany główny plik `sms-send.js`; aktywny moduł SMS nadal korzysta z `src/modules/sms-send.js`.
- assets/css: usunięto zdublowany katalog `src/assets/status-buttons/` oraz nieimportowany prototyp stylu `src/styles/premium-ops-dark.css`; aplikacja nadal używa grafik z `public/status-buttons/`.
- cleanup/ui: usunięto stare niewpięte komponenty UI: dawne panele 360, stary dashboard, wspólny prototyp `ModuleHeader`, dawny modal usuwania, podgląd klienta SMS i toolbar eksportu montaży.
- cleanup/export: usunięto niewpięty eksport montaży Excel/PDF wraz z helperami, żeby nie trzymać kodu zależnego od nieużywanych paczek `xlsx`/`jspdf`.
- smoke/release: poprawiono `test:smoke:no-services-module` po usunięciu starych paneli oraz dodano go do release runnera; wersja 8.18 nie zmienia struktury bazy danych.

## 8.17
- cleanup/ui: usunięto ostatnie widoczne zapowiedzi osobnego modułu `Serwisy` z panelu klienta 360 i propozycji na dashboardzie.
- product: zostawiono tylko obecne moduły do dopracowania: `Montaże`, `Urządzenia`, `SMS`, `Kalendarz`, `Kontrahenci` i `Centrum 360`.
- supabase: dodano bieżący plik `production-upgrade-v8.17.sql`; wersja nie wymaga zmian struktury bazy i zachowuje zasadę jawnych GRANT/RLS.
- release: podbito wersję do `8.17`; nie zmieniano logiki SMS ani przypomnień serwisowych.

## 8.16
- desktop/sms: zmniejszono nagłówkowe ramki w module SMS oraz w widoku Szablony SMS na desktopie.
- desktop/montaże: usunięto z nagłówka desktopowego zbędne elementy: nazwę zalogowanego użytkownika, kontrolkę push, przycisk odświeżania i wylogowania.
- desktop/montaże: zwężono ramkę filtrów statusu do szerokości ikon statusów.
- release: podbito wersję do `8.16`; nie zmieniano logiki aplikacji ani widoku mobilnego.

## 8.15
- smoke/release: zaktualizowano `test:smoke`, żeby moduł `Urządzenia` sprawdzał aktualne teksty UI zamiast starego opisu modułu.
- smoke/desktop: dopasowano `test:smoke:desktop-refresh` do celowego układu tabeli Montaże `table-layout: fixed` i `width: 100%`, bez cofania szerokości kolumn.
- css: usunięto drobny zduplikowany blok `.smsClientDetailsActions`, bez zmiany wyglądu aplikacji.
- supabase/release: dodano bieżący plik `supabase/migrations/current/production-upgrade-v8.15.sql`; wersja 8.15 nie wymaga zmian struktury bazy, a historyczne SQL-e są przeniesione do `supabase/migrations/archive/`.
- release: podbito wersję do `8.15` i zachowano regułę GRANT/RLS dla kolejnych migracji Supabase.

## 8.14
- cleanup/security: z paczki roboczej usunięto `.env.local`, `.vercel`, `node_modules`, `dist`, katalogi `logs*`, stare `releases` oraz pusty plik tymczasowy.
- cleanup/deploy: usunięto stary endpoint `api/send-assignment-email.js`, żeby po przejściu na push nie utrzymywać martwego Resend API.
- cleanup/services: usunięto niedokończone pliki modułu `Serwisy` (`services` component, moduł fetch, smoke test i staging SQL) do czasu pełnego wdrożenia.
- tooling: rozbudowano `.gitignore`, żeby blokował lokalne sekrety, buildy, logi, cache, wyniki testów, paczki release i lokalny stan Supabase.
- release: podbito wersję do `8.14` i zachowano regułę GRANT/RLS dla kolejnych migracji Supabase.

## 8.13
- desktop/kalendarz: poprawiono szerokość modułu `Kalendarz`, żeby toolbar z przyciskiem `Następny` oraz prawy panel `Wybrany dzień` nie były ucięte przy prawej krawędzi ekranu.
- desktop/kalendarz: dodano końcowy override CSS z `width:100%`, `max-width:100%` i `min-width:0`, żeby kalendarz mieścił się w realnej szerokości workspace po zmianach szerokości sidebara.
- smoke/release: rozszerzono `test:smoke:calendar-width`, żeby blokował powrót starego przeliczenia `100vw - 236px - 58px`, które powodowało overflow po prawej.
- release: podbito wersję do `8.13` i zachowano regułę GRANT/RLS dla kolejnych migracji Supabase.

## 8.12
- desktop/dashboard: w `Centrum 360` w sekcji `Nadchodzące montaże` poszerzono kolumnę monterów z `128px` do `156px`, żeby mieściły się 4 okrągłe badge’e `32x32px` w jednej linii.
- desktop/dashboard: kolumna klienta w nadchodzących montażach oddaje miejsce kolumnie monterów; status zostaje bez zmian jako `128px`.
- desktop/montaże: nagłówek `Montaże` na desktopie jest teraz kompaktowy (`70px`) i wizualnie zgodny z paskiem `Kalendarza` z napisem miesiąca.
- smoke/release: dodano `test:smoke:center360-installer-width` i rozszerzono `test:smoke:desktop-module-headers`, żeby pilnowały szerokości badge’y oraz kompaktowego nagłówka.
- release: podbito wersję do `8.12` i zachowano regułę GRANT/RLS dla kolejnych migracji Supabase.

## 8.11
- Centrum 360: poprawiono badge’e monterów w sekcji „Nadchodzące montaże”; reguły CSS mają teraz `!important`, więc globalny stary styl `.initialBadge` nie zmniejsza ich do 24px.
- Smoke test Centrum 360 sprawdza teraz wymuszenie `32px!important`, żeby błąd nie wrócił.
- Release: podbito wersję do `8.11` i zachowano regułę GRANT/RLS dla kolejnych migracji Supabase.

## 8.10
- desktop/dashboard: w `Centrum 360` w sekcji `Nadchodzące montaże` okrągłe badge’e monterów powiększono z `30x30px` do `32x32px`, żeby miały wysokość taką jak status montażu.
- desktop/dashboard: wiersz badge’y monterów ma teraz `min-height:32px`, większy odstęp między kółkami i font `12px`, dzięki czemu inicjały są czytelniejsze.
- smoke/release: rozszerzono `test:smoke:center360`, żeby pilnował wysokości `32px` statusu i kółek monterów w `Centrum 360`.
- release: podbito wersję do `8.10` i zachowano regułę GRANT/RLS dla kolejnych migracji Supabase.

## 8.09
- desktop/dashboard: w `Centrum 360` w sekcji `Nadchodzące montaże` kolumna/badge monterów ma teraz taką samą szerokość jak badge statusu montażu (`128px`).
- desktop/dashboard: status i monterzy w nadchodzących montażach są wyrównani w równych kolumnach, żeby prawa część listy nie wyglądała na rozjechaną.
- smoke/release: rozszerzono `test:smoke:center360`, żeby pilnował równej szerokości statusu i badge’y monterów w `Centrum 360`.
- release: podbito wersję do `8.09` i zachowano regułę GRANT/RLS dla kolejnych migracji Supabase.

## 8.08
- desktop/ui: usunięto opis pod nagłówkiem `Montaże`, zostawiając sam tytuł modułu.
- desktop/ui: usunięto opis pod nagłówkiem `Urządzenia`, bez ruszania sekcji statusu źródła i liczników.
- desktop/sms: usunięto opis pod nagłówkiem `SMS – przypomnienia serwisowe` oraz pod nagłówkiem `Szablony SMS` w widoku ustawień/szablonów.
- smoke/release: dodano `test:smoke:desktop-module-headers`, żeby blokować powrót tych opisów pod nagłówkami.
- release: podbito wersję do `8.08` i zachowano regułę GRANT/RLS dla kolejnych migracji Supabase.

## 8.07
- desktop/dashboard: poprawiono kafelek `SMS do wysłania` w `Centrum 360`, żeby korzystał z tej samej kolejki co moduł SMS (`loadSmsModuleData` + `fetchAdminDevices` + `buildSmsTargets` + `deriveSmsQueue`), więc nie powinien pokazywać `0`, gdy w module SMS widocznych jest kilku klientów.
- desktop/dashboard: kafelek `Montaże 7 dni` zmieniono na `Montaże bieżący tydzień`; licznik i wykres tygodnia liczą teraz bieżący tydzień od poniedziałku do niedzieli, a nie kolejne 7 dni od dzisiaj.
- supabase/dashboard: dodano migrację `dashboard-metrics-v8.07.sql`, która aktualizuje RPC `admin_get_dashboard_metrics()` o `jobs_current_week`, poprawione liczenie tygodnia i lepsze dopasowanie urządzeń SMS po `source_job_id` z sufiksem `::device-N`.
- smoke/release: rozszerzono testy `test:smoke:center360` i `test:smoke:dashboard-metrics`, żeby blokowały powrót mylącej etykiety `Montaże 7 dni` oraz rozjazdu licznika SMS względem modułu SMS.
- release: podbito wersję do `8.07` i zachowano regułę GRANT/RLS dla kolejnych migracji Supabase.

## 8.06
- security/photos: zdjęcia montaży nie są już zapisywane jako stałe publiczne linki; upload zapisuje `storage_path`, a frontend pobiera podgląd przez czasowe signed URL z prywatnego bucketu `job-photos`.
- supabase/security: dodano migrację `private-photos-dashboard-indexes-v8.06.sql`, która ustawia bucket `job-photos` jako prywatny, dodaje polityki RLS dla `photos` i `storage.objects` oraz funkcje pomocnicze dostępu do zlecenia.
- dashboard/performance: dodano centralne RPC `admin_get_dashboard_metrics()`, żeby `Centrum 360` liczyło kluczowe metryki po stronie bazy i nie rozjeżdżało się z modułami.
- performance/jobs: start aplikacji jest lżejszy — `refreshAppData` nie pobiera już wszystkich komentarzy i zdjęć od razu; szczegóły montażu są ładowane na żądanie po kliknięciu zlecenia.
- supabase/performance: dodano indeksy pod najczęstsze widoki: daty i statusy montaży, przypisania monterów, zdjęcia/komentarze po `job_id`, logi SMS oraz urządzenia po dacie/kontrahencie.
- smoke/release: dodano testy `test:smoke:private-photos`, `test:smoke:dashboard-metrics` i `test:smoke:lazy-details`, żeby blokować powrót publicznych URL-i, lokalnych liczników dashboardu i ciężkiego startu.
- release: podbito wersję do `8.06` i zachowano regułę GRANT/RLS dla kolejnych migracji Supabase.

## 8.05
- cleanup/deploy: usunięto stary endpoint `api/send-assignment-email.js` oparty o Resend, żeby nie mieszał w deployu i zmiennych środowiskowych po przejściu na push.
- desktop/dashboard: `Centrum360Panel` nie ma już sztywnego nagłówka `Dzień dobry, Piotr 👋`; imię jest brane z aktualnego profilu administratora z bezpiecznym fallbackiem `Administrator`.
- realtime/performance: odchudzono `useRealtimeRefresh` — fallback polling zmieniono z 30 sekund na 120 sekund, zdarzenia realtime/focus są debounce'owane, ukryte karty nie odświeżają danych, a równoległe wywołania `refreshAll` są kolejkowane zamiast nakładać się na siebie.
- smoke/release: dodano testy `test:smoke:center360-personalization`, `test:smoke:realtime-lite` i `test:smoke:remove-resend-email`, żeby blokować powrót tych problemów.
- release: podbito wersję do `8.05` i zachowano regułę GRANT/RLS dla kolejnych migracji Supabase.

## 8.04
- push/security: Edge Function `send-assignment-push` pobiera teraz `installation_date` z tabeli `jobs` i po stronie serwera pomija wysyłkę push, gdy data montażu jest w przeszłości względem lokalnej daty `Europe/Warsaw`; pominięcie jest zapisywane w `push_delivery_log` jako `skipped`.
- supabase/security: poprawiono `delete-policy.sql`, żeby kasowanie rekordów `jobs` było dostępne tylko dla administratora przez `public.current_user_is_admin()`, zamiast wcześniejszego szerokiego `using (true)`.
- supabase/security: poprawiono `photos-delete-policy.sql`, żeby zdjęcia i obiekty storage w bucketcie `job-photos` mógł usuwać administrator albo właściciel zdjęcia (`uploaded_by = auth.uid()`).
- supabase/security: poprawiono `notifications.sql`, żeby powiadomienia były dostępne dla administratora albo właściciela `user_id = auth.uid()`; dodano jawne polityki select/insert/update/delete bez `using (true)` i `with check (true)`.
- smoke/release: rozszerzono `test:smoke:assignment-push` o kontrolę serwerowego warunku daty oraz dodano `test:smoke:destructive-rls`, który blokuje powrót szerokich polityk RLS dla kasowania.
- release: podbito wersję do `8.04` i zachowano regułę GRANT/RLS dla kolejnych migracji Supabase.

## 8.03
- desktop/dashboard: poprawiono licznik `Kontrahenci w bazie` w `Centrum 360`, żeby używał `buildContractorsWithJobFallback(contractors, jobs)` tak jak moduł `Kontrahenci`, czyli uwzględniał również wpisy widoczne z montaży.
- desktop/dashboard: poprawiono licznik `Zlecenia bez montera`, żeby nie zliczał zamkniętych/historycznych zleceń; szybki filtr liczy teraz tylko otwarte statusy `Nowe` i `W trakcie` bez przypisanego montera.
- smoke/release: rozszerzono `test:smoke:center360`, żeby blokował powrót rozjazdu liczników w szybkich filtrach.
- release: podbito wersję do `8.03` i zachowano regułę GRANT/RLS dla kolejnych migracji Supabase.

## 8.02
- montaże/desktop: poszerzono kolumnę `Klient` z `148px` do `198px`, żeby nazwa klienta i adres pod spodem były czytelniejsze.
- montaże/desktop: poszerzono minimalną szerokość tabeli montaży z `640px` do `720px` oraz zwiększono udział lewej kolumny listy w układzie desktopowym.
- montaże/desktop: zachowano stałą szerokość kolumny `Status` (`128px`) i minimalną szerokość prawego panelu szczegółów (`500px` / `560px` na szerokich ekranach).
- smoke/release: zaktualizowano `test:smoke:desktop-jobs-layout-width`, żeby pilnował szerszej kolumny klienta i nie cofał widoczności statusu.
- release: podbito wersję do `8.02` i zachowano regułę GRANT/RLS dla kolejnych migracji Supabase.

## 8.01
- montaże/desktop: przywrócono widoczną, stałą szerokość kolumny `Status` (`128px`) w tabeli montaży, żeby badge statusu nie był ściskany ani ukrywany po zmianach z wersji 8.00.
- montaże/desktop: zachowano zwężoną kolumnę `Klient` z adresem pod spodem oraz szerszy prawy panel szczegółów montażu.
- smoke/release: rozszerzono `test:smoke:desktop-jobs-layout-width`, żeby pilnował stałej szerokości statusu i nie dopuścił ponownie do ukrycia badge.
- release: podbito wersję do `8.01` i zachowano regułę GRANT/RLS dla kolejnych migracji Supabase.

## 8.00
- montaże/desktop: zwężono kolumnę `Klient` w tabeli montaży — adres nadal jest pod nazwą klienta, ale komórka zajmuje mniej miejsca.
- montaże/desktop: zmniejszono minimalną szerokość tabeli listy montaży, żeby lewa lista była bardziej kompaktowa po otwarciu szczegółów.
- montaże/desktop: poszerzono prawy panel szczegółów montażu na desktopie, dzięki czemu dane klienta są czytelniejsze i bardziej widoczne po kliknięciu wiersza.
- smoke/release: dodano `test:smoke:desktop-jobs-layout-width`, który pilnuje zwężenia listy i szerszego panelu szczegółów.
- release: podbito wersję do `8.00` i zachowano regułę GRANT/RLS dla kolejnych migracji Supabase.

## 7.99
- montaże/desktop: usunięto osobną kolumnę `Adres` z tabeli montaży administratora.
- montaże/desktop: pełny adres (`miasto + ulica`) jest teraz pokazywany pod nazwą klienta w kolumnie `Klient`, mniejszą i spokojniejszą czcionką.
- montaże/desktop: kolumna `Klient` przejmuje wolną przestrzeń po adresie, a tabela zostaje czytelniejsza na desktopie bez zmian w widoku mobilnym.
- smoke/release: dodano `test:smoke:desktop-jobs-client-address`, który pilnuje braku kolumny `Adres` i adresu pod klientem.
- release: podbito wersję do `7.99` i zachowano regułę GRANT/RLS dla kolejnych migracji Supabase.

## 7.98
- desktop/dashboard: poprawiono kafelek `SMS do wysłania` w `Centrum 360`, żeby liczył tę samą kolejkę klientów co moduł `Komunikacja -> SMS` — na podstawie `jobs + devices`, snapshotu `admin_get_sms_module_snapshot` i `deriveSmsQueue`, zamiast prostego liczenia tylko po zleceniach.
- desktop/dashboard: w `Nadchodzące montaże` usunięto godzinę z lewego badge; zostaje sama data montażu, żeby nie pokazywać mylącego `02:00`.
- smoke/release: rozszerzono `test:smoke:center360`, żeby pilnował liczenia SMS przez kolejkę oraz braku starego badge godziny.
- release: podbito wersję do `7.98` i zachowano regułę GRANT/RLS dla kolejnych migracji Supabase.

## 7.97
- desktop/dashboard: w `Centrum 360` lista `Nadchodzące montaże` pokazuje monterów jako te same okrągłe badge z inicjałami, których używa tabela `Montaże`; nie pokazuje już pełnych imion i nazwisk w osobnej etykiecie.
- desktop/dashboard: statusy w `Centrum 360` używają teraz wspólnych klas `jobTypeTag`, `getJobTypeClass` i `getJobTypeLabel`, więc kolory, kształt i etykiety `Nowe`, `W trakcie`, `Niezrealizowane`, `Zakończone` są takie same jak w `Montażach`.
- smoke/release: rozszerzono `test:smoke:center360`, żeby blokował powrót osobnych statusów/badge tylko dla Centrum 360.
- release: podbito wersję do `7.97` i zachowano regułę GRANT/RLS dla kolejnych migracji Supabase.

## 7.96
- desktop/dashboard: poprawiono `Centrum 360`, żeby w `Nadchodzące montaże` nazwa klienta była pobierana najpierw z pól `client/title`, a jeżeli ich brakuje — z powiązanego kontrahenta po `contractor_id`.
- desktop/dashboard: poprawiono wykrywanie i wyświetlanie monterów w `Centrum 360`; panel uwzględnia teraz `main_technician_id`, `viewers`, `assigned_user_ids` oraz profile użytkowników, więc nie powinien oznaczać przypisanego montażu jako `Bez montera`.
- desktop/dashboard: usunięto z górnych kafelków `Urządzenia` oraz filtr `Urządzenia bez daty`; zostają `Montaże dziś`, `Montaże 7 dni` i `SMS do wysłania`.
- smoke/release: dodano `test:smoke:center360`, który pilnuje poprawnego źródła nazw klientów, monterów i układu 3 kafelków.
- release: podbito wersję do `7.96` i zachowano regułę GRANT/RLS dla kolejnych migracji Supabase.

## 7.95
- desktop: dodano moduł `Centrum 360` jako pierwszy ekran administratora po zalogowaniu.
- desktop/dashboard: dodano kafelki `Montaże dziś`, `Montaże 7 dni`, `Urządzenia`, `SMS do wysłania`, wykres tygodnia, status zleceń, listę nadchodzących montaży i szybkie filtry operacyjne.
- desktop/sidebar: przeprojektowano biały sidebar zgodnie z projektem referencyjnym — większe, bardziej czytelne ikony liniowe, mocniejsza typografia, jaśniejszy aktywny kafelek i zachowane oryginalne logo `public/logo.png`.
- release: podbito wersję do `7.95` i zachowano regułę GRANT/RLS dla kolejnych migracji Supabase.

## 7.94
- desktop/sidebar: przygotowano nowy, jaśniejszy wariant premium sidebara z zachowaniem białego tła oraz oryginalnego logo `public/logo.png`.
- desktop/sidebar: podmieniono ikony menu na bardziej nowoczesne, spójne ikony liniowe dla `Zlecenia`, `Kalendarz`, `Urządzenia`, `Kontrahenci`, `SMS` i `Szablony SMS`.
- desktop/sidebar: dopracowano typografię sidebara, delikatne separatory sekcji, tła ikon, stan hover i aktywny pasek zaznaczenia bez zmiany układu pozostałej aplikacji.
- release: podbito wersję do `7.94` i zachowano regułę GRANT/RLS dla kolejnych migracji Supabase.

## 7.93
- desktop/sidebar: usunięto z lewego menu zdublowane pozycje `Ustawienia` i `Użytkownicy`, zostawiając sekcję `USTAWIENIA` z pozycją `Szablony SMS`.
- desktop/sidebar: odświeżono wygląd menu bocznego — nowoczesny stack fontów tylko dla sidebara, mocniejsze aktywne zaznaczenie, delikatne tło ikon i bardziej dopracowane stany hover/active.
- desktop/sidebar: podmieniono rysunki ikon w menu na czytelniejsze warianty liniowe dla kalendarza, zleceń, urządzeń, kontrahentów, SMS i szablonów.
- smoke/release: zaktualizowano testy `test:smoke:sidebar-settings` i `test:smoke:desktop-refresh`, żeby pilnowały braku zdublowanych pozycji oraz nowej typografii sidebara.

## 7.92
- Supabase/SQL: dopisano stałą zasadę release, że każda nowa tabela `public` w migracji SQL musi mieć jawny `GRANT` dla właściwej roli API oraz włączone RLS.
- SQL: uzupełniono istniejące pliki tworzące tabele (`notifications`, `push_subscriptions`, `push_delivery_log`, `photo_audit_log`, `sms_settings`, `sms_log`, starsze etapy `contractors/devices`) o jawne GRANT-y, z zachowaniem mocniejszego modelu dla SMS przez `service_role`.
- smoke/release: dodano `test:smoke:supabase-grants` i podpięto go do pełnego oraz desktopowego release runnera, żeby kolejne ZIP-y nie przeszły z tabelą bez GRANT/RLS.
- dokumentacja: dodano `supabase-grants-audit-wawis.sql`, opis w `README.md` i stały punkt w `RELEASE-CHECKLIST.md`, więc nie trzeba przypominać o tej zasadzie przy następnych wersjach.

## 7.91
- montaże/desktop: poprawiono formularz `Nowy montaż / zlecenie` i `Edytuj montaż`, żeby pola `Model urządzenia`, `Numer seryjny jednostki wewnętrznej` i `Numer seryjny jednostki zewnętrznej` nie ucinały spacji podczas pisania.
- urządzenia/dane: normalizacja w `src/modules/job-devices.js` zachowuje spacje w stanie formularza, a dopiero przy zapisie końcowym przycina brzegi i porządkuje wartości zapisane w `device_model` oraz `device_serial_number`.
- smoke/release: dodano `test:smoke:job-device-spaces` i podpięto go do desktopowego oraz pełnego release runnera, żeby kolejne wersje nie wróciły do blokowania spacji w modelach i numerach seryjnych.

## 7.90
- montaże/desktop: w formularzu `Nowy montaż / zlecenie` i `Edytuj montaż` dodano przełącznik `Single-split / Multi-split` przy każdym urządzeniu.
- montaże/UX: tryb `Single-split` pokazuje prostszy układ z jedną jednostką wewnętrzną, a tryb `Multi-split` od razu tworzy listę jednostek wewnętrznych dla jednej jednostki zewnętrznej i pozwala dojść do limitu 5 JW.
- montaże/dane: formularz zachowuje puste pozycje JW podczas edycji multi, ale przy zapisie usuwa puste numery i nadal zapisuje dane w istniejącym polu `device_serial_number` jako `JW1/JW2/.../JZ`.
- smoke/verify: dodano `test:smoke:job-device-type-switch` i podpięto go do desktopowego oraz pełnego release runnera, żeby pilnować przełącznika single/multi i serializacji bez pustych numerów.

## 7.89
- montaże/desktop: w formularzu `Nowy montaż / zlecenie` i `Edytuj montaż` dodano przy każdym urządzeniu przycisk `+ Dodaj tylko jednostkę wewnętrzną`, więc system multi może mieć jedną jednostkę zewnętrzną i do 5 jednostek wewnętrznych w ramach tego samego urządzenia.
- montaże/dane: `src/modules/job-devices.js` zapisuje wiele jednostek wewnętrznych w istniejącym polu `device_serial_number` jako strukturalny zapis `JW1`, `JW2`, ... oraz `JZ`, bez wymuszonej migracji bazy.
- urządzenia/szczegóły: panel szczegółów montażu i edycja urządzenia rozumieją teraz listę wielu jednostek wewnętrznych, żeby nie zgubić danych multi przy podglądzie ani edycji.
- smoke/verify: dodano `test:smoke:job-multi-indoor` i podpięto go do desktopowego oraz pełnego release runnera, żeby pilnować limitu 5 jednostek, serializacji i parsowania multi-split.

## 7.88
- role/desktop: doprecyzowano zasadę dostępu: Pracownik działa tylko na telefonie, a Administrator działa na desktopie i telefonie; `test:smoke:desktop-only` pilnuje tej polityki w kodzie.
- dokumentacja: dodano w `README.md` sekcję `Zasady pracy z ChatGPT` z regułami: wersja +1, README/CHANGELOG, ZIP po wersji, smoke/verify x2, bez `npm run build` w sandboxie i propozycje ulepszeń po wydaniu.
- zip/release: `scripts/release-zip.cjs` wyklucza teraz katalogi `logs*`, `.cache`, `coverage`, `tmp`, `temp` oraz pliki `.log`, `.tmp`, `.swp`, żeby stare logi i pliki robocze nie trafiały do paczki wydania.
- smoke/verify: dodano `test:smoke:release-zip-clean` i podpięto go do pełnego oraz desktopowego release runnera; test tworzy fałszywe katalogi logów i pliki robocze, a potem sprawdza listę release oraz finalny ZIP.

## 7.87
- SQL/hotfix: poprawiono `devices-module-stage-7-source-job-id-text-production-hotfix.sql`, żeby przed ponownym tworzeniem funkcji wykonywał `DROP FUNCTION IF EXISTS public.admin_get_contractor_devices(uuid)` oraz `DROP FUNCTION IF EXISTS public.admin_list_devices_with_contractor()`.
- Supabase: naprawiono błąd `cannot change return type of existing function`, który mógł wystąpić przy uruchamianiu hotfixa na produkcyjnej bazie ze starszą sygnaturą funkcji.
- SQL/bezpieczeństwo: dodano `ROLLBACK` na początku hotfixa, żeby oczyścić ewentualną przerwaną transakcję po nieudanym uruchomieniu starszego pliku.
- smoke/verify: rozszerzono `test:smoke:source-job-id-hotfix` o kontrolę `ROLLBACK` oraz `DROP FUNCTION` dla funkcji raportujących urządzenia.

## 7.86
- montaże/kontrahenci: dodano produkcyjny hotfix `devices-module-stage-7-source-job-id-text-production-hotfix.sql` dla błędu Supabase `column source_job_id is of type uuid but expression is of type text`, który blokował zapis edycji montażu po zmianie/podpięciu kontrahenta.
- urządzenia/dane: hotfix zamienia `devices.source_job_id` na `text`, usuwa niepoprawny FK uuid do `jobs.id`, odtwarza trigger synchronizacji urządzeń i obsługuje wiele urządzeń z jednego montażu przez `id_montażu::device-N`.
- UX/błędy: alert zapisu montażu pokazuje teraz zrozumiałą instrukcję uruchomienia SQL hotfixa zamiast surowego technicznego komunikatu z bazy.
- smoke/verify: dodano `test:smoke:source-job-id-hotfix` i podpięto go do desktopowego oraz pełnego release runnera, żeby pilnować SQL hotfixa, komunikatu błędu i release flow.

## 7.85
- montaże/push: przy dodawaniu nowego montażu z datą wcześniejszą niż dzisiejsza aplikacja nie wywołuje już pusha do przypisanych instalatorów, żeby nie wysyłać spóźnionych powiadomień o historycznych pracach.
- montaże/edycja: przy edycji istniejącego montażu dodanie nowego instalatora również nie wysyła pusha, jeśli data montażu jest w przeszłości; dzisiejsze i przyszłe montaże zachowują dotychczasowe powiadomienia.
- montaże/szczegóły: zabezpieczenie obejmuje też szybkie dodanie instalatora z poziomu szczegółów zlecenia przez `toggleJobViewer`, jeśli źródłowy montaż ma historyczną datę.
- smoke/verify: dodano `test:smoke:assignment-push` i podpięto go do desktopowego oraz pełnego release runnera, żeby pilnować blokady pushy dla historycznych montaży.

## 7.84
- SMS/desktop: kolejka SMS grupuje teraz kilka zleceń tego samego klienta z tym samym numerem telefonu i terminem serwisu do jednej pozycji, więc przypadek dwóch klimatyzatorów u `KLIENT A` nie tworzy dwóch osobnych SMS-ów.
- SMS/wysyłka: przy wysyłaniu zgrupowanej pozycji aplikacja bierze tylko jeden główny log lub jeden główny montaż/urządzenie, a po wykryciu wysłanego logu ukrywa pozostałe duplikaty tego klienta z tego samego cyklu.
- SMS/generator: funkcja `generate-service-sms-queue` sprawdza teraz klucz klient + telefon + termin serwisu + cykl, żeby nie tworzyć kolejnych pozycji oczekujących dla tego samego klienta w tym samym czasie.
- smoke/verify: rozszerzono `test:smoke:sms-job-grouping` o scenariusz kilku osobnych zleceń tego samego klienta oraz kontrolę nowego grupowania klienta w generatorze kolejki.

## 7.83
- montaże/desktop: w formularzu `Nowy montaż / zlecenie` i `Edytuj montaż` każde urządzenie ma teraz osobne pola `Model urządzenia`, `Numer seryjny jednostki wewnętrznej` oraz `Numer seryjny jednostki zewnętrznej`; kolejne urządzenia nadal dodaje się przyciskiem `+ Dodaj urządzenie`.
- montaże/kompatybilność: stare montaże z dawnym pojedynczym polem `Numer seryjny` nie są migrowane ani przerabiane; formularz pokazuje je jako `Stary zapis numeru seryjnego` i zachowuje bez zmian, jeśli nie wpiszesz numerów JW/JZ.
- urządzenia/dane: dodano `devices-module-stage-6-multi-job-devices.sql`, który rozbija wiele urządzeń z jednego montażu na osobne rekordy `devices` przypisane do tego samego kontrahenta przez `contractor_id`, z `source_job_id` w formacie `id_montażu::device-N` dla kolejnych urządzeń.
- szczegóły/urządzenia/SMS: widoki urządzeń i szczegółów montażu rozumieją strukturalny zapis JW/JZ, a stare pojedyncze numery seryjne dalej są wyświetlane bez wymuszania zmian.
- smoke/verify: zaktualizowano `test:smoke:device-save` i ścieżki urządzeń, żeby pilnowały zapisu JW/JZ, zachowania starego numeru seryjnego oraz edycji/usuwania pojedynczego urządzenia z montażu.

## 7.82
- montaże/desktop: w formularzu `Nowy montaż / zlecenie` oraz `Edytuj montaż` dodano sekcję `Urządzenia w montażu` z przyciskiem `+ Dodaj urządzenie`; startowo widoczna jest jedna para pól `Model urządzenia` i `Numer seryjny`, a kolejne pary pojawiają się dopiero po kliknięciu.
- montaże/dane: dodano `src/modules/job-devices.js`, który zapisuje wiele urządzeń w istniejących polach `device_model` i `device_serial_number` jako odpowiadające sobie linie, więc stare montaże z jednym urządzeniem działają bez migracji bazy.
- szczegóły/kalendarz/SMS/kontrahenci/urządzenia: widoki odczytują wiele urządzeń z jednego montażu; szczegóły montażu pokazują listę urządzeń, kalendarz i SMS pokazują liczbę urządzeń, a fallback katalogu urządzeń rozbija montaż na osobne pozycje.
- urządzenia/bezpieczeństwo: edycja lub usuwanie urządzenia pochodzącego z montażu aktualizuje tylko właściwy wiersz urządzenia w polach wieloliniowych, zamiast przypadkowo czyścić wszystkie urządzenia z tego montażu.
- smoke/verify: rozszerzono `test:smoke:device-save` i `test:smoke:device-delete`, żeby pilnowały zapisu oraz usuwania wielu urządzeń w jednym montażu.


## 7.81
- kontrahenci/desktop: usuwanie wpisu wygenerowanego z montażu bez `contractor_id`, np. `RobertProbkowski`, nie kończy się już komunikatem blokującym; aplikacja pokazuje osobne potwierdzenie i usuwa powiązane osierocone zlecenie z modułu `Montaże`.
- kontrahenci/dane: dodano `removeJobFallbackContractor()`, które kasuje tylko zlecenia z `jobs` wskazane przez `source_job_ids` i dodatkowo pilnuje filtra `contractor_id is null`, żeby nie skasować prawdziwego zlecenia przypiętego do kontrahenta.
- release/ci: workflow `.github/workflows/desktop-release-checks.yml` uruchamia teraz `npm run release:desktop -- --skip-version-bump`, więc GitHub Actions korzysta z tego samego desktopowego runnera co lokalny release.
- release/sandbox: dodano `npm run release:desktop:sandbox`; tryb wykonuje smoke x2, verify x2, ZIP i verify ZIP, a kroki build/verify:bundle zapisuje w `RELEASE-RESULT.md` jako `POMINIĘTO` zgodnie z zasadą pracy bez `npm run build` w sandboxie.
- smoke/verify: rozszerzono smoke i verify release o usuwanie kontrahentów pochodzących z montaży, wariant `desktop-sandbox`, raport pominiętego builda oraz spójność workflow GitHub Actions z `release:desktop`.

## 7.80
- urządzenia/desktop: dodano przycisk `Usuń` w kolumnie `Akcje` tabeli urządzeń oraz modal potwierdzenia z danymi klienta, modelem, numerem seryjnym i źródłem rekordu.
- urządzenia/dane: usuwanie ręcznych rekordów korzysta z RPC `admin_delete_device`, a urządzenia powiązane z montażem czyszczą `device_model` i `device_serial_number` w `jobs`, bez usuwania samego montażu.
- mock/testy: mock Supabase obsługuje `admin_delete_device`, a `test:smoke:device-delete` pilnuje przycisku, potwierdzenia i obu ścieżek usuwania.

## 7.79
- kontrahenci: panel `Kontrahenci` łączy rekordy z tabeli kontrahentów z klientami znalezionymi w istniejących montażach bez `contractor_id`, więc klient typu `Robert Próbkowski` jest widoczny po wyszukaniu nawet wtedy, gdy wcześniejsze zlecenie powstało bez osobnego wpisu w bazie kontrahentów.
- montaże: nowe zlecenie tworzone przez administratora bez wybranego kontrahenta automatycznie zakłada aktywny rekord kontrahenta i zapisuje jego `contractor_id` w zleceniu.
- synchronizacja: zapis nowego kontrahenta utworzonego z wpisu montażowego podpina istniejące montaże z tą samą nazwą klienta do nowego kontrahenta.
- smoke/release: dodano `test:smoke:job-auto-contractor` do podwójnego desktopowego release runnera.

## 7.78
- desktop/sidebar: dodano stały, wyśrodkowany napis `Wersja {APP_VERSION}` nad kartą profilu administratora, żeby aktualny numer wersji był cały czas widoczny w lewym panelu.
- kalendarz: zlecenia bez ustawionej daty montażu (`installation_date`) nie są już pokazywane w kalendarzu na podstawie daty utworzenia, daty ogólnej ani terminu zastępczego.
- smoke/release: rozszerzono testy `test:smoke:version` i `test:smoke:calendar-sidebar`, żeby pilnowały widocznej wersji w sidebarze i braku fallbacku daty w kalendarzu.

## 7.77
- Dodano test E2E usuwania montażu przez administratora z potwierdzeniem i anulowaniem w modalu.
- Dodano dane mock dla zakończonego oraz cudzego montażu, żeby testy uprawnień pracownika były deterministyczne.
- Dodano test E2E potwierdzający, że pracownik nie widzi akcji edycji/usuwania dla cudzych i zakończonych montaży.
- Rozszerzono smoke E2E desktop, żeby pilnował nowych scenariuszy uprawnień i usuwania.

## 7.76
- Dodano workflow GitHub Actions dla smoke x2, verify x2, build x2, Playwright E2E, testów wizualnych i ZIP.
- Dodano reset mock Supabase przed testami E2E oraz kontrolę deterministycznego stanu danych.
- Dodano test E2E tworzenia i edycji montażu na desktopie.
- Dodano wizualny test panelu SMS desktop.

## 7.75
- testy/E2E: dodano konfigurację Playwright, desktopowy test logowania administratora i pracownika oraz przejścia przez moduły `Montaże`, `Kalendarz` i `SMS`.
- testy/wizualne: dodano visual regression dla tabeli `Montaże` i szerokiego układu `Kalendarz`, żeby pilnować szerokości, odstępów i układu desktopowego.
- supabase/mock: dodano `VITE_SUPABASE_MODE=mock` oraz `src/lib/mockSupabaseClient.js`, dzięki czemu E2E działa na lokalnych danych bez dotykania produkcyjnej bazy.
- release/raport: `scripts/run-release.cjs` zapisuje automatycznie `RELEASE-RESULT.md` z wynikiem smoke x2, verify x2, build x2, `verify:bundle` x2 i ZIP.
- wydajność: rozdzielono vendor chunki `vendor-react` i `vendor-supabase`, przeniesiono push do dynamicznego importu i dodano `verify:bundle` z budżetem 320 KB dla `index-*.js`.
- smoke/release: dodano `test:smoke:e2e-desktop` oraz `test:smoke:startup-chunk` i podpięto je do desktopowego oraz pełnego release runnera.

## 7.74
- kalendarz/desktop: zwiększono wysokość kratek dni prawie do proporcji kwadratu, żeby pole dnia miało wysokość zbliżoną do szerokości i lepiej wykorzystywało wolne miejsce na ekranie.
- kalendarz/layout: podniesiono `calendarDay` w standardowym widoku, breakpointach 1400px/1600px oraz w układzie poniżej 1180px, bez powiększania górnego paska miesiąca.
- smoke/release: zaktualizowano `test:smoke:calendar-width`, żeby pilnował nowych, większych wysokości kratek dni.

## 7.73
- kalendarz/desktop: lekko zwiększono wysokość kratek dni po kompresji z wersji 7.72, żeby wykorzystać wolne miejsce na dole ekranu i poprawić czytelność wpisów.
- kalendarz/layout: zachowano kompaktowy pasek miesiąca i mniejsze przyciski, ale podniesiono `calendarDay` dla standardowego widoku oraz szerokich breakpointów.
- smoke/release: zaktualizowano smoke testy kalendarza, żeby pilnowały nowych, wyższych wartości komórek dni.

## 7.72
- kalendarz/desktop-height: zmniejszono wysokość widoku miesiąca, żeby pełny kalendarz mieścił się na jednym ekranie bez ucinania ostatniego tygodnia.
- kalendarz/toolbar: usunięto etykietę `Aktualny miesiąc`, zostawiono sam napis miesiąca i roku, zmniejszono pasek nawigacji oraz przyciski `Poprzedni`, `Dzisiaj`, `Następny`.
- kalendarz/siatka: obniżono wysokość komórek dni, paddingi, odstępy i chipy wpisów; smoke testy pilnują teraz kompaktowego layoutu.

## 7.71
- kalendarz/panel dnia: w panelu `Wybrany dzień` przy każdym montażu widać teraz status, model urządzenia i adres.
- kalendarz/UX: brakujące dane pokazują czytelne komunikaty `Brak modelu urządzenia` i `Brak adresu`, więc panel pozostaje informacyjny także przy niepełnych zleceniach.
- smoke/release: rozszerzono `test:smoke:calendar-sidebar` o kontrolę nowych danych w panelu dnia.

## 7.70
- kalendarz/nawigacja: po wejściu z panelu `Wybrany dzień` do konkretnego montażu w szczegółach pojawia się przycisk `Wróć do kalendarza`.
- kalendarz/pamięć dnia: aplikacja zapamiętuje dzień z kalendarza i po powrocie ustawia ten sam dzień oraz właściwy miesiąc w module `Kalendarz`.
- smoke/release: rozszerzono `test:smoke:calendar-sidebar` i `verify:release`, żeby pilnowały przycisku powrotu oraz przekazywania `focusedDateKey` do kalendarza.

## 7.69
- kalendarz/zlecenia: kliknięcie montażu w panelu `Wybrany dzień` przełącza teraz do modułu `Zlecenia` i otwiera konkretny wybrany montaż, zamiast kończyć na głównym ekranie listy.
- kalendarz/nawigacja: wspólna funkcja `openJobInJobsModule()` czyści filtr tekstowy, ustawia status zlecenia, zaznacza montaż i zapamiętuje jego ID do ustawienia właściwej strony paginacji.
- smoke/release: rozszerzono `test:smoke:calendar-sidebar`, żeby pilnował przejścia z kalendarza do konkretnego montażu.

## 7.68
- kalendarz/desktop: usunięto górny bar `Kalendarz montaży` wraz z opisem `Sprawdzaj montaże przypisane...`, żeby toolbar miesiąca i siatka kalendarza przesunęły się wyżej.
- kalendarz/layout: `calendarDesktopPageWide` ma teraz `padding-top:0`, a nieużywana reguła `calendarHeroCard` została usunięta z CSS.
- smoke/release: zaktualizowano `test:smoke:calendar-sidebar` i `test:smoke:calendar-width`, żeby pilnowały, że hero kalendarza nie wróci.

## 7.67
- kalendarz/desktop-width: naprawiono faktyczną przyczynę braku poszerzenia w prawo — nadrzędny grid `.twoColDesktopStatusLeft` miał późniejszą regułę `grid-template-columns:1fr 420px`, która mimo `singleModuleColumn` zostawiała pustą kolumnę 420px po prawej stronie.
- kalendarz/layout: dodano późniejszy override `.twoColDesktopStatusLeft.singleModuleColumn` z jedną pełną kolumną `minmax(0,1fr) !important` oraz rozciągnięciem pierwszego childa na `grid-column:1 / -1`.
- smoke/release: rozszerzono `test:smoke:calendar-width`, żeby wykrywał konflikt kolejności CSS i blokował powrót pustej prawej kolumny.

## 7.66
- kalendarz/desktop-width: poprawiono właściwy problem z szerokością; widok `Kalendarz` w desktopie nie używa już klasy `.page`, która ograniczała szerokość strony.
- kalendarz/layout: dodano osobny pełnoszeroki wrapper `calendarDesktopPageWide` z bezpośrednią szerokością liczoną od viewportu, sidebara i paddingów workspace, żeby cały blok kalendarza dochodził do prawej krawędzi.
- smoke/release: rozszerzono `test:smoke:calendar-width`, żeby pilnował osobnego wrappera kalendarza bez klasy `.page`.

## 7.65
- kalendarz/desktop-width: poprawiono faktyczne rozszerzenie modułu `Kalendarz` na pełną szerokość desktopowego obszaru roboczego; strona kalendarza zdejmuje limit szerokości i cały blok z panelem `Wybrany dzień` dochodzi do prawej krawędzi.
- kalendarz/layout: w `AppAuthenticatedLayout` dodano osobny tryb `calendarDesktopPageWide`, a CSS wzmacnia pełną szerokość wrappera, pojedynczej kolumny i sekcji kalendarza, żeby layout nie zatrzymywał się przedwcześnie.
- smoke/release: rozszerzono `test:smoke:calendar-width`, README i changelog o kontrolę pełnej szerokości strony kalendarza.

## 7.64
- kalendarz/desktop: moduł `Kalendarz` został poszerzony; hero, toolbar i cała sekcja siatki rozciągają się szerzej w kontenerze desktopowym, zgodnie z dodatkową przestrzenią po prawej stronie.
- kalendarz/layout: na dużych ekranach prawa kolumna szczegółów dnia jest szersza, a pola dni w siatce mają większą wysokość, żeby wygodniej mieściły dodatkowe dane.
- smoke/release: dodano `test:smoke:calendar-width` i podpięto go do desktopowego oraz pełnego release runnera, README, checklisty i `verify:release`.

## 7.63
- SMS/baza: dodano migrację `sms-module-stage-9-log-cleanup.sql` z funkcją `admin_cleanup_sms_duplicate_logs`, która usuwa historyczne duplikaty `sms_log` po urządzeniach i zostawia jeden kanoniczny log dla montażu oraz cyklu przypomnienia.
- SMS/odświeżanie: snapshot modułu SMS i edge function `generate-service-sms-queue` uruchamiają cleanup przed pobraniem/utworzeniem kolejki, dzięki czemu stare duplikaty sprzed wersji 7.62 nie wracają do wysyłki.
- smoke/release: dodano `npm run test:smoke:sms-log-cleanup` i dopięto go do `scripts/run-release.cjs`, README, checklisty oraz `verify:release`.

## 7.62
- sms/kolejka: kilka urządzeń z tego samego montażu jest teraz grupowanych w jeden wpis na liście SMS, żeby klient dostał jeden SMS zamiast osobnych wiadomości dla każdego urządzenia.
- sms/logika: `buildSmsTargets()` i `deriveSmsQueue()` rozpoznają grupę po `source_job_id`/`job_id`, obsługują stare osobne logi urządzeń jako jeden wpis i chowają duplikaty po wysłaniu jednego SMS-a.
- sms/edge: `generate-service-sms-queue` tworzy jedną pozycję kolejki dla montażu i cyklu przypomnienia, zamiast osobnej pozycji dla każdego urządzenia z tego samego zlecenia.
- smoke/release: dodano `test:smoke:sms-job-grouping` i podpięto go do pełnego oraz desktopowego release runnera.

## 7.61
- release/desktop: dodano `npm run release:desktop:dry-run`, czyli krótki alias do podejrzenia desktopowego planu release bez ręcznego wpisywania `node scripts/run-release.cjs desktop --dry-run`.
- zip/smoke: dodano `npm run test:smoke:release-zip`, który tworzy tymczasowy katalog z fałszywym `node_modules`, częściowym `dist` oraz plikami roboczymi i sprawdza, że `scripts/release-zip.cjs` nie pakuje ich do ZIP-a.
- release/verify: `npm run verify:release` blokuje częściowy katalog `dist` po nieudanym buildzie, czyli `dist` bez `index.html` albo bez plików w `dist/assets`.
- release/runner: desktopowy i pełny flow release uruchamiają teraz także `test:smoke:release-zip`, żeby bezpieczne pakowanie było sprawdzane w każdym wydaniu.

## 7.60
- release/runner-smoke: dodano `test:smoke:release-runner`, który importuje `scripts/run-release.cjs` i sprawdza plan komend `full` oraz `desktop` bez uruchamiania builda.
- release/runner: `scripts/run-release.cjs` ma teraz `getReleasePlan()` oraz tryb `--dry-run` / `--list-commands`, żeby można było podejrzeć kolejność release bez wykonywania smoke, verify, build i ZIP.
- release/desktop: `release:desktop` obejmuje teraz także `test:smoke:release-runner`, więc desktopowa checklista pilnuje samego runnera.
- zip/release: przebudowano `scripts/release-zip.cjs`, żeby zbierał jawną, posortowaną listę plików i pakował ją przez `zip -@`, zamiast używać rekurencyjnego `zip -r`; dzięki temu lokalne `node_modules`, `dist` i inne katalogi robocze są pomijane zanim ZIP zacznie pakowanie.
- dokumentacja: zaktualizowano `README.md`, `RELEASE-CHECKLIST.md`, `CHANGELOG.md`, `package.json`, `package-lock.json`, `app-version.json` i `src/version.js` do wersji `7.60`.

## 7.59
- release/runner: przeniesiono długą komendę `npm run release` z `package.json` do nowego pliku `scripts/run-release.cjs`, żeby utrzymać flow wydania w czytelnym kodzie Node.
- release/desktop: dodano `npm run release:desktop`, który uruchamia desktopową checklistę: `version:bump`, smoke x2 z `test:smoke:desktop-only`, `verify:release` x2, `build` x2, `zip:release` i `verify-release --require-zip`.
- verify/release: rozszerzono `scripts/verify-release.cjs`, żeby pilnował obecności `scripts/run-release.cjs`, krótkich skryptów `release` i `release:desktop` oraz dokumentacji nowego flow.
- dokumentacja: zaktualizowano `README.md`, `RELEASE-CHECKLIST.md`, `CHANGELOG.md`, `package.json`, `package-lock.json`, `app-version.json` i `src/version.js` do wersji `7.59`.
- build/runner: dopisano jawne zakończenie sukcesem w `prepare:deps` i `prepare:bins`, żeby release runner nie wisiał po poprawnej kontroli zależności albo chmod binarek.

## 7.58
- smoke/desktop-only: dodano `test:smoke:desktop-only`, który blokuje release desktopowy, jeżeli przypadkiem zmieni się `MobileJobsLayout.jsx` albo rozdzielenie layoutów mobile/desktop w `JobsPanel`.
- dokumentacja/release: dodano `RELEASE-CHECKLIST.md` z krótką procedurą smoke x2, verify x2, build x2, ZIP i verify ZIP.
- release: `README.md`, `CHANGELOG.md`, `package.json`, `package-lock.json`, `app-version.json` i `src/version.js` podbito do wersji `7.58`.
- smoke/runner: dopisano jawne zakończenie procesu po poprawnych smoke testach, żeby długie przebiegi release nie zostawiały wiszących procesów Node.

## 7.57
- montaże/desktop: tabela zleceń pokazuje teraz maksymalnie 10 pozycji na stronę i dostała stopkę paginacji z zakresem rekordów oraz przyciskami poprzednia/następna strona.
- montaże/mobile: lista kart zleceń korzysta z tej samej paginacji po 10 pozycji, więc długie listy nie przewijają się już jednym ciągiem.
- logika/listy: paginacja resetuje się do pierwszej strony po zmianie statusu, wyszukiwarki, sortowania albo przełączeniu widoku przypisanych zleceń.
- smoke/release: rozszerzono `test:smoke:selection`, żeby pilnował rozmiaru strony, przekazywania `pagedVisibleJobs` i wspólnego komponentu `JobsPagination`.

## 7.56
- montaże/desktop: w kolumnie `Data montażu` dodano mały znacznik `Brak daty`, gdy zlecenie nie ma ustawionego `installation_date`, żeby braki były widoczne od razu w tabeli statusów.
- wydajność/admin: moduły `SMS`, `Kontrahenci`, `Urządzenia` i `Kalendarz` zostały przeniesione na lazy loading w `src/App.jsx`, dzięki czemu nie wchodzą już do głównego chunka startowego.
- layout/admin: widok `Kalendarz` jest traktowany jak pojedynczy moduł administratora w desktopowym układzie, tak samo jak `SMS`, `Kontrahenci` i `Urządzenia`.
- smoke/release: uszczelniono `test:smoke:lazy`, `test:smoke:suspense` i `test:smoke:selection`, żeby pilnowały lazy importów modułów administratora oraz znacznika braku daty montażu.

## 7.55
- montaże/desktop: kolumna `Data montażu` w tabeli zleceń pokazuje teraz `installation_date`, a nie `created_at`, dzięki czemu lista statusów pokazuje termin montażu zamiast daty dodania zlecenia.
- montaże/mobile: karta zlecenia pokazuje tę samą datę montażu co desktop, zgodnie z wyjątkową zmianą dopuszczoną dla wersji mobilnej.
- sortowanie: sortowanie po kolumnie daty w module `Montaże` działa teraz według daty montażu.
- smoke/release: rozszerzono `test:smoke:selection`, żeby pilnował użycia `installation_date` w widoku desktopowym, mobilnym oraz sortowaniu.

## 7.54
- sidebar/logo: naprawiono faktyczną przyczynę zbyt małego logo WAWIS — globalna reguła `img { width:40% !important; max-width:40% !important; }` nadpisywała logo w sidebarze.
- CSS/admin: dodano dla `adminDesktopBrandLogo` reguły `width:100% !important`, `max-width:none !important` i `height:auto !important`, żeby baner realnie wypełniał szerokość lewego menu.
- smoke/release: rozszerzono `test:smoke:desktop-refresh`, żeby pilnował również nadpisania globalnej reguły `img` dla logo WAWIS.

## 7.53
- sidebar/logo: usunięto ograniczenie `max-width` z logo WAWIS i rozciągnięto kontener brandu poza wewnętrzny padding sidebara, żeby baner zajmował faktycznie całą szerokość lewego menu.
- smoke/release: rozszerzono `test:smoke:desktop-refresh`, żeby pilnował braku `max-width` oraz reguły pełnej szerokości brandu.

## 7.52
- sidebar/logo: baner `WAWIS` w lewym menu został poszerzony na pełną dostępną szerokość sidebaru, zamiast wyświetlać się jako zbyt wąski znak.
- smoke/release: rozszerzono `test:smoke:desktop-refresh`, żeby pilnował obecności logo WAWIS i reguły szerokości `adminDesktopBrandLogo`.

## 7.51
- calendar/admin: dodano desktopowy moduł `Kalendarz`, otwierany z lewego menu, z miesięczną siatką dni i listą montaży przypisanych do konkretnych dat.
- calendar/ux: kliknięcie dnia pokazuje zlecenia z wybranego dnia, a kliknięcie wpisu montażu przechodzi do modułu `Montaże` i otwiera wybrane zlecenie.
- sidebar/branding: podmieniono dotychczasowe logo `CoolSystem` na baner `WAWIS Chłodnictwo i Klimatyzacja` w lewym panelu administratora.
- smoke/release: dodano `npm run test:smoke:calendar-sidebar`, który pilnuje wejścia `Kalendarz`, renderowania modułu kalendarza oraz obecności logo WAWIS.

## 7.50
- SMS/ustawienia: po kliknięciu `Szablony SMS` albo `Ustawienia` w lewym menu administratora wyświetla się teraz wyłącznie widok ustawień modułu SMS, bez górnych kafelków, filtrów, kolejki, historii wysyłek i tabel.
- SMS/UX: `Szablony SMS` mają własny tytuł i opis nastawiony na edycję treści wiadomości, a `Ustawienia` mają własny opis konfiguracji modułu.
- smoke/release: rozszerzono `test:smoke:sidebar-settings`, żeby pilnował osobnego trybu `smsSettingsOnlyPage` i nie dopuścił do powrotu pełnego modułu SMS pod wejściami ustawień.

## 7.49
- SMS/desktop: uproszczono górne kafelki `Klienci na liście` i `Wysłane w tym miesiącu` — usunięto duże ikony, dodatkowe etykiety liczników oraz znaczek `aktywny kafelek`, żeby moduł wyglądał spokojniej i spójniej.
- SMS/filtry: usunięto dekoracyjną etykietę `większe filtry`; pasek filtrów został bardziej rzeczowy i mniej zaśmiecony.
- SMS/tabele: poszerzono układ tabel oraz usunięto kolumnę `Akcje`; klient jest klikalny bezpośrednio w kolumnie `Klient`, a numer seryjny jest klikalny w kolumnie `Numer seryjny`, dzięki czemu nie trzeba otwierać menu `...`.
- SMS/dane: dodano kartę `Dane urządzenia` po kliknięciu numeru seryjnego, a kliknięcie klienta otwiera kartę `Dane klienta`.
- smoke/release: zaktualizowano smoke testy desktopowego odświeżenia i podglądu klienta/urządzenia, żeby pilnowały nowego układu bez dropdownu akcji.

## 7.48
- montaże/desktop: kolumna `Monter` została poszerzona do `132px`, a rząd okrągłych badge’y monterów ma teraz `100px` i `nowrap`, dzięki czemu minimum trzy badge’e mieszczą się w jednej linii, a nagłówek `Monter` nie jest ucinany.
- urządzenia/desktop: nazwa klienta w tabeli urządzeń jest teraz klikalna i otwiera modal `Dane klienta` z adresem/miastem, telefonem, e-mailem, urządzeniem, numerem seryjnym, datą montażu i źródłem danych.
- smoke/release: rozszerzono `test:smoke:desktop-refresh`, żeby pilnował szerokości `Monter`, układu badge’y oraz klikalnego klienta w module `Urządzenia`.

## 7.47
- montaże/desktop: zaakceptowany układ kolumn został utrwalony w kodzie — kolumna `Status` pracuje na szerokości treści (`1%` + `fit-content` badge), więc `Nowe` jest wąskie, a `W realizacji` rozszerza się w jednym rzędzie bez łamania.
- montaże/desktop: kolumna `Klient` została ustawiona na `480px`, żeby przejąć wolną przestrzeń po zwężeniu statusu i lepiej mieścić dłuższe nazwy klientów.
- SMS/desktop: utrzymano tabelę bez kolumny `Termin serwisu`; `Numer seryjny` ma szerszą kolumnę i łamanie długich ciągów, żeby nie nachodził na inne dane.
- smoke/release: `test:smoke:desktop-refresh` pilnuje teraz układu `table-layout: auto`, `fit-content` badge’a statusu, klienta `480px` oraz braku `Terminu serwisu` w tabeli kolejki SMS.

## 7.46
- montaże/desktop: tabela zleceń przeszła na układ `table-layout: auto`, dzięki czemu kolumna `Status` zwęża się do realnej szerokości badge'a zamiast zajmować szeroki blok; jednocześnie kolumna `Klient` została poszerzona do `420px`, żeby oddać więcej miejsca nazwie klienta.
- SMS/desktop: utrzymano uproszczoną tabelę bez `Terminu serwisu`, a szerokość i łamanie `Numeru seryjnego` nadal pilnują, żeby numer był czytelny i nie nachodził już na sąsiednie kolumny.
- smoke/release: rozszerzono `test:smoke:desktop-refresh`, żeby pilnował nowej szerokości klienta (`420px`) i automatycznego układu tabeli `Montaże`, który zwęża kolumnę `Status` do rozmiaru badge'a.

## 7.45
- montaże/desktop: badge w kolumnie `Status` nie rozciąga się już na całą szerokość komórki, tylko dopasowuje się do długości tekstu (`Nowe`, `W realizacji` itd.), a kolumna `Klient` została dodatkowo poszerzona do `360px`, żeby zostawić więcej miejsca na nazwę klienta.
- SMS/desktop: z tabeli kolejki usunięto kolumnę `Termin serwisu`, dzięki czemu `Numer seryjny` dostał więcej szerokości i nie nakłada się już na sąsiednią kolumnę; wprowadzono też łamanie długich numerów seryjnych dla lepszej czytelności.
- desktop/spójność: nagłówki tabel `Montaże`, `SMS`, `Urządzenia` i `Kontrahenci` korzystają teraz z tej samej kapitalizacji i wagi, żeby całość wyglądała bardziej jak jeden, spójny komplet.
- smoke/release: rozszerzono `test:smoke:desktop-refresh`, żeby pilnował nowej szerokości klienta, zwężonego badge'u statusu w `Montażach` oraz braku `Terminu serwisu` i poszerzonego `Numeru seryjnego` w tabeli kolejki `SMS`.

## 7.44
- montaże/desktop: kolumna `Status` w tabeli zleceń została ustawiona na szerokość `auto`, a kolumna `Klient` została poszerzona do `320px`, żeby dłuższe nazwy klientów były czytelniejsze bez zabierania miejsca adresowi.
- SMS/desktop: z obu tabel modułu `SMS` usunięto kolumny `Miasto` i `Kontakt`, a szerokość klienta została zwiększona przez nowy układ kolumn, dzięki czemu nazwa klienta i adres są lepiej widoczne.
- smoke/release: rozszerzono `test:smoke:desktop-refresh`, żeby pilnował nowej szerokości kolumn w `Montażach` oraz braku kolumn `Miasto` i `Kontakt` w widokach tabel `SMS`.

## 7.43
- montaże/desktop: zwężono kolumnę `Status` w tabeli zleceń i poszerzono kolumnę `Klient`, żeby dłuższe nazwy klientów miały więcej miejsca, a status zajmował wyraźnie mniej szerokości.
- SMS/nawigacja: pozycje `Szablony SMS` i `Ustawienia` w lewym menu administratora otwierają teraz kartę ustawień SMS z treścią szablonu, więc da się już wejść z sidebara prosto do edycji szablonu i ustawień modułu.
- desktop/typografia: ujednolicono nagłówki drugiego poziomu (`Lista urządzeń`, `Przegląd urządzeń na desktopie`, `Wszyscy kontrahenci`, tytuł sekcji w `Montażach` i powiązane nagłówki kart), żeby cały desktop był spójny nie tylko w głównych tytułach modułów.
- smoke/release: dodano `npm run test:smoke:sidebar-settings` i dopięto go do release x2 oraz dokumentacji, żeby boczne wejścia `Szablony SMS` i `Ustawienia` nie wróciły już do pustego widoku.

## 7.42
- desktop/ui: ujednolicono styl nagłówków modułów `Montaże`, `Urządzenia`, `Kontrahenci` i `SMS`, tak aby korzystały z tej samej wielkości, wagi i koloru tytułu oraz tego samego kroju pisma.
- desktop/layout: nagłówki zostały przesunięte wyżej przez zmniejszenie górnych odstępów w topbarze i kartach nagłówkowych, dzięki czemu każdy moduł zaczyna się bliżej górnej krawędzi roboczej.
- smoke/release: rozszerzono `test:smoke:desktop-refresh`, żeby pilnował wspólnych reguł dla nagłówków desktopowych i nowych, mniejszych odstępów w shellu administratora.

## 7.41
- desktop/ui: ujednolicono szerokości i pionowe wyrównanie przycisków akcji w toolbarach modułów `SMS`, `Urządzenia`, `Kontrahenci` i `Montaże`, żeby cały desktop administratora miał jeden wspólny układ akcji.
- CSS/admin: dodano wspólne reguły `desktopToolbarActionBtn` oraz zmienne `--desktopModuleActionControlHeight`, `--desktopModuleActionTextButtonMinWidth` i `--desktopModuleActionGap`, które spinają wysokość, szerokość i odstępy przycisków tekstowych między modułami.
- smoke/release: rozszerzono `test:smoke:desktop-refresh`, żeby pilnował użycia wspólnych klas toolbarów i nowych zmiennych odpowiedzialnych za spójność przycisków akcji.

## 7.40
- desktop/ui: ujednolicono wysokość głównych nagłówków i toolbarów w modułach `SMS`, `Urządzenia`, `Kontrahenci` i `Montaże`, tak aby cały desktop administratora wyglądał jak jeden spójny system.
- CSS/admin: dodano wspólne zmienne `--desktopModuleHeaderMinHeight` i `--desktopModuleToolbarMinHeight`, a `smsDesktopHeaderCard`, `devicesHero`, `contractorsHero`, `smsDesktopFiltersCard`, `devicesToolbar`, `contractorsToolbar` oraz `desktopHeaderV2` korzystają teraz z jednego rytmu wysokości.
- smoke/release: rozszerzono `test:smoke:desktop-refresh`, żeby pilnował także nowych reguł spójności wysokości dla nagłówków i toolbarów desktopowych.

## 7.39
- urządzenia/desktop: z nagłówka modułu `Urządzenia` usunięto dodatkowe statystyki `Aktywne`, `Wymagają serwisu` i `Zdemontowane`; zostawiono tylko kartę `Wszystkie urządzenia`, zgodnie z uproszczonym widokiem administratora.
- SMS/desktop: z paska filtrów usunięto zakres dat oraz filtr `Wszystkie statusy`, zostawiając tylko wyszukiwarkę i `Wszystkie miasta`, a górne kafelki `Klienci na liście` i `Wysłane w tym miesiącu` zostały wyraźnie zmniejszone i zagęszczone.
- UI/typografia: odświeżono krój i wagę tekstu w desktopowych modułach administratora (`SMS`, `Urządzenia`, `Kontrahenci`, `Montaże`) na nowy, czytelniejszy systemowy stack `Inter / Segoe UI / Roboto / Arial`, żeby całość wyglądała lżej i nowocześniej.

## 7.38
- desktop/shell: usunięto lazy-loading modułów administratora `SMS`, `Kontrahenci` i `Urządzenia`, żeby po wejściu do `Urządzeń` nie dochodziło już do drugiego etapu dorysowywania widoku, który potrafił wyczyścić boczne menu i górny pasek po chwili od otwarcia modułu.
- desktop/css: sidebar i topbar administratora zostały dodatkowo usztywnione jako sticky/persistent, żeby lewy panel z menu i prawy górny panel użytkownika nie znikały podczas przejścia między modułami desktopowymi.
- smoke/release: rozszerzono `test:smoke:desktop-refresh`, żeby pilnował teraz także trwałości shella desktopowego (`adminDesktopSidebar` i `adminDesktopTopbar` w trybie sticky).

## 7.37
- desktop/ui: moduły `Montaże`, `Kontrahenci` i `Urządzenia` dostały kolejny etap ujednolicenia pod desktopowy shell administratora, żeby cała aplikacja była wizualnie spójniejsza z zaakceptowanym widokiem `SMS`.
- sidebar/admin: z lewego menu usunięto pozycje `Pulpit`, `Klienci` i `Przeglądy`, zostawiając tylko faktycznie używane sekcje robocze.
- SMS/desktop: zmniejszono oba górne kafelki (`Klienci na liście`, `Wysłane w tym miesiącu`) oraz usunięto desktopowy filtr `Wszystkie statusy` obok wyszukiwarki, żeby pasek filtrów był bardziej kompaktowy.

## 7.36
- SMS/desktop-admin: wdrożono wierny layout 1:1 względem zaakceptowanego mockupu dla modułu `SMS` — stały lewy sidebar z ikonami, górny pasek użytkownika, duży nagłówek, dwa duże kafelki podsumowania, szeroki desktopowy pasek filtrów i nowa tabela z akcjami w stylu z wizualizacji.
- SMS/UX: widok `Klienci na liście` i `Wysłane w tym miesiącu` korzysta teraz z tej samej, bogatszej tabeli z kolumnami klient/model/numer seryjny/miasto/kontakt/data/status/akcje, eksportem danych oraz dolnym paskiem informacyjnym i szybkim dostępem do ustawień szablonów SMS.
- app-shell/admin: dodano komponent `AdminDesktopShell`, który daje desktopowemu kontu administratora lewy sidebar, topbar użytkownika i spójny layout roboczy bez ruszania mobilki ani konta pracownika; smoke `test:smoke:desktop-refresh` został zaktualizowany pod nowy shell i nowy layout `SMS`.

## 7.35
- desktop/ui: rozpoczęto spójne odświeżenie desktopowego wyglądu aplikacji; moduły `SMS` i `Urządzenia` dostały wspólny shell wizualny z mocniejszym nagłówkiem, kartami hero, czytelniejszymi sekcjami danych oraz spokojniejszym układem kart, filtrów i tabel.
- SMS/admin: kafelki `Klienci na liście` i `Wysłane w tym miesiącu` mają teraz pełniejsze karty na desktopie, panel pokazuje aktywny widok już w nagłówku, a po ręcznej wysyłce automatycznie przełącza się na historię `Wysłane w tym miesiącu` zamiast zostawiać administratora na starej kolejce.
- urządzenia/admin: moduł `Urządzenia` pokazuje teraz rozszerzone statystyki (`Wymagają serwisu`, `Zdemontowane`), uporządkowaną sekcję filtrów z liczbą wyników i szybkim czyszczeniem oraz badge źródła danych przy każdym urządzeniu, żeby desktopowy widok był czytelniejszy bez ruszania mobilki.
- smoke/release: dodano `npm run test:smoke:desktop-refresh`, dopięto go do release x2, README i weryfikacji dokumentacji, żeby kolejne poprawki nie rozjechały nowego desktopowego stylu `SMS` i `Urządzenia`.

## 7.34
- SMS/admin: oba kafelki podsumowania w module SMS działają teraz jak przełącznik widoku; kliknięcie `Klienci na liście` pokazuje tabelę kolejki do obsługi, a kliknięcie `Wysłane w tym miesiącu` przełącza panel na listę bieżących wysyłek z danego miesiąca.
- SMS/ui: uproszczono logikę nagłówka modułu, zastępując poprzedni jednorazowy toggle `Wysłane w tym miesiącu` wspólnym stanem `activeSummaryView`, dzięki czemu aktywny kafelek jest zawsze jednoznaczny.
- smoke/release: rozszerzono `npm run test:smoke:sms-summary`, żeby oprócz logiki liczb pilnował też przełączania między widokiem kolejki i widokiem wysłanych SMS-ów po kliknięciu kafelków.

## 7.33
- SMS/admin: z górnego podsumowania modułu SMS usunięto kafelek `Do przypomnienia dziś`, bo w bieżącej pracy na liście przypomnień administrator potrzebuje tylko skrótów `Klienci na liście` i `Wysłane w tym miesiącu`.
- SMS/ui: siatka podsumowania została zwężona do dwóch kart, dzięki czemu nagłówek modułu SMS jest prostszy i nie pokazuje już zbędnej statystyki.
- smoke/release: zaktualizowano `npm run test:smoke:sms-summary`, żeby nadal sprawdzał logikę `getSmsSummary()`, ale w UI wymagał już tylko dwóch kart i pilnował braku tekstu `Do przypomnienia dziś`.

## 7.32
- smoke/release: dodano `npm run test:smoke:regex-compat`, który pilnuje, żeby krytyczne regexy smoke pozostały odporne na pojedyncze i podwójne cudzysłowy w kodzie źródłowym
- smoke/auth-refresh: uodporniono główny smoke na oba style cudzysłowów przy `document.addEventListener("visibilitychange")` i `searchParams.get("jobId")`, żeby release nie zatrzymywał się już na samym formacie stringów
- release/dokumentacja: zaktualizowano `README.md`, checklistę release i skrypt `npm run release`, tak aby nowy smoke był uruchamiany dwa razy razem z pozostałą walidacją

## 7.31
- montaże/kontrahenci: zapis montażu w koncie administratora próbuje teraz automatycznie podpiąć `contractor_id` do istniejącego kontrahenta, jeśli znajdzie bezpieczne dopasowanie po nazwie klienta oraz danych kontaktowo-adresowych; dzięki temu synchronizacja do `Urządzeń` dostaje poprawne powiązanie już przy zapisie montażu.
- formularz montażu: przy wysyłce formularza administratora system korzysta z tego samego auto-linkowania, więc nie blokuje zapisu tam, gdzie istnieje jednoznaczny kontrahent do podpięcia; dane kontaktowe i adresowe są uzupełniane z kontrahenta tylko wtedy, gdy pola w montażu są puste.
- smoke/release: dodano test `npm run test:smoke:job-contractor-link`, dopięto go do checklisty release x2 oraz do weryfikacji README, żeby automatyczne wiązanie montażu z `Kontrahenci` nie rozjechało się w kolejnych wersjach.

## 7.30
- urządzenia/admin: lista z `tabeli devices` uzupełnia teraz brakującą nazwę klienta, miasto, ulicę, telefon i e-mail fallbackiem z powiązanego rekordu `Montaże` po `source_job_id`, więc zsynchronizowane urządzenie bez przypiętego kontrahenta nie wpada już na widok `Bez klienta / Brak miasta / Brak kontaktu`
- smoke/release: dodano test `npm run test:smoke:device-client-fallback`, który pilnuje fallbacku danych klienta w module `Urządzenia` dla konta administratora i został dopięty do checklisty release x2

## 7.29
- smoke/release: dodano prawdziwy test `npm run test:smoke:sms-summary`, który sprawdza logikę `getSmsSummary()` oraz trzy karty podsumowania modułu SMS dostępne tylko w panelu administratora: `Klienci na liście`, `Do przypomnienia dziś`, `Wysłane w tym miesiącu`.
- build/release: dodano skrypt `npm run prepare:deps`, a `dev`, `build` i `preview` uruchamiają teraz przed Vite kontrolę czystej instalacji `npm ci --include=optional`, żeby release nie polegał na przypadkowo dołączonym `node_modules` i domykał brakujące natywne paczki Rollupa i esbuild z `package-lock.json`.
- wersjonowanie/release: `version:bump` i `verify:release` pilnują już także zgodności wersji w `package-lock.json`, a `README.md` oraz checklista release zostały rozszerzone o nowy smoke i stabilną instalację zależności.

## 7.28
- SMS/backend: funkcje SQL/RPC urządzeń (`admin_list_devices_with_contractor`) zwracają teraz `contractor_street`, więc podgląd klienta w module SMS pokazuje ulicę kontrahenta także dla źródła `Urządzenie`.
- urządzenia/SQL: ujednolicono etapy modułu urządzeń (`devices-module-stage-1..4`), żeby mapowały `coalesce(c.street, '') as contractor_street` razem z pozostałymi danymi kontrahenta.
- smoke/release: dodano test `npm run test:smoke:sms-street-sql`, który pilnuje obecności `contractor_street` w SQL/RPC urządzeń, a `npm run release` wykonuje go podwójnie.

## 7.27
- SMS/admin: poprawiono ulicę w podglądzie klienta dla źródła `Urządzenie`; moduł bierze ją teraz najpierw z `device.contractor_street`, a dopiero awaryjnie z `linkedJob.street`.
- urządzenia/fetch: do normalizacji i fallbacków dodano pole `contractor_street`, żeby dane kontrahenta mogły przejść do modułu SMS i innych widoków bez gubienia ulicy.
- smoke/release: dodano test `npm run test:smoke:sms-street`, który pilnuje priorytetu ulicy `contractor_street -> linkedJob.street` w danych modułu SMS.

## 7.26
- SMS/admin: w podglądzie klienta dodano przyciski `Przejdź do montażu` i `Przejdź do kontrahenta`, więc z kolejki SMS można od razu wejść w pełne dane powiązanego montażu albo kontrahenta.
- kontrahenci/nawigacja: moduł `Kontrahenci` potrafi otworzyć wskazanego kontrahenta po wejściu z modułu SMS, razem z otwarciem szczegółów.
- smoke/release: dodano test `npm run test:smoke:sms-navigation`, który pilnuje przejść z podglądu klienta SMS do modułów `Montaże` i `Kontrahenci`.

## 7.25
- SMS/admin: usunięto kolumnę `Status` z listy klientów do wysyłki, żeby kolejka była prostsza i bardziej robocza.
- SMS/admin: klient na liście jest teraz klikalny; po kliknięciu otwiera się osobna tabela `Dane klienta` z telefonem, e-mailem, adresem, modelem urządzenia, numerem seryjnym i terminem przeglądu.
- smoke/release: dodano test `npm run test:smoke:sms-client-details`, który pilnuje braku kolumny statusu oraz obecności klikalnego podglądu klienta w module SMS.

## 7.24
- usunięto pusty plik `npx` z projektu, żeby nie wpadał już przypadkowo do paczki release
- `scripts/release-zip.cjs` wyklucza teraz dodatkowo plik `npx`, więc nawet przy jego przypadkowym odtworzeniu nie trafi do ZIP-a
- `scripts/verify-release.cjs` sprawdza teraz również, że release ZIP nie zawiera pustego pliku `npx`
- `README.md` i checklist release zostały uzupełnione o kontrolę, że paczka nie zawiera `npx`

## 7.23
- smoke/release: dodano twardszą kontrolę jakości release przez osobne testy `npm run test:smoke:version`, `npm run test:smoke:delete` i `npm run test:smoke:device-save`, a także czytelny alias `npm run test:smoke:admin-worker` dla ścieżki ról administrator kontra pracownik
- smoke/version: nowy test pilnuje zgodności wersji między `app-version.json`, `package.json`, `src/version.js` oraz widocznej wersji na ekranie logowania i w widokach `MobileJobsLayout` / `DesktopJobsLayout`
- smoke/jobs: nowy test usuwania montażu sprawdza potwierdzenie `Usuń na stałe`, wywołanie `confirmDeleteJobRecord` i samo kasowanie rekordu `jobs` razem z usuwaniem ścieżek zdjęć
- smoke/device-save: nowy test zapisu edycji montażu pilnuje pól `device_model` i `device_serial_number` w formularzu oraz payloadu aktualizacji `jobs`
- dokumentacja/release: zaktualizowano `README.md` i skrypt `npm run release`, żeby nowa checklista jakości była obowiązkową częścią każdej wersji

## 7.22
- baza/diagnostyka: dodano plik `db-health-check-details.sql`, który obok statusów `OK/CHECK` pokazuje też gotowe komendy naprawcze (`suggested_fix`) dla kontroli `devices.source_job_id`, `devices.contractor_id` i `photo_audit_log.job_id`
- verify/readme: rozszerzono `README.md` o opis szczegółowej diagnostyki oraz `verify:release`, żeby pilnował obecności pliku `db-health-check-details.sql` i tej sekcji dokumentacji

## 7.21
- baza/diagnostyka: dodano plik `db-health-check.sql`, który wykonuje wyłącznie odczytowe kontrole stanu produkcyjnej bazy po migracjach dla `devices.source_job_id`, `devices.contractor_id` i `photo_audit_log.job_id`
- verify/readme: rozszerzono `README.md` o sekcję diagnostyki bez zmian oraz `verify:release`, żeby pilnował obecności pliku `db-health-check.sql` i tej sekcji dokumentacji

## 7.20
- baza/naprawa: dodano zbiorczy plik `db-repair-production-post-migrations.sql`, który naprawia produkcyjne niespójności dla `devices.source_job_id`, `devices.contractor_id` i `photo_audit_log.job_id`
- dokumentacja/readme: dodano sekcję `Naprawa produkcyjnej bazy po migracjach` z krótką instrukcją kiedy uruchamiać pakiet naprawczy i co dokładnie koryguje

## 7.19
- smoke/selection: dodano test `npm run test:smoke:selection`, który pilnuje ścieżki wyboru montażu w widokach mobile i desktop oraz renderowania `JobDetailsPanel` po ustawieniu `selectedJob`
- wydajność/job-form: `JobFormModal` jest teraz ładowany lazy dopiero przy dodawaniu lub edycji montażu, więc cięższy formularz nie siedzi już w kodzie startowym aplikacji
- suspense/form: dodano fallback `Trwa ładowanie formularza montażu...` i rozszerzono smoke fallbacków `Suspense` o formularz montażu
- release/zip: paczka `klima-app-v7.19.zip` wyklucza teraz także `README-START.txt`, a `verify:release --require-zip` sprawdza, że ten plik nie wraca do release ZIP

## 7.18
- smoke/suspense: dodano test `npm run test:smoke:suspense`, który pilnuje fallbacków `Suspense` dla modułów administratora, widoków `Montaże` i lazy loadingu `JobDetailsPanel`
- wydajność/job-details: `JobDetailsPanel` jest teraz ładowany lazy dopiero po wybraniu montażu, zamiast dokładać panel szczegółów do początkowego chunku aplikacji
- wydajność/export: eksporty modułu `Montaże` rozbito na osobne pliki dynamiczne dla Excel i PDF (`jobs-export-excel.js`, `jobs-export-pdf.js`), a wspólne helpery przeniesiono do `jobs-export-shared.js`
- release/zip: paczka `klima-app-v7.18.zip` wyklucza teraz także robocze pliki `README-SMS-STAGE-*`, a `verify:release --require-zip` sprawdza, że nie wracają do release ZIP

## 7.17
- smoke/lazy: dodano test `npm run test:smoke:lazy`, który pilnuje lazy loadingu modułów administratora, widoków `JobsPanel`, przełączania modułów i dynamicznego ładowania importu/eksportu XLSX
- release/zip: paczka `klima-app-v7.17.zip` wyklucza teraz katalog roboczy `supabase/.temp`, a `verify:release --require-zip` dodatkowo sprawdza, że ten katalog nie wraca do ZIP
- wydajność/jobs: `JobsPanel` ładuje teraz lazy widoki `MobileJobsLayout` i `DesktopJobsLayout`, więc start aplikacji nie pobiera od razu obu layoutów montaży
- wydajność/xlsx: moduły `Kontrahenci` i `Urządzenia` dociągają parsery/importery XLSX dopiero przy akcji użytkownika, zamiast dokładać je do początkowego chunku panelu

## 7.16
- dokumentacja/release: uporządkowano `README.md`, zostawiając jedną spójną instrukcję projektu, wersjonowania i checklisty wydania
- wydajność/app-shell: moduły administratora `SMS`, `Kontrahenci` i `Urządzenia` są ładowane lazy loadingiem, więc nie obciążają głównego bundla startowego przy wejściu do `Montaże`
- smoke/role: dodano osobny test `npm run test:smoke:roles`, który pilnuje guardów `pracownik/admin`, widoczności modułów i blokad RPC dla paneli administratora
- release: skrypt `npm run release` wykonuje teraz także smoke test ról dwa razy, razem z dotychczasowym smoke, verify, build i paczką ZIP

## 7.15
- SMS/widok: usunięto z górnej części modułu `SMS` blok `Podgląd wiadomości`, żeby ekran był prostszy i bardziej roboczy
- SMS/widok: pod tytułem `Lista klientów do wysyłki SMS` usunięto zbędny opis, zostawiając sam nagłówek listy

## 7.14
- urządzenia/widok: usunięto z górnego podsumowania modułu `Urządzenia` liczniki `Do serwisu` i `Zdemontowane`, żeby na górze nie wyświetlały się już te badge'e
- urządzenia/widok: w sekcji podsumowania zostawiono tylko `Wszystkie urządzenia` i `Aktywne`; nie zmieniano logiki statusów ani filtrowania tabeli

## 7.13
- SMS/kolejka: po skutecznej wysyłce klient znika od razu z listy `Klienci do wysyłki SMS`, a pozycje ze statusem `wysłano`, `doręczono`, `usunięto` i `niewysłano` nie są już renderowane w kolejce roboczej
- SMS/backend: ręczna wysyłka aktualizuje istniejący wpis `pending_approval` dla tego samego cyklu zamiast zostawiać stary log na liście, więc bieżący cykl trafia wyłącznie do historii

## 7.11
- urządzenia/tabela: usunięto techniczne dopiski typu `Urządzenie ręczne` i podobne etykiety spod modelu w kolumnie `Urządzenie`
- urządzenia/tabela: pod nazwą urządzenia pokazujemy już tylko sensowną notatkę urządzenia; jeśli to tylko techniczny znacznik źródła, nie pokazujemy go wcale

## 7.10
- baza/urządzenia: dodano zbiorczy plik `db-repair-devices.sql`, który w jednym kroku usuwa konfliktujące przeciążenia `admin_upsert_device`, odbudowuje funkcje synchronizacji urządzeń z modułem `Montaże` i odtwarza trigger `jobs_sync_device_after_change`
- baza/urządzenia: plik wykrywa rzeczywisty typ `public.devices.source_job_id` (`uuid` albo `text`) i buduje właściwe funkcje bez psucia działającego klucza obcego do `jobs.id`

## 7.09 - 2026-04-17

- hotfix SQL dla `admin_upsert_device`: ujednolicenie `public.devices.source_job_id` do typu `text`
- usunięcie starych przeciążeń `admin_upsert_device`, które powodowały konflikt i błędy zapisu numeru seryjnego
- odtworzenie funkcji synchronizacji urządzeń z montaży w wariancie zgodnym z `source_job_id` jako `text`
- poprawka dla błędu `column "source_job_id" is of type uuid but expression is of type text`

## 7.08
- baza/hotfix: dodano plik `devices-module-stage-4-admin-upsert-hotfix.sql`, który usuwa stare przeciążenia `admin_upsert_device` i tworzy jedną poprawną funkcję zgodną z realnym typem `public.devices.source_job_id`
- urządzenia/edycja: naprawiono zapis zmian urządzenia po błędach `Could not choose the best candidate function` oraz `column "source_job_id" is of type uuid but expression is of type text`

## 7.07
- SMS: po ręcznym wysłaniu klient znika z listy bieżącego cyklu, bo zapisujemy poprawny `reminder_cycle` i `reminder_due_date`.
- SMS: licznik `Klienci na liście` jest klikalny i przewija do tabeli kolejki.

## 7.06
- spójność/moduły: zapis urządzenia powiązanego z montażem aktualizuje teraz w `jobs` nie tylko model, numer seryjny i datę montażu, ale też przypisanego kontrahenta oraz jego dane kontaktowe, więc `Montaże`, `Kontrahenci` i `Urządzenia` pokazują te same podstawowe dane klienta
- SMS/backend: akcja `Usuń` w kolejce SMS zapisuje już spójny status `deleted` także w powiązanym rekordzie `jobs`, więc historia i ostatni status SMS nie rozjeżdżają się między modułami
- SMS/backend: ręczna wysyłka SMS z poziomu urządzenia aktualizuje teraz również pola `last_sms_*` w powiązanym montażu, więc moduł `SMS` i dane źródłowe klienta pozostają zsynchronizowane
- SMS/queue: generator kolejki bierze pod uwagę ustawienia z powiązanego montażu (`sms_consent`, `sms_reminder_enabled`, `service_reminder_years`, numer telefonu), dzięki czemu przypomnienia z urządzeń respektują te same zasady co moduł `Montaże`

## 7.05
- urządzenia/edycja: zapis zmian dla urządzeń zsynchronizowanych z modułu `Montaże` aktualizuje teraz także rekord źródłowy w tabeli `jobs`, więc zmiana numeru seryjnego, modelu albo daty montażu od razu wraca na listę urządzeń
- urządzenia/sync: poprawiono zapis urządzeń typu `job`, żeby późniejsza synchronizacja z montaży nie nadpisywała ręcznie zapisanej edycji starymi danymi

## 7.04
- urządzenia/klient: w kolumnie `Klient` usunięto duplikat miasta przed adresem i końcową nazwę klienta w nawiasie, więc pokazujemy tylko potrzebny adres albo samo miasto
- urządzenia/klient: jeśli notatka wygląda jak adres, czyścimy ją z nadmiarowego prefiksu miasta i zbędnego dopisku w nawiasie

## 7.03
- urządzenia/tabela: jeśli notatka urządzenia wygląda jak adres klienta, pokazujemy ją pod kolumną `Klient` razem z miastem, zamiast pod kolumną `Urządzenie`
- urządzenia/tabela: pod kolumną `Urządzenie` zostaje teraz tylko opis samego sprzętu albo identyfikator montażu, więc układ listy jest czytelniejszy

## 7.02
- przywrócono działające usuwanie `Usuń` i `Usuń zaznaczone` w module SMS na bazie stabilnej logiki z `6.97`
- cofnięto regresję backendu `send-service-sms`, dzięki czemu usunięte pozycje naprawdę znikają z kolejki i zapisują się w historii
- uspokojono odświeżanie listy SMS: cichy reload po akcjach i ograniczenie odświeżania po focusie/zmianie karty

## 7.01
- SMS/admin: przywrócono na liście klientów do wysyłki przycisk `Usuń` w każdym wierszu oraz akcję `Usuń zaznaczone` nad tabelą.
- SMS/admin: usunięto zbędny przycisk `Podgląd` z kolejki, żeby w kolumnie `Akcja` zostały tylko potrzebne operacje `Usuń` i `Wyślij`.
- SMS/backend: funkcja `send-service-sms` ponownie obsługuje tryb `delete`, więc usunięcie z kolejki zapisuje status `deleted` w `sms_log` i od razu znika z listy.

## 7.00
- w module `Urządzenia` zmniejszono przyciski `Edytuj` i `Historia SMS`, ustawiono je jeden pod drugim oraz usunięto desktopowy select statusu z kolumny `Akcje`, żeby całość mieściła się po szerokości.

- urządzenia/tabela: skrócono nagłówek kolumny z `Status urządzenia` do `Status`, żeby odzyskać miejsce w wierszu tabeli
- urządzenia/akcje: przyciski `Edytuj` i `Historia SMS` ustawiono jeden pod drugim i zmniejszono ich rozmiar, dzięki czemu cała kolumna `Akcje` mieści się w widoku
- urządzenia/układ: zwężono kolumny `Klient`, `Urządzenie`, `Data montażu` i `Status`, żeby tabela lepiej mieściła się po szerokości na desktopie

## 6.91
- SMS/admin: kolejka przypomnień przestała opierać się wyłącznie na tabeli `jobs` i analizuje teraz także urządzenia z katalogu `devices`, więc zaimportowane klimatyzatory wracają na listę klientów do obsługi SMS
- urządzenia/admin: w module `Urządzenia` dodano podgląd historii SMS dla każdego urządzenia, z terminem cyklu, statusem i datą zapisanej akcji
- backend/Supabase: dodano plik `sms-module-stage-7-device-history.sql`, który rozszerza `sms_log` o `device_id`, `reminder_cycle` i `reminder_due_date` oraz aktualizuje snapshot modułu SMS dla nowej historii urządzeń
- edge functions: `generate-service-sms-queue` i `send-service-sms` obsługują teraz urządzenia z katalogu `devices`, więc administrator może wygenerować i wysłać SMS także dla sprzętu zaimportowanego spoza modułu montaży

## 6.90
- urządzenia/import XLSX: okno analizy importu ma teraz ograniczoną wysokość i własny scroll, więc długie podsumowania, duplikaty i błędne wiersze nie uciekają poza ekran
- urządzenia/import XLSX: sekcja akcji została przypięta do dołu modala, dzięki czemu przyciski `Importuj tylko nowe` i `Anuluj` są widoczne nawet przy dużej liczbie rekordów
- urządzenia/import XLSX: lista nowych urządzeń ma bardziej kompaktowy podgląd i czytelną notę, że na ekranie pokazujemy tylko pierwsze 12 pozycji, ale import obejmuje wszystkie zaakceptowane rekordy

## 6.89
- urządzenia: moduł `Urządzenia` dostał import XLSX z analizą pliku przed zapisem, więc administrator może masowo wczytać kontrahenta, model, numer seryjny, datę montażu, status i notatki urządzeń
- urządzenia: import XLSX wykrywa brakujących kontrahentów oraz duplikaty numerów seryjnych w bazie i w samym pliku, a do zapisu przepuszcza tylko nowe rekordy
- kontrahenci: w szczegółach kontrahenta lista urządzeń ma już przycisk `Edytuj urządzenie`, który pozwala poprawić model, numer seryjny, datę montażu, status i notatki bez wychodzenia z karty klienta
- urządzenia/fallback: gdy urządzenie pochodzi tylko z modułu `Montaże`, zapis z poziomu szczegółów kontrahenta aktualizuje pola urządzenia bezpośrednio w tabeli `jobs`, więc edycja działa także przed pełnym wdrożeniem osobnej tabeli `devices`
- smoke/release: rozszerzono test smoke o kontrolę importu XLSX urządzeń i ścieżki edycji urządzenia z modułu `Kontrahenci`

## 6.88
- urządzenia: moduł administratora został przebudowany z listy „z montaży” na prawdziwy katalog oparty o osobną tabelę `devices`, z bezpiecznym fallbackiem do danych z modułu `Montaże`, jeśli SQL nie został jeszcze wdrożony
- urządzenia: panel pokazuje teraz źródło danych (`tabela devices` lub fallback z montaży), filtr statusu i pozwala zmieniać własny status urządzenia: `aktywne`, `do_serwisu`, `zdemontowane`
- kontrahenci: szczegóły kontrahenta próbują czytać urządzenia z nowego RPC `admin_get_contractor_devices`, a gdy backend nie jest jeszcze gotowy, wracają do danych zapisanych przy montażach
- baza: dodano plik `devices-module-stage-3-sync.sql`, który tworzy tabelę `devices`, RPC (`admin_list_devices_with_contractor`, `admin_get_contractor_devices`, `admin_upsert_device`, `admin_update_device_status`, `admin_sync_devices_from_jobs`) oraz trigger synchronizujący urządzenia z tabelą `jobs`
- smoke/release: test smoke sprawdza teraz także obecność nowego SQL modułu urządzeń i kluczowych elementów prawdziwego katalogu urządzeń

## 6.87
- urządzenia/admin: przywrócono realny moduł `Urządzenia` w przełączniku administratora i dopięto go do `App.jsx`, więc zakładka znów jest widoczna obok `Montaże`, `Kontrahenci` i `SMS`
- urządzenia/admin: dodano panel `Urządzenia` oparty na danych z montaży, z wyszukiwaniem po kliencie, modelu, numerze seryjnym, telefonie, mieście i dacie montażu
- urządzenia/admin: lista pokazuje nazwę klienta, model urządzenia, numer seryjny, datę montażu oraz status montażu, a na mobile przełącza się na czytelne karty
- smoke/release: rozszerzono smoke test o kontrolę obecności modułu `Urządzenia` w nawigacji i renderowaniu aplikacji

## 6.86
- montaże: formularz `Nowy montaż / zlecenie` dostał pola `Model urządzenia` i `Numer seryjny`, więc dane sprzętu można zapisać od razu przy dodawaniu lub edycji montażu
- montaże: szczegóły karty pokazują teraz zapisany model urządzenia i numer seryjny obok daty montażu
- kontrahenci: szczegóły kontrahenta pokazują sekcję `Urządzenia z montaży`, która zbiera model i numer seryjny z wszystkich powiązanych montaży klienta
- wyszukiwanie: wyszukiwarka modułu `Montaże` obejmuje teraz także model urządzenia i numer seryjny
- baza: dodano plik `jobs-device-fields-stage-1.sql` z migracją kolumn `jobs.device_model` i `jobs.device_serial_number`

## 6.85
- kontrahenci: dodano przycisk `Export XLSX`, który eksportuje pełną listę kontrahentów do pliku Excel bez opuszczania modułu administratora
- kontrahenci: eksport obejmuje nazwę, osobę kontaktową, telefon, email, miasto, ulicę, NIP, notatki i status aktywności

## 6.84
- kontrahenci: poprawiono pobieranie listy administratora tak, aby moduł ładował wszystkie rekordy także po przekroczeniu limitu 1000 wpisów, zamiast ucinać listę na pierwszej stronie wyników
- kontrahenci: dzięki paginowanemu odczytowi wyszukiwarka i lista `Wszyscy kontrahenci` obejmują teraz również dalsze rekordy, takie jak wcześniej niewidoczni kontrahenci spoza pierwszego tysiąca

## 6.81
- poprawiono odświeżanie i synchronizację zmiany nazwy kontrahenta z montażami po zapisie edycji, żeby po przejściu do modułu `Montaże` nie zostawała stara nazwa typu `NN`
- rozszerzono dopasowanie starych montaży bez `contractor_id`, używając także aktualnych danych kontrahenta i bezpiecznego fallbacku dla pojedynczego dopasowania po starej nazwie
- skrócono etykietę `Moduł SMS` do `SMS` w przełączniku modułów i dopasowano styl mobilny, żeby przyciski mieściły się w jednej linii

## 6.80
- kontrahenci: na mobile tabela została zastąpiona czytelnymi kartami z nazwą, adresem, telefonem, emailem, NIP i akcjami
- kontrahenci: zapis edycji synchronizuje teraz powiązane montaże, żeby zmieniona nazwa klienta była widoczna także w kartach zleceń
- kontrahenci: dla starszych montaży bez `contractor_id` synchronizacja próbuje dopiąć rekordy po starej nazwie i zgodnych danych kontaktowych

## 6.79
- kontrahenci: zwężono kolumnę `Email`, poszerzono kolumnę `Nazwa + adres` i odzyskano miejsce w tabeli dla czytelniejszego widoku
- kontrahenci: zmniejszono przyciski `Edytuj` i `Usuń` w kolumnie `Akcje`, żeby lepiej mieściły się przy większej liczbie rekordów

## 6.78
- usunięto z widoku administratora licznik „Klienci do przypomnienia dziś”.
- usunięto opis pod nagłówkiem modułu kontrahentów.
- przesunięto akcje modułu kontrahentów do lewego układu.
- dopracowano profesjonalny wygląd i przewijanie tabeli kontrahentów.

## 6.77
- usunięto logikę podobnej nazwy z formularza i importu XLSX kontrahentów
- duplikaty kontrahentów są wykrywane tylko po nazwie 1:1, telefonie, emailu i NIP

## 6.76
- moduł `Kontrahenci`: import z pliku XLSX został przebudowany na dwuetapowy proces — najpierw analiza pliku, potem świadomy import tylko nowych rekordów
- import pokazuje osobno: nowe rekordy do importu, duplikaty i wiersze błędne
- duplikaty przy imporcie są wykrywane po nazwie, telefonie, emailu i NIP; miasto i ulica nie biorą udziału w logice duplikatów
- podobne nazwy trafiają do sekcji `Do sprawdzenia`, a twarde duplikaty są pomijane
- przy duplikatach z pliku można od razu otworzyć istniejącego kontrahenta z bazy
- komunikat po imporcie podaje liczbę dodanych rekordów, duplikatów i błędnych wierszy

## 6.75
- kontrahenci: przy trafieniach duplikatów w formularzu `Nowy kontrahent` dodano drugi przycisk `Edytuj istniejącego kontrahenta`, więc administrator może od razu przejść do poprawy istniejącego wpisu
- kontrahenci: opis powodów dopasowania skrócono do formy `Duplikat po: nazwa / telefon / email / NIP`, dzięki czemu lista podobnych wpisów jest czytelniejsza i szybsza w użyciu

## 6.74
- kontrahenci: komunikat o duplikacie w formularzu pokazuje teraz przycisk `Otwórz istniejącego kontrahenta`, który otwiera szczegóły właściwego wpisu bez ręcznego wyszukiwania

## 6.73
- dodano plik `contractors-module-stage-10-contact-duplicate-guards.sql`, który domyka backendowe guardy duplikatów kontrahentów także po `email`, `phone` i `nip`, bez polegania wyłącznie na walidacji w UI
- trigger Supabase zwraca teraz czytelne błędy przy próbie zapisu kontrahenta o tym samym emailu, telefonie lub NIP, więc administrator od razu wie, które pole powoduje konflikt

## 6.72
- kontrahenci/admin: formularz `Nowy kontrahent` wykrywa potencjalne duplikaty już podczas wpisywania po nazwie, telefonie, emailu, ulicy i NIP, dzięki czemu administrator szybciej widzi, że podobny wpis już istnieje
- kontrahenci/admin: przy wykryciu duplikatu pojawia się lista do 3 istniejących kontrahentów z powodami dopasowania i szybkim wejściem do szczegółów, a przycisk `Zapisz kontrahenta` pozostaje zablokowany do czasu poprawy danych
- smoke/release: rozszerzono smoke test o helper duplikatów kontrahentów i zaktualizowano dokumentację do wersji 6.72

## 6.71
- montaże: usunięto osobne pola `Wyszukaj kontrahenta w bazie` i `Baza kontrahentów`; wybór klienta działa teraz bezpośrednio w polu `Klient`, które pokazuje do 3 podpowiedzi istniejących kontrahentów podczas wpisywania
- montaże: kliknięcie podpowiedzi kontrahenta nadal uzupełnia dane klienta i zapisuje `contractor_id`, a ostrzeżenie o duplikacie prowadzi teraz do wyboru z podpowiedzi zamiast z osobnej listy
- modale: potwierdzenie `Zamknąć bez zapisu?` zamyka się już poprawnie po kliknięciu `Zamknij bez zapisu`, więc nie zostaje na ekranie po zamknięciu formularza
- smoke/release: zaktualizowano smoke test pod uproszczony wybór kontrahenta i domknięcie modala potwierdzenia; dokumentację podniesiono do wersji 6.71

## 6.70
- montaże: formularz `Wybierz kontrahenta z bazy` dostał osobne pole wyszukiwania po nazwie, NIP, telefonie i ulicy, więc znalezienie właściwego klienta nie wymaga już przewijania całej listy
- montaże: po wyborze kontrahenta z bazy nadal uzupełniają się dane klienta, a po ręcznej zmianie nazwy wybranego kontrahenta formularz czyści powiązanie `contractor_id`, żeby nie zostawić błędnego połączenia z innym wpisem
- montaże: ręczne wpisanie klienta, który już istnieje w bazie kontrahentów, pokazuje ostrzeżenie i blokuje zapis z komunikatem `wybierz z bazy`, co ogranicza dublowanie klientów
- smoke/release: rozszerzono smoke test o wyszukiwanie kontrahentów po wielu polach i wykrywanie duplikatu nazwy klienta; dokumentację podniesiono do wersji 6.70

## 6.69
- kontrahenci/admin: tabela `Wszyscy kontrahenci` usuwa kolumnę `Osoba kontaktowa`, a odzyskane miejsce przeznacza na szerszy `Email` i bardziej widoczne akcje `Edytuj` / `Usuń`
- kontrahenci/admin: pod formularzem `Nowy kontrahent` usunięto dodatkowy podgląd danych firmy po zapisie, więc po dodaniu wpisu nie pojawia się już niepotrzebny dolny blok
- UI/release: zwężono minimalną szerokość tabeli i dopasowano szerokości kolumn kontrahentów do nowego układu, a dokumentację podniesiono do wersji 6.69

## 6.68
- kontrahenci/admin: pierwsza kolumna tabeli znów pokazuje `Nazwę` oraz adres (`Ulica` i `Miasto`) w jednym miejscu, więc lista wygląda czytelniej i przypomina sprawdzony wcześniejszy układ
- kontrahenci/admin: usunięto osobne kolumny `Miasto` i `Ulica`, a odzyskane miejsce przeznaczono na lepszą widoczność akcji `Edytuj` i `Usuń` bez obcinania tabeli
- kontrahenci/admin: kliknięcie nazwy nadal otwiera szczegóły w osobnym oknie, ale modal ma teraz uporządkowany, dwukolumnowy układ pól i osobną sekcję notatek zamiast rozjechanego widoku
- UI/release: dokumentacja została podniesiona do wersji 6.68; po zmianie układu kontrahentów nadal obowiązuje podwójne smoke, verify, build i ZIP release

## 6.67
- kontrahenci/admin: tabela `Wszyscy kontrahenci` pokazuje teraz komplet pól zgodnych z formularzem `Nowy kontrahent` — `Nazwa`, `Osoba kontaktowa`, `Telefon`, `Email`, `Miasto`, `Ulica` i `NIP` — dzięki czemu lista odpowiada rzeczywistym danym wpisu
- kontrahenci/admin: zwężono układ tabeli i szerokości kolumn, szczególnie dla `Telefonu` i `NIP`, więc widok mieści więcej danych bez niepotrzebnego marnowania miejsca
- kontrahenci/admin: kliknięcie nazwy kontrahenta na liście otwiera teraz osobne okno ze szczegółami i akcjami `Edytuj` / `Usuń`, zamiast rozwijać dane pod tabelą
- UI/release: dokumentacja została uzupełniona do wersji 6.67, a smoke/build/verify dalej pilnują spójności wydania po tej przebudowie widoku kontrahentów

## 6.66
- kontrahenci/admin: dodano kolumnę `NIP` do tabeli, formularza i podglądu kontrahenta, więc dane firmowe można teraz przechowywać bez osobnych notatek
- kontrahenci/admin: tabela kontrahentów ma sortowanie po kliknięciu w nagłówki oraz szybkie akcje `Edytuj` i `Usuń` w każdym wierszu, co przy większej bazie daje szybszą i stabilniejszą obsługę
- kontrahenci/admin: dodano import z pliku `XLSX` bezpośrednio w module, z pomijaniem pustych i zdublowanych wierszy podczas zapisu do bazy
- montaże/admin: formularz nowego i edytowanego zlecenia pozwala wybrać kontrahenta z gotowej bazy, automatycznie uzupełnia podstawowe pola kontaktowe i zapisuje powiązanie przez `jobs.contractor_id`
- Supabase/release: dodano plik `contractors-module-stage-8.sql` z kolumną `nip`, poprawionym RPC `admin_upsert_contractor` oraz kolumną `jobs.contractor_id`; smoke test pilnuje teraz także importu XLSX, pola `contractor_id` i nowego SQL-a

## 6.65
- kontrahenci/admin: przyciski `Wszyscy kontrahenci` i `Nowy kontrahent` działają teraz jak rozłączne przełączniki sekcji — jedno kliknięcie otwiera, drugie zamyka, a w danym momencie widoczna jest tylko jedna sekcja
- kontrahenci/admin: po wejściu do modułu nadal nic nie otwiera się automatycznie, ale teraz przycisk `Wszyscy kontrahenci` potrafi też zwinąć listę po ponownym kliknięciu
- kontrahenci/admin: przycisk `Nowy kontrahent` otwiera sam formularz nowego wpisu bez równoległego rozwijania listy kontrahentów, więc dodawanie odbywa się w osobnym, czystym widoku
- kontrahenci/admin: kliknięcie rekordu z tabeli przełącza moduł w tryb edycji wybranego kontrahenta, a zamknięcie formularza wraca do pustego widoku startowego

## 6.64
- kontrahenci/admin: po wejściu do modułu nic nie otwiera się już automatycznie; zamiast tego widać tylko dwa przyciski sterujące i krótki komunikat, co można zrobić dalej
- kontrahenci/admin: przycisk `Wszyscy kontrahenci` otwiera samą listę kontrahentów, czyści zaznaczenie i zamyka formularz, więc widok listy działa teraz dokładnie jak osobna sekcja
- kontrahenci/admin: przycisk `Nowy kontrahent` otwiera formularz dopiero na żądanie i pokazuje go pod tabelą, a kliknięcie w rekord z tabeli nadal otwiera edycję wybranego wpisu pod spodem
- UI: dodano czytelniejszy stan aktywnego przycisku, żeby od razu było widać, czy otwarta jest lista czy formularz

## 6.63
- kontrahenci/admin: przebudowano górny obszar modułu na dwa przyciski `Wszyscy kontrahenci` i `Nowy kontrahent`, więc lista i tworzenie nowego wpisu są teraz rozdzielone i bardziej czytelne
- kontrahenci/admin: formularz kontrahenta nie jest stale widoczny obok tabeli; otwiera się dopiero po kliknięciu `Nowy kontrahent` albo wybraniu rekordu do edycji i wyświetla się pod listą
- kontrahenci/admin: przycisk `Wszyscy kontrahenci` czyści filtr, zamyka formularz i wraca do samej listy, dzięki czemu widok startowy jest prostszy i czystszy
- release: zaktualizowano dokumentację do wersji 6.63 i utrzymano brak dodatkowych zmian SQL dla tej wersji UI

## 6.62
- kontrahenci/admin: usunięto małą listę po lewej stronie i przebudowano moduł na pełną tabelę z kolumnami w głównym obszarze, dzięki czemu większa baza kontrahentów jest czytelniejsza i wygodniejsza w obsłudze
- kontrahenci/admin: w górnym panelu pozostaje tylko kafel-przycisk `Wszyscy kontrahenci`, który czyści filtr wyszukiwania i pokazuje pełną listę; licznik `Aktywni` został usunięty
- kontrahenci/admin: usunięto przycisk jednorazowego importu startowego z obecnych klientów, bo import został już wykonany
- smoke/release: test smoke pilnuje teraz widoku tabeli kontrahentów i braku licznika `Aktywni`, a dokumentacja została zaktualizowana do wersji 6.62

## 6.61
- administrator: dodano osobny moduł `Kontrahenci` z własnym przyciskiem w przełączniku modułów, osobną listą wpisów oraz panelem dodawania, edycji i usuwania danych kontrahentów
- kontrahenci: nowy panel ma wyszukiwarkę, formularz danych kontaktowych, status aktywności oraz podgląd najważniejszych informacji, dzięki czemu baza kontrahentów jest odseparowana od modułu montaży
- Supabase: dodano plik `contractors-module-stage-7.sql` z tabelą `contractors`, triggerem `updated_at`, politykami RLS i RPC `admin_list_contractors`, `admin_upsert_contractor`, `admin_delete_contractor` tylko dla administratora
- smoke/release: `npm run test:smoke` sprawdza też guardy i RPC modułu Kontrahenci, a dokumentacja projektu została uzupełniona o nowy moduł i wymagany plik SQL do wdrożenia

## 6.60
- moduł SMS: odczyt ustawień i historii oraz zapis ustawień administratora przechodzą teraz przez RPC `admin_get_sms_module_snapshot` i `admin_upsert_sms_settings`, więc krytyczne operacje SMS są domknięte po stronie Supabase, a nie tylko w UI
- moduł SMS: pracownik nie odpytuje już danych ustawień ani logów SMS, a główny widok aplikacji ma dodatkowy bezpiecznik, który nie renderuje panelu SMS poza kontem administratora
- release: `version:bump` automatycznie dopisuje nową wersję do `README.md` i `CHANGELOG.md`, a `verify:release` sprawdza brak placeholderów oraz testuje, czy kolejna wersja też zostanie dopisana automatycznie
- smoke/Supabase: rozszerzono `npm run test:smoke` o kontrolę guardów admin/pracownik dla SMS i dodano plik `sms-module-stage-6-admin-guards.sql` z dodatkowymi politykami, RPC i triggerem blokującym zmianę technicznych pól statusu SMS poza administratorem

## 6.59
- formularz montażu: nowe zlecenie ma teraz domyślnie włączone checkboxy `Zgoda na SMS` i `Aktywne przypomnienia`, więc standardowy przypadek jest od razu zaznaczony
- widok pracownika: ukryto licznik `Klienci do przypomnienia dziś`, więc na ekranie ogólnym nie ma już żadnych elementów związanych z modułem SMS

## 6.57
- karta klienta: usunięto sekcję `Moduł SMS i serwis`, więc po otwarciu szczegółów montażu nie widać już technicznych informacji o przypomnieniach i ostatnim statusie SMS
- uprawnienia: pracownik nie widzi już przycisku `Moduł SMS` w przełączniku modułów i aplikacja pilnuje, żeby widok SMS był dostępny tylko dla administratora

## 6.56
- formularz montażu: połączono `Telefon klienta` i `Telefon do SMS` w jedno pole `Telefon klienta / SMS`, żeby użytkownik wpisywał tylko jeden numer
- formularz montażu: zapis i edycja kopiują teraz ten sam numer jednocześnie do kontaktu klienta i numeru używanego przez moduł SMS
- formularz montażu: `Zgoda na SMS` i `Aktywne przypomnienia` są w jednej linii, mają krótsze opisy i mniejszy tekst, więc sekcja wygląda czyściej i zajmuje mniej miejsca

## 6.55
- moduł SMS: historia wysyłek ma teraz ciaśniejsze odstępy pionowe, więc więcej wpisów mieści się na ekranie bez wrażenia nadmiernej wysokości panelu
- moduł SMS: zmniejszono teksty w historii wysyłek, żeby komunikaty i dane kontaktowe były bardziej kompaktowe
- moduł SMS: skrócono i odchudzono badge statusu w historii, dzięki czemu cały panel wygląda czyściej i bardziej profesjonalnie

## 6.54
- moduł SMS: przywrócono wąską pierwszą kolumnę z checkboxem na początku tabeli, tak żeby zajmowała tylko szerokość samego checkboxa
- moduł SMS: zmniejszono przyciski `Podgląd` i `Wyślij`, dzięki czemu mieszczą się w jednej linii i nie są już obcinane
- moduł SMS: badge statusu i przyciski akcji mają teraz bliższe proporcje wysokości, więc wiersz tabeli wygląda czyściej i bardziej spójnie

## 6.53
- moduł SMS: kolumna checkboxa w głównej tabeli została zwężona do szerokości samego checkboxa, więc nie marnuje już miejsca w wierszu
- moduł SMS: kolumna akcji ma teraz stały układ dwóch równych przycisków `Podgląd` i `Wyślij`, które mieszczą się obok siebie w jednej linii
- moduł SMS: dodano modal podglądu klienta przed wysyłką z numerem telefonu, terminem przeglądu, datą montażu i treścią SMS
- release/build: dodano `npm run prepare:bins`, a `dev`, `build` i `preview` uruchamiają Vite przez `node`, więc po rozpakowaniu projektu nie wyskakuje już błąd uprawnień `vite` / `esbuild`

## 6.52
- Poprawka kodowania SMS: jawne `encoding=utf-8` dla SMSAPI, z zachowaniem stanu UI z 6.50.

## v6.49
- usunięty kafelek Błędy SMS z modułu SMS
- nagłówki głównej tabeli SMS łamią się do dwóch linii
- dopasowane szerokości kolumn, żeby pełne etykiety były widoczne

## 6.48
- moduł SMS: usunięto kafelek `Do zatwierdzenia`, a licznik `Klienci na liście` pokazuje teraz faktycznie klientów widocznych na liście
- moduł SMS: kafelek `Wysłane w tym miesiącu` jest klikalny i rozwija tabelę z klientami, do których w tym miesiącu wysłano przypomnienia
- moduł SMS: dodano kafelek `Błędy SMS`, żeby szybciej wychwycić nieudane wysyłki

## 6.46
- moduł SMS: status wiersza opiera się teraz także na `jobs.last_sms_status`, więc po udanej wysyłce nie zostaje już stary `błąd`
- moduł SMS: historia wysyłek została uproszczona — nie pokazuje już treści SMS, tylko status, datę, numer i ewentualny komunikat błędu
- backend SMS: udane wysyłki zapisują teraz status `provider_sent`, a do projektu dodano funkcję webhooka `smsapi-delivery-webhook` do aktualizacji na `doręczono`

## 6.45
- sms: poszerzono główną tabelę modułu SMS, aby pełne daty i akcje były zawsze widoczne
- sms: skrócono przycisk akcji z `Wyślij teraz` do `Wyślij`, żeby nie ucinał się w widoku

## 6.44
- moduł SMS: szersza tabela z poprawioną widocznością akcji i pełną datą ostatniej aktywności
- dodane checkboxy i poprawione szerokości kolumn, usunięta zbędna ciasnota widoku


## 6.43
- moduł SMS: dodane checkboxy przy wszystkich klientach gotowych do ręcznej wysyłki
- moduł SMS: usunięta kolumna daty montażu z głównej tabeli
- moduł SMS: tabela zwężona i uproszczona pod termin przeglądu
- moduł SMS: wysyłka zbiorcza działa także dla klientów bez wcześniejszego wpisu w kolejce
## 6.42
- połączono w module SMS dwie osobne tabelki (`Kolejka do zatwierdzenia` i `Szybka wysyłka ręczna`) w jedną wspólną listę klientów do obsługi, dzięki czemu cały workflow SMS jest prostszy i czytelniejszy
- wspólna lista pokazuje teraz status wiersza (`oczekuje`, `gotowe do wysyłki`, `wysłano do operatora`, `doręczono`, `błąd`) oraz odpowiednią akcję: zaznaczenie do wysyłki zbiorczej albo przycisk `Wyślij teraz`

## 6.41
- uproszczono moduł SMS do czysto ręcznego workflow: z UI zniknęły teksty i wybory trybu automatycznego, a odświeżanie listy tworzy już tylko pozycje `pending_approval`
- ustawienia modułu SMS i historia wysyłek są teraz domyślnie schowane pod osobnymi przyciskami, dzięki czemu główny widok listy do zatwierdzenia jest czystszy
- dodano mały licznik `Klienci do przypomnienia dziś` na głównym dashboardzie oraz dopracowano kafelki podsumowania w samym module SMS

## 6.40
- uproszczono metadane pod miniaturami zdjęć na mobile i desktopie: zostały tylko sama data i inicjały montera, bez ikon, żeby nic się nie nachodziło i blok zdjęć był czytelniejszy
- zaktualizowano `npm run test:smoke`, żeby pilnował tekstowego układu metadanych zdjęć bez ikon oraz nowego stylu `.photoMetaText`

## 6.39
- usunięto etykiety nad miniaturami zdjęć w karcie klienta
- uproszczono siatkę i metadane sekcji zdjęć na desktopie dla czystszego układu

## 6.38
- odchudzono główne przyciski akcji na mobile (`Edytuj`, `Usuń`, `Zakończ`, `Zamknij`) przez mniejszy padding i font, dzięki czemu dół karty klienta jest bardziej zwarty
- uproszczono metadane zdjęć na mobile: data i autor zajmują mniej pionowego miejsca dzięki bardziej kompaktowemu układowi i mniejszym ikonom
- wyłączono klikalny adres na liście desktopowej, więc Google Maps otwierają się już tylko z poziomu karty klienta
- rozszerzono `npm run test:smoke`, żeby pilnował nieklikalnego adresu w kolumnie desktopowej oraz nowych kompaktowych stylów mobile

## 6.37
- zmniejszono przycisk `Usuń` w sekcji `Komentarze i pytania` oraz ujednolicono małe przyciski destrukcyjne na karcie klienta przez wspólny styl `compactDangerBtn`, dzięki czemu nie dominują już wizualnie na mobile i desktopie
- uproszczono podpis nad miniaturami zdjęć z `Zdjęcie 1/2/3` do samego `Zdjęcie`, żeby blok zdjęć zajmował mniej miejsca i wyglądał czyściej
- rozszerzono `npm run test:smoke`, żeby pilnował nowego kompaktowego stylu przycisków `Usuń` oraz uproszczonego podpisu miniatur

## 6.36
- skrócono etykietę pod miniaturami zdjęć z `Usuń zdjęcie` do samego `Usuń`, dzięki czemu przyciski pod zdjęciami zajmują mniej miejsca zarówno na mobile, jak i desktopie
- zmniejszono przyciski usuwania pod zdjęciami i przy `Komentarzu administratora`, żeby były lżejsze wizualnie i nie dominowały karty klienta
- rozszerzono `npm run test:smoke`, żeby pilnował skróconej etykiety `Usuń` przy zdjęciach oraz nowych, mniejszych wymiarów przycisków destrukcyjnych

## 6.35
- ujednolicono przycisk `Usuń` przy sekcji `Komentarz administratora` z pozostałymi akcjami destrukcyjnymi przez wspólny styl `premiumActionBtn premiumDangerBtn`, dzięki czemu cała karta klienta ma jeden język wizualny dla akcji usuwających
- dopracowano kartę klienta na mobile: sekcje mają równiejsze odstępy pionowe, a `Aparat` i `Galeria` są pilnowane jako dwa zwarte przyciski w jednym rzędzie bez zbędnego rozciągania
- ujednolicono nagłówki sekcji `Monterzy` i `Status` do wspólnego stylu z ikonami, żeby wszystkie bloki szczegółów korzystały z tego samego wzorca sekcyjnego
- rozszerzono `npm run test:smoke`, żeby pilnował stylu przycisku usuwania notatki administratora, mobilnego układu przycisków zdjęć oraz spójnych nagłówków sekcyjnych

## 6.34
- ujednolicono przyciski `Usuń komentarz` i `Usuń kartę` z resztą akcji destrukcyjnych przez wspólny styl premium danger, dzięki czemu wszystkie usuwające akcje na karcie klienta mają jeden język wizualny
- dopracowano stan `disabled` dla przycisku `Zakończ`: zamiast ciężkiego czarnego przycisku zablokowana akcja ma teraz spokojniejszy, jaśniejszy wygląd i czytelny stan niedostępności spójny z resztą premium UI
- uproszczono mobile przyciski `Aparat` i `Galeria` do jednego rzędu z samą ikoną i krótką nazwą, bez dodatkowych opisów pod spodem, żeby sekcja zdjęć zajmowała mniej miejsca i była spójniejsza
- rozszerzono `npm run test:smoke`, żeby pilnował nowego układu uploadu zdjęć, spójnych klas destrukcyjnych przycisków oraz dopracowanego stanu `disabled` dla przycisku `Zakończ`

## 6.33
- ujednolicono przyciski `Usuń zdjęcie` i `Dodaj komentarz` z resztą akcji na karcie klienta przez wspólny styl premium, dzięki czemu sekcje zdjęć i komentarzy wyglądają spójniej z głównymi przyciskami
- dopracowano stany `disabled` dla tych akcji: zablokowane przyciski mają teraz wyraźnie spokojniejszy kolor, słabsze nasycenie i brak efektów hover, więc od razu widać, że akcja jest chwilowo niedostępna
- rozszerzono `npm run test:smoke`, żeby pilnował nowych klas przycisków, stanu `disabled` oraz blokady wysłania pustego komentarza

## 6.32
- dopracowano przyciski `Aparat` i `Galeria` w karcie klienta na desktopie i mobile: mają teraz bardziej premium styl z delikatniejszym połyskiem, lepszym obramowaniem i spójniejszym charakterem względem głównych akcji
- dodano wyraźniejszy stan `active` pod mobile oraz wygaszono efekt `hover` na małych ekranach, dzięki czemu przyciski lepiej reagują na dotyk i nie wyglądają jak przypadkowo nadmuchane karty
- rozszerzono `npm run test:smoke`, żeby pilnował nowych klas i stanów stylowania sekcji dodawania zdjęć

## 6.31
- ujednolicono przyciski `Aparat` i `Galeria` w karcie klienta na desktopie i mobile: mają teraz wspólny, bardziej dopracowany wygląd z ikoną po lewej, mocniejszą hierarchią tekstu i równym układem
- dodano delikatne opisy pomocnicze pod nazwami akcji, dzięki czemu łatwiej odróżnić szybkie zrobienie zdjęcia od wyboru plików z galerii
- rozszerzono `npm run test:smoke`, żeby pilnował nowego układu sekcji dodawania zdjęć oraz klas stylujących przyciski uploadu

## 6.30
- delikatnie wyrównano odstępy pionowe między sekcjami karty klienta przez wspólne kontenery `detailsSection` i `detailsSectionCompact`, dzięki czemu bloki `Komentarz administratora`, `Zdjęcia`, `Komentarze i pytania`, `Monterzy` i `Status` układają się równiej
- uproszczono marginesy nagłówków `sectionHeadingWithIcon`, żeby każda sekcja korzystała z jednego, przewidywalnego rytmu pionowego zamiast mieszać marginesy nagłówka z marginesami treści
- rozszerzono `npm run test:smoke`, żeby pilnował nowej struktury sekcji i spójnego stylu nagłówków sekcyjnych w `JobDetailsPanel.jsx` oraz `src/styles.css`

## 6.29
- ujednolicono nagłówek `Komentarz administratora` z pozostałymi sekcjami na karcie klienta przez wspólny styl `sectionHeadingWithIcon` i ikonę dokumentu
- uporządkowano metadane zdjęć: zamiast emoji używane są teraz spójne ikonki dla daty i autora, więc blok zdjęć lepiej pasuje do reszty interfejsu
- rozszerzono `npm run test:smoke`, żeby pilnował nowego nagłówka sekcji administratora oraz układu metadanych zdjęć z ikonami

## 6.28
- usunięto z karty klienta przyciski `Skopiuj` przy polach `Email` i `Telefon`, żeby blok informacji był prostszy i nie zawierał zbędnych akcji
- dodano czytelne ikony przy sekcjach `Zdjęcia` i `Komentarze i pytania`, dzięki czemu cała karta klienta ma bardziej spójny język wizualny
- rozszerzono `npm run test:smoke`, żeby pilnował braku przycisków kopiowania w `JobDetailsPanel.jsx` oraz obecności nowych ikon sekcyjnych

## 6.27
- ujednolicono ikonki także przy polach `Monterzy` i `Data utworzenia`, więc cały blok informacji klienta korzysta teraz z jednego wspólnego stylu etykiet z ikoną po lewej stronie
- dodano subtelne tooltipy do linków `Email`, `Telefon` i `Adres`, a `src/components/JobAddressLink.jsx` przyjmuje już własny tekst tooltipu i etykiety dostępności
- uporządkowano układ przycisków kopiowania przez wspólny kontener `infoValueActions` i wyrównane wymiary przycisku, a smoke test pilnuje nowych ikon oraz tooltipów w szczegółach karty klienta

## 6.26
- ujednolicono ikonki w bloku informacji klienta: `Email`, `Telefon`, `Adres` i `Data montażu` korzystają teraz z tego samego stylu etykiety z ikoną po lewej stronie
- uproszczono `src/components/JobAddressLink.jsx`, bo sam link adresu renderuje już tylko tekst adresu, a układ ikon jest kontrolowany przez etykiety w `JobDetailsPanel.jsx`
- zaktualizowano `npm run test:smoke`, żeby pilnował nowego wspólnego stylu etykiet w szczegółach karty klienta

## 6.25
- w karcie klienta usunięto ikonę mapy z prawej strony klikalnego adresu i przeniesiono ją do etykiety `Adres` po lewej stronie, w miejsce wcześniejszego czerwonego znacznika
- adres w szczegółach karty nadal otwiera Google Maps po kliknięciu, ale sam zapis adresu wygląda teraz spójniej z resztą pól
- zaktualizowano `npm run test:smoke`, żeby pilnował nowego układu: ikona mapy siedzi w etykiecie `Adres`, a nie przy samym linku adresowym

## 6.24
- rozszerzono `npm run test:smoke` o lekką kontrolę helpera `getGoogleMapsUrl`, żeby poprawnie generował link Google Maps także wtedy, gdy adres ma pustą ulicę albo pustą miejscowość
- smoke sprawdza teraz trzy warianty: pełny adres, samą miejscowość i samą ulicę, więc przypadkowe składanie pustych przecinków lub pustego URL zostanie szybciej wychwycone

## 6.22
- na mobilnej liście zleceń adres nie jest już osobnym linkiem; cały kafelek znowu działa jako jeden przycisk otwierający kartę klienta
- link do Google Maps pozostawiono wyłącznie w szczegółach karty klienta, więc po wejściu w zlecenie adres nadal można otworzyć bezpośrednio w mapach
- zaktualizowano `npm run test:smoke`, żeby pilnował nowego rozdziału: brak `JobAddressLink` na liście mobile i obecność linku adresu w `JobDetailsPanel.jsx`

## 6.21
- połączono `miejscowość` i `ulicę` w jeden wspólny adres na karcie klienta oraz na listach zleceń; kliknięcie adresu otwiera teraz Google Maps zarówno na mobile, jak i desktopie
- wydzielono layout zalogowanego widoku do `src/components/layout/AppAuthenticatedLayout.jsx` oraz rozbito `src/components/JobsPanel.jsx` na `src/components/jobs/MobileJobsLayout.jsx` i `src/components/jobs/DesktopJobsLayout.jsx`, dzięki czemu `src/App.jsx` dalej schudł i ma około 380 linii
- dodano wspólny komponent `src/components/JobAddressLink.jsx` i rozszerzono `npm run test:smoke` o kontrolę helperów adresu, nowego layoutu oraz wyboru karty na podstawie `jobId` w URL

## 6.20
- wydzielono logikę sesji, `refreshAll`, przywracania autoryzacji i nasłuchu zmian auth do `src/hooks/useAppSession.js`, więc główny komponent nie trzyma już bezpośrednio całego przepływu sesji
- wydzielono akcje na wybranym zleceniu do `src/hooks/useSelectedJobActions.js`, dzięki czemu usuwanie zdjęć, komentarzy i całych kart montażu oraz edycja szczegółów są zebrane w jednym miejscu
- dodano moduł `src/utils/jobSelectionState.js` do odczytu `jobId` z URL i rozszerzono `npm run test:smoke` o kontrolę nowej architektury oraz ścieżki usuwania całej karty z kontrolą `busy`

## 6.19
- wydzielono realtime i fallback refresh z `src/App.jsx` do `src/hooks/useRealtimeRefresh.js`, więc subskrypcje Supabase, polling awaryjny i odświeżanie po `focus`/`visibilitychange` są teraz w jednym miejscu
- wydzielono wspólną obsługę modala potwierdzeń do `src/hooks/useConfirmDialog.js`, dzięki czemu usuwanie zdjęć, komentarzy i kart korzysta z jednego mechanizmu sterowania `busy`
- dodano `src/hooks/usePushNotificationsState.js` oraz `src/utils/pushState.js`, więc stan powiadomień push nie siedzi już bezpośrednio w głównym komponencie
- rozszerzono `npm run test:smoke` o kontrolę nowej struktury hooków i zabezpieczeń `busy` przy usuwaniu zdjęcia oraz komentarza

## 6.18
- uporządkowano `src/App.jsx`, wydzielając stan formularza montażu do `src/hooks/useJobFormModal.js`, dzięki czemu logika brudnego formularza i potwierdzenia `Zamknij bez zapisu` nie siedzi już bezpośrednio w głównym komponencie
- wydzielono obsługę podglądu zdjęć do `src/hooks/usePhotoPreview.js` oraz resolvery guardów do `src/utils/jobAccessors.js`, co zmniejsza duplikację i upraszcza dalsze refaktoryzacje
- dodano wspólny moduł `src/utils/jobMessages.js` i zaktualizowano smoke test, żeby dalej pilnował potwierdzenia `Zamknij bez zapisu` po refaktorze

## 6.17
- uszczelniono `npm run release`: skrypt wykonuje teraz `version:bump`, `test:smoke` x2, `verify:release` x2, `build` x2, tworzy ZIP i na końcu sprawdza obecność paczki dla bieżącej wersji
- rozszerzono `scripts/verify-release.cjs`, żeby pilnował zgodności wersji między `app-version.json`, `package.json`, sekcją `Aktualna wersja`, sekcją `Ostatnia poprawka`, wpisem w `CHANGELOG.md` oraz opcjonalnie wygenerowanym ZIP-em
- wydzielono wspólny moduł `src/utils/jobPermissions.js`, a smoke test sprawdza teraz także blokady ról/statusów i obecność potwierdzenia `Zamknij bez zapisu`

## 6.16
- formularz `Nowy montaż / Edytuj montaż` korzysta teraz z tego samego wspólnego modala potwierdzeń przy próbie zamknięcia z niezapisanymi zmianami
- kliknięcie `Zamknij`, `Escape` albo overlay przy zmodyfikowanym formularzu pokazuje okno `Zamknij bez zapisu` zamiast zamykać formularz od razu
- logika porównuje stan początkowy i bieżący formularza zarówno dla nowego zlecenia, jak i edycji istniejącej karty, więc przypadkowe utracenie zmian jest zablokowane

## 6.15
- dodano wspólny modal potwierdzeń `ConfirmActionModal` z gotowymi wariantami typu `Usuń`, `Czy na pewno?` i `Zamknij bez zapisu`
- usuwanie karty montażu, zdjęć, komentarza administratora i wpisów w sekcji `Komentarze i pytania` korzysta teraz z jednego, spójnego okna potwierdzenia
- logika potwierdzeń zamyka modal dopiero po realnym sukcesie akcji, więc nie znika już „na ślepo” przy nieudanym zapisie

## 6.14
- wprowadzono wspólny system modali oparty o komponent `AppModal`, używany teraz przez formularz montażu, podgląd zdjęć, potwierdzenie usunięcia oraz mobilne `Nowe konto`
- wszystkie te okna działają już przez portal do `document.body`, mają jednolite zamykanie klawiszem `Escape`, kliknięciem w overlay i blokadę scrolla tła
- uporządkowano warstwy `z-index`, dzięki czemu modal nie powinien już chować się pod layoutem ani zachowywać się inaczej na desktopie i mobile

## 6.13
- desktop: naprawiono otwieranie modala `Edytuj montaż` z karty klienta
- formularz dodawania/edycji jest teraz renderowany przez portal React do `document.body`
- dodano wysoki `z-index` dla overlay formularza, żeby modal nie chował się pod layoutem strony

## 6.12
- domknięto blokady pracownika bezpośrednio w karcie szczegółów używanej także na mobile: zakończone zlecenie jest już tylko do podglądu, więc pracownik nie widzi akcji dodawania/usuwania zdjęć ani dodawania komentarzy
- przycisk `Zakończ zlecenie` jest teraz liczony przez wspólny helper i pokazuje się pracownikowi wyłącznie dla statusu `W trakcie`, również w widoku mobilnym
- dodano dodatkową ochronę w logice aplikacji dla prób zmiany monterów przy zakończonym zleceniu pracownika oraz komunikat `tylko do podglądu` w szczegółach karty

## 6.11
- na koncie pracownika przycisk `Zakończ zlecenie` pokazuje się już tylko dla zleceń ze statusem `W trakcie`
- jeśli zlecenie ma status `Nowe` albo `Zakończone`, pracownik nie widzi już przycisku kończenia zlecenia w karcie
- dodano też blokadę w logice aplikacji, więc pracownik nie może ustawić statusu `Zakończone`, jeśli zlecenie nie jest wcześniej w statusie `W trakcie`

## 6.10
- zlecenia ze statusem `Zakończone` są teraz zablokowane dla pracowników: nie mogą już dodawać komentarzy, dodawać ani usuwać zdjęć ani wykonywać dalszych zmian w karcie
- administrator zachowuje pełne uprawnienia do edycji zakończonych zleceń, więc w razie potrzeby nadal może poprawić dane, usunąć zdjęcie albo dodać zmianę
- karta zakończonego zlecenia pokazuje pracownikowi czytelne komunikaty, że dalsza edycja jest zablokowana

## 6.08
- zmieniono tytuł karty przeglądarki z `Klima App Tabela V2` na `Wawis klimatyzacja`
- zaktualizowano nazwę aplikacji PWA i `apple-mobile-web-app-title`, żeby branding był spójny na desktopie i po dodaniu do ekranu głównego

## 6.07
- naprawiono reset formularza `Nowy montaż` po zamknięciu edycji istniejącej karty
- po wyjściu z `Edytuj montaż` otwarcie `Nowy montaż` zawsze pokazuje czyste, puste pola
- zamknięcie modala przez przycisk `Zamknij`, klik w tło i po poprawnym zapisie czyści stan formularza

## 6.05
- naprawiono właściwą przyczynę braku usuwania wpisów w sekcji `Komentarze i pytania`: problemem była polityka RLS po stronie Supabase, a nie sam frontend
- dodano plik `comments-delete-policy.sql`, który przyznaje prawo usuwania komentarzy tylko użytkownikom z rolą `Administrator` w tabeli `profiles`
- komunikat błędu przy nieudanym usunięciu komentarza pozostaje po stronie aplikacji, ale od tej wersji paczka zawiera też brakującą poprawkę SQL do wdrożenia w Supabase

## 6.04
- naprawiono trwałe usuwanie komentarza administratora i wpisów w sekcji `Komentarze i pytania`: zapis do Supabase jest teraz weryfikowany przez `select(...)`, więc aplikacja nie uznaje już pustej odpowiedzi za sukces
- jeśli baza nie zapisze zmiany, użytkownik dostaje od razu czytelny błąd zamiast chwilowego zniknięcia komentarza i jego ponownego pojawienia się po odświeżeniu

## 6.03
- naprawiono usuwanie komentarza administratora i komentarzy w karcie montażu: po kliknięciu `Usuń` wpis znika od razu z widoku, a zmiana zapisuje się poprawnie w tle
- dodano bezpieczny rollback widoku przy błędzie zapisu, więc jeśli Supabase odrzuci usunięcie, komentarz wraca na listę zamiast znikać tylko pozornie

## 6.02
- w szczegółach karty montażu skrócono przycisk pod sekcją `Komentarz administratora` do prostego `Usuń`
- administrator może teraz usuwać pojedyncze wpisy w sekcji `Komentarze i pytania` bezpośrednio z karty montażu

## 6.01
- w szczegółach karty montażu dodano przycisk `Usuń komentarz administratora`, widoczny dla administratora pod sekcją `Komentarz administratora`
- przycisk czyści komentarz bezpośrednio z karty klienta, więc nie trzeba już wchodzić do edycji montażu tylko po to, żeby usunąć notatkę

## 6.00
- w formularzu nowego i edytowanego montażu dodano przyciski `Wyczyść datę` oraz `Wyczyść komentarz`, dzięki czemu na mobile i desktopie można jawnie usunąć datę montażu oraz komentarz administratora
- zapis formularza trzyma teraz puste wartości daty i komentarza jako `null`, więc po wyczyszczeniu pola dane naprawdę znikają z rekordu zamiast zostawać pod spodem
- zaktualizowano `version-bump.cjs`, żeby po wersji `5.99` kolejne wydanie przechodziło na `6.00`, a następne numeracje zachowywały format z dwoma cyframi po kropce

## 5.99
- formularz nowego i edytowanego montażu został lekko skompaktowany: zmniejszono górne odstępy, wysokości pól, wysokość textarea i przycisku zapisu
- modal formularza lepiej mieści się teraz na jednej stronie na desktopie, więc przycisk `Zapisz zlecenie` / `Zapisz zmiany` rzadziej wymaga przewijania

## 5.98
- formularz nowego i edytowanego montażu: zwężono badge'e instalatorów, zmniejszono odstępy i dopracowano typografię
- lista instalatorów w modalu łatwiej mieści się teraz w jednym rzędzie na desktopie

# CHANGELOG

## 7.36
- SMS/desktop-admin: wdrożono wierny layout 1:1 względem zaakceptowanego mockupu dla modułu `SMS` — stały lewy sidebar z ikonami, górny pasek użytkownika, duży nagłówek, dwa duże kafelki podsumowania, szeroki desktopowy pasek filtrów i nowa tabela z akcjami w stylu z wizualizacji.
- SMS/UX: widok `Klienci na liście` i `Wysłane w tym miesiącu` korzysta teraz z tej samej, bogatszej tabeli z kolumnami klient/model/numer seryjny/miasto/kontakt/data/status/akcje, eksportem CSV/XLSX-like oraz dolnym paskiem informacyjnym i szybkim dostępem do ustawień szablonów SMS.
- app-shell/admin: dodano nowy komponent `AdminDesktopShell`, który daje desktopowemu kontu administratora lewy sidebar, topbar użytkownika i spójny layout roboczy bez ruszania mobilki ani konta pracownika; smoke `test:smoke:desktop-refresh` został zaktualizowany pod nowy shell i nowy layout `SMS`.

## 6.23
- dodano małą ikonę mapy przy klikalnym adresie w szczegółach karty klienta, dzięki czemu łatwiej rozpoznać link otwierający Google Maps
- pozostawiono mobilną listę zleceń jako jeden cały przycisk z tekstowym adresem bez osobnego linku i rozszerzono `npm run test:smoke`, żeby pilnował tego zachowania

## 6.19
- wydzielono realtime i fallback refresh z `src/App.jsx` do `src/hooks/useRealtimeRefresh.js`, więc subskrypcje Supabase, polling awaryjny i odświeżanie po `focus`/`visibilitychange` są teraz w jednym miejscu
- wydzielono wspólną obsługę modala potwierdzeń do `src/hooks/useConfirmDialog.js`, dzięki czemu usuwanie zdjęć, komentarzy i kart korzysta z jednego mechanizmu sterowania `busy`
- dodano `src/hooks/usePushNotificationsState.js` oraz `src/utils/pushState.js`, więc stan powiadomień push nie siedzi już bezpośrednio w głównym komponencie
- rozszerzono `npm run test:smoke` o kontrolę nowej struktury hooków i zabezpieczeń `busy` przy usuwaniu zdjęcia oraz komentarza

## 6.18
- uporządkowano `src/App.jsx`, wydzielając stan formularza montażu do `src/hooks/useJobFormModal.js`, dzięki czemu logika brudnego formularza i potwierdzenia `Zamknij bez zapisu` nie siedzi już bezpośrednio w głównym komponencie
- wydzielono obsługę podglądu zdjęć do `src/hooks/usePhotoPreview.js` oraz resolvery guardów do `src/utils/jobAccessors.js`, co zmniejsza duplikację i upraszcza dalsze refaktoryzacje
- dodano wspólny moduł `src/utils/jobMessages.js` i zaktualizowano smoke test, żeby dalej pilnował potwierdzenia `Zamknij bez zapisu` po refaktorze

## 6.09
- dodano favicon i dodatkowy wpis ikony PWA oparte o firmowe logo `logo.png`, dzięki czemu karta przeglądarki i skrót aplikacji wyglądają bardziej firmowo
- rozszerzono wyszukiwanie zleceń o numer telefonu klienta, więc filtr `Filtruj klienta, telefon...` znajduje teraz rekordy także po polu `phone`

## 6.06
- usuwanie komentarzy z sekcji `Komentarze i pytania` korzysta teraz z funkcji RPC `admin_delete_comment`, więc administrator nie blokuje się już na politykach RLS przy kasowaniu komentarza
- dodano plik `comments-delete-function.sql` do uruchomienia w Supabase SQL Editor; funkcja sprawdza rolę `Administrator` i usuwa komentarz po stronie bazy
- poprawiono komunikat błędu w frontendzie: jeśli funkcja nie jest wdrożona, aplikacja podpowiada dokładnie brakujący plik SQL

## 5.97
- dodano prosty test smoke `npm run test:smoke`, który sprawdza logowanie i pierwsze odświeżenie danych przez `refreshAppData()` na mockowanym Supabase
- test pokrywa także regresję z `normalizeStatus`, więc przy kolejnych zmianach szybciej wyłapie błąd podobny do tego z wersji 5.95/5.96

## 5.96
- naprawiono błąd logowania po wersji 5.95: `refreshAppData()` znowu dostaje poprawnie `normalizeStatus`, więc ekran `Logowanie zakończone. Trwa ładowanie danych...` nie zawiesza się już na błędzie `TypeError: normalizeStatus is not a function`
- dodano bezpieczny fallback w `src/modules/jobs-fetch.js`, żeby synchronizacja starych statusów korzystała z domyślnego `normalizeStatus` nawet wtedy, gdy wywołanie nie przekaże go jawnie

## 5.95
- usunięto wysyłkę maili o przypisaniu montażu; aplikacja korzysta teraz wyłącznie z powiadomień push
- uproszczono logikę przypisań w `src/modules/jobs-assignment.js`, `src/modules/jobs-form.js` i `src/App.jsx`, usuwając nieużywaną ścieżkę mailową
- usunięto plik backendowy `api/send-assignment-email.js`, bo nie jest już potrzebny w aktualnym przepływie aplikacji

## 5.94
- przyspieszono zapis edycji montażu: aplikacja nie czeka już na wysyłkę maili i pushy o nowym przypisaniu przed zamknięciem okna edycji
- zapis przypisań w `src/modules/jobs-form.js` działa teraz różnicowo: usuwa tylko odpięte osoby i dodaje tylko nowe, zamiast kasować i tworzyć cały `job_access` od zera
- dodano bezpieczne uruchamianie powiadomień w tle z logowaniem błędów, żeby ewentualny problem z mailem albo pushem nie blokował użytkownikowi zapisu zmian

## 5.93
- ograniczono automatyczne odświeżanie danych: usunięto agresywny polling co 2 sekundy, zostawiono realtime + odświeżanie po `focus` i `visibilitychange`, a fallback polling działa teraz co 30 sekund
- naprawiono wywołanie `refreshAll(sessionUser, true)` w `src/modules/photos.js`, przekazując poprawny obiekt opcji `refreshAll(sessionUser, { silent: true })`
- dodano pełniejsze sprawdzanie błędów w `src/modules/notifications.js`, żeby błędy zapisu i oznaczania powiadomień nie ginęły po cichu
- lekko odchudzono `refreshAppData()` przez wydzielenie pomocniczych kroków pobierania profilu, zespołu, zleceń i danych powiązanych bez zmiany działania aplikacji
- uporządkowano `README.md`: usunięto zduplikowany wpis modułu zleceń i dopisano standard wydania nowej wersji oraz paczkowania ZIP

## 5.92
- przyspieszono logowanie, bo aplikacja po poprawnym haśle nie czeka już na pełne dociągnięcie wszystkich danych z Supabase przed przejściem dalej
- po zalogowaniu pokazuje się teraz krótki ekran `Logowanie zakończone. Trwa ładowanie danych...`, zamiast sprawiać wrażenie, że przycisk `Zaloguj` nie działa
- zmniejszono ryzyko wielokrotnych kliknięć `Zaloguj` na mobile, bo ciężkie odświeżanie danych dzieje się już w tle po udanym logowaniu

## 5.91
- wyciszono surowy komunikat `TypeError: NetworkError when attempting to fetch resource` i zastąpiono go czytelniejszym tekstem o chwilowym problemie z połączeniem
- odświeżanie danych korzysta teraz ze starych danych `profiles` i `notifications`, gdy Supabase chwilowo zwróci błędy 502/503/504, zamiast od razu rozbijać widok czerwonym paskiem
- usunięto automatyczny zapis subskrypcji push przy każdym odczycie statusu i dodano blokadę/cooldown dla `push_subscriptions`, żeby przy 403 nie spamować requestami

## 5.90
- ukryto techniczną diagnostykę push pod przyciskiem `Push`; panel pokazuje już tylko status i przycisk włączania/wyłączania
- dodano pole `Data montażu` do formularza dodawania i edycji zlecenia oraz do karty klienta w szczegółach zlecenia
- dodano plik `installation-date.sql` do Supabase, żeby dodać kolumnę `installation_date` w tabeli `jobs`

## 5.89
- dodano pełną konfigurację PWA dla iPhone/Safari: `public/manifest.webmanifest`, `display: standalone`, `start_url`, `scope`, `theme-color` oraz meta tagi Apple w `index.html`, żeby aplikacja z ekranu głównego była rozpoznawana jako właściwa web app
- rozbudowano diagnostykę push w panelu użytkownika: status pokazuje teraz także przyczynę niedostępności, m.in. HTTPS, Service Worker, Push API, zgodę na powiadomienia i tryb uruchomienia z ikony na iPhonie
- poprawiono logikę wykrywania wsparcia push na iOS, tak żeby aplikacja odróżniała zwykłą kartę Safari od uruchomienia z ikony na ekranie głównym

## 5.88
- Naprawiono znikające ikony statusów w desktopowym górnym pasku po ostatnich zmianach nagłówka.
- Obrazy statusów są teraz importowane do bundla Vite zamiast ładowane z publicznej ścieżki, więc po deployu ścieżki ikon są stabilne.

## 5.86
- desktop: dodatkowo zwężono pole `Filtruj`, panel `Push` i pole użytkownika, żeby dolny pasek mieścił się w jednej linii
- desktop: status push został skrócony do `Push aktywne` / `Push nieaktywne`, żeby odzyskać miejsce na nazwę użytkownika

## 5.85
- desktop: zmniejszono panel push oraz pole użytkownika w dolnym pasku nagłówka
- desktop: `Filtruj`, `Push` i zalogowany użytkownik mieszczą się teraz w jednej linii
- desktop: zachowano pełną szerokość pola filtra, a elementy po prawej są bardziej kompaktowe

## 5.84
- poprawiono miganie dolnego panelu szczegółów na mobilnym koncie pracownika w zakładce `W trakcie`: podczas otwartego szczegółu zlecenia wyłączono cykliczne odświeżanie co 2 sekundy, żeby widok nie resetował się i nie przeładowywał danych klienta
- zachowano odświeżanie przez realtime, focus okna i zmianę widoczności, więc dane nadal odświeżają się bez ręcznego przeładowania

## 5.83
- poprawiono autoryzację wywołania Edge Function `send-assignment-push`: dodano `supabase/config.toml` z `verify_jwt = false`, żeby bramka Supabase nie odrzucała żądania błędem `Invalid JWT`, a autoryzacja administratora była sprawdzana już wewnątrz funkcji
- dopisano lepszy log błędu HTTP po stronie frontendu przy nieudanym wywołaniu push, żeby łatwiej było diagnozować problemy po przypisaniu montera

## 5.82
- poprawiono wywołanie push po przypisaniu montażu: aplikacja wywołuje Edge Function bezpośrednio przez fetch z tokenem sesji administratora
- dodano lepsze logowanie diagnostyczne w Edge Function `send-assignment-push`
- dodano wpisy `skipped` do `push_delivery_log`, gdy użytkownik nie ma aktywnej subskrypcji

## 5.81
- wdrożono push powiadomienia webowe dla przypisań montaży: dodano frontend obsługi subskrypcji, service workera i przycisk włączania powiadomień
- dodano backendową Edge Function `supabase/functions/send-assignment-push/index.ts` oraz plik `push-notifications.sql` do konfiguracji tabel i RLS w Supabase
- przypisanie montera wysyła teraz nie tylko mail, ale też próbę wysłania push do aktywnych subskrypcji przypisanych pracowników

## 5.80
- rozdzielono `src/modules/jobs-data.js` na `src/modules/jobs-fetch.js`, `src/modules/jobs-crud.js` i `src/modules/jobs-form.js`
- `src/modules/jobs.js` oraz `src/App.jsx` korzystają teraz z cieńszej warstwy eksportów, a odpowiedzialności za pobieranie danych, CRUD i obsługę formularza są rozdzielone
- uzupełniono `README.md`, żeby opisywał nowy podział modułów zleceń bez zmiany działania aplikacji

## 5.79
- rozbito `src/modules/jobs.js` na mniejsze moduły: `src/modules/jobs-data.js`, `src/modules/jobs-comments.js`, `src/modules/jobs-assignment.js` i `src/modules/jobs-selectors.js`
- `src/App.jsx` korzysta teraz bezpośrednio z nowych modułów, więc odpowiedzialności za zlecenia, komentarze, przypisania i selektory są wyraźniej rozdzielone
- `src/modules/jobs.js` został zostawiony jako cienki plik zbiorczy eksportów, żeby dalej mieć jedno miejsce wejścia do modułu zleceń

## 5.78
- rozdzielono logikę z `src/App.jsx` na moduły `src/modules/auth.js`, `src/modules/jobs.js`, `src/modules/photos.js` i `src/modules/notifications.js`
- dodano `src/lib/supabase.js`, żeby konfiguracja klienta Supabase nie była już trzymana bezpośrednio w głównym komponencie aplikacji
- `src/App.jsx` został odchudzony i pełni teraz głównie rolę spinającą stan, efekty i widoki, bez mieszania całej logiki biznesowej w jednym pliku

## 5.77
- `README.md` został uzupełniony o krótką mapę akcji biznesowych pokazującą, gdzie w kodzie są obsługiwane logowanie, dodanie i edycja zlecenia, usuwanie zdjęcia oraz tworzenie powiadomień
- dokumentacja wskazuje teraz szybkie punkty wejścia do najważniejszych akcji operacyjnych w `src/App.jsx`, `AuthScreen.jsx`, `JobFormModal.jsx` i `JobDetailsPanel.jsx`
- uporządkowano dokumentację techniczną bez zmiany działania aplikacji

## 5.76
- `README.md` został uzupełniony o krótką sekcję architektury danych opisującą źródła i przepływ danych dla ról użytkowników, zleceń, zdjęć i powiadomień
- dokumentacja wskazuje teraz główne miejsca w kodzie odpowiedzialne za pobieranie danych w `src/App.jsx` oraz za ich prezentację w panelach i tabeli desktopowej
- uporządkowano dokumentację techniczną bez zmiany działania aplikacji

## 5.75
- release ZIP nie dodaje już pustego katalogu `docs/`, bo skrypt paczkowania pomija wpisy katalogów i wyklucza cały `docs`
- `README.md` został uzupełniony o krótką sekcję struktury komponentów, w tym `src/components/modals/*`
- uporządkowano dokumentację techniczną projektu bez zmiany działania aplikacji

## 5.74
- przeniesiono roboczy plik `desktop_table_preview.html` do katalogu `docs/preview/desktop_table_preview.html`
- uporządkowano strukturę projektu, żeby pliki podglądu nie leżały już w katalogu głównym aplikacji
- zaktualizowano release ZIP tak, żeby katalog `docs/preview` nie trafiał do paczki do podmiany

## 5.73
- skrócono `README.md` do zasad projektu, aktualnej wersji, komend i informacji technicznych
- usunięto z `README.md` rozproszoną historię zmian, żeby nie dublowała `CHANGELOG.md`
- pełna historia wersji pozostaje teraz wyłącznie w `CHANGELOG.md`

## 5.72
- uporządkowano `CHANGELOG.md` do jednego spójnego nagłówka i jednej chronologicznej listy wersji
- usunięto zduplikowany nagłówek `# CHANGELOG` i scalono rozjechane sekcje historii zmian
- zachowano dotychczasową historię wersji od `5.51`, ale w czytelnym, jednolitym układzie

## 5.71
- desktop: reguły badge'y dla kolumny `Monter` zostały przeniesione do wspólnej konfiguracji `desktop-jobs-table.columns.jsx`
- desktop: szerokość rzędu badge'y, zawijanie, odstępy oraz rozmiar badge'y są teraz sterowane z jednego miejsca razem z resztą modelu tabeli
- `src/styles/desktop-jobs-table.css` pobiera teraz z konfiguracji także layout badge'y montera, więc kolejne poprawki nie będą już rozrzucane między CSS i React

## 5.70
- desktop: do konfiguracji `src/components/desktop-jobs-table.columns.jsx` dodano ustawienia wewnętrznych wrapperów kolumn: `contentJustifyContent`, `contentAlignItems`, `contentTextAlign`, `contentWidth`, `contentMinWidth`, `contentMaxWidth` i `contentMinHeight`
- renderery komórek korzystają teraz ze wspólnego wrappera `.desktopCellContent`, więc `Status`, `Adres`, `Monter` i `Data` są sterowane deklaratywnie z jednego miejsca
- `src/styles/desktop-jobs-table.css` pobiera teraz z konfiguracji także układ wewnętrznych kontenerów, a nie tylko szerokości i padding

## 5.69
- desktop: do konfiguracji `src/components/desktop-jobs-table.columns.jsx` dodano także `textAlign`, `whiteSpace` i `paddingInlineStart` / `paddingInlineEnd` dla każdej kolumny
- `DesktopJobsTableHeader.jsx`, `DesktopJobsTableRow.jsx` i `DesktopJobsTableColGroup` oznaczają teraz kolumny przez `data-column`, dzięki czemu CSS przypina się do wspólnej konfiguracji zamiast do kolejności `nth-child`
- `src/styles/desktop-jobs-table.css` korzysta teraz z tych samych zmiennych layoutu co React, więc szerokości, wyrównania, zawijanie tekstu i padding są sterowane z jednego miejsca

## 5.68
- desktop: model szerokości kolumn został przeniesiony do wspólnej konfiguracji `desktop-jobs-table.columns.jsx`
- tabela ustawia teraz szerokości przez wspólne zmienne CSS generowane z konfiguracji, więc React i CSS korzystają z jednego źródła prawdy

## 5.67
- desktop: komponent wiersza tabeli został podpięty pod tę samą wspólną konfigurację kolumn co nagłówek
- desktop: renderowanie komórek jest teraz sterowane z `desktop-jobs-table.columns.jsx`, co upraszcza zmianę kolejności pól i przyszłe ukrywanie kolumn

## 5.66
- wydzielono osobny plik `src/components/desktop-jobs-table.columns.jsx` z konfiguracją kolumn desktopowej tabeli
- `DesktopJobsTableHeader.jsx` pobiera teraz definicje kolumn z osobnego pliku, co upraszcza utrzymanie nazw, szerokości i sortowania
- przygotowano jedno wspólne miejsce pod dalszą rozbudowę konfiguracji kolumn

## 5.65
- wydzielono osobny komponent `src/components/DesktopJobsTableRow.jsx` dla pojedynczego wiersza desktopowej tabeli
- logika renderowania klienta, statusu, adresu, montera i daty została przeniesiona z `JobsPanel.jsx` do osobnego komponentu
- `JobsPanel.jsx` został uproszczony, bo składa teraz desktopowy widok listy z nagłówka, wiersza i osobnych styli

## 5.64
- wydzielono osobny komponent `src/components/DesktopJobsTableHeader.jsx` dla nagłówka desktopowej tabeli
- konfiguracja kolumn desktopowych jest teraz utrzymywana w jednym pliku razem z obsługą sortowania
- `JobsPanel.jsx` został uproszczony, bo renderuje gotowy komponent nagłówka i gotowy `colgroup`

## 5.63
- wydzielono osobny plik `src/styles/desktop-jobs-table.css` tylko dla desktopowego layoutu tabeli zleceń
- usunięto z `src/styles.css` sekcję stylów tabeli desktopowej, żeby nie mieszała się z resztą styli aplikacji
- `src/main.jsx` importuje teraz osobny plik stylów dla tabeli desktopowej, co ułatwia dalsze poprawki i zmniejsza ryzyko nadpisań

## 5.62
- desktop: nagłówek kolumny `Instalatorzy` w tabeli został zmieniony na `Monter`
- skrócono nazwę kolumny, żeby była czytelniejsza i zajmowała mniej miejsca

## 5.61
- desktop: w kolumnie `Instalatorzy` badge instalatorów mogą teraz zawijać się do drugiego rzędu
- desktop: trzeci i kolejni instalatorzy pokazują się pod spodem zamiast rozszerzać układ w poziomie

## 5.60
- naprawiono pozycję dolnej linii w kolumnie `Data` w desktopowej tabeli
- komórka daty znów zachowuje się jak zwykła komórka tabeli, a samo wyśrodkowanie jest robione wewnętrznym wrapperem

## 5.59
- desktop: naprawiono widoczność kolumny `Data` w tabeli zleceń
- desktop: tabela ma teraz stałe szerokości dla `Status`, `Instalatorzy` i `Data`, żeby nic nie ucinało prawej strony
- desktop: `Adres` dalej bierze resztę miejsca, ale już nie wypycha daty poza widok

## 5.58
- desktop: uporządkowano layout tabeli zleceń w jednej dedykowanej sekcji CSS
- desktop: usunięto rozproszone i konfliktujące reguły dla `.desktopJobsTable`
- desktop: szerokości, wyrównania i pionowe pozycjonowanie tabeli są teraz utrzymywane w jednym miejscu

## 5.57
- desktop: wyrównano pionowo zawartość wierszy tabeli zleceń
- desktop: `Status`, `Adres`, `Data` i `Instalatorzy` są ustawione w jednej osi optycznej

## 5.56
- desktop: wyśrodkowano kolumnę `Adres` w tabeli zleceń
- desktop: nagłówek i zawartość `Adres` są teraz centrowane

## 5.55
- desktop: naprawiono realne zwężenie kolumny `Status` w tabeli zleceń
- desktop: `Status` jest teraz liczony praktycznie do szerokości badge'a
- desktop: `Adres` dostaje odzyskane miejsce po zwężeniu `Status`
- dodano `README.md`
- dodano `CHANGELOG.md`
- dodano `verify:release`

## 5.51
- wersja bazowa otrzymana do dalszych zmian

## 6.47
- Moduł SMS: po wysyłce rekord znika z listy klientów do obsługi, jeśli status jest wysłano lub doręczono.
- Licznik „Do przypomnienia dziś” nie zlicza już klientów po udanej wysyłce.
- Historia wysyłek otwiera się automatycznie po wysyłce i pokazuje tylko status oraz błąd.
- Status provider_sent wyświetla się jako „wysłano”.

## 7.07
- SMS: po wysłaniu klient znika z listy bieżącej dla danego cyklu.
- SMS: licznik 'Klienci na liście' jest klikalny i przewija do tabeli kolejki.
- SMS: ręczna wysyłka przekazuje reminder_cycle i reminder_due_date, żeby nie wracać na listę po wysłaniu.
