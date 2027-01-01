## Aktualna wersja
- 15.85

WAWIS 13.62: pilna naprawa zapisu zdjęć i tabliczek na iPhonach z lokalną bazą zdjęć v4 (pozostałość po wycofanych 13.42–13.48). Aplikacja otwiera bazę v3, v4 i przyszłe bez obniżania wersji, pokazuje „Zapisano na telefonie” tylko po rzeczywistym zapisie, nie zawiesza się przy zablokowanej bazie wstrzymuje stare zdjęcia z 22.10 do decyzji użytkownika („Wyślij stare zdjęcia” / „Usuń stare zdjęcia”) i oferuje akcję „Napraw kolejkę zdjęć” (wyłącznie po potwierdzeniu; usuwa tylko niewysłane zdjęcia z telefonu). Bez zmian backendu i transportu uploadu.

WAWIS 13.60: Faktury weryfikowane po numerze i identyfikatorze, bez porównania nabywcy, z bezpiecznym kojarzeniem po OID lub unikalnej nowej fakturze w oknie wystawienia. Ręczne powiązanie po numerze dopuszcza inne dane nabywcy, lecz nie cudze OID i nie niewystawione dokumenty.

WAWIS 13.59: prawdziwa poprawka kompaktowego okna „Protokół podpisany” na iPhonie. Usunięto zależność tego jednego okna od współdzielonych klas i zewnętrznego CSS; layout, odstępy i dwa przyciski w jednym rzędzie są teraz narzucone wprost w komponencie. Playwright sprawdza geometrię przy szerokości iPhone 14 i 320 px, także przy symulacji konfliktowych starych reguł. Bez zmian logiki i backendu.


WAWIS 13.58: zmniejszono wyłącznie okno przypomnienia po podpisanym protokole na iPhonie (Administrator i Pracownik). Komunikat skrócono do „Wszystko gotowe. Zakończyć montaż?”, przyciski „Jeszcze nie” i „Zakończ montaż” są zawsze obok siebie, min. 44 px wysokości. Wspólne inne modale, walidacje i zapis niezmienione.


WAWIS 13.57: poprawiono przypomnienie o zakończeniu montażu po podpisanym protokole na mobilnym koncie Administrator (w 13.56 było dostępne tylko dla Pracownika). Po zapisaniu i zamknięciu podpisanego PDF zarówno Administrator, jak i Pracownik zobaczą „Jeszcze nie” oraz „Zakończ montaż”. Nie następuje automatyczne zakończenie. Pozostałe walidacje niezmienione.


WAWIS 13.56: po skutecznym zapisaniu podpisanego protokołu, przy powrocie do montażu pracownik dostaje opcjonalne pytanie „Czy chcesz teraz zakończyć montaż?” z przyciskami „Jeszcze nie” i „Zakończ montaż”. Nie ma automatycznego zakończenia; wybór zakończenia wykorzystuje dotychczasowe walidacje serwerowe. Przypomnienie jest jednorazowe i nie pokazuje się po ponownym otwarciu starego PDF.


WAWIS 13.55: poprawka zapisywania tabliczek na iPhone po chwilowej przerwie LTE lub przekroczeniu czasu weryfikacji. Automatyczny powtórny odczyt stanu serwera, wznowienie tylko niepotwierdzonych plików po niezmiennej tożsamości uploadu, ochrona przed duplikatem; przy braku odpowiedzi zachowany formularz i zdjęcia w kolejce offline. Zabezpieczona kontrola wszystkich JW/JZ i podpisanego protokołu pozostaje. Bez zmian w Fakturowni, Supabase Edge, płatnościach i PDF.

WAWIS 13.53: Fakturownia — bezpieczne ręczne powiązanie wystawionej faktury przez ID z jej adresu (`ID:584755572`), gdy zapytanie po wydrukowanym numerze nie zwraca dokumentu. Serwer pobiera fakturę po ID i weryfikuje numer, VAT/status, identyfikator klienta zapisany przy otwarciu wystawiania, NIP nabywcy, przypisanie OID do montażu oraz unikalność powiązania. Bez ponownego wystawienia faktury. Kod funkcji Supabase zsynchronizowany z aktywną wersją 21, tak by nie cofnąć poprawek istniejących wyłącznie w produkcji.

WAWIS 13.52: naprawa błędnego początku rysowania podpisu po obróceniu iPhone'a. Canvas automatycznie dopasowuje bitmapę do aktualnej szerokości i wysokości (ResizeObserver + orientationchange/resize), zabezpiecza pierwszy dotyk i zachowuje już narysowany tusz przy zmianie rozmiaru. „Wyczyść podpis” nadal świadomie usuwa kreski. Bez zmian w protokołach PDF, danych, offline ani OCR.


WAWIS 13.51: tylko mobilny ekran podpisu w poziomie — mniejsze i węższe przyciski (44 px), ciaśniejszy nagłówek i odstępy, większa przestrzeń na podpis. Układ pionowy pozostaje bez zmian. Bez zmian generowania PDF, OCR/AI, offline, płatności, Supabase i zdjęć.

WAWIS 13.50: poprawa orientacji podpisu klienta na protokole PDF. Podpisy pionowe są obracane automatycznie, a przed zapisem można sprawdzić podgląd i ręcznie wybrać obrót w prawo/lewo lub bez obrotu. Oryginalny PNG podpisu w Supabase Storage pozostaje niezmieniony. Dla istniejących podpisanych protokołów działa ponowne wykorzystanie zapisanego podpisu zgodnie z dotychczasowymi zabezpieczeniami. Bez zmian w offline 13.49, OCR/AI, zdjęciach, płatnościach i backendzie.

WAWIS 13.38: w mobilnym Cenniku jeszcze niższe białe karty grup Rotenso — min. 44 px i padding pionowy 7 zamiast 9 px. Napisy 13 px, dwie skrócone etykiety Multi, liczniki, 36 cen i rozwijanie bez zmian.

WAWIS 13.37: skrócone opisy dwóch kart Hiro Multi do „Rotenso Hiro Multi Jedn. Zew.” i „Rotenso Hiro Imoto Multi Jedn. Wew.” — w jednej linii na iPhonie; ceny i nazwy źródłowe niezmienione. Pozostałe karty i menu bez zmian.

WAWIS 13.36: mobilny Cennik ma nieco niższe, ale nadal czytelne karty modeli i mniejsze przerwy między nimi. Rozmiar czcionki, pełne nazwy, odstępy wewnątrz tabel cenowych, menu, ceny oraz rozwijanie jednej grupy pozostają bez zmian.

WAWIS 13.35: mobilny Cennik wyświetla listę modeli zaraz pod menu bez osobnego nagłówka „Cennik”, tekstu informacyjnego i pola wyszukiwania. Nie zmieniają się ceny, odstępy między kartami, menu i automatyczne zwijanie innych modeli.

WAWIS 13.34: Cennik mobilny startuje z zamkniętymi wszystkimi grupami; kliknięcie jednej grupy zamyka poprzednią, ponowne kliknięcie zamyka aktywną. Bez zmian w cenach, VAT, wyszukiwaniu i menu.

WAWIS 13.33: nowy cennik Rotenso w mobilnej aplikacji dla administratora i pracowników (36 pozycji z DOCX, cena netto i automatyczne brutto 8%). Górne menu: administrator Montaże / Kontrahenci / Paliwo / Cennik w jednym rzędzie, pracownik Montaże / Paliwo / Cennik; napisy bez skracania. Bez zmian w desktopie i backendzie.

WAWIS 13.32: mobilny podgląd protokołu skraca model (bez kW i nawiasów), zmniejsza JZ/JW oraz wyświetla „Jednostka Z/W · urządzenie N” z osobnym, niezawijanym S/N. Rewizja widnieje tylko w nazwie modelu; PDF, podpis, PUSH i dane niezmienione.

WAWIS 13.31: w mobilnych szczegółach montażu tylko administrator widzi datę i godzinę ostatniej wersji protokołu; pracownik widzi wyłącznie potwierdzenie „Protokół zapisany”. Zapis, podpis oraz prywatne PUSH do administratora pozostają bez zmian.

WAWIS 13.30: wyłącznie administrator otrzymuje PUSH po pierwszym prawidłowym zapisie podpisanego protokołu, bez oczekiwania na zakończenie montażu. Zdarzenie jest wyzwalane przez bazę danych, nie przez aplikację pracownika; bez nowych komunikatów. Serwerowa weryfikacja tokenu, deduplikacja na montaż i urządzenie, ponawianie co trzy minuty do 48 godzin.



WAWIS 13.29: naprawa fałszywego konfliktu przy zapisie tabliczek i brakujących liczników dla zapisanych zdjęć w prywatnym storage. Kreator pobiera świeże dane urządzeń oraz zdjęcia z serwera; przy rzeczywistym konflikcie tych samych urządzeń nie nadpisuje zmian. Test: scripts/smoke-nameplate-concurrency-v1329.mjs.

WAWIS 13.25: desktop — naprawa wyścigu podczas logowania: spóźniony snapshot listy nie usuwa pobranych już zdjęć i komentarzy, a pominięte pierwsze ładowanie jest wznawiane bez przechodzenia do innego montażu. Gdy zapytanie nie odpowiada, twardy limit czasu gwarantuje zakończenie próby, ponowienie i czytelny komunikat „Ponów”. Zdjęcia, protokoły, baza danych i aplikacja mobilna bez zmian.

WAWIS 13.24: desktop — w sekcji „Zdjęcia montażu” przy braku fotografii wyświetlany jest tylko komunikat „Brak zdjęć”; komunikaty pustych tabel montaży mają czytelne wcięcie od lewej. Pozostałe funkcje bez zmian.

WAWIS 13.23: mobilny aktywny montaż (administrator i pracownik) pokazuje przycisk „Protokół” pod „Urządzenia/Tabliczki”. „Protokół” staje się aktywny dopiero po zsynchronizowaniu kompletu wymaganych tabliczek, a „Zakończ” dopiero po zapisaniu podpisanego protokołu. Administrator ma także kontrolę protokołu przy zmianie statusu. Desktop i dane bez zmian.

WAWIS 13.22: nowe podpisy protokołów są zapisywane w prywatnym magazynie i powiązane z wersją dokumentu. Korekta samego adresu może zachować podpis z pierwotną datą i adnotacją w PDF; dostępny jest przycisk Podpisz ponownie. Istotne zmiany wymagają nowego podpisu. Poprzednie wersje PDF pozostają do pobrania. Protokoły sprzed 13.22 pozostają bez zmian i nie mają automatycznie odzyskanego podpisu.

WAWIS 13.21: mobilny formularz nowego montażu zapisuje komentarz administratora do jobs.admin_note (sekcja Komentarz administratora); komentarz pracownika nadal trafia do sekcji Komentarze i pytania. Wpis ręczny i głosowy, bez powielania; edycja istniejącego montażu i desktop bez zmian.

WAWIS 13.20: desktopowe listy W trakcie, Niezrealizowane i Zakończone pokazują miejscowość, ulicę i numer bez kodu pocztowego; pełne dane pozostają zapisane, widok Nowe i mobile bez zmian.


WAWIS 13.19: minimalnie zmniejszono pionowe odstępy w mobilnej edycji montażu administratora (8 → 6 px; na wyższych iPhone’ach 10 → 8 px). Pole komentarza 120/128 px, czcionki, pozostałe pola, mikrofon i data bez zmian. Testy 390×700, 402×740, 390×844, 430×932.

WAWIS 13.18: mobilna edycja istniejącego montażu administratora — pole komentarza mniejsze o około jeden wiersz (140 → 120 px; na wyższych iPhone'ach 148 → 128 px), odstępy 8/10 px bez zmian. Małe ekrany nadal można przewijać; przycisk zapisu ma pozostać widoczny i klikalny. Testy 390×700, 402×740, 390×844, 430×932.

WAWIS 13.17: po porównaniu ze sprawdzonym formularzem dodawania przywrócono większe odstępy (minimum 8 px) i komentarz (140 px) w edycji administratora również na krótszych viewportach iPhone PWA. Krótkie ekrany przewijają formularz, bez wpływu na nowy montaż. Testy 390×700, 402×740, 390×844, 430×932.

WAWIS 13.16: poprawka nadpisującej reguły kompaktowej mobilnej edycji administratora, która na wysokości 741–860 px ukrywała wizualne zmiany wersji 13.15. Pole komentarza 140 px i odstępy 9 px na 390×844, zachowanie kompaktowe poniżej 741 px, testy geometrii i kliknięcia zapisu.

WAWIS 13.15: powiększono odstępy między polami edycji istniejącego montażu administratora z 7 do 10 px i pole komentarza ze 124 do 148 px na wysokich iPhone’ach. Krótsze ekrany zachowują kompaktowe bezpieczne odstępy, datę, mikrofon i zapis; dodano kontrolę geometrii Playwright 430×932. Pracownik, formularz dodawania, desktop i dane bez zmian.

WAWIS 13.14: w mobilnej edycji montażu administratora usunięto przyciski „Wyczyść” obok daty i „Wyczyść komentarz” obok mikrofonu. Zwiększono odstępy i pole komentarza na wyższych ekranach; mniejsze iPhone’y zachowują dostępny zapis i przewijanie. Wybór daty, dyktowanie i zapis działają bez zmian. Nie zmieniono formularzy pracownika, tworzenia montażu ani desktopu.


WAWIS 13.13: formularz mobilnej edycji administratora ma spójne z dodawaniem pola 36 px, czcionkę 13 px, promienie i rytm odstępów. Mikrofony w nagłówku i przy komentarzu mają taki sam szary znak wektorowy 16 px jak nowy montaż, bez ramki. Układ telefon/NIP, długa nazwa, data i zapis zachowane; E2E weryfikuje geometrię, oba mikrofony, dyktowanie i klikalność.

WAWIS 13.12: w mobilnym nowym montażu i dodawaniu klienta mikrofon przy „Komentarz” jest dyskretną, jednokolorową ikoną 16 px bez ramki (przycisk 28 px). Skrócono niepotrzebne odstępy nad komentarzem i przed zapisem; pole komentarza i logika dyktowania pozostają bez zmian. Dodano kontrole geometrii ikony i wiersza dla administratora i pracownika na iPhonie.

WAWIS 13.11: w mobilnym formularzu nowego montażu/nowego klienta przy „Komentarz” jest mały mikrofon. Działa identycznie jak dyktowanie komentarza administratora: podgląd nagrania, Zakończ nagrywanie, anulowanie i automatyczne dopisanie tekstu do zwykłego komentarza. Nie ogranicza miejsca w polu i działa dla obu ról.

WAWIS 13.10: usunięto zdublowany przycisk „···” z mobilnych kart montaży oraz powiązany panel szybkich działań. Telefon i nawigacja pozostają pod gestem w lewo, a Tabliczki i Protokół pod gestem w prawo. Rozwijanie szczegółów na dotknięcie karty pozostaje płynne jak w 13.09. Bez zmian Supabase, OCR, PDF, ról i desktopu.

WAWIS 13.09: płynne rozwijanie **całych szczegółów montażu pod kartą klienta na liście**, a nie tylko sekcji wewnętrznych. Dodano dwukierunkową animację wysokości (0,52 s), lekkie przesunięcie i stopniowe pojawianie/zamykanie. Zamknięcie karty nie odmontowuje już natychmiast szczegółów, lecz kończy animację przed usunięciem z DOM. Zachowano gesty, przyciski, prawa, urządzenia, OCR i protokoły oraz obsługę iOS „Ogranicz ruch”.

WAWIS 13.08: wyraźniej płynne rozwijanie i zwijanie mobilnych sekcji montażu. Czas zmiany wysokości wydłużony z 0,26 do 0,44 sekundy, dodano delikatne przesunięcie i zanikanie zawartości oraz obrót strzałek. Karty montażu mają spokojniejsze wejście. Nie zmieniono logiki montaży, gestów kart, uprawnień, formularza urządzeń, OCR ani PDF; ustawienie iOS „Ogranicz ruch” nadal respektowane.

WAWIS 13.07: na mobilnych kartach montaży przycisk „···” otwiera wysuwany od dołu panel szybkich działań: telefon, nawigacja, tabliczki, protokół i szczegóły. Panel respektuje status zlecenia i uprawnienia pracownika. Sekcje urządzeń, zdjęć, komentarzy, notatek i monterów rozwijają się i zwijają płynnie; zachowane są gesty kart, kontrola niezapisanych danych i obsługa iPhone. Bez zmian backendu, OCR, PDF, ról i desktopu.

WAWIS 13.06: poprawiono zamykanie mobilnego kreatora urządzeń i tabliczek. Potwierdzenie odrzucenia niezapisanych zmian pojawia się ponad kreatorem, a nie pod nim. Działa zarówno wejście z gestu w prawo, jak i zwykłe Tabliczki; testy sprawdzają strzałkę, Zamknij i klikalność potwierdzenia na iPhonie. Bez zmian OCR, danych, uprawnień i desktopu.

WAWIS 13.05: gest mobilnej karty w prawo odsłania Tabliczki i Protokół. Tabliczki wykorzystują obecny formularz po bezpiecznym dociągnięciu danych urządzeń; Protokół wykorzystuje obecny modal po odczycie zapisanych danych. Uprawnienia i dostępność zależna od statusu są zachowane. Gest w lewo (Telefon/Nawiguj), zwykły tap i scroll w pionie działają bez zmian; bez zmian backendu i desktopu.

WAWIS 13.04: mobilne karty montaży przesuwane w lewo odsłaniają „Zadzwoń” i „Nawiguj”, jeżeli dostępne są telefon i adres. Przesunięcie w prawo chowa akcje, pionowe przewijanie działa jak dotychczas, a zwykłe tapnięcie rozwija szczegóły. Brak operacji na danych/statusach, bez zmian desktopu, Supabase, ról, OCR i protokołów. Wprowadzono testy E2E dla obu ról.

WAWIS 13.03: mobilna edycja administratora — mikrofon obok nagłówka „Komentarz administratora” uruchamia sesję dyktowania i dopisuje nowy tekst do istniejącego. Pole komentarza zwiększono z 104 do 108 px na standardowym iPhonie; na krótszych ekranach pozostaje 104 px z bezpiecznym przewijaniem. Pracownik, nowy montaż, desktop oraz reszta formularza bez zmian.

WAWIS 13.02: mobilna edycja administratora — tylko ikona mikrofonu w nagłówku (nadal dostępna głosowo i dla czytnika ekranu); długa nazwa klienta przechodzi automatycznie w dwa wiersze; telefon i NIP mają równe kolumny 50/50 z odstępem 8 px. Odstępy w pionie zwiększono do 3 px, a komentarz administratora pozostał czytelny na wysokości 104 px, z bezpiecznym przewijaniem na mniejszych ekranach. Nowe E2E weryfikuje geometrię, dostępność mikrofonu, dwuwierszową nazwę i brak kolizji. Pracownik, nowy montaż i desktop bez zmian.

WAWIS 13.01: jednookienkowa mobilna edycja montażu administratora na typowym iPhonie: nagłówek, Wprowadź głosowo i Zamknij w jednym wierszu; Telefon i NIP obok siebie, mniejsze pola 32 px, czcionka 13 px, krótsze odstępy i wyższy komentarz administratora 104 px (poprzednio 54 px). Zapis pozostaje na końcu widoku, a na mniejszych ekranach formularz można przewijać. Test Playwright kontroluje rozmiar komentarza, wyrównanie nagłówka i zamknięcia oraz widoczność przycisku zapisu w jednym ekranie.

WAWIS 13.00: na iPhonie edycja montażu administratora ma czcionkę pól 14 px zamiast 16 px, wysokość 34 px zamiast 38 px i odstępy 4 px zamiast 5 px. Nagłówek, przyciski, status, adres, data i komentarz administratora też są wizualnie mniejsze. Playwright mierzy faktyczną wysokość i font każdego typu pola; nie zmieniono funkcji, pracownika ani desktopu.

WAWIS 12.99: realnie zmniejszone pola w mobilnej edycji administratora (38 px) i przerwy (5 px), również Zamknij i Wprowadź głosowo. Test Playwright mierzy faktyczne wysokości i odstępy na symulowanym iPhonie; wcześniejsze 12.98 sprawdzało wyłącznie obecność stylów. Konto pracownika, formularz tworzenia i desktop bez zmian.

WAWIS 12.98: w mobilnej edycji montażu administratora zmniejszono wysokość pól do 44 px oraz pionowe odstępy do 7 px. Przyciski i marginesy także są bardziej zwarte. Zachowano 16-pikselowy tekst pól, natywny wybór daty iOS oraz osobne style pracownika, tworzenia montażu i desktopu.

WAWIS 12.97: mobilna edycja administratora ma wyśrodkowaną datę montażu (natywny kalendarz iOS bez zmian), bez sekcji „Urządzenia w montażu” i „Instalatorzy (opcjonalnie)”. Osobny przycisk Tabliczki/kreator urządzeń, zapis danych i przypisania monterów pozostają aktywne. Formularz pracownika i desktop niezmienione.

WAWIS 12.96: w mobilnym formularzu Edytuj montaż pracownika data jest naprawdę wyśrodkowana pionowo i poziomo. Na iPhonie nakładka tekstowa pokazuje wartość daty, a pełnowymiarowe natywne pole pozostaje klikalne (systemowy wybór daty iOS). Wyczyść i zapis nadal działają. Administrator i formularz dodawania montażu bez zmian.

WAWIS 12.95: mobilna edycja pracownika jest bardziej zwarta; przyciski w szczegółach montażu pracownika mają dwie uporządkowane kolumny. Administrator zachowuje dotychczasowy układ. W protokole obie role widzą krótszy opis wyboru płatności.

Wersja 12.94: poprawiony start WAWIS na iPhonie przy wolnej odpowiedzi Supabase. Potwierdzony przez bazę profil jest pobierany równolegle z listą montaży, więc powolne pobieranie zleceń nie blokuje wejścia do aplikacji. Przy braku potwierdzonego profilu ekran pozostaje bezpiecznie zablokowany, ale po 7 sekundach pokazuje jasny komunikat i przycisk ponowienia bez wylogowania. Cache-first, uprawnienia oraz kolejki offline pozostają bez zmian. Dodano trwały test obu kolejności odpowiedzi i timeoutu profilu.

Wersja 12.93: w mobilnych szczegółach montażu pole ADRES ma etykietę z lewej strony i wartość wyrównaną do prawej w tym samym wierszu. Długi adres zawija się po prawej i nie ucina numeru, zachowując przejście do Google Maps. Testy regresji sprawdzają geometrię i brak zmian w sąsiednich polach.

Wersja 12.92: testy dwóch sesji PostgreSQL 16 korzystają z publicznego mirrora obrazu, aby unikać limitów Docker Hub, bez obniżania wymagań CI. Na mobilnych kartach montaży długie nazwy klientów z jednoznaczną nazwą handlową w cudzysłowie lub nawiasie są skracane (np. ELEKTROMAT); pozostałe ograniczamy do dwóch linii i skracamy wyłącznie formy prawne. Pełna nazwa nadal pozostaje w danych, szczegółach, protokołach i fakturach. Dodano testy jednostkowe, smoke i Playwright na iPhonie.

Wersja 12.91: w mobilnych szczegółach montażu pełny adres jest wyświetlany pod etykietą ADRES i zawija się na kilka linii bez wielokropka ani zmniejszania czcionki. E-mail, telefon, data i otwieranie Google Maps pozostają bez zmian. Dodano regresje smoke i Playwright dla długich adresów.

Wersja 12.90: w mobilnych kartach montaży i w polu ADRES wyświetlamy miejscowość oraz ulicę z numerem, bez kodu pocztowego. Pełny zapis adresu zachowano dla Google Maps, danych klienta, protokołów i faktur. Dodano regresję Playwright dla tego przypadku i zachowano dopasowanie długich adresów do szerokości telefonu.

Wersja 12.89: uogólniono zabezpieczenia graficzne dla wszystkich modułów. Zmiany CSS oraz współdzielone grafiki UI wymuszają testy E2E właściwego interfejsu (mobile/desktop). Scenariusze wizualne weryfikują geometrię i interaktywność przycisków, a klasyfikacja jest sprawdzana fail-closed w CI i Closure Gate. Bez zmian funkcjonalnych aplikacji i bazy.


Wersja 12.88: stała ochrona współdziałania modułów w automatycznych testach wydania. Zmiany elementów łączących moduły (w tym sam CSS kreatora i nakładek) dobierają testy konsumenckie i wymagane Playwright E2E zamiast ścieżki FAST/MICRO UI. Mapa: urządzenia↔zdjęcia/OCR, urządzenia↔protokół, klient↔faktura, SMS↔historia, zakończenie↔push. Dodatkowe regresje i kontrola GO/NO-GO; bez zmian działania aplikacji.


Wersja 12.87: ekran kadrowania tabliczki na iPhonie ma jasne tło, biały nagłówek i stopkę oraz niebieski przycisk „Zapisz kadr”. Jedynie fragment zdjęcia poza ramką jest przyciemniony, aby kadr pozostał czytelny. Testy pilnują kolorów i zachowania przepływu do odczytu OCR. Bez zmian logiki OCR/AI i danych.


Wersja 12.86: naprawiono niewidoczne okno weryfikacji tabliczki po kadrowaniu zdjęcia na telefonie. Warstwa potwierdzania była pod modalem urządzenia (1300 < 9999), przez co wyglądało, jakby OCR w ogóle nie startował. Okno ma teraz wyższy poziom (13000) i jest renderowane przez React Portal bezpośrednio w document.body, poza przewijanym i przycinanym kreatorem. Testy smoke i Playwright sprawdzają jego rzeczywistą widoczność ponad kreatorem. Bez zmian w logice OCR/AI i Supabase; finalny test na fizycznym iPhonie pozostaje do wykonania.

Wersja 12.85: naprawiono ucinanie i poziome rozjechanie kreatora MULTI-SPLIT na iPhonie przy długich nazwach Mitsubishi. Karty JZ/JW oraz nagłówek i stopka mieszczą się na szerokości ekranu; zawartość przewija się pionowo wewnątrz okna. Test Playwright mierzy elementy przy szerokościach 375, 390 i 414 px.

Wersja 12.84: administrator może usunąć pojedynczą jednostkę JW z układu MULTI-SPLIT na desktopie i telefonie. Osobne potwierdzenie chroni JZ i pozostałe JW. Transakcyjna operacja w bazie zmienia numerację tabliczek i ręcznych potwierdzeń bez przenoszenia plików Storage. Zachowano minimum dwóch JW.

Wersja 12.83: WAWIS przekazuje do formularza nowej faktury Fakturowni domyślną ilość `1` w pierwszej pozycji obok istniejącej nazwy usługi i stawki VAT. Nie uzupełnia ceny ani wartości brutto; operator nadal wprowadza kwotę ręcznie. Bez zmian płatności, potwierdzania faktur i zabezpieczeń powiązania.

Wersja 12.82: Fakturownia — faktury firmowe z danymi nabywcy zaktualizowanymi przez GUS mogą być automatycznie potwierdzane mimo różnic w nazwie prawnej, adresie czy kodzie pocztowym, gdy dokładnie zgadza się prawidłowy NIP. Brak NIP-u, inny NIP, fałszywy klient Fakturowni i niejednoznaczny montaż wciąż powodują odmowę. Klienci prywatni nadal wymagają sprawdzenia nazwiska i adresu. Płatności bez zmian.

Wersja 12.81: Fakturownia — zwijane „Opcje awaryjne” zamiast dwóch przycisków podczas zwykłego wystawiania; po jednoznacznym automatycznym potwierdzeniu pomijamy wyszukiwanie dodatkowych faktur do ręcznego powiązania oraz zbędne zapytanie o zewnętrzną kartotekę klienta, jeśli jest on już zapamiętany podczas przygotowania dokumentu. Zabezpieczenia i płatności bez zmian.

Wersja 12.80: Fakturownia — po kliknięciu „Wystaw fakturę” WAWIS zapisuje na serwerze listę faktur istniejących przed wejściem do Fakturowni. Po powrocie (także po odświeżeniu) automatycznie potwierdza dokładnie jedną nową, wystawioną fakturę VAT po pełnej kontroli nabywcy, czasu, klienta i montażu. Gdy powiązanie jest niejednoznaczne, pokazuje przyczynę i zachowuje ręczną możliwość wyboru. Bez zmian w płatnościach.


Wersja 12.79: Fakturownia — naprawa blokady wyszukiwania istniejących faktur po braku external_id klienta. Backend odczytuje dane nabywcy z WAWIS i porównuje je z fakturą (nazwisko/nazwa, ulica i numer, miasto/kod, NIP). Brak zewnętrznego identyfikatora klienta nie zatrzymuje już przeszukiwania. Numer dokumentu bez OID jest proponowany do potwierdzenia przez administratora, z ponowną walidacją przy zapisie. Bez zmian w płatnościach.


Wersja 12.78: poprawka przyczyny braku automatycznego rozpoznania faktury w Fakturowni: po braku OID WAWIS pobiera wystawione faktury z ostatnich 30 dni przypisane do zweryfikowanej kartoteki klienta i pokazuje numery do jednoznacznego zatwierdzenia przez administratora. Automatyczny zapis jest zachowany wyłącznie przy pewnym dopasowaniu OID. Zablokowane dokumenty innego klienta, obce OID, duplikaty i dokumenty już powiązane. Płatności bez zmian.


Wersja 12.77: Fakturownia — konkretny komunikat po nieudanej weryfikacji OID, kontrolowane powiązanie wystawionej faktury po numerze, sprawdzanie tożsamości klienta po zaufanym external_id, blokady złego kontrahenta, obcego OID, nieprawidłowego rodzaju/statusu i duplikatu numeru; odrębny test regresji z mockiem API. Bez zmian w płatnościach. Test realnych nowo wystawianych faktur pozostaje EXTERNAL.

Wersja 12.76: pakiet 4 audytu Codexa C7–C10: rzeczywisty wynik odświeżania mobile, rozróżnienie pustego widoku od awarii telemetrii desktop, przedimportowy bezpieczny raport startu, agregaty synchronizacji bieżącego konta i ostrożne nazwy etapów PUSH. Bez nowego panelu, zmian SQL/Edge i bez rzeczywistych wysyłek.

Wersja 12.75: pakiet 3 audytu Codexa — Closure Gate: jedna autorytatywna lista obowiązkowych grup, pełny zestaw regresji dla zmian w samej bramce, objęcie mobile/desktop przez wspólne moduły, ścisłe dowody CI powiązane z SHA źródłowego PR oraz testy negatywne podszywania się pod inne grupy i commit. Zachowany szybki profil prostych zmian CSS.

Wersja 12.74: pakiet 2 audytu Codexa C3/C4 (P1): bezpieczny upsert diagnostyki pracowników z SELECT tylko własnych wpisów, trwała kolejka pojedynczych zdarzeń, ACK per ID bez nadpisywania podczas asynchronicznej odpowiedzi, najstarsze błędy wysyłane najpierw, ochrona niewysłanych błędów przed wypieraniem, licznik odrzuconych zdarzeń i jawny status błędu synchronizacji. Testy wykonawcze D2/D5/D8 oraz ochrona pakietu 1.

Wersja 12.73: pakiet 1 audytu Codexa C1/C2 (P0): bezpieczny schemat lokalnych zdarzeń diagnostycznych, usunięcie przechowywania swobodnych komunikatów i stack trace, izolacja logów między sesjami i kontami, bezpieczna likwidacja dawnych nieprzypisanych buforów; wykonywalne regresje desktop/mobile oraz testy negatywne D1/D3.

Wersja 12.72: poprawiono kody błędów Centrum Diagnostycznego mobile/desktop (bez danych klientów), w tym osobną identyfikację limitów PostgreSQL, problemów sieci i odświeżania. Zweryfikowano statusy automatycznych PUSH pracowników — brak potwierdzeń odbioru nadal wymaga sprawdzenia na urządzeniach.

Wersja 12.71: na iPhonie dotknięcie numeru wersji otwiera wbudowaną diagnostykę. Dostępne są raport, kolejka zdjęć i powrót do montaży; test push widoczny jest tylko administratorowi. Dodano test regresyjny nawigacji.

Wersja 12.68: PUSH weryfikuje odbiorcę względem aktualnych monterów i rezerwuje zdarzenie atomowo, żeby blokować równoczesne duplikaty. Zachowuje śledzenie dostarczenia i diagnostykę.

Wersja 12.67: zakończenie montażu wymaga osobnych modeli JW/JZ na poziomie bazy. Lista SMS pokazuje numer cyklu przypomnienia serwisowego bez zmiany harmonogramu wysyłki. Dodano behawioralny test regresyjny.

Wersja 12.66 zabezpiecza synchronizację klientów Fakturowni, chroni notatki administratora przed nadpisaniem z nieaktualnej sesji oraz dodaje identyfikator operacji dla dostaw paliwa do zbiornika.

Wersja 12.65 dodaje pełne śledzenie dostawy PUSH: backend zapisuje wysłanie do dostawcy, Service Worker potwierdza odebranie payloadu i osobno udane wyświetlenie powiadomienia. Potwierdzenia są zabezpieczone jednorazowym tokenem, którego w bazie nie zapisujemy w postaci jawnej. Awaria telemetrii nie blokuje samego PUSH-a.

Wersja 12.64 upraszcza mobilny panel administratora w module Paliwo: duży stan zbiornika jest zawsze widoczny, a „Wydano do aut”, „Dostawy + start” i „Dodaj dostawę” są schowane w rozwijanym bloku „Szczegóły zbiornika”. Linia „Liczenie od … · start 5000,00 l” nie jest pokazywana na mobile. Desktop pozostaje bez zmian funkcjonalnych.

Wersja 12.63 dodaje dostępny wyłącznie dla administratora licznik stanu zbiornika paliwa: stan początkowy 5000 l od 7.10.2026 09:57, automatyczne odejmowanie tankowań oraz dostawy/korekty administratora.




Wersja 12.59 skraca status SMS `pending_approval` do „Oczekuje” oraz naprawia fałszywy błąd `NOT_FOUND` przy usuwaniu pozycji z głównej kolejki SMS: identyfikator urządzenia/zlecenia nie jest już traktowany jak `sms_log.id`, a widok „Niewysłane” zachowuje własny prawidłowy identyfikator logu.

Wersja 12.58 domyka końcowy pakiet SMS i Closure Gate: otwarta historia jest odświeżana po retry/usunięciu z „Niewysłane”, walidator wymaga kompletnego zestawu komend i E2E, fresh rebuild obejmuje aktualne migracje, polityka release blokuje PENDING, a identyfikatory migracji 12.57 są zgodne z produkcyjnym rejestrem. Dodano też odtwarzalny dwusesyjny PostgreSQL harness dla claim/retry.

Wersja 12.57 wprowadza globalny Closure Gate dla całej aplikacji i domyka sześć znalezisk końcowego audytu SMS: wielokrotne retry, bieżący status próby, stabilną tożsamość klienta, pełną paginację zleceń, trwały komunikat częściowego usuwania oraz świeże ładowanie historii.
Wersja 12.41 wyrównuje górne odstępy sekcji w PDF protokołu: płatność, uwagi oraz informacje i ustalenia mają teraz taki sam oddech jak pozostałe bloki.

Wersja 12.40 dodaje do mobilnego protokołu opcjonalną uwagę. Pole jest domyślnie zwinięte, ma limit 300 znaków, zapisuje się razem z protokołem i trafia do PDF. Zmiana uwagi wymaga ponownego podpisu klienta.

Wersja 12.38 trzyma e-mail i telefon klienta w jednym wierszu w desktopowych szczegółach montażu. Pole e-mail elastycznie wykorzystuje wolne miejsce, a karta telefonu została zwężona, żeby kontakt nie łamał się na dwa rzędy. Mobile bez zmian funkcjonalnych.

Wersja 12.35 pozwala bezpiecznie ponowić SMS, który został przyjęty przez operatora, ale później oznaczony jako niedostarczony. Frontend pokazuje czytelniejszy status i właściwy błąd Edge Function. Na desktopie e-mail w karcie klienta wykorzystuje wolną szerokość, a telefon jest dosunięty do prawej. Produkcyjnie wyczyszczono też 757 starych widocznych pozycji „Niewysłane”.

Wersja 12.34 wyrównuje historię SMS w czytelną tabelę kolumnową i usuwa problem z uciekającym statusem oraz poziomym przewijaniem.\n\nWersja 12.33 zabezpiecza zbiorcze operacje SMS: zaznaczenie z nagłówka obejmuje tylko bieżącą stronę, usuwanie i wysyłanie mają osobne stany, operacje zbiorcze wymagają potwierdzenia, a backend blokuje zbyt duże usuwanie.\n\nWersja 12.32 naprawia usuwanie wpisów SMS. Błędny wpis z dowodem kontaktu z SMSAPI jest tylko wycofywany z aktywnej listy (historia operatora zostaje), a w zakładce „Niewysłane” można usuwać pojedyncze lub zaznaczone pozycje. Stan `dismissed` jest końcowy, więc wpis nie wraca po odświeżeniu.

Wersja 12.31 przenosi panel SMS testowego z głównego widoku przypomnień do zakładki „Szablony SMS”, żeby nie zajmował miejsca podczas codziennej pracy z kolejką. Sama wysyłka testowa działa bez zmian.

Wersja 12.30 dodaje administracyjny SMS testowy w module SMS. Numer podaje administrator, treść jest stała po stronie serwera, a wysyłka korzysta z tej samej funkcji i konfiguracji SMSAPI co zwykłe wiadomości. Test nie tworzy danych klienta, zlecenia ani logu przypomnienia serwisowego.

Wersja 12.29 domyka końcowy audyt SMS. Trzy współdzielone paginacje wywołują hooki React zawsze w tej samej kolejności, a fallback modułu urządzeń uruchamia się tylko dla rozpoznanego braku RPC lub tabeli zamiast ukrywać dowolny błąd zawierający słowa „column” albo „function”. Bez zmian bazy i Edge Functions.

Wersja 12.27 naprawia kolejkę SMS: przy technicznych duplikatach aplikacja zawsze wybiera aktualny rekord główny (`reminder_group_primary = true`), generator kolejki zachowuje tę samą zasadę, a kolumna statusu SMS na desktopie jest szersza. Zabezpieczenia przed ponowną wysyłką pozostają bez zmian.

Wersja 12.26 zmienia kolejność zakończenia montażu dla pracownika: protokół klienta jest dostępny już przy statusie „W trakcie”, musi zostać wypełniony, podpisany i zapisany przed zmianą statusu na „Zakończone”. Przycisk „Zakończ” pozostaje zablokowany bez zapisanego protokołu, a baza dodatkowo egzekwuje ten warunek przy bezpośredniej próbie zmiany statusu. Administrator zachowuje możliwość ręcznego zakończenia zlecenia bez protokołu. Dotychczasowy warunek kompletu tabliczek JW/JZ pozostaje bez zmian.

Wersja 12.25 naprawia desktopowy moduł SMS, który przy samym wejściu potrafił uruchamiać kilka ciężkich zapytań Supabase równolegle i kończyć ładowanie timeoutem. Pierwszy odczyt SMS jest teraz wykonywany bez równoległego generatora kolejki, pełna baza urządzeń jest dociągana dopiero po snapshotcie, równoległe identyczne snapshoty SMS są deduplikowane, a moduł SMS nie uruchamia przy okazji katalogu kontrahentów ani metryk Centrum 360. Błędy Supabase są prezentowane czytelnie zamiast „[object Object]”. Na desktopie trzy kafle „Klienci na liście”, „Wysłane w tym miesiącu” i „Niewysłane” są w jednym rzędzie.

Wersja 12.24 zmienia datę prezentowaną na listach zleceń: w sekcji „Zakończone” desktop i mobile pokazują rzeczywistą datę zakończenia z `completed_at`, a pozostałe statusy nadal pokazują datę montażu. Desktop zmienia także nagłówek kolumny na „Data zakończenia”, a sortowanie daty dla zakończonych korzysta z tej samej wartości. Starsze zakończone zlecenia bez `completed_at` pokazują „Brak daty” zamiast podstawiania daty montażu.

Wersja 12.23 rozszerza Etap 5 SMS o zakładkę „Niewysłane”. Pokazuje przeterminowane przypomnienia, których nie wysłano w 62-dniowym oknie, i pozwala administratorowi ręcznie wysłać je ponownie. Stary wpis NIEWYSŁANO pozostaje w historii, a ponowienie tworzy nową próbę z aktualnym numerem i aktualną zgodą SMS. Usunięto mylący komunikat o automatycznej wysyłce 7 dni przed terminem; wysyłka pozostaje ręczna.

Wersja 12.22 rozpoczyna Etap 5 modułu SMS i naprawia regresję widoku po Etapie 3. Snapshot SMS rozdziela dane kolejki, wysłane w bieżącym miesiącu i ograniczoną historię, dzięki czemu licznik wysłanych nie zależy już od ostatnich 300 wpisów. Starsze urządzenia bez source_job_id mają jawne ustawienia sms_consent i sms_reminder_enabled na poziomie urządzenia; jeśli mają kontrahenta i poprawny numer, wracają do kolejki bez cofania walidacji dla nowych lub uszkodzonych powiązań.

Wersja 12.21 domyka Etap 4 modułu SMS: niezawodną ścieżkę wysyłki i statusów. Przed połączeniem z SMSAPI claim zapisuje treść i kontekst wysyłki, każda wiadomość dostaje providerowy `idx` oparty na claimie oraz `check_idx=1`, a po przyjęciu wiadomości provider ID i `sms_log` są utrwalane atomowo. Jednoznaczne odrzucenie operatora zwalnia claim i może być ponowione, natomiast timeout/5xx lub nieudany zapis po akceptacji pozostawia claim zablokowany, aby nie wysłać duplikatu. Webhook potrafi odzyskać brakujący log z `idx → claim_id`, a frontend traktuje każdą odpowiedź `{ok:false}` jako błąd.

Wersja 12.20 domyka Etap 3 modułu SMS. Nowi klienci nadal mają SMS-y i przypomnienia domyślnie włączone; domyślne wartości bazy zostały zrównane z aplikacją. Harmonogram przypomnienia jest liczony osobno dla każdego urządzenia, daty końca miesiąca są domykane kalendarzowo, okno 62 dni liczone jest w dniach kalendarzowych w strefie Europe/Warsaw, a bezpośrednio przed wysyłką serwer ponownie pobiera aktualny numer, zgodę, włączenie przypomnień i termin. Urządzenie bez jednoznacznego powiązania z kartą klienta nie dostaje automatycznej zgody na SMS.

Wersja 12.18 zabezpiecza historię SMS przed fizycznym kasowaniem i przypadkowym nadpisaniem. Automatyczny cleanup nie usuwa już wpisów, odczyt modułu i generator nie uruchamiają cleanupu jako efektu ubocznego, anulowanie oczekującej pozycji odbywa się atomowo przez serwerowe RPC, a relacje `sms_log` do montaży i urządzeń używają `ON DELETE SET NULL`, dzięki czemu historia pozostaje po usunięciu źródła.

Wersja 12.17 usuwa powtarzające się SMS-y dla jednego klienta. Aktywne przypomnienia kilku urządzeń są łączone na podstawie numeru telefonu w jedno 62-dniowe okno serwisowe, nawet gdy urządzenia mają różne daty montażu i różne numery cyklu. Jedna skuteczna wysyłka blokuje pozostałe bliskie przypomnienia, a historia i widok „Wysłane w tym miesiącu” pokazują jeden wpis grupowy. Produkcyjna funkcja `generate-service-sms-queue` jest aktualizowana razem z migracją cleanupu, która nie usuwa faktycznej historii skutecznych wysyłek.

Wersja 12.16 poprawia czytelność zwijanych sekcji w zakończonych montażach na desktopie. „Urządzenia” i „Zdjęcia montażu” nie rozciągają się już jako szerokie puste kafle; mają kompaktowe paski, wyraźniejszą ramkę i większy chevron w osobnym polu. Cały pasek pozostaje klikalny, bez napisów „rozwiń/zwiń”. Mobile bez zmian funkcjonalnych.

Wersja 12.15 zagęszcza prawy panel szczegółów na desktopie: kafelki e-mail, telefonu, daty montażu i zakończenia są węższe; osoba kończąca zlecenie jest widoczna jako mały badge z inicjałami obok daty i godziny. Dla montażów Zakończonych domyślnie zwinięte są tylko sekcje „Urządzenia” i „Zdjęcia montażu”; pozostałe sekcje pozostają rozwinięte. Mobile bez zmian funkcjonalnych.

Wersja 12.14 porządkuje prawy panel szczegółów montażu na desktopie: pod nagłówkiem „Klient” wyświetlany jest najpierw adres, następnie e-mail i telefon, a niżej data montażu i — dla zakończonego zlecenia — data zakończenia. Osobna karta „Adres i termin” została usunięta; „Protokół klienta” znajduje się od razu pod scaloną kartą klienta. Mobile bez zmian funkcjonalnych.

Wersja 12.13 upraszcza niezakończone montaże na desktopie: dla statusów Nowe, W trakcie i Niezrealizowane ukryty jest cały pasek Faktura VAT / Płatność / Wystaw fakturę, a kolumna FV w tabeli nie pokazuje czerwonego statusu przed zakończeniem zlecenia. Funkcje fakturowe pozostają wyłącznie przy montażach Zakończonych.

Wersja 12.12 usuwa przypadek, w którym desktop od razu pokazywał zapamiętany błąd szczegółów z poprzedniego wejścia i nie wykonywał żadnego nowego zapytania. Przy każdym ponownym otwarciu zlecenia stary błąd jest czyszczony, uruchamiany jest nowy cykl pobrania, a w ramach tego cyklu nadal obowiązuje timeout 12 s i automatyczny retry z 12.11.

Wersja 12.11 poprawia odporność desktopowych szczegółów montażu na chwilowe opóźnienia Supabase: limit pojedynczej próby rośnie do 12 s, timeout lub błąd sieciowy uruchamia automatyczną drugą próbę po 1,5 s, a komunikat z przyciskiem „Ponów” pojawia się dopiero po nieudanym retry. Diagnostyka zapisuje retry, odzyskanie i końcową porażkę odczytu.

Wersja 12.10 porządkuje desktopowy pasek faktury: status „Faktura VAT”, metoda płatności i „Wystaw fakturę” są zawsze trzymane w jednym wierszu, a przycisk Fakturowni ma neutralny, czytelny wygląd bez mocnego niebieskiego tła. Po trwałym potwierdzeniu faktury przez Fakturownię aplikacja nie uruchamia już ponownej weryfikacji statusu dla tego montażu. Dodatkowo mobilna karta po otwarciu odświeża w tle zapisane szczegóły, dzięki czemu komentarz dodany po wcześniejszym odczycie nie pozostaje ukryty przez stary cache.

Wersja 12.09 poprawia prefill pozycji Fakturowni: nazwa usługi i stawka VAT są przekazywane jako `invoice[positions][0][...]`, zgodnie ze strukturą `positions` używaną przez Fakturownię. Płatność, status i termin z 12.08 pozostają bez zmian; kliknięcie nadal nie tworzy faktury automatycznie.

Wersja 12.08 rozszerza przycisk „Wystaw fakturę” o wstępne uzupełnienie formularza Fakturowni: nazwę usługi z marką klimatyzatora, VAT 23% dla firmy / 8% dla osoby bez NIP oraz płatność z protokołu (gotówka: opłacona bez terminu; przelew: wystawiona, termin 3 dni). Kliknięcie nadal nie tworzy faktury automatycznie.

Wersja 12.07 usuwa wartości dostępowe z testu regresyjnego integracji GUS. Funkcjonalność lookupu NIP pozostaje bez zmian; klucz BIR jest oczekiwany wyłącznie jako sekret serwerowy Supabase.

Wersja 12.06 dodaje automatyczne pobieranie danych firmy z GUS REGON BIR po NIP-ie w formularzu montażu i module Kontrahenci. Lokalny kontrahent ma pierwszeństwo, a zewnętrzny lookup działa przez zabezpieczoną Edge Function.

Wersja 11.97 domyka automatyczne kody pocztowe: pełny adres jest sprawdzany przez GUGiK, a dla samej znanej miejscowości aplikacja może użyć wcześniej uzupełnionych adresów WAWIS. Wersja 11.96 uporządkowała mobilny układ adresu i przekazywanie kodu do Fakturowni.

Wersja 11.95 dodaje na desktopie przycisk „Wystaw fakturę”. Aplikacja bezpiecznie synchronizuje dane klienta do Fakturowni przez serwerową Edge Function i otwiera formularz faktury; samo kliknięcie nie tworzy dokumentu.

Wersja 11.80 dodaje wyłącznie w aplikacji mobilnej zoom zdjęć w pełnym podglądzie: pinch 100–400%, przesuwanie powiększonego zdjęcia, szybkie 250% po podwójnym stuknięciu oraz przyciski − / + / 100%. Desktopowy podgląd zdjęć pozostaje bez zmian.

# Wawis Klimatyzacja — wersja 12.60

## Stabilizacja diagnostyki, PUSH i Supabase — 11.20

- ponawianie ładowania miniatury jest ostrzeżeniem; błąd powstaje dopiero, gdy zawiedzie również odczyt oryginalnego zdjęcia,
- odzyskana miniatura zapisuje techniczny sukces i nie zaśmieca centralnej listy błędów,
- desktopowa Diagnostyka administratora pokazuje dla każdego profilu stan PUSH, liczbę aktywnych i historycznych subskrypcji, urządzenie oraz ostatnią aktywność,
- administrator może odczytać techniczny status subskrypcji zespołu; pracownik nadal widzi wyłącznie własne rekordy PUSH,
- 13 polityk RLS używa stabilnych wywołań `(select auth.uid())` / `(select helper())`, zgodnie z zaleceniami Supabase,
- usunięto trzy zdublowane indeksy bez zmiany danych,
- odebrano rolom aplikacji możliwość bezpośredniego wywoływania trzech funkcji używanych wyłącznie przez triggery.


## Push po tankowaniu pracownika — 10.23

- po udanym zapisie tankowania przez pracownika aplikacja wywołuje osobną funkcję `send-fuel-entry-push`,
- administrator otrzymuje push „Nowe tankowanie” z pracownikiem, samochodem i ilością paliwa,
- tankowanie wpisane przez administratora nie generuje powiadomienia,
- funkcja serwerowa sprawdza aktywną sesję oraz czy wskazany wpis rzeczywiście należy do zalogowanego pracownika,
- `push_delivery_log` używa klucza `fuel_entry:<id>` do ochrony przed ponownym wysłaniem tego samego tankowania,
- błąd push nie cofa zapisanego tankowania,
- nie ma nowej migracji SQL; wdrożenia wymaga nowa Edge Function Supabase.

## Zwijane „Nowe tankowanie” na desktopie — 10.21

- na desktopie sekcja „1. Nowe tankowanie” jest domyślnie zwinięta,
- przycisk „Rozwiń” pokazuje pełny formularz, a „Zwiń” ponownie go chowa,
- wersja mobilna nadal pokazuje formularz od razu i nie otrzymuje przycisku zwijania,
- nie zmieniono logiki zapisu tankowania, przebiegu ani historii pojazdów.

## Pierwszy przebieg bez ograniczenia — 10.20

- jeżeli samochód nie ma jeszcze żadnego zapisanego przebiegu, pierwszy stan licznika jest traktowany jako wartość początkowa i nie jest porównywany z `0 km`,
- pierwszy wpis może wynosić np. 12 000 km, 100 000 km albo 125 400 km,
- od drugiego tankowania działają dotychczasowe zabezpieczenia: blokada cofnięcia przebiegu, potwierdzenie skoku powyżej 2 000 km oraz zdjęcie wymagane przy różnicy powyżej 5 000 km,
- baza danych już wcześniej pomijała kontrolę różnicy dla pierwszego wpisu; poprawka dotyczy błędnej interpretacji `null` jako `0` w interfejsie.

## Kontrola przebiegu i historia samochodów — 10.19

- przebieg niższy od ostatniego zapisanego dla danego samochodu jest blokowany,
- wzrost większy niż 2 000 km wyświetla poprzedni przebieg, nową wartość i różnicę oraz wymaga potwierdzenia,
- ręczny wzrost większy niż 5 000 km jest blokowany; taki przypadek wymaga poprawienia wartości albo zdjęcia licznika,
- ostatni przebieg jest wspólny dla całej floty, więc kontrola uwzględnia wpisy wszystkich pracowników bez ujawniania im cudzej historii,
- administrator na desktopie ma tabelę samochodów z liczbą tankowań, łączną ilością paliwa i datą ostatniego tankowania,
- kliknięcie samochodu filtruje historię do jego tankowań; tabela nie jest renderowana w wersji mobilnej.

## Ręczny przebieg albo zdjęcie licznika — 10.18

- domyślnie można wpisać przebieg ręcznie i zapisać tankowanie bez wykonywania zdjęcia,
- opcja „Zrób zdjęcie” nadal uruchamia lokalny OCR, a przy niepewnym wyniku zapasowy odczyt OpenAI,
- ręczny zapis nie wysyła pliku do magazynu zdjęć i jest oznaczony w historii jako „ręcznie”,
- z formularza usunięto zajmującą miejsce sekcję zarządzania flotą; pięć zapisanych samochodów nadal jest dostępnych na liście wyboru,
- administrator nadal widzi wszystkie tankowania i może je usuwać, a pracownik widzi tylko własne wpisy.

## Flota i prywatne tankowania pracowników — 10.17

- z mobilnego górnego menu usunięto Diagnostykę; pozostaje dostępna administratorowi na desktopie,
- wpisano flotę: dwa Doblo, Vivaro, podnośnik i Master z podanymi numerami rejestracyjnymi,
- pracownik mobilny ma dostęp do modułu Paliwo i widzi wyłącznie własne tankowania,
- administrator widzi wszystkie tankowania wraz z nazwiskiem osoby, która utworzyła wpis,
- zarządzanie flotą, ukrywanie pojazdów i usuwanie tankowań pozostają dostępne tylko administratorowi,
- prywatność wpisów i zdjęć licznika jest wymuszana przez reguły bazy, nie tylko przez wygląd aplikacji.

## Lokalny OCR z zapasowym OpenAI — 10.16

- zdjęcie licznika jest najpierw analizowane lokalnie na urządzeniu,
- lokalny wynik jest przyjmowany tylko po rozpoznaniu etykiety ODO/TOTAL i uzyskaniu zgodnych, pewnych odczytów,
- licznik TRIP oraz niepewny lub pojedynczy wynik nie są zapisywane automatycznie,
- gdy lokalny OCR nie daje pewnego wyniku albo przekroczy limit czasu, aplikacja automatycznie uruchamia odczyt OpenAI,
- ekran informuje, czy wynik pochodzi z lokalnego OCR, OpenAI czy awaryjnej korekty,
- przed zapisem nadal obowiązuje wizualne potwierdzenie zdjęcia i cyfr przez administratora.

## Zdjęcie licznika i odczyt AI — 10.15

- stan licznika jest odczytywany ze zdjęcia wykonanego bezpośrednio w formularzu tankowania,
- AI rozpoznaje wyłącznie główny licznik ODO/TOTAL i odrzuca licznik dzienny TRIP oraz nieczytelne ujęcia,
- przed zapisem administrator widzi zdjęcie, rozpoznaną wartość i pewność odczytu,
- ręczna korekta pozostaje ukrytym trybem awaryjnym i jest odnotowana jako korekta,
- zdjęcie trafia do prywatnego magazynu dostępnego wyłącznie administratorowi,
- historia tankowań pozwala otworzyć zdjęcie użyte do odczytu przebiegu.

## Testowy moduł tankowań — 10.14

- moduł jest widoczny tylko dla administratora i dodatkowo chroniony regułami bazy,
- dokładna data i godzina pochodzą z serwera,
- wpis obejmuje pojazd, ilość paliwa w litrach oraz pełny stan licznika,
- numery rejestracyjne można dodawać i czasowo ukrywać bez zmiany kodu,
- historia pokazuje 100 najnowszych wpisów i pozwala usuwać dane testowe,
- błędy zapisują w diagnostyce źródło `fuel` bez danych użytkowych.

## Czytelna diagnostyka — 10.13

- błędy i ostrzeżenia są klasyfikowane rozłącznie na podstawie typu zdarzenia,
- udane operacje nie stają się błędami tylko dlatego, że zawierają pole takie jak `failedCount: 0`,
- identyczne wpisy są grupowane i wyświetlane z liczbą powtórzeń,
- główny widok pokazuje ostatnie 24 godziny, a starsze wpisy pozostają w zwijanej historii,
- nowe zdarzenia zapisują wersję aplikacji, platformę i techniczny moduł źródłowy,
- centralna diagnostyka zachowuje zgodność ze starszą bazą do czasu wykonania migracji.

## Automatyczne odzyskiwanie miniatur — 10.12

- niedziałający link miniatury jest usuwany z pamięci podręcznej i podpisywany ponownie,
- po drugim błędzie aplikacja używa oryginalnego zdjęcia jako miniatury,
- brak miniatury nie blokuje otwarcia pełnego zdjęcia,
- błąd trafia do cichej diagnostyki jako `photo.thumbnail.load.failed`, bez danych klienta,
- użytkownik nie musi się wylogowywać ani ponownie logować.

## Odblokowany zapis protokołu — 10.11

- każdy etap zapisu i cała operacja mają jawny limit czasu,
- po błędzie lub przekroczeniu czasu ekran zawsze odzyskuje możliwość obsługi,
- zapis nie wykonuje już dodatkowego odczytu protokołu po udanym `insert` lub `update`,
- timeout trafia do cichej diagnostyki jako `protocol.save.timeout`, bez danych klienta,
- zmiana jest wyłącznie techniczna i nie zmienia wyglądu ani przebiegu prawidłowo zakończonego zapisu.

## Stabilna synchronizacja i kopie — 10.10

- zapisuje dokładny numer ostatniej obsłużonej zmiany i po przerwaniu podejmuje pracę od tego miejsca,
- okresowe zabezpieczenie Realtime pobiera wyłącznie zmienione zlecenia,
- operacje offline mają trwałe potwierdzenia, blokadę przerwanej próby i narastające odstępy ponowień,
- skompresowany plik zdjęcia pozostaje w kolejce, więc ponowienie nie wykonuje ponownie całego przygotowania,
- cicha diagnostyka wysyła administratorowi wyłącznie oczyszczone zdarzenia techniczne bez danych klientów,
- zdjęcia i protokoły trafiają do kolejki kopii przeznaczonej dla drugiego, niezależnego projektu Supabase,
- istniejący ekran i sposób pracy pracowników pozostają bez zmian.

## Większy podpis i czytelniejszy wydruk A4 — 10.09

- Tekst informacji o przetwarzaniu danych osobowych i zagospodarowaniu odpadów zwiększono z 9 pt do 9,4 pt.
- Podpis klienta jest większy, nadal zachowuje naturalne proporcje i pozostaje po lewej stronie.
- Kreska podpisu składanego na ekranie telefonu jest grubsza, dzięki czemu lepiej wychodzi na wydruku termicznym.
- Główna zawartość zaczyna się nieco wyżej i lepiej wykorzystuje wysokość A4.
- Zachowano bezpieczne marginesy boczne, wolną prawą stronę na pieczątkę i podpis instalatora oraz jedną stronę typowego protokołu.

## Finalny układ podpisów i informacji — 10.08

- Usunięto z prawego górnego rogu protokołu oznaczenie `WERSJA TESTOWA`.
- Po prawej stronie podpisu klienta dodano linię i opis `Pieczątka i podpis instalatora`.
- Nagłówki informacji o przetwarzaniu danych osobowych i zagospodarowaniu odpadów są wyśrodkowane w swoich sekcjach.
- Zachowano powiększony układ A4, czarną czcionkę, marginesy około 4,2 mm i jedną stronę dokumentu.

## Pełniejsze A4 i większa czcionka — 10.07

- Zewnętrzne marginesy sekcji zmniejszono do około 4,2 mm.
- Powiększono wszystkie teksty: nagłówek firmy, dane klienta, realizację, urządzenia, płatność, potwierdzenie i stopkę.
- Tekst informacji o danych osobowych i odpadach zwiększono do 9 pt.
- Powiększono również obszar podpisu, zachowując naturalne proporcje obrazu.
- Wykorzystano wolną wysokość strony, zachowując jedną stronę A4 i miejsce po prawej na podpis pracownika oraz pieczątkę.

## Mniejsze marginesy i większa czytelność PDF — 10.06

- Zewnętrzne marginesy sekcji PDF zmniejszono z około 11,3 mm do około 5,6 mm.
- Karty i tekst wykorzystują większą szerokość strony, bez wychodzenia poza bezpieczny obszar wydruku.
- Tekst informacji o danych osobowych i zagospodarowaniu odpadów zwiększono z 6,55 pt do 8 pt.
- Powiększono również dane klienta, realizacji, płatności, urządzeń, nagłówki i stopkę.
- Zachowano jedną stronę A4, czarną czcionkę, proporcjonalny podpis klienta po lewej oraz wolną prawą stronę na podpis pracownika i pieczątkę.

## Podpis bez rozciągania — 10.05

1. Po zatwierdzeniu podpisu aplikacja automatycznie usuwa nadmiar białego pola wokół kreski podpisu.
2. Podpis jest wstawiany do PDF z zachowaniem naturalnych proporcji obrazu.
3. Dostępne pole podpisu jest wyższe, a podpis jest wyśrodkowany nad własną linią.
4. Podpis klienta pozostaje po lewej stronie, a prawa strona nadal jest wolna na podpis pracownika i pieczątkę.

## Czarna czcionka protokołu — 10.04

1. Wszystkie etykiety pól, w tym `Data montażu`, `Monterzy`, `Zakończono`, `Status` i `Zakończył`, są drukowane czarną czcionką.
2. Nagłówki tabel, status tabliczki, dane płatności, tekst RODO, ustalenia dotyczące odpadów, potwierdzenie klienta i stopka również są czarne.
3. Układ protokołu, podpis klienta po lewej oraz wolne miejsce na podpis pracownika i pieczątkę pozostają bez zmian.

## Podpis klienta po lewej stronie — 10.03

1. Podpis klienta jest wyrównany do lewej i znajduje się bezpośrednio nad opisem podpisu składanego na ekranie telefonu.
2. Linia pod podpisem obejmuje tylko lewą część sekcji.
3. Prawa połowa pozostaje pusta na ręczny podpis pracownika i pieczątkę.
4. Powtórzoną datę spod podpisu usunięto; data podpisania nadal znajduje się w nagłówku protokołu.

## Druk protokołu przez Phomemo M832 — 10.02

1. Zapisany protokół nadal pozostaje właściwym dokumentem PDF w systemie WAWIS.
2. Po naciśnięciu `Drukuj protokół` PDF jest renderowany w pamięci telefonu jako obraz PNG przeznaczony tylko do drukowania.
3. Do menu iPhone'a przekazywany jest wyłącznie ten obraz, dzięki czemu Phomemo jest dostępne dla modelu M832.
4. Obraz obejmuje wszystkie strony protokołu i łączy je pionowo pod wydruk na rolce.
5. Obraz nie trafia do aplikacji `Zdjęcia`, `Pliki` ani `Pobrane`.

## Bezpośrednie przekazanie PDF do Phomemo — 10.01

1. Przycisk `Drukuj protokół` przekazuje do menu udostępniania iPhone'a wyłącznie plik PDF.
2. Usunięto dodatkowy tytuł i tekst, które aplikacja Phomemo mogła interpretować jako funkcję nieobsługiwaną przez M832.
3. Protokół nie jest zapisywany w aplikacji `Pliki` ani w katalogu `Pobrane`.
4. Jeśli iPhone nie obsługuje udostępnienia pliku PDF, aplikacja pokazuje błąd zamiast pobierać dokument.

## Centrum 360 i przejście do kontrahenta — 10.00

1. W Centrum 360 usunięto powielone małe pole `Szukaj… Ctrl K` oraz przycisk `Dzisiaj` po prawej stronie nagłówka.
2. Główne wyszukiwanie klienta, telefonu, adresu, modelu i numeru seryjnego u góry aplikacji pozostaje bez zmian.
3. Kliknięcie wyniku oznaczonego jako `Kontrahent` otwiera moduł `Kontrahenci` w widoku listy.
4. Właściwy klient jest automatycznie zaznaczony, a jego panel szczegółów otwiera się po prawej stronie.

## Jednowierszowy wykonawca i paginacja — 9.99

1. Mobilny wiersz zakończenia pokazuje samo imię i nazwisko wykonawcy, bez prefiksu `Przez:`.
2. Nazwisko wykonawcy nie zawija się do drugiej linii.
3. Przyciski paginacji mają 28 px szerokości, a wielokropek 9 px.
4. Układ `‹ 1 2 3 … 12 ›` jest wymuszony w jednym rzędzie i dołączony bezpośrednio do komponentu, aby nie zależał od starszego CSS w pamięci telefonu.

## Zwijane urządzenia i poprawiony wiersz zakończenia — 9.98

1. Etykieta `ZAKOŃCZONO` ma szerszą kolumnę i rzeczywisty odstęp od daty.
2. Data zakończenia oraz `Przez: [pracownik]` są wyśrodkowane w prawej części wiersza.
3. Każda karta `Urządzenie 1`, `Urządzenie 2` itd. jest po wejściu w zlecenie domyślnie zwinięta.
4. Kliknięcie nagłówka rozwija lub zwija wyłącznie wybrane urządzenie.
5. Wymaganie kompletu zdjęć tabliczek i blokada zakończenia zlecenia działają również przy zwiniętych kartach.

## Uporządkowany protokół powykonawczy — 9.97

1. Nazwa `WAWIS CHŁODNICTWO I KLIMATYZACJA` i `Piotr Wasik` są w jednym wierszu nagłówka.
2. Adres i NIP są w jednym wierszu, a telefon, e-mail i strona WWW w kolejnym wspólnym wierszu.
3. REGON został usunięty z protokołu.
4. Karty danych zlecenia, realizacji i płatności mają mniejsze, wyrównane odstępy pionowe.
5. Czcionka informacji o danych osobowych i ustalenia dotyczącego odpadów jest większa, a typowy protokół nadal mieści się na jednej stronie A4.

## Zapisany protokół na desktopie — 9.96

1. Administrator widzi sekcję `Protokół klienta` w szczegółach zakończonego zlecenia.
2. Zapisany PDF można otworzyć w pełnoekranowym podglądzie bez generowania nowej kopii.
3. Przycisk `Drukuj` otwiera standardowe okno drukowania przeglądarki.
4. Przycisk `Wyślij klientowi` korzysta z dotychczasowej zabezpieczonej wysyłki z `biuro@wawis.pl` na adres zapisany w zleceniu.
5. Jeśli protokół nie istnieje, desktop pokazuje czytelną informację zamiast przycisków bez działania.
6. Nie dodano zmian bazy — desktop korzysta z istniejących tabel `job_protocols` i `job_protocol_email_log` oraz prywatnego pliku PDF.

## Wymuszony układ mobilny paginacji i zakończenia — 9.95

1. Aktywne przyciski paginacji mają 30 px szerokości i 32 px wysokości.
2. Cały zestaw strzałek, numerów oraz wielokropka jest wymuszony w jednym rzędzie bez zawijania.
3. Etykieta `Zakończono` ma 14 px odstępu od prawej kolumny z datą.
4. Data zakończenia i informacja `Przez:` są wyśrodkowane w prawej kolumnie.

## Mobilna paginacja i daty szczegółów — 9.94

1. Przyciski paginacji są mniejsze i zawsze pozostają w jednym rzędzie na telefonie.
2. Mobilny zakres stron pokazuje maksymalnie trzy kolejne numery, z pierwszą i ostatnią stroną dostępną przez skróty.
3. Data montażu oraz data i godzina zakończenia są wyrównane do prawej strony karty szczegółów.
4. Informacja `Przez:` ma osobną linię i nie nachodzi na etykietę `Zakończono`.

## Pole daty zapłaty wewnątrz karty — 9.93

1. Ramka pola `Data zapłaty` nie wychodzi już poza prawą krawędź wewnętrznej karty płatności.
2. Pole może się zwęzić do szerokości ekranu i uwzględnia własny padding w całkowitej szerokości.
3. Rozmiar tekstu nadal wynosi 16 px, więc Safari nie powinno automatycznie przybliżać formularza.
4. Pozostały układ protokołu i wynikowy PDF nie zostały zmienione.

## Informacje prawne w protokole PDF — 9.92

1. Z PDF usunięto sekcję `Dokumentacja zapisana w aplikacji` oraz zdanie o niezastępowaniu faktury lub paragonu.
2. Dodano krótką informację o przetwarzaniu danych zgodną ze strukturą art. 13 RODO, bez błędnego przedstawiania obsługi zlecenia jako zgody klienta.
3. Dodano ustalenie, że w zakresie dopuszczalnym przez przepisy wytwórcą odpadów jest Zleceniodawca, chyba że strony odrębnie uzgodnią ich odbiór.
4. Układ pozostaje jednostronicowy dla typowego zlecenia i jest bardziej zwarty w pionie, bez zmniejszania podstawowych danych zlecenia.

## Brak automatycznego przybliżania pól — 9.91

1. Pola płatności mają na iPhonie minimalny rozmiar tekstu 16 px wymagany przez Safari do zachowania bieżącej skali.
2. Dotknięcie kwoty nie powinno już przybliżać całego formularza ani rozciągać jego układu po zamknięciu klawiatury.
3. Ręczne powiększanie pozostaje dostępne, a działanie płatności i protokołu nie zostało zmienione.

## Prosta sekcja podpisu klienta — 9.90

1. Usunięto z formularza uwagę o fakturze, paragonie i innym dokumencie księgowym.
2. Pod nagłówkiem `Potwierdzenie klienta` nie ma już opisu zakończenia montażu ani płatności.
3. Przed podpisaniem nie są wyświetlane teksty `Brak podpisu klienta` ani opis ekranu podpisu — zostaje sam przycisk `Podpis klienta`.
4. Po zatwierdzeniu podpisu nadal pojawia się jego status, a wszystkie funkcje protokołu działają bez zmian.

## Czytelne uzupełnianie protokołu — 9.89

1. Zapisany protokół bez potwierdzenia zapłaty nie pokazuje pustego nagłówka `Potwierdzenie zapłaty`.
2. Sekcja płatności jest widoczna podczas uzupełniania albo po zapisaniu rzeczywistej płatności.
3. Przycisk `Zmień protokół` został zastąpiony przyciskiem `Uzupełnij protokół` prowadzącym do płatności i podpisu klienta.
4. Nie zmieniono działania PDF, podpisu, płatności, druku ani firmowej wysyłki.

## Uproszczony formularz protokołu — 9.88

1. Sekcja `Potwierdzenie zapłaty` pokazuje nagłówek, przełącznik `Dodaj` i — po włączeniu — właściwe pola płatności.
2. Usunięto opis opcjonalnego dodawania do PDF oraz komunikat, że płatność nie zostanie dodana.
3. Usunięto powtarzane informacje o konieczności ponownego podpisu po zmianie danych.
4. Zapis, podpis klienta, płatność, PDF, druk Phomemo oraz firmowa wysyłka z `biuro@wawis.pl` działają jak wcześniej.

## Firmowa wysyłka protokołu — 9.87

1. Przed wdrożeniem wykonaj konfigurację opisaną w `docs/archive/notes/SUPABASE-EDGE-DEPLOY-v9.87.md`.
2. Telefon pracownika nie otwiera Outlooka, Mail ani prywatnej skrzynki. Przycisk `Wyślij z biuro@wawis.pl` wywołuje zabezpieczoną Edge Function.
3. Serwer sprawdza zalogowanego użytkownika, jego dostęp do zlecenia, status `Zakończone`, zapisany protokół oraz zgodność odbiorcy z adresem klienta w zleceniu.
4. Prywatny PDF jest pobierany przez serwer i dołączany do wiadomości wysyłanej jako `WAWIS Klimatyzacja <biuro@wawis.pl>`.
5. Każda próba zapisuje odbiorcę, nadawcę, pracownika, czas, status oraz identyfikator dostawcy w `job_protocol_email_log`.
6. Wysyłka korzysta z Resend. Klucz API pozostaje wyłącznie w sekretach Supabase, a domena `wawis.pl` musi być zweryfikowana u dostawcy.
7. Menu systemowe telefonu jest używane tylko do drukowania w Phomemo; zapis PDF pozostaje osobną akcją.

## Płatność i druk Phomemo — 9.86

1. Jeżeli protokoły z wersji 9.79 nie były jeszcze uruchamiane, najpierw wykonaj w Supabase SQL Editor plik `supabase/setup-job-protocols-v9.79.sql`.
2. Przed wdrożeniem wersji 9.86 wykonaj w Supabase SQL Editor cały plik `supabase/setup-job-payment-confirmation-v9.86.sql`.
3. Na zakończonym zleceniu pozostaje tylko jeden zewnętrzny przycisk `Protokół`.
4. W protokole można opcjonalnie włączyć potwierdzenie zapłaty i podać kwotę, rodzaj wpłaty, metodę oraz datę. Dane zostają zapisane przy zleceniu.
5. Zmiana danych płatności po zapisaniu dokumentu wymaga ponownego podpisu klienta, aby podpis zawsze dotyczył aktualnej treści.
6. Po zapisaniu przycisk `Drukuj lub wyślij` pokazuje trzy działania: druk w Phomemo, wysłanie e-mailem i zapis PDF w telefonie.
7. `Drukuj w Phomemo` przekazuje gotowy PDF do systemowego menu telefonu; na iPhonie należy wybrać aplikację Phomemo i drukarkę M832.
8. PDF ma jasny, oszczędny układ odpowiedni dla drukarki termicznej, okrągły znak `W`, pełne dane firmy oraz opcjonalne potwierdzenie zapłaty.

## Firmowy nagłówek protokołu PDF — 9.85

- Protokół korzysta z oryginalnego logo WAWIS zapisanego w aplikacji.
- Nagłówek zawiera nazwę WAWIS Chłodnictwo i Klimatyzacja, Piotra Wasika, adres, telefon, e-mail, NIP oraz REGON.
- Usunięto ogólny napis `Potwierdzenie zakończenia montażu`; miejsce wykorzystano na właściwe dane firmy.
- Dokument pozostaje jednostronicowy i zachowuje dane zlecenia, urządzenia, zdjęcia tabliczek oraz podpis klienta.

## Czytelny protokół i osobny podpis — 9.84

- Dane zlecenia są pokazane w równych wierszach etykieta–wartość, a każde urządzenie ma osobną kartę czytelną na telefonie.
- Rozmiary tekstu i odstępy są kontrolowane również na iPhonie, więc sekcje nie nakładają się i nie tworzą przypadkowo powiększonych napisów.
- Przycisk `Podpis klienta` otwiera osobny ekran zajmujący cały telefon; ekran nie przewija się podczas rysowania palcem.
- Klient zatwierdza podpis osobnym przyciskiem. Po powrocie można zapisać PDF albo ponownie otworzyć ekran i zmienić podpis.

## Protokół w obudowie kreatora urządzenia — 9.83

- Protokół korzysta z identycznej pełnoekranowej obudowy jak mobilne „Dodaj urządzenie”: ten sam overlay, biała karta, nagłówek, przewijany środek i przyciski na dole.
- Cała zawartość protokołu znajduje się w jednym głównym elemencie, dlatego ogólna klasa `.modal` nie może już rozrzucić sekcji obok siebie.
- Zachowano dane zlecenia, urządzenia i tabliczki, podpis klienta, zapis PDF, późniejsze pobranie oraz wysłanie e-mailem.
- Test wydania porównuje obudowę protokołu z obudową działającego kreatora urządzenia i sprawdza wynikowe pliki CSS oraz JavaScript.

## Izolacja protokołu i pewna aktualizacja aplikacji — 9.82

- Okno protokołu nie używa już ogólnej klasy `.modal`, która służyła również do podglądu zdjęć i powodowała nakładanie się danych na iPhonie.
- Protokół ma własną klasę układu, białe tło, pionowy przepływ treści, przewijanie i pole podpisu o stałej wysokości 170 px.
- W nagłówku protokołu widoczny jest faktycznie uruchomiony numer wersji, dzięki czemu od razu wiadomo, czy telefon załadował nowe pliki.
- Aplikacja sprawdza aktualizację Service Workera i przeładowuje się po przejęciu przez nową wersję, zamiast pozostawać na starej sesji.
- Test wizualny wydania otwiera teraz sam protokół i sprawdza jego położenie, białe tło, pionowy układ oraz brak wyjścia poza ekran iPhone'a.
- Kontrola gotowego katalogu `dist` blokuje wydanie, jeżeli skompilowany JavaScript ponownie połączy protokół z klasą `.modal` albo zabraknie izolowanych stylów.

## Naprawa ekranu protokołu na iPhonie — 9.81

- Protokół ma własny układ odporny na stare globalne style podglądu zdjęć, które wcześniej ustawiały jego zawartość obok siebie i powodowały nakładanie tekstu.
- Okno ma białe tło, normalny pionowy układ, poprawne rozmiary tekstu i niezależne przewijanie.
- Pole podpisu klienta zachowuje wysokość 170 px i pełną szerokość okna.
- Uwzględniono bezpieczne marginesy ekranu iPhone'a oraz blokadę automatycznego powiększania tekstu przez Safari.
- Zmiana nie ingeruje w podgląd zdjęć, dane protokołu, generowanie PDF ani zapis dokumentu.

## Domyślna data nowego montażu — 9.80

- Po otwarciu mobilnego formularza `Dodaj nowego klienta` pole `Data montażu` zawiera dzisiejszą datę według lokalnego czasu telefonu.
- Domyślna data jest ustawiana przy każdym nowym otwarciu formularza, więc pozostaje poprawna także po zmianie dnia bez wylogowywania z aplikacji.
- Pracownik i administrator nadal mogą ręcznie wybrać inną datę albo użyć `Wyczyść datę`.
- Edycja istniejącego montażu nie nadpisuje zapisanej wcześniej daty.
- Zmiana nie wymaga migracji bazy danych i nie zmienia wyglądu pozostałych ekranów.

## Protokół zakończonego zlecenia — 9.79

1. Przed wdrożeniem aplikacji uruchom w Supabase SQL Editor cały plik `supabase/setup-job-protocols-v9.79.sql`.
2. Pracownik kończy zlecenie dokładnie jak dotychczas; aplikacja najpierw sprawdza komplet tabliczek i zapisuje status `Zakończone`.
3. Dopiero na zakończonej karcie pojawia się opcjonalny przycisk `Utwórz protokół`, dostępny na telefonie pracownika i administratora.
4. Klient podpisuje się palcem, a PDF zostaje zapisany w prywatnym Storage i powiązany ze zleceniem.
5. Po zapisaniu dostępne są przyciski `Pobierz protokół` oraz `Wyślij e-mailem`; na iPhonie należy wybrać aplikację Mail w systemowym menu udostępniania.
6. Jeśli przeglądarka nie obsługuje przekazania PDF, aplikacja otwiera wiadomość na adres klienta z bezpiecznym linkiem aktywnym przez 7 dni.
7. Protokół nadal jest testowy i nieobowiązkowy. Nie zmienia statusu, nie blokuje zakończenia i nie zawiera numerów seryjnych.


## Szybki start z bezpiecznym odświeżaniem — 9.39
- po rozpoznaniu bieżącej sesji aplikacja od razu pokazuje ostatnią lokalną kopię profilu i listy montaży dla tego konkretnego konta,
- równolegle rozpoczyna normalny odczyt aktualnych danych z Supabase i automatycznie podmienia ekran po otrzymaniu odpowiedzi,
- podczas synchronizacji widoczny jest dyskretny status `Odświeżanie`, bez blokowania listy i nawigacji,
- każda odpowiedź serwera otrzymuje kolejny numer; spóźniona, starsza odpowiedź nie może nadpisać nowszego stanu,
- lokalny snapshot przechowuje numer wersji serwerowego odczytu i odrzuca próbę zapisania starszej kopii,
- cache desktopowy nie przechowuje zdjęć ani komentarzy szczegółowych; są one nadal pobierane normalnie po otwarciu karty montażu,
- wszystkie zapisy nadal trafiają do Supabase dotychczasową ścieżką i podlegają dotychczasowej weryfikacji,
- brak zmian w logowaniu, tabelach, RLS, uprawnieniach, Storage, zdjęciach i Edge Functions.


## Mobilny tryb offline — 9.38
- ostatnio pobrane karty montaży są zapisywane lokalnie dla konkretnego konta pracownika i wracają także wtedy, gdy Supabase jest chwilowo niedostępny,
- komentarze, dane modeli i numerów seryjnych oraz żądanie zakończenia montażu można zapisać bez internetu; istniejąca kolejka obejmuje zdjęcia montażu i tabliczek,
- po odzyskaniu połączenia aplikacja najpierw wysyła zdjęcia, następnie dane urządzeń i komentarze, a zakończenie dopiero po potwierdzeniu kompletu tabliczek na serwerze,
- pasek w nagłówku i Centrum synchronizacji pokazują wszystkie elementy zapisane na telefonie, błędy, próby oraz konflikty,
- przed zapisem statusu lub urządzenia aplikacja porównuje stan bazowy; zmiana administratora zatrzymuje lokalną operację zamiast ją nadpisać,
- akcja `Zachowaj dane z systemu` pozwala bezpiecznie odrzucić zmianę pozostającą w konflikcie,
- service worker od powiadomień przechowuje także ekran aplikacji i użyte pliki statyczne, dzięki czemu wcześniej uruchomiona aplikacja startuje bez sieci,
- tworzenie nowego klienta nadal wymaga internetu, ponieważ równolegle tworzy/powiązuje kontrahenta i nie może ryzykować duplikatów,
- wylogowanie usuwa lokalną kopię kart klienta; niewysłane kolejki pozostają przypisane do właściwego konta,
- zmiana nie wymaga migracji SQL, nowych tabel Supabase ani wdrożenia Edge Function.


## Push po komentarzu pracownika — 9.37
- po zapisaniu komentarza przez pracownika aplikacja wywołuje zabezpieczoną funkcję `send-assignment-push` z identyfikatorem komentarza i montażu,
- funkcja serwerowa ponownie sprawdza autora komentarza, powiązanie komentarza z montażem oraz dostęp pracownika do zlecenia,
- odbiorcami są wszystkie profile z rolą `Administrator`, które mają aktywną subskrypcję push,
- powiadomienie pokazuje autora, montaż i adres, ale nie ujawnia treści komentarza na ekranie blokady; kliknięcie otwiera właściwą kartę montażu,
- komentarze dodane przez administratora nie wysyłają push, a ten sam komentarz nie jest dostarczany drugi raz temu samemu administratorowi,
- błąd lub brak subskrypcji push nie cofa komentarza ani powiadomienia widocznego wewnątrz aplikacji,
- zmiana nie wymaga migracji SQL, ale wymaga ponownego wdrożenia Edge Function `send-assignment-push` z katalogu tej wersji.


## Oddzielne galerie zdjęć i tabliczek — 9.36
- miniatury `Zdjęcia montażu` nadal wykluczają tabliczki znamionowe,
- po otwarciu zwykłego zdjęcia strzałki w lewo i prawo korzystają wyłącznie z listy zwykłych zdjęć montażu,
- po otwarciu tabliczki przy JZ/JW strzałki pozostają wyłącznie w galerii tabliczek,
- aktywna galeria jest zapamiętywana przez podgląd i zerowana po przejściu do innego zlecenia,
- obsłużono adresy `image_url`, `signed_url`, `original_image_url` i lokalne podglądy,
- poprawka działa na desktopie i mobile; nie wymaga SQL ani zmian w Supabase.


## Wąski kreator urządzeń premium — 9.35
- desktopowy modal ma maksymalnie 540 px szerokości i 18 px promienia, dzięki czemu jest zwarty i proporcjonalny,
- wewnętrzny kreator ma wymuszoną szerokość 100%, co usuwa szerokie puste pasy po bokach,
- nagłówek ma kompaktowe przyciski cofnięcia i zamknięcia, a krok jest małą neutralną etykietą,
- karta urządzenia ma 78 px, akcja dodania 40 px, a odstępy boczne tylko 18 px,
- główna akcja jest grafitowa i spokojna wizualnie; nie używa jaskrawego niebieskiego,
- zmiana nadal dotyczy wyłącznie desktopowego modalu administratora; mobile i Supabase pozostają bez zmian.


## Kompaktowe okno urządzeń administratora — 9.34
- desktopowe okno `Urządzenia` nie ma już stałej wysokości 760 px; przy małej liczbie urządzeń dopasowuje się do treści,
- nagłówek i stopka są wyraźnie oddzielone, obszar roboczy ma lekkie szare tło, a każde urządzenie jest czytelną białą kartą,
- karta urządzenia jest niższa, ma uporządkowane oznaczenie Single/Multi oraz czytelny status kompletności tabliczek,
- `Dodaj kolejne urządzenie` jest zwykłym kompaktowym przyciskiem, a główna akcja na desktopie nazywa się `Zapisz urządzenia`,
- zmiana jest ograniczona do desktopowego modalu administratora; mobilny kreator zachowuje swój układ,
- brak nowego SQL i zmian po stronie Supabase.


## Przeciążenie Supabase bez fałszywego wylogowania — 9.33
- statusy `500`, `502`, `503`, `504`, timeouty i typowe błędy połączenia mają jeden czytelny komunikat: `Serwer chwilowo przeciążony — spróbuj ponownie`,
- przejściowa awaria nie jest opisywana jako błąd autoryzacji i nie usuwa bieżącego użytkownika z aplikacji,
- przywracanie danych po awarii jest automatycznie ponawiane co 5 sekund,
- aplikacja czyści sesję dopiero po rzeczywistym zdarzeniu `SIGNED_OUT`; prawdziwe `401/403`, RLS i wygaśnięty JWT nadal są obsługiwane jako błędy uprawnień,
- przypisanie montera pozostaje zapisane nawet wtedy, gdy osobna wysyłka powiadomienia push chwilowo zwróci błąd,
- zmiana nie wymaga SQL ani zmian w RLS, Storage i Edge Functions.


## Pełne lokalne dopasowanie modeli Rotenso — 9.32
- `Odczytaj kody` porównuje rozpoznany nadruk z pełnym wbudowanym katalogiem 214 pozycji EAN i 213 unikalnych kodów modeli Rotenso,
- dopasowanie toleruje typowe pomyłki lokalnego odczytu, ale wynik przyjmuje wyłącznie wtedy, gdy prowadzi do potwierdzonej pozycji katalogowej,
- `ES50Xi R17`, `ESSOXi R17`, `ES5OXi R17` i wariant z dodatkowymi odstępami prowadzą do `Rotenso / Elis Silver / 5,0 kW / JW / EAN 5905567614293`,
- poprawiono także profil obrazu dla kodów umieszczonych w górnej lewej części etykiety,
- numer seryjny nadal pochodzi wyłącznie z prawdziwego kodu Code 128/39; funkcja nie uruchamia OpenAI,
- brak nowego SQL i brak zmian Edge Functions, Storage oraz RLS.


## Urządzenia i tabliczki administratora — 9.29
- desktop: w szczegółach montażu, w sekcji `Urządzenia`, administrator ma przycisk `Dodaj / edytuj urządzenia i tabliczki`,
- desktop: przycisk otwiera ten sam kreator Single/Multi co na mobile, z wyborem marki, modelu, mocy, liczby JW oraz zdjęciami tabliczek JZ/JW,
- desktop: zapis urządzeń aktualizuje wyłącznie pola urządzeń danego zlecenia, a nowe zdjęcia tabliczek trafiają do prywatnego `job-photos/.../nameplates/`,
- desktop: istniejące zdjęcia tabliczek są rozpoznawane i pokazywane w kreatorze, więc można dopisywać brakujące urządzenia bez utraty wcześniejszych tabliczek,
- mobile administratora: w karcie montażu pojawia się przycisk `Urządzenia`, który otwiera dotychczasowy mobilny kreator używany przez pracowników,
- pracownik: dotychczasowy przycisk `Tabliczki` i jego workflow pozostają bez zmian,
- brak nowego SQL i brak zmian Edge Functions.

## Automatyczne prostowanie kodów kreskowych — 9.28
- `Odczytaj kody` najpierw zachowuje dotychczasową szybką ścieżkę dla oryginalnego kadru,
- dopiero gdy brakuje EAN lub numeru seryjnego, uruchamia automatyczny sweep kątów: -18°, -15°, -12°, -9°, -6°, -3°, +3°, +6°, +9°, +12°, +15°, +18°,
- każdy kąt jest sprawdzany w wersji zwykłej i kontrastowej, z białym tłem po obrocie,
- retry obejmuje uniwersalny lokalny dekoder, natywny BarcodeDetector (jeśli przeglądarka go udostępnia) oraz lokalny dekoder EAN-13,
- ścieżka nadal jest w 100% lokalna i nie uruchamia AI ani OCR; AI pozostaje wyłącznie ręczną opcją awaryjną.

## Głosowy komentarz administratora na desktopie — 9.25
- przy polu `Komentarz administratora` w desktopowym formularzu zlecenia dodano mikrofon po prawej stronie,
- kliknięcie mikrofonu otwiera kontrolowane okno `Nagrywanie komentarza`,
- nagrywanie kończy się jawnie przyciskiem `Zakończ nagrywanie`, a rozpoznany tekst trafia bezpośrednio do `admin_note`,
- na komputerze natywne dyktowanie jest wspierane w Chrome/Edge; przy nieobsługiwanej przeglądarce aplikacja pokazuje czytelny komunikat,
- zmiana nie przebudowuje mobilnego formularza i nie wymaga SQL/Supabase.

## Niezależne przewijanie Montaży na desktopie — 9.24
- po otwarciu szczegółów lewa lista zleceń i prawy panel szczegółów przewijają się niezależnie,
- pionowe kółko myszy nad tabelą jest kierowane bezpośrednio do lewego panelu listy,
- wysokość split-view jest ograniczona do aktualnego viewportu, dzięki czemu lista nie kończy się pod dolną krawędzią ekranu,
- zmiana dotyczy tylko desktopowego modułu `Montaże`; mobile pozostaje bez zmian.

## Kompaktowy formularz bez przełączników SMS — 9.23
- `Zgoda na SMS` i `Aktywne przypomnienia` nie są już pokazywane w formularzu,
- `sms_consent` i `sms_reminder_enabled` są zapisywane jako `true` przy tworzeniu i edycji,
- usunięto stały opis `Mów naturalnie, bez komend i bez podawania nazw pól`; samo dyktowanie działa bez zmian.

## Faktyczna naprawa mobilnego formularza — 9.22
- komentarz administratora korzysta teraz bezpośrednio z tego samego `voiceFieldRow`, który działa przy `Miejscowość` i `Ulica i numer`,
- mikrofon komentarza jest drugą, stałą kolumną 44 px po prawej stronie pola,
- przy pustym komentarzu nie pokazuje się `Wyczyść komentarz`; przy pustej dacie nie pokazuje się `Wyczyść datę`,
- `Data montażu` ma własny `installationDateInputShell` z widocznym zaokrągleniem i kontrolą overflow; natywny input daty nie używa już ogólnej klasy `.input`,
- układ krytycznych elementów jest zapisany również bezpośrednio w JSX, więc starsze reguły mobile nie mogą ponownie zrzucić mikrofonu pod pole.

## Mobilny klient pracownika, głosowy komentarz i Diagnostyka pod D — 9.19
- administrator: Diagnostyka nie zajmuje już miejsca na pierwszym ekranie; otwiera się z przycisku `D` obok przeładowania,
- administrator: pole `Komentarz administratora` ma mikrofon do natywnego dyktowania,
- pracownik: przycisk `+` otwiera formularz dodania nowego klienta/zlecenia,
- wpis utworzony przez pracownika zawsze startuje jako `Nowe`, ma pustego głównego montera i dopiero administrator wybiera głównego montera,
- twórca-pracownik otrzymuje wyłącznie dostęp do utworzonego zlecenia przez `job_access`, bez automatycznego przypisania jako główny monter,
- kontrahent jest tworzony/dopasowywany przez ograniczoną funkcję Supabase `worker_create_or_get_contractor_for_job`; pracownik nie otrzymuje dostępu do katalogu kontrahentów ani prywatnych danych istniejących klientów.

## Mobilna diagnostyka i bezpieczne przejęcie subskrypcji push — 9.18

- administrator na mobile ma jawny panel `Diagnostyka` pod sekcją Push, z przyciskami `Wyślij test push na ten telefon` i `Pobierz raport diagnostyczny`,
- usunięto ikonę diagnostyki z górnego rzędu administratora; nagłówek ma dzięki temu tylko `Dodaj` i `Przeładuj`,
- zapis/odświeżanie subskrypcji mobilnej nie wykonuje już bezpośredniego UPSERT-u do `push_subscriptions`, który przy zmianie konta na tym samym iPhonie mógł zostać zablokowany przez RLS,
- synchronizacja endpointu odbywa się przez uwierzytelnioną Edge Function `send-assignment-push`, która sama ustala użytkownika z sesji,
- przy zmianie właściciela endpointu backend wymaga zgodności obu kluczy subskrypcji (`p256dh` i `auth`), więc inny użytkownik nie może przejąć obcego endpointu tylko po jego adresie,
- RLS tabeli `push_subscriptions` pozostaje włączone i restrykcyjne dla bezpośrednich zapisów klienta,
- wyłączanie push również przechodzi przez backend i weryfikuje klucze bieżącej subskrypcji,
- zachowano test push konkretnego iPhone'a oraz retry zakończenia zlecenia z 9.17,
- brak wymaganej migracji SQL do wykonania przez użytkownika; wymaga wdrożenia aplikacji 9.18, Edge Function została zaktualizowana.

## Diagnostyka i niezawodność push — 9.17

- status `Push aktywne` wymaga teraz nie tylko lokalnej subskrypcji, ale również aktywnego wpisu bieżącego endpointu w `push_subscriptions`,
- przy wejściu do aplikacji oraz po powrocie z tła/focusie endpoint, klucze i `last_seen_at` są automatycznie synchronizowane z Supabase,
- desktopowa Diagnostyka administratora ma przycisk `Wyślij testowe powiadomienie push`, który testuje aktywne urządzenia administratora bez zmiany statusu zlecenia,
- Edge Function `send-assignment-push` obsługuje zdarzenie `push_test`, tylko dla administratora, i zapisuje wynik do `push_delivery_log`,
- obsługa `job_completed` ponawia po stronie serwera odczyt statusu `Zakończone`, a klient ponawia wyłącznie odpowiedź 409 w kontrolowanych odstępach.

## Nowy montaż mobile bez urządzeń — 9.16

- przy tworzeniu nowego montażu z `+` nie jest renderowana sekcja `Urządzenia w montażu`,
- nie pokazujemy wtedy typu single/multi, modeli, numerów seryjnych ani zdjęć tabliczek znamionowych,
- zapis nowego zlecenia działa bez urządzenia; pola `device_model` i `device_serial_number` pozostają puste,
- po utworzeniu zlecenia urządzenia nadal można dodać podczas edycji istniejącego montażu,
- osobny mobilny kreator urządzeń/tabliczek pozostaje dostępny i nie został uproszczony,
- wymaganie tabliczek JW/JZ przy zakończeniu montażu pozostaje bez zmian,
- desktop nie został zmieniony,
- brak nowej migracji SQL,
- test regresyjny: `npm run test:smoke:mobile-new-job-no-devices`.

## Mobilny panel administratora — 9.15

- górne menu `Montaże / Kontrahenci / Urządzenia / SMS` korzysta z czterech równych kolumn i nie może nachodzić na siebie przy szerokości iPhone'a,
- dodano obsługę `safe-area-inset-*` oraz `viewport-fit=cover`, aby menu nie wchodziło pod zegar, Dynamic Island ani ikony systemowe iOS,
- blok `WERSJA 9.15` oraz trzy akcje administratora (`Dodaj`, `Przeładuj`, `Diagnostyka`) są utrzymywane w jednym równym wierszu bez zawijania,
- usunięto osobną ikonę wylogowania administratora; kliknięcie pola z nazwą zalogowanego administratora wykonuje wylogowanie,
- pracownik zachowuje dotychczasową ikonę wylogowania, ponieważ kliknięcie jego nazwy nadal służy do przełączania listy przypisanych zleceń,
- przycisk odświeżania nie wywołuje już tylko `refreshAll()`: wykonuje `window.location.reload()`, czyli realnie przeładowuje aplikację i aktualne zasoby z Vercela,
- dodano blokadę automatycznego powiększania tekstu przez Safari w tym układzie, aby iOS nie rozsuwał etykiet menu,
- brak nowej migracji SQL i brak zmian w danych Supabase,
- test regresyjny: `npm run test:smoke:mobile-admin-header`.

## Data/godzina zakończenia + push do administratora — 9.14

- tabela `jobs` otrzymuje pola `completed_at` i `completed_by`, ustawiane automatycznie przez trigger dokładnie przy przejściu do statusu `Zakończone`,
- po ponownym otwarciu zlecenia metadane zakończenia są czyszczone; kolejne zakończenie zapisuje nową datę i godzinę,
- administrator w szczegółach montażu na desktopie i telefonie widzi **Zakończono: data + godzina** oraz, jeśli dostępne, użytkownika który zakończył zlecenie,
- stare zakończone zlecenia pozostają bez sztucznie wymyślonej godziny — interfejs informuje, że dokładna chwila nie była zapisywana przed 9.14,
- istniejąca Edge Function `send-assignment-push` obsługuje teraz również zdarzenie `job_completed`; po zakończeniu zlecenia wysyła push do aktywnych subskrypcji profili Administrator,
- pracownik może wywołać push zakończenia wyłącznie dla zlecenia, do którego ma dostęp; Edge Function ponownie sprawdza po stronie serwera, czy status w bazie rzeczywiście jest `Zakończone`,
- push nie blokuje zapisu zakończenia: jeżeli dostarczenie powiadomienia się nie uda, zlecenie pozostaje poprawnie zakończone,
- przed wdrożeniem uruchom `job-completion-tracking-v9.14.sql` w Supabase SQL Editor i ponownie wdróż Edge Function `send-assignment-push`.
- test regresyjny: `npm run test:smoke:job-completion`.

## Status tabliczek i ręczne potwierdzanie — 9.13

- na desktopowej liście **Montaże** dodano kolumnę **Tabliczki** pomiędzy monterem a datą montażu,
- zielony status **Potwierdzone** oznacza, że każda oczekiwana JZ/JW ma zatwierdzony odczyt zdjęcia albo administracyjne ręczne potwierdzenie,
- czerwony status **Niepotwierdzone** pokazuje również licznik, np. `1/2`, aby od razu było wiadomo, ile tabliczek pozostało do sprawdzenia,
- jeżeli montaż nie ma jeszcze urządzeń ani tabliczek, tabela pokazuje neutralne **Brak urządzeń** zamiast fałszywego zielonego statusu,
- w karcie każdego JZ/JW administrator może użyć **Potwierdź ręcznie**, również gdy zdjęcia tabliczki nie ma; potwierdzenie można później cofnąć,
- ręczne potwierdzenie jest zapisywane oddzielnie od zdjęcia i nie udaje, że zdjęcie istnieje,
- nowa tabela `nameplate_manual_verifications` jest dostępna wyłącznie dla administratora przez RLS,
- **mobile pozostaje bez zmian**: ręczne potwierdzenie administratora nie pozwala pracownikowi ominąć obowiązkowych zdjęć tabliczek przy zakończeniu montażu,
- przed wdrożeniem funkcji ręcznego potwierdzania uruchom w Supabase SQL Editor plik `nameplate-manual-verifications-v9.13.sql`.

## Odczyt tabliczek: kody + AI, bez lokalnego OCR — 9.12

- pozostają tylko dwa sposoby odczytu: **Odczytaj kody** oraz **Odczytaj przez AI**,
- `Odczytaj kody` analizuje wyłącznie rzeczywiste EAN-13 / Code 128 / Code 39; tekst z obrazu nie może zostać uznany za kod kreskowy,
- EAN i numer seryjny pozostają rozdzielone: EAN-13 zasila katalog produktu, a Code 128/39 może zasilać SN,
- AI odczytuje nadrukowaną markę, dokładny kod modelu, moc i w razie potrzeby numer seryjny lub EAN widoczny na zdjęciu,
- twarde wyniki kodów kreskowych mają pierwszeństwo przed wynikiem AI,
- model Rotenso odczytany przez AI jest oznaczany jako potwierdzony dopiero po dokładnym dopasowaniu do katalogu Rotenso; niepotwierdzony model AI jest blokowany przed automatycznym zapisem, dopóki administrator nie poprawi go ręcznie lub nie wyłączy zapisu modelu,
- usunięto `src/modules/desktop-nameplate-ocr.js` oraz cały `public/ocr/` z Tesseractem i danymi językowymi,
- zachowano walidację `Xi -> JW`, `Xo -> JZ`, `Xm -> JZ` oraz pełny katalog 214 kodów Rotenso,
- mobile i baza Supabase bez zmian; brak nowej migracji SQL.

## Różne układy etykiet bez wymuszania EAN-u — 9.11

- klasyczny układ `PC/EAN + SN` z 9.10 pozostaje bez zmian,
- dodano obsługę etykiet, na których kod kreskowy Code 128 zawiera numer seryjny, a kod modelu (np. `R35Xi R18`) jest nadrukowany nad kodem,
- brak EAN-u nie jest błędem, jeśli aplikacja ma pewny model z nadruku i pewny numer seryjny z Code 128,
- model jest odczytywany osobnym, skupionym OCR-em tylko z górnej części etykiety i musi odpowiadać dokładnemu kodowi istniejącemu w katalogu Rotenso 9.02,
- pojedynczy słaby wynik OCR modelu nie jest automatycznie zapisywany; wymagane są dwa zgodne przebiegi albo jeden wynik o wysokiej pewności,
- ograniczone korekty OCR dotyczą wyłącznie jednoznacznego markera `Xi/Xo` (`X1 -> Xi`, `X0 -> Xo`) i nadal muszą prowadzić do dokładnego modelu z katalogu,
- znany kod modelu nie może zostać omyłkowo potraktowany jako numer seryjny, nawet jeśli znajduje się w Code 128,
- realny przypadek `R35Xi R18 / SN 140201BFT7N28261B000931` ma dedykowany test regresyjny,
- mobile bez zmian i brak nowej migracji SQL.


## Uniwersalny odczyt kodów bez zgadywania SN — 9.10

- przycisk **Odczytaj EAN / Code 128** najpierw uruchamia uniwersalny dekoder kodów kreskowych obsługujący EAN-13 i Code 128 także tam, gdzie przeglądarka nie udostępnia natywnego `BarcodeDetector`,
- zdjęcie jest skanowane w kilku zachodzących na siebie pasach, dzięki czemu górny kod PC/EAN i dolny kod SN są wykrywane niezależnie od dokładnego położenia na tabliczce,
- EAN-13 i Code 128 pozostają dwoma różnymi źródłami: EAN zasila katalog produktu, a Code 128 zasila numer seryjny,
- numer seryjny odczytany bezpośrednio z kodu kreskowego ma pierwszeństwo przed OCR,
- automatyczny OCR SN nie wpisuje już pierwszego „podobnego” ciągu; wynik OCR jest zapisywany wyłącznie, gdy identyczny numer z jawnego pola `SN/Serial` pojawi się w co najmniej dwóch niezależnych przebiegach,
- pojedynczy fragment taki jak `0034B110171918` pozostaje wyłącznie w diagnostyce i nie trafia do pola numeru seryjnego,
- usunięto awaryjne wybieranie przez interfejs najdłuższego ciągu alfanumerycznego z surowych wyników,
- realny przypadek `I35Xi R14 / PC/EAN 5905567600791 / SN 540S25420034B110171916` ma dedykowany test regresyjny,
- poprawki 9.09 dotyczące `Xi/JW`, `Xo/JZ`, `Xm/JZ` oraz ochrony oficjalnego katalogu Rotenso pozostają aktywne,
- brak nowej migracji SQL; jeżeli naprawa katalogu z 9.09 została już uruchomiona, w 9.10 nie trzeba wykonywać SQL.

Czytnik ZXing jest ładowany leniwie tylko podczas odczytu tabliczki. Jeżeli nie może się uruchomić, aplikacja zachowuje dotychczasowy natywny czytnik, lokalny dekoder EAN-13 i ostrożny fallback OCR.

## Jednoznaczne PC/EAN, SN i JW/JZ — 9.09

- lokalny OCR nie przeszukuje już całego tekstu tabliczki w poszukiwaniu dowolnego 13-cyfrowego ciągu z poprawną sumą kontrolną; EAN jest akceptowany wyłącznie z jawnie oznaczonego pola `PC/EAN`, `EAN` lub `GTIN`,
- wynik `printed_text` z obszaru `SN` ani numeryczny `Code 128` nie może zostać automatycznie zaklasyfikowany jako EAN-13,
- naprawiono błąd wielkości liter `JZ`/`jz`, który przy zapisie potwierdzonego skanu mógł oznaczyć jednostkę zewnętrzną jako `indoor`,
- kod modelu ma pierwszeństwo przy klasyfikacji typu: `Xi → indoor/JW`, `Xo → outdoor/JZ`, `Xm2..Xm5 → outdoor/JZ`,
- dla EAN-ów obecnych w oficjalnym wbudowanym katalogu Rotenso dane producenta są nadrzędne i nie mogą zostać nadpisane przez rekord `confirmed_scan`,
- test regresyjny obejmuje dokładne przypadki `I35Xo R14 / 5905567600807` oraz `I35Xi R14 / 5905567600791 / SN 540S25420034B110171916`, a także zgodność JW/JZ wszystkich 214 kodów,
- do paczki dodano idempotentny `nameplate-product-catalog-repair-official-v9.09.sql`, który przywraca 183 aktualne oficjalne wpisy Rotenso w centralnym katalogu bez zmiany schematu bazy.

Po wdrożeniu 9.09 uruchom jednorazowo `nameplate-product-catalog-repair-official-v9.09.sql` w Supabase SQL Editor, aby wyczyścić ewentualne błędne `unit_type` zapisane przez starszą wersję. Aplikacja 9.09 sama chroni się przed takim rekordem, ale naprawa porządkuje centralny katalog.

## Uproszczone nowe zlecenie + zwarte menu desktop — 9.08

W oknie **Nowy montaż / zlecenie** nie ma już bloku **Urządzenia w montażu**, przełącznika single/multi ani pól modelu i numerów seryjnych. Urządzenia są uzupełniane później podczas realizacji montażu. Przy edycji istniejącego zlecenia dotychczasowa sekcja urządzeń pozostaje dostępna, więc nie tracimy możliwości podglądu i korekty starszych danych.

Lewy pasek administratora zachowuje ten sam układ i szerokość, ale ma mniejszą czcionkę pozycji (17 px zamiast 18 px), nieco niższe przyciski i mniejsze odstępy. Zmiana jest wyłącznie desktopowa i ma usunąć drobne pionowe przewijanie przy niższej wysokości okna przeglądarki.

Nie ma nowej migracji SQL.

## Natywne dyktowanie bez płatnego API — 9.07

Przycisk **Wprowadź głosowo** oraz mikrofony przy pojedynczych polach korzystają wyłącznie z `SpeechRecognition` / `webkitSpeechRecognition`, jeżeli przeglądarka udostępnia tę funkcję. Nie ma fallbacku `MediaRecorder`, nie ma wysyłania nagrania do `/api/transcribe-client-voice` i zwykłe dyktowanie klienta nie zużywa kredytów OpenAI.

Na desktopie użyj aktualnego **Chrome lub Edge**. Na iPhonie użyj **Safari** i zezwól stronie na mikrofon; jeżeli system tego wymaga, Siri musi być włączona. **Firefox** nie obsługuje tego mechanizmu w tej aplikacji — zamiast próby płatnej transkrypcji aplikacja wyświetla jasną informację o zmianie przeglądarki.

`OPENAI_API_KEY` może nadal istnieć w Vercel dla osobnej, ręcznie uruchamianej funkcji **Odczytaj przez AI** przy tabliczkach znamionowych. Nie jest używany przez dyktowanie danych klienta.

Nie ma nowej migracji SQL.

## Historia 9.06 — wycofany fallback desktopowy

Wersja 9.06 wprowadzała fallback `MediaRecorder` + serwerową transkrypcję OpenAI dla Firefox. Mechanizm został usunięty w 9.07 z powodu kosztu API i zależności od salda kredytów. 9.07 zastępuje ten sposób działania.

## Naturalne głosowe dane klienta bez komend — 9.05

Wersja 9.05 usuwa konieczność wypowiadania nazw pól. Pracownik może podać dane naturalnym ciągiem, np. `Jan Nowak Polna 19 przez 19 Zawiercie nowak p małpa e kropka pe el 600 700 909`. Aplikacja oddziela klienta, ulicę, numer domu i lokalu, miejscowość, e-mail i telefon.

Telefon jest wykrywany wyłącznie jako spójny 9-cyfrowy numer (lub numer z prefiksem +48), więc cyfry `19/19` z adresu nie mogą zostać do niego doklejone. Safari może zwrócić kilka wariantów rozpoznania; aplikacja prosi teraz o maksymalnie 5 alternatyw i wybiera wariant, który najlepiej pasuje do struktury danych klienta. Jeżeli e-mail jest niekompletny, np. Safari zwróci `@.pl`, aplikacja pozostawia pole e-mail puste i pokazuje ostrzeżenie zamiast zgadywać.

Nie ma nowej migracji SQL.

## Automatyczny OCR brakującego numeru seryjnego — 8.99

Po kliknięciu **Odczytaj EAN / Code 128** aplikacja zapisuje każdy uzyskany wynik niezależnie. Jeżeli EAN i model zostały rozpoznane, ale dolny kod Code 128 nie zwrócił numeru seryjnego, uruchamiany jest automatycznie szybki lokalny OCR ograniczony do dolnej części tabliczki i nadruku `SN`. Administrator nie musi drugi raz wybierać przycisku **Odczytaj nadruk OCR**.

Pełny lokalny OCR całej tabliczki jest nadal uruchamiany, gdy brakuje także EAN-u lub modelu. Numer seryjny odczytany z nadruku jest oznaczany jako wymagający ręcznego porównania znak po znaku. Analiza AI pozostaje wyłącznie ręczna i nie generuje kosztu bez kliknięcia. Nie ma nowej migracji SQL.


## Centrum synchronizacji zdjęć na telefonie — 8.98

Wersja 8.98 rozwija istniejącą lokalną kolejkę zdjęć bez zmiany sposobu zapisu montaży. Pracownik może dotknąć statusu połączenia i zdjęć w górnej części aplikacji, aby otworzyć **Centrum synchronizacji zdjęć**.

Centrum pokazuje zdjęcia zapisane wyłącznie na tym telefonie, zdjęcia aktualnie wysyłane oraz pozycje zakończone błędem. Każdy wpis zawiera rodzaj zdjęcia lub tabliczki, nazwę klienta, adres zlecenia, czas dodania, liczbę prób i ostatni komunikat błędu. Dostępne są akcje **Wyślij**, **Wyślij wszystkie**, **Odśwież** oraz **Otwórz zlecenie**.

Lista jest filtrowana do aktualnie zalogowanego pracownika. Zdjęcia z błędem są uwzględniane przy ręcznym „Wyślij wszystkie”, ale nadal korzystają z zabezpieczeń deduplikacji i blokady równoległego uploadu z wersji 8.82. Ostatni czas poprawnej synchronizacji jest zachowywany lokalnie na telefonie. Przy braku internetu przyciski wysyłania są zablokowane, a zdjęcia pozostają w IndexedDB. Nie ma nowej migracji SQL. Kontrola regresji: `npm run test:smoke:mobile-photo-sync-center`.


## Diagnostyka i kontrola prawdziwego wyglądu — 8.97

Wersja 8.97 nie zmienia działania montaży, OCR-u, zdjęć ani danych. Dodaje narzędzia, które ułatwiają ustalenie przyczyny błędu i blokują wydanie aplikacji z niezaładowanym CSS lub rozsypanym układem.

Administrator ma w desktopowym menu pozycję **Diagnostyka**. Przycisk **Pobierz raport diagnostyczny** tworzy plik JSON zawierający wersję aplikacji, przeglądarkę, rozmiar ekranu, stan połączenia, wykorzystanie pamięci oraz ostatnie błędy techniczne. Na telefonie ten sam raport można pobrać z ikony dokumentu w górnym pasku; mobilny raport zawiera dodatkowo liczbę zdjęć zapisanych lokalnie, wysyłanych i zakończonych błędem.

Raport nie zawiera zdjęć, treści komentarzy, nazw klientów, adresów, telefonów ani e-maili. Tokeny, podpisane adresy plików i nazwy plików są maskowane. Najlepiej pobrać raport od razu po wystąpieniu problemu, przed odświeżeniem strony.

Przed wydaniem Playwright uruchamia pełną aplikację na rzeczywistym renderze Chromium dla desktopu oraz profilu iPhone. Test kontroluje między innymi załadowanie głównego fontu/CSS, brak poziomego przepełnienia, poprawny podział kolumn oraz brak skrajnie dużego lub małego tekstu. Screenshoty `desktop-release-visual.png` i `mobile-release-visual.png` są obowiązkowo sprawdzane i publikowane jako artefakty GitHub Actions. Brak poprawnego screenshota oznacza czerwone wydanie.

## Automatyczny lokalny odczyt PC/EAN i SN — 8.96

Wersja 8.96 usuwa zależność desktopowego czytnika tabliczek od zewnętrznego CDN. Po kliknięciu „Odczytaj EAN / Code 128” aplikacja najpierw używa natywnego czytnika przeglądarki i własnego lokalnego dekodera EAN-13. Gdy kreski kodu nie dadzą kompletu danych, automatycznie uruchamia lokalny OCR nadruków `PC/EAN`, `SN` oraz kodu modelu. Nie trzeba drugi raz klikać „Odczytaj nadruk OCR”.

Dla zgłoszonej tabliczki `RO35Xi R14` test regresyjny pilnuje wartości `5905567601132` oraz `540V9839703A70010130182`. Numer seryjny odczytany z nadruku jest oznaczony jako „Warto sprawdzić”, natomiast dokładny EAN nadal korzysta z katalogu Rotenso 8.95 i katalogu centralnego Supabase. Operacja ma limit czasu i można ją przerwać przez zamknięcie okna. Nie ma nowej migracji SQL.

## Rozszerzony katalog EAN Rotenso — 8.95

Wersja 8.95 dodaje **109 potwierdzonych kodów EAN/GTIN Rotenso** dla najczęściej spotykanych rodzin ściennych: Imoto, Ukura, Revio, Mirai, Teta, Roni, Elis, Luve, Versu i Fresh, wraz z wariantami kolorystycznymi oraz rozróżnieniem JW/JZ i rewizji R14–R18. Nie są wpisywane numery zgadywane — każda pozycja ma prawidłową sumę kontrolną EAN-13 i pochodzi z katalogu producenta lub zweryfikowanego katalogu dystrybutora.

Katalog działa w dwóch warstwach:

- **wbudowany fallback** — rozpoznaje 109 kodów EAN/GTIN i od razu wpisuje markę, model oraz moc, również przy chwilowym braku odpowiedzi Supabase;
- **centralny katalog Supabase** — może nadpisywać, poprawiać i rozszerzać dane na wszystkich komputerach bez kolejnej wersji aplikacji.

Dla istniejącej bazy uruchom po wcześniejszej migracji 8.92 plik `nameplate-product-catalog-full-current-v9.02.sql`. Aktualny pełny zestaw jest dostępny jako `wawis-katalog-ean-rotenso-v9.02.csv`; aplikacja zachowuje też starsze rewizje i aliasy używane przy już zamontowanych urządzeniach.

## Stabilny podgląd i zapis Code 128 — 8.94

Wersja 8.94 naprawia przypadek, w którym po poprawnym odczycie EAN i Code 128 znikało zdjęcie, a pola modelu i numeru seryjnego pozostawały puste. Przyczyną było odświeżenie podpisanego URL tego samego zdjęcia przez Supabase. Komponent traktował zmianę czasowego adresu jak podmianę pliku, czyścił podgląd i anulował operację pomiędzy wykryciem kodów a wypełnieniem formularza.

Obszar roboczy jest teraz powiązany ze stałą tożsamością rekordu zdjęcia. Zmiana czasowego URL nie resetuje pliku, kadru ani bieżącego odczytu. Numer seryjny z Code 128 trafia do pola natychmiast, jeszcze przed sprawdzaniem centralnego katalogu EAN. Nie ma nowej migracji SQL.

## Nieblokujący odczyt tabliczki — 8.93

Okno OCR otwiera się natychmiast, a odczyt EAN/Code 128, lokalny OCR nadruku i AI są osobnymi operacjami z limitami czasu i anulowaniem.

## Centralny katalog EAN — 8.92

Desktop może korzystać ze wspólnego katalogu EAN/GTIN w Supabase oraz importu CSV/XLSX. Wdrożenie katalogu wymaga jednorazowego uruchomienia `nameplate-product-catalog-v8.92.sql`.



## Pewny odczyt starszej tabliczki Rotenso — 8.91

Wersja 8.91 uzupełnia mapowanie EAN `5905567600821` dla modelu `Rotenso Imoto 5,0 kW (I50Xo R14)`. Czytnik kodów po niepełnym wyniku uruchamia lokalny OCR nadruku, aby odzyskać dokładny kod modelu lub numer seryjny bez kosztu AI.

Dodano także kontrolę zgodności tabliczki z miejscem zapisu: kod `Xo` (jednostka zewnętrzna) nie zostanie wpisany do pola `JW`, a kod `Xi` nie zostanie wpisany do `JZ`. Aplikacja wyświetla wtedy jasny komunikat o błędnie przypisanym zdjęciu. Nie ma nowej migracji SQL.


## Naprawa usuwania komentarzy — 8.90

Wersja 8.90 naprawia zawieszające się okno `Usunąć komentarz?`. Po skutecznym usunięciu komentarza modal zamyka się natychmiast, a odświeżenie listy zleceń i szczegółów działa w tle. Operacje sieciowe mają limit czasu, więc przy problemie z połączeniem przycisk nie pozostaje bez końca w stanie `Trwa...`. Ponowne usunięcie komentarza, którego nie ma już w bazie, jest traktowane jako poprawnie zakończone.

Zmiana dotyczy mechanizmu komentarzy na desktopie i jego wspólnego odpowiednika mobilnego. Nie wymaga migracji SQL i nie zmienia wyglądu, zdjęć, tabliczek ani danych klientów.


## Szersza tabela i podgląd tabliczki z wiersza — 8.89

Wersja 8.89 rozwija działającą tabelę z 8.88. Usunięto osobną kolumnę `Akcje`, aby na ekranie iPhone’a zwiększyć szerokość kolumny `Status`, zachować cały nagłówek w jednej linii i powiększyć odstęp od zielonego potwierdzenia. Tabela ma teraz cztery kolumny: `Urządzenie`, `Model / moc`, `Tabliczka` i `Status`.

Cały wiersz JZ lub JW jest klikalny. Dla zapisanej tabliczki dotknięcie oznaczenia jednostki, modelu, opisu tabliczki albo statusu otwiera istniejący podgląd zdjęcia. Przy błędzie wiersz ponawia wysyłkę, a przy brakującej tabliczce otwiera edycję urządzeń. Krytyczne style nadal są osadzone razem z komponentem, bez zmian w głównym CSS, synchronizacji zdjęć, desktopie i Supabase. Nie ma nowej migracji SQL.

## Mobilna tabela urządzeń odporna na cache — 8.88

Wersja 8.88 została przygotowana na stabilnej bazie 8.86 i zmienia wyłącznie sekcję `Urządzenia i tabliczki` w mobilnej karcie montażu. Tabela ma pięć osobnych kolumn: `Urządzenie`, `Model / moc`, `Tabliczka`, `Status` i `Akcje`. JZ jest oznaczone na niebiesko, a JW na zielono.

Najważniejsza naprawa techniczna polega na tym, że krytyczny CSS tabeli jest dostarczany razem z modułem JavaScript komponentu i osadzany bezpośrednio w widoku. iPhone nie może już uruchomić nowego komponentu z poprzednią, zapamiętaną wersją stylów tabeli. Stabilny bootstrap całej aplikacji z 8.86 pozostaje bez zmian. Nie ma nowej migracji SQL.


## Awaryjne przywrócenie stabilnej aplikacji — 8.86

Wersja 8.86 wycofuje nieudane zmiany wizualne 8.83–8.85 i wraca do stabilnego interfejsu z wersji 8.82. Zachowuje obsługę wielu adresów klienta oraz naprawę synchronizacji i duplikowania zdjęć. Mobilna aplikacja, główny arkusz CSS i arkusz tabel są ponownie ładowane razem przed uruchomieniem Reacta. `index.html` ma dodatkowo minimalny styl awaryjny, który zapobiega wyświetleniu surowej strony HTML, gdyby główny CSS nie został pobrany.


## Wiele adresów jednego klienta — 8.81

Jeden klient może mieć teraz kilka nazwanych lokalizacji, na przykład `Dom`, `Firma` i `Magazyn`, z jednym adresem głównym. Administrator wybiera właściwy adres podczas tworzenia montażu albo dopisuje nowy bez zakładania drugiej karty klienta.

Każde zlecenie zachowuje własną kopię adresu, więc późniejsza zmiana kartoteki nie modyfikuje historii. Pełna lista adresów jest również zachowywana w eksporcie/imporcie XLSX i uwzględniana przez globalne wyszukiwanie desktopowe. Przed wdrożeniem należy uruchomić migrację `contractor-addresses-v8.81.sql` w Supabase SQL Editor.


## Porządek i kompletność testów — 8.80

Wersja 8.80 nie dodaje funkcji użytkowych. Usuwa martwy moduł `Serwisy`, stary endpoint Resend, osierocone testy wizualne i nieużywane grafiki. Przestarzały tekst w mobilnym Playwright został dopasowany do statusu `Zakończone · tylko podgląd`, a wartościowe kontrole kadrowania OCR przeniesiono do aktywnego testu desktopowego.

Pipeline desktopowy uruchamia teraz prawdziwy `test:e2e:desktop` oraz istniejące testy bezpieczeństwa RLS, Centrum 360, białego ekranu tabliczek i AI/kodów. Mobilny Playwright sprawdza dodatkowo, czy zdjęcie zapisane offline przetrwa ponowne uruchomienie i wyśle się po odzyskaniu internetu oraz czy pusta sekcja komentarzy zakończonego zlecenia jest ukryta, a istniejąca historia pozostaje widoczna.

## Automatyczna kontrola wydania mobile — 8.79

Dodano osobny workflow GitHub Actions `.github/workflows/mobile-release-checks.yml`. Po pushu do `main`, każdej aktualizacji pull requestu do `main` albo ręcznym uruchomieniu pobiera zależności wyłącznie z publicznego npm, instaluje Chromium i uruchamia ten sam `npm run release:mobile -- --skip-version-bump`, którego używamy lokalnie.

Oznacza to dwa przebiegi wszystkich mobilnych smoke testów, dwa przebiegi rzeczywistego testu telefonu w Playwright, `verify:release` x2, produkcyjny build x2, `verify:bundle` x2, utworzenie ZIP-a i kontrolę jego zawartości. Paczka, `RELEASE-RESULT.md` oraz diagnostyka Playwright po błędzie są zachowywane jako artefakty. GitHub pokazuje wynik `ZIELONY` tylko po pełnym sukcesie albo `CZERWONY` po dowolnym błędzie; czerwonej wersji nie wolno publikować.

Test `npm run test:smoke:mobile-ci` kontroluje, czy workflow nadal ma wszystkie wymagane kroki i czy trafia do końcowego ZIP-a. Przy uruchomieniu pełnego zestawu wykryto również i naprawiono usuwanie spacji podczas wpisywania wielowyrazowego modelu urządzenia; końcowy zapis nadal normalizuje brzegi tekstu. Nie dodano nowych modułów ani zmian w Supabase.

## Stabilny rejestr npm i build — 8.78

Dodano projektowy plik `.npmrc`, który ustawia publiczny rejestr `https://registry.npmjs.org/`, włącza zależności opcjonalne oraz wyłącza automatyczne `audit` i komunikaty `fund`. Skrypt `prepare:deps` dodatkowo przekazuje publiczny rejestr bezpośrednio do uruchamianych komend npm, dzięki czemu build nie korzysta z przypadkowego rejestru ustawionego globalnie w środowisku.

Dodano test `test:smoke:npm-registry`, który sprawdza zawartość `.npmrc`, wymuszenie rejestru w skrypcie builda oraz obecność `.npmrc` w końcowej paczce ZIP. Funkcje aplikacji mobilnej, desktop administratora i baza Supabase pozostają bez zmian.

## Puste komentarze na zakończonych zleceniach — mobile 8.77

Na zakończonej karcie montażu pracownika sekcja `Komentarze i pytania` jest automatycznie ukrywana, gdy po załadowaniu szczegółów nie ma żadnego komentarza. Jeżeli komentarz istnieje, pozostaje widoczny. Dla aktywnych zleceń sekcja nadal jest dostępna do wpisywania, a podczas pobierania szczegółów nadal pokazuje stan ładowania.

Zmiana dotyczy wyłącznie aplikacji mobilnej pracownika. Desktop administratora, statusy synchronizacji zdjęć i baza Supabase pozostają bez zmian.

## Uproszczenie aplikacji mobilnej 8.76

Na ekranie szczegółów zakończonego montażu pracownik widzi teraz jeden status `Zakończone · tylko podgląd` zamiast trzech powtarzających się opisów. Skrócono komunikaty pustych sekcji, usunięto powtórzone nagłówki tabliczek w kreatorze oraz stałą instrukcję o wymaganych tabliczkach z jego podsumowania.

Statusy operacyjne zdjęć (`Zapisano na telefonie`, `Wysyłanie`, `Zapisano w systemie`, `Błąd wysyłania`) pozostają bez zmian. Desktop administratora i baza Supabase nie zostały zmienione.

## Odczyt tabliczek na desktopie 8.75

Administrator ma dwie jawne metody odczytu: dokładny czytnik `EAN / Code 128` oraz analizę obrazu przez AI uruchamianą ręcznie. Aplikacja nie dopasowuje już rodziny Rotenso na podstawie podobnej litery. Przy każdym polu pokazuje źródło danych, a zapis następuje wyłącznie po ręcznym zatwierdzeniu.

W aplikacji mobilnej OCR i AI pozostają wyłączone. Zdjęcie tabliczki jest nadal źródłem prawdy.

### Konfiguracja Vercel dla analizy AI

Dodaj w projekcie Vercel zmienną środowiskową `OPENAI_API_KEY` dla środowiska Production. Opcjonalnie dodaj `OPENAI_NAMEPLATE_MODEL` (domyślnie `gpt-5.6`). Klucz jest używany wyłącznie w funkcji serwerowej `api/read-nameplate-ai.js` i nie trafia do przeglądarki. Zdjęcie jest wysyłane do OpenAI wyłącznie po świadomym kliknięciu „Odczytaj przez AI”; zwykłe otwarcie tabliczki i odczyt kodów nie uruchamiają płatnej analizy AI.

Wersja 8.69 zamienia desktopowy odczyt tabliczek w pełny ekran pracy z OCR-em. Po lewej stronie administrator widzi duże zdjęcie z powiększaniem, obrotem i poprawą kontrastu, a po prawej stronie ma markę, model, moc, numer seryjny oraz surowy wynik OCR. Kolorowa pewność pól pozostaje aktywna, a zapis do bazy nadal następuje dopiero po ręcznym zatwierdzeniu. Mobilna aplikacja pracownika pozostaje całkowicie bez OCR-u.

Wersja 8.67 uporządkowała desktopową kartę urządzeń: model, numer seryjny, tabliczka i status OCR są pokazane razem przy właściwej JZ/JW.

# Klima App

Aplikacja do katalogowania montaży klimatyzatorów dla firmy Wawis Klimatyzacja.

## Aktualna wersja
- 9.81
- numer wersji trzymamy w `app-version.json`, `package.json`, `package-lock.json` i `src/version.js`
- kolejną wersję zawsze zwiększamy o 1 na końcu, np. `7.15 -> 7.16`, a po `7.99` przechodzimy na `8.00`
- pełna historia zmian znajduje się w `CHANGELOG.md`

## Głosowe wprowadzanie danych klienta 9.04
- pełne dyktowanie nie kończy się po pierwszej frazie rozpoznanej przez Safari; aplikacja utrzymuje sesję i automatycznie łączy kolejne fragmenty aż do kliknięcia `Zakończ i sprawdź`,
- podczas mówienia widać na żywo tekst `Usłyszano do tej pory`, dzięki czemu pracownik od razu widzi, czy Safari nadal słucha,
- parser rozumie adresy wypowiadane naturalnie, np. `ulica Polna 19 przez 19 Zawiercie` → `Polna 19/19`, miejscowość `Zawiercie`,
- dodano głosowy e-mail, w tym formę `nowak małpa e kropka pe el` → `nowak@e.pl`,
- mikrofon przy pojedynczym polu nie jest ponownie uruchamiany przed zakończeniem poprzedniej sesji, co ogranicza błędy `audio-capture` na iPhonie,
- nadal można poprawić każde rozpoznane pole ręcznie lub osobnym mikrofonem,
- kod pocztowy jest zapisywany razem z miejscowością, a numer domu/lokalu razem z ulicą, zgodnie z dotychczasowym modelem bazy,
- brak nowej migracji SQL i brak zmian w zdjęciach, OCR tabliczek, komentarzach oraz katalogu Rotenso.

## Wiele adresów klienta 8.81
1. Przed wdrożeniem aplikacji uruchom w Supabase SQL Editor cały plik `contractor-addresses-v8.81.sql`.
2. Migracja nie usuwa danych: dotychczasowe pola `city` i `street` zostają zachowane jako adres główny i są przenoszone do listy `addresses`.
3. Na karcie kontrahenta można dodać kolejne lokalizacje, nazwać je np. `Dom`, `Firma` lub `Magazyn` i wskazać adres główny.
4. W formularzu montażu po wybraniu klienta pojawia się lista jego adresów oraz opcja dopisania nowej lokalizacji.
5. Każdy montaż nadal zapisuje własne `city`, `street` i `location`, dlatego zmiana kartoteki klienta nie zmienia starych zleceń.
6. Pracownik mobilny widzi wyłącznie adres przypisany do danego montażu; jego ekran nie został rozbudowany o zarządzanie adresami.
7. Eksport XLSX zachowuje wszystkie adresy w kolumnie `Adresy (JSON)`, a import odtwarza pełną listę lokalizacji.
8. Globalne wyszukiwanie desktopowe znajduje klienta również po dodatkowym adresie, nazwie lokalizacji i notatce.

## Ostatnia poprawka
- wersja `15.85` — czas pracy co do minuty, bez spóźnień, z podsumowaniem miesiąca; iPad przy wyjściu pokazuje, ile dziś przepracowane.
- wersja `15.84` — rejestrator godzin sam daje znać: powiadomienie o 7:15, zapomniane wyjścia na iPadzie i zdjęcia od razu w „Dziś”.
- wersja `15.83` — PIN na iPadzie: szczelniejsza blokada, a w „Godzinach” widać, kto odbił się PIN-em.
- wersja `15.82` — „Godziny”: własny PIN dla każdej osoby zamiast losowego.
- wersja `15.81` — iPad przy wejściu: awaryjny PIN, gdy czytnik breloków nie działa.
- wersja `15.80` — „Godziny”: podpowiedzi o pomyłkach przy odbijaniu i karta ewidencji każdego pracownika.
- wersja `15.79` — iPad przy wejściu: po wczytaniu od nowa zawsze widać „Przyłóż brelok do czytnika”.
- wersja `15.78` — „Godziny”: wyraźne usuwanie wpisu i pełny ekran na wąskim telefonie.
- wersja `15.77` — ekran iPada przy wejściu bez napisu o zdjęciu.
- wersja `15.76` — „Godziny”: jedno przyjście i jedno wyjście dziennie; po wyjściu iPad pokazuje „Już odbite”.
- wersja `15.75` — zdjęcie przy odbiciu na iPadzie (włącza administrator).
- wersja `15.74` — strona próbna kamery na iPadzie przy wejściu.
- wersja `15.73` — iPad przy wejściu prosi o jedno dotknięcie ekranu po włączeniu.
- wersja `15.72` — nowy pracownik ma własny kolor kółka z inicjałami.
- wersja `15.71` — administrator zakłada konto pracownikowi z aplikacji.
- wersja `15.70` — osoba bez konta w WAWIS może odbijać godziny brelokiem.
- wersja `15.69` — „Godziny”: urlopy, L4, święta, norma i nadgodziny, limit urlopu na rok oraz pełniejszy wydruk dla księgowej.
- wersja `15.68` — czas pracy liczony do najbliższego kwadransa, przyjście 10–20 minut przed 7:00 liczone od 7:00.
- wersja `15.67` — rejestrator: drugie przyłożenie rano to „Już odbite”, pewniejszy czytnik na iPadzie, ostrzeżenie, gdy iPad się nie łączy.
- wersja `15.66` — iPad przy wejściu nie odświeża się przy zwykłych aktualizacjach; rejestrator ma własny numer.
- wersja `15.65` — „Godziny”: informacja o dwóch brelokach odbitych prawie jednocześnie (tylko administrator).
- wersja `15.64` — iPad przy wejściu służy tylko do odbijania, bez wejścia do całej aplikacji.
- wersja `15.63` — iPad przy wejściu po zalogowaniu pokazuje tylko „Uruchom rejestrator”; poprawiony układ na iPadzie mini.
- wersja `15.62` — godziny pracy: rejestrator na iPadzie przy wejściu (breloki), „Godziny” dla administratora na telefonie i komputerze, wydruk miesiąca; u pracowników bez zmian.
- wersja `15.61` — po zakończeniu montażu protokół sam idzie do klienta mailem, a na ekranie widać, czy wyszedł; po zakończeniu można go wysłać ponownie.
- wersja `15.60` — po zakończeniu montażu aplikacja pyta o wysłanie protokołu do klienta; przy protokole widać, czy mail wyszedł.
- wersja `15.59` — numer telefonu wklejony z kontaktów iPhone'a (z niewidocznymi znakami) nie blokuje już zapisu montażu ani klienta.
- wersja `15.58` — rysunek na zdjęciu: przesuwanie, zmiana rozmiaru i usuwanie elementów zamiast powielania.
- wersja `15.57` — rysowanie palcem po zdjęciu montażu (trasa rur, otwór, jednostka, napis), zapis jako nowe zdjęcie.
- wersja `15.56` — przy urządzeniu spoza montaży administrator wybiera, czy klient dostaje SMS-y z przypomnieniem i ile lat.
- wersja `15.55` — w „Serwisach” można dodać klienta i urządzenie, którego firma nie montowała.
- wersja `15.54` — klient oznaczony „Nie chce” wraca na listę po SMS-ie za następny rok.
- wersja `15.53` — jedno wyszukiwanie w „Serwisach” i „Wystaw protokół” bez planowania wizyty, z e-mailem do klienta.
- wersja `15.52` — „Umówiony” i „Zrobiony” na karcie klienta w Serwisach, także bez SMS-a.
- wersja `15.51` — „Serwisy” zamiast „Urządzenia” i lista „Po SMS”: nieumówione, umówione, świeży SMS, zakończone.
- wersja `15.50` — Fakturownia: faktura wiąże się sama niezależnie od opisu pozycji, gdy klient i nabywca się zgadzają.
- wersja `15.49` — komputer, Montaże obok otwartego montażu: monterzy zawsze w jednej linii, licznik w Tabliczkach równo z kropką; „Wystaw fakturę” otwiera formularz sam także przy zablokowanym oknie.
- wersja `15.48` — komputer, Montaże obok otwartego montażu: status jako kolorowa kropka, kolumny wyrównane do środka, kółka monterów nie wchodzą na Tabliczki.
- wersja `15.47` — Fakturownia: ponowne „Wystaw fakturę” po wyjściu bez wystawienia dokumentu nie kończy się błędem o NIP powiązanym z innym kontrahentem.
- wersja `15.46` — komputer: gdy przeglądarka zablokuje nowe okno po „Wystaw fakturę”, WAWIS pokazuje link „Otwórz formularz w Fakturowni” zamiast błędu.
- wersja `15.45` — jednorazowe sprawdzenie, czy znaleziony ciąg jest hasłem szyfrowania kopii (workflow porównujący sekrety, wynik bez wartości).
- wersja `15.44` — Paliwo: kolor plakietki „Dodał” po skrócie nazwiska zamiast nazwiska w arkuszu (kolory bez zmian); repozytorium bez nazwisk pracowników.
- wersja `15.43` — publiczne repozytorium bez danych osobowych klientów i pracowników: dane fikcyjne w testach i dokumentacji, kolory plakietek po skrócie nazwiska, strażnik `smoke-public-repo-personal-data-v1543`.
- wersja `15.42` — Kosz zleceń: podgląd karty (dane, zdjęcia, protokoły) przed przywróceniem lub usunięciem oraz zaznaczanie i usuwanie wielu kart naraz.
- wersja `15.41` — Diagnostyka → Kosz zleceń: przywracanie i trwałe usuwanie usuniętych kart razem z plikami, usuwanie plików bez karty; okno usuwania karty mówi „Usuń do kosza”.
- wersja `15.40` — aktualizacja narzędzi programistycznych (8 z 10 ostrzeżeń `npm audit`), aplikacja bez zmian działania.
- wersja `15.39` — oszczędności na paliwie: zapasowa średnia krajowa ceny ON z biuletynu Komisji Europejskiej (przeliczona kursem NBP), gdy brak średnich dla Śląska; przed urzędową ceną maksymalną.
- wersja `15.38` — poprawki z audytu: Diagnostyka, Urządzenia i Centrum 360 na laptopie; ceny paliw bez AutoCentrum; bez podwójnych PUSH po zmianie subskrypcji.
- wersja `15.37` — strażnik kopii zapasowej w bazie (PUSH od 26 h bez kopii); ceny paliw z jednorazowym kodem; atrapa bazy z listą urządzeń jak produkcja.
- wersja `15.36` — Urządzenia: poprawna etykieta źródła (tabela devices); Centrum 360 bez stałego rysunku „trendu”; narzędzie podpisów pod „Narzędzia”; mniej szumu w Diagnostyce.
- wersja `15.35` — karta „Zespół” w Centrum 360: wersja na telefonie, aktywność, powiadomienia, kolejka zdjęć i tabliczki każdej osoby.
- wersja `15.34` — ochrona CSP włączona (blokuje, nie tylko raportuje); skrót skryptu przekierowania naklejki QR w 404.html.
- wersja `15.33` — czytnik kodów (EAN, Code 128, QR) z własnego serwera zamiast jsDelivr; komputer: „Wystaw fakturę” i tytuł w szczegółach montażu obok listy, karta urządzenia bez nachodzących etykiet; CSP rozpoznaje rozszerzenia przeglądarki.
- wersja `15.32` — iPhone: pasek „Nie dostajesz powiadomień o nowych montażach” i lżejsza aktualizacja (tylko zmienione pliki); kopie zapasowe dwa razy dziennie i strażnik, który uruchamia kopię i alarmuje po 26 h bez kopii.
- wersja `15.31` — komputer: tytuł „Urządzenia” w szczegółach montażu nie chowa się pod przyciskiem; lista obok otwartego montażu bez uciętych kolumn; Centrum 360 podświetla dzisiejszy dzień; naprawione 2 nieaktualne testy telefonu (audyt 17.12.2026).
- wersja `15.30` — komputer: Montaże z otwartym montażem do dołu okna; menu boczne bez przewijania na laptopie (bez zmiany rozmiaru liter).
- wersja `15.29` — iPhone: przerwana wysyłka z kolejki zdjęć od razu zwalnia zdjęcie (bez 3 min blokady „Wysyłanie”); stara tabliczka uzgadniana z serwerem od razu po starcie.
- wersja `15.28` — testy: pozostałe 12 funkcji bazy w atrapach (usuwanie urządzeń z montażu, FV, tabliczki, historia SMS, push, synchronizacja przyrostowa iPhone'a); bez zmian aplikacji.
- wersja `15.27` — testy panelu „Przeglądy serwisowe” od wyszukania do podpisanego protokołu; atrapa bazy zna funkcje wizyt serwisowych.
- wersja `15.26` — Montaże i Urządzenia: lista na całą szerokość, szczegóły po kliknięciu; trzy funkcje bazy niedostępne bez logowania.
- wersja `15.25` — testy bliżej produkcji: atrapy bazy z uprawnieniami produkcji, kontrola wywołań bazy, test list na ekranie laptopa; Urządzenia przewijają się do ostatniego wiersza.
- wersja `15.24` — szybsze wydawanie: testy iPhone'a w 2 procesach, jeden przebieg CI na wydanie; bez zmian aplikacji.
- wersja `15.23` — SMS „Po okresie przypomnień”: jeden wiersz na klienta; przedłużenie obejmuje wszystkie jego urządzenia, „teraz” wysyła jeden SMS.
- wersja `15.22` — Kontrahenci i Urządzenia (komputer): lista znowu się przewija, „Edytuj”/„Usuń”/„Historia SMS” widoczne w całości.
- wersja `15.21` — Kontrahenci: przy łączeniu duplikatów adresy dopisywane do karty, która zostaje (jeden numer, kilka adresów).
- wersja `15.20` — Kontrahenci: naprawione łączenie duplikatów (błąd uprawnień do zgłoszeń); po połączeniu karta z aktualnymi danymi klienta; „Usuń” pustej karty w grupie duplikatów.
- wersja `15.19` — Kontrahenci: bez importu/eksportu XLSX; nowy przycisk „Do poprawienia” (duplikaty z łączeniem, błędne e-maile i numery, nazwa-adres, brak telefonu w karcie).
- wersja `15.18` — „Kontrola montaży” bez zakładki „Bez protokołu” (protokół tylko na iPhonie z podpisem klienta).
- wersja `15.17` — „Kontrola montaży” (Centrum 360 → „Montaże do sprawdzenia”): zakończone montaże bez urządzenia, bez daty montażu albo bez protokołu; tylko odczyt.
- wersja `15.16` — numer telefonu obowiązkowy przy każdym nowym kliencie i montażu; moduł SMS bez kafelka „Brak telefonu”.
- wersja `15.15` — moduł SMS: kafelek „Brak telefonu” z wpisywaniem numeru, kolejka bez zaległych lat, zaznaczanie wielu w „Po okresie przypomnień”.
- wersja `15.14` — moduł SMS, „Po okresie przypomnień”: przycisk „Usuń” (bez przedłużenia i bez SMS; urządzenie, klient i historia zostają).
- wersja `15.13` — moduł SMS, „Po okresie przypomnień”: drugi przycisk „Przedłuż i wyślij SMS teraz” (SMS od razu, kolejne przypomnienia w rocznice montażu).
- wersja `15.12` — moduł SMS: kafelek „Po okresie przypomnień” (klienci po 5 latach przypomnień) i przycisk „Przedłuż o 5 lat” (kolejne rocznice montażu, maks. 10 lat).
- wersja `15.11` — ostrzeżenie SMS o zaciętych PUSH tylko w godzinach pracy 7:00–16:59.
- wersja `15.10` — SMS do administratora na 606 553 984, gdy PUSH na jego telefonie się zatnie (brak potwierdzenia odbioru przez 15 minut).
- wersja `15.09` — powiadomienia PUSH z wysoką pilnością (`urgency: high`) i ważnością 24 h we wszystkich 9 funkcjach wysyłających, żeby iPhone w uśpieniu dostawał je od razu.
- wersja `15.08` — Wyceny: trzy rodzaje oferty — zwykła, z etapami (I i II) i uproszczona (pozycje bez cen, „Koszt urządzeń wraz z montażem – … netto + VAT – … brutto”), w PDF i na stronie klienta (decyzja właściciela 06.12.2026).
- wersja `15.07` — Wyceny etap 2: wysyłka SMS i e-mail z linkiem, strona wyceny dla klienta (?w=…) z „Akceptuję” i „Mam pytanie”, PUSH o otwarciu, akceptacji i pytaniu, lista „Do przypomnienia”, historia (decyzje właściciela 06.12.2026).
- wersja `15.06` — Wycena PDF: szersze odstępy między kolumnami „j.m.” i „Cena netto”, suma etapu jako „Razem ETAP I: …” (zgłoszenie właściciela 06.12.2026).
- wersja `15.05` — Komputer: nowy moduł „Wyceny” (etap 1) — cennik Rotenso 2026, wyceny z pozycjami i etapami, netto + brutto 8%/23%, PDF na papierze firmowym, ręczne stany. Tylko administrator (zgoda właściciela 06.12.2026).
- wersja `15.04` — Komputer: w „Zakończone” i „FV” kolumna FV pokazuje stan faktury VAT napisem — FV / Ręcznie / Brak (decyzja właściciela 05.12.2026).
- wersja `15.03` — Komputer: piąta ikona „FV” (czerwona) w rzędzie statusów Montaży — zakończone montaże bez faktury VAT, z licznikiem. Tylko administrator, telefon bez zmian (decyzja właściciela 05.12.2026).
- wersja `15.02` — komputer: faktura potwierdzona nie pokazuje się już jako „niewystawiona” po powrocie z Fakturowni.
- wersja `15.01` — telefon: menu niżej (poza przyciemnieniem pod paskiem stanu), kolor paska = tło w trybie ciemnym.
- wersja `15.00` — telefon: niższy pasek modułów, większe ikony statusów montaży.
- wersja `14.99` — telefon: naklejki QR przypisywane bez internetu (kolejka, sprawdzenie na serwerze po powrocie zasięgu).
- wersja `14.98` — telefon: data montażu i notatka administratora zapisywane bez internetu.
- wersja `14.97` — telefon: pasek „Brak internetu” (tylko offline); modele i numery seryjne zapisywane bez internetu.
- wersja `14.96` — telefon: dane kontaktowe klienta zapisywane bez internetu i przy słabym zasięgu (kolejka offline).
- wersja `14.95` — komputer, Montaże: ikony statusów 72 px; wersja i „+” w nagłówku „Montaże” po prawej.
- wersja `14.94` — komputer: bez górnego paska wyszukiwania; Montaże — większe ikony statusów i filtr obok nich.
- wersja `14.93` — kolory osób: Piotr czerwony, Krystian niebieski; kółko z inicjałami w górnym pasku w kolorze osoby.
- wersja `14.92` — menu boczne komputera bez „Szablony SMS”, mieści się bez przewijania.
- wersja `14.91` — nowe naklejki QR z adresem serwis.wawis.pl; stabilny test MFA po wylogowaniu.
- wersja `14.90` — tryb ciemny także na komputerze (przełącznik w menu bocznym).
- wersja `14.89` — okna na telefonie nie przewijają strony pod spodem.
- wersja `14.88` — nowe zlecenie: Zamknij na dole, bez wprowadzania głosowego u góry; NIP + GUS w jednej linii; bez „Brak zdjęć.”.
- wersja `14.87` — tryb ciemny: zaznaczeni monterzy wyraźnie widoczni.
- wersja `14.86` — szczegóły montażu bez napisów o braku urządzeń i komentarzy oraz bez pustego „Usuń”.
- wersja `14.85` — edycja montażu: Zamknij obok Zapisz zmiany; tabela tabliczek mieści się w karcie urządzenia.
- wersja `14.84` — motyw ciemny na telefonie („Grafit z czerwienią”), przełącznik w nagłówku zamiast synchronizacji.
- wersja `14.83` — role kolorów, krok 3: kolory z kodu telefonu, wygląd bez zmian.
- wersja `14.82` — role kolorów, krok 2: kolory półprzezroczyste, wygląd bez zmian.
- wersja `14.81` — role kolorów (krok 1 do motywu ciemnego), wygląd bez zmian.
- wersja `14.80` — PUSH: nowe klucze telefonu dla tego samego adresu przyjmowane (bez blokady `push_credentials_mismatch`).
- wersja `14.79` — licznik SMS po ponownym logowaniu z kodem z telefonu.
- wersja `14.78` — licznik SMS w menu komputera liczy klientów na liście modułu SMS (także w weekend).
- wersja `14.77` — Diagnostyka: działy zwijane, bez opisów i bez kart AI/czytników tabliczek.
- wersja `14.76` — powiadomienie administratora o nowym logowaniu i blokada kont w Diagnostyce.
- wersja `14.75` — MFA etap 3: funkcje serwerowe (faktury, SMS, usuwanie wizyty, e-mail protokołu) wymagają sesji potwierdzonej kodem.
- wersja `14.74` — MFA etap 2: baza wymaga sesji potwierdzonej kodem od kont z włączonym kodem.
- wersja `14.73` — PUSH: równoległe sprawdzanie stanu bez nieobsłużonych błędów; Diagnostyka: kod limitu czasu PUSH, poprawny ślad.
- wersja `14.72` — kod z telefonu przy logowaniu administratora (MFA), etap 1: włączanie w Diagnostyce i krok kodu po haśle.
- wersja `14.71` — Diagnostyka: własne kody dla komunikatów PUSH / logowania / kontrahentów i „ślad” niesklasyfikowanych zdarzeń.
- wersja `14.70` — stabilność testów: service worker zablokowany domyślnie w testach (koniec awarii przeglądarki testowej); aplikacja bez zmian.
- wersja `14.69` — domknięcie porządków w stylach: usunięte nieużywane pliki; wygląd bez zmian.
- wersja `14.68` — łączenie podobnych kolorów półprzezroczystych: 84 → 59.
- wersja `14.67` — wspólne kolory półprzezroczyste (84 zmienne), wygląd bez zmian.
- wersja `14.66` — łączenie odcieni, progi 4 i 5: paleta 224 → 141 kolorów; ramki kart i aktywna zakładka bez zmian.
- wersja `14.65` — łączenie podobnych cieni: 155 → 107.
- wersja `14.64` — wspólne cienie (155 zmiennych), wygląd bez zmian.
- wersja `14.63` — łączenie odcieni, etap 3 (widoczne obok siebie): paleta 316 → 224 kolory.
- wersja `14.62` — łączenie odcieni, próg 2 (ledwo widoczne): paleta 482 → 316 kolorów.
- wersja `14.61` — łączenie odcieni, próg 1 (niewidoczne): paleta 760 → 482 kolory.
- wersja `14.60` — paleta kolorów, etap 9: główny arkusz komputera (1546 kolorów); wygląd bez zmian.
- wersja `14.59` — plakietki z inicjałami: Piotr Wasik niebieski (wcześniej zielony jak Kacper Monterski); reszta kolorów bez zmian.
- wersja `14.58` — paleta kolorów, etap 8: główny arkusz telefonu (1104 kolory), test w Safari/WebKit; wygląd bez zmian.
- wersja `14.57` — paleta kolorów, etap 7: ogólne style telefonu, menu, karty, Diagnostyka, tabela montaży; wygląd bez zmian.
- wersja `14.56` — paleta kolorów, etap 6: naklejki QR, protokoły szczelności, zgłoszenia; wygląd bez zmian.
- wersja `14.55` — paleta kolorów, etap 5: kreator urządzeń i zdjęcia tabliczek, wygląd bez zmian.
- wersja `14.54` — paleta kolorów, etap 4: szczegóły montażu (telefon i komputer), wygląd bez zmian.
- wersja `14.53` — paleta kolorów, etap 3: Kontrahenci na telefonie, wygląd bez zmian.
- wersja `14.52` — paleta kolorów, etap 2: moduł Paliwo (telefon i komputer), wygląd bez zmian.
- wersja `14.51` — wspólna paleta kolorów (etap 1: narzędzie, zabezpieczenia, moduł Serwis) bez zmiany wyglądu.
- wersja `14.50` — porządki w repozytorium (archiwum SQL i notatek) i atrapa bazy poza paczką produkcyjną.
- wersja `14.49` — CSP w trybie obserwacji i Permissions-Policy; jedna lista ról i jedno sprawdzanie administratora.
- wersja `14.48` — przegląd i poprawki przycisków modułu SMS (komputer i telefon).
- wersja `14.47` — przejścia do montażu/kontrahenta z podglądów modułu SMS.
- wersja `14.46` — PDF faktury z Fakturowni także na telefonie (administrator).
- wersja `14.45` — podgląd i pobranie PDF faktury z Fakturowni (tylko administrator).
- wersja `14.44` — automatyczny obrót podpisu z obróconego telefonu według kierunku pisania.
- wersja `14.43` — automatyczne potwierdzenie drugiej faktury z rzędu (Edge Function `fakturownia-client`).
- wersja `14.42` — temperatura w protokole szczelności także dla miejscowości zapisanych z kodem pocztowym (migracja do uruchomienia).
- wersja `14.41` — licznik SMS-ów do zatwierdzenia w lewym panelu działa przez RPC.
- wersja `14.40` — „Szukaj w GUS” przy edycji montażu, bez nadpisywania danych.
- wersja `14.39` — podpis instalatora dopisywany do protokołów montażu sprzed 14.38 (zakładka „Protokoły”, oryginały jako poprzednie wersje).
- wersja `14.38` — protokół montażu z podpisem instalatora ze wzoru (pole „Pieczątka i podpis instalatora”).
- wersja `14.37` — zakładka „Protokoły” (nad Diagnostyką): pobieranie zbiorcze ZIP protokołów montażu i szczelności z zakresem dat.
- wersja `14.36` — wzory podpisów pracowników w Diagnostyce na komputerze.
- wersja `14.35` — temperatura protokołu szczelności uzupełniana przez serwer co 5 minut (pg_cron + pg_net, Open-Meteo); migracja `20261107150000`.
- wersja `14.34` — protokół szczelności tworzy się sam przy zakończeniu montażu (podpis ze wzoru, temperatura w tle); podgląd wzorów podpisów w Diagnostyce administratora; migracja `20261107140000`.
- wersja `14.33` — wzór podpisu pracownika w Diagnostyce; protokoły szczelności podpisują się automatycznie (data badania); bez banera do podpisu; temperatura próby podpowiadana (średnia dnia, Open-Meteo); migracja `20261107120000`.
- wersja `14.32` — próby szczelności dla starszych montaży: administrator wybiera instalatora, protokół trafia do jego podpisu; migracja `20261107100000`.
- wersja `14.31` — protokół szczelności: podpis także w polu osoby odpowiedzialnej, numery seryjne urządzenia; przycisk PDF na komputerze w sekcji „Urządzenia”.
- wersja `14.30` — naprawa okna podpisu protokołów szczelności na telefonie (style nie wczytywały się po buildzie: brak pola podpisu i przycisków).
- wersja `14.29` — instalator sam podpisuje swoje protokoły szczelności w aplikacji (wzór w bazie); podpis na PDF; migracja `20261106140000`.
- wersja `14.28` — zakładka „Próby szczelności” (komputer) i protokół z próby szczelności PDF dla zakończonych montaży; migracja `20261106130000`.
- wersja `14.27` — naklejki QR: partia 2 uzupełniona o 18 kodów (4 pełne strony wzoru 35 × 30 mm „ZGŁOŚ AWARIĘ LUB SERWIS”); migracja `20261106100000` tylko dopisuje kody.
- wersja `14.26` — kreator urządzeń: naklejka QR wymagana; „Dalej do podsumowania” zatrzymuje przy komplecie tabliczek bez naklejki.
- wersja `14.25` — na iPhonie naklejka QR wymagana do zakończenia montażu i przeglądu także od administratora; bez naklejki zakończy tylko administrator na komputerze.
- wersja `14.24` — naklejka QR wymagana do zakończenia montażu i przeglądu przez pracownika (administrator może zakończyć); „Szukaj w GUS” przy NIP w formularzu montażu; migracja `20261106120000`.
- wersja `14.23` — naklejka QR podczas przeglądu: każdy pracownik może przypisać wolną naklejkę do urządzenia z wizyty bez naklejki (także ze starej bazy); migracja `20261106090000`.
- wersja `14.22` — przeglądy serwisowe na komputerze: kliknięcie w datę/godzinę otwiera kalendarz, telefon klienta przy nazwie. iPhone bez zmian.
- wersja `14.21` — zgłoszenia: zakładki Awarie/Przeglądy, „Zaplanuj przegląd” do Przeglądów serwisowych, liczniki w menu (Zgłoszenia, SMS); kreator pokazuje przypisaną naklejkę QR; bez znaczka QR w nagłówku urządzenia.
- wersja `14.20` — klient skanuje naklejkę QR i zgłasza awarię lub przegląd; administrator dostaje push i widzi zgłoszenia w zakładce „Zgłoszenia” na komputerze (funkcja Edge `qr-service-request`, migracja `20261103200000`).
- wersja `14.19` — naprawione dwa nieaktualne testy (formularz nowego montażu, bramka wydania); test formularza wrócił do automatycznych testów. Bez zmian działania aplikacji.
- wersja `14.18` — faktura z Fakturowni wykrywa się sama w ciągu kilkunastu sekund po zapisaniu, bez przełączania zakładek; powiadomienie o SMS-ach do zatwierdzenia o 6:30, tylko od poniedziałku do piątku (weekend trafia do poniedziałku). Migracja `20261103150000` razem z `20261103140000` uruchamia właściciel.
- wersja `14.17` — kolejka SMS odświeża się sama codziennie rano, a administrator dostaje powiadomienie, gdy są SMS-y do zatwierdzenia (migracja `20261103140000`, uruchamia właściciel).
- wersja `14.16` — nagłówki bezpieczeństwa strony (ochrona przed osadzeniem w cudzej stronie, nosniff, referrer). Bez zmian działania aplikacji.
- wersja `14.15` — stabilny test kolejki diagnostyki (koniec przypadkowych czerwonych przebiegów CI) i decyzje właściciela z audytu w `CLAUDE.md`. Bez zmian działania aplikacji.
- wersja `14.14` — klient o tej samej nazwie: pracownik dostaje pytanie „Czy to ten sam klient?” zamiast cichego przypisania montażu do innej osoby. Bez zmian bazy.
- wersja `14.13` — funkcje odczytu tabliczki i licznika we Frankfurcie (obok bazy) oraz limit zdjęć montaży 20 MB / tylko obrazy (migracja `20261103110000`, uruchamia właściciel).
- wersja `14.12` — uprawnienia funkcji Edge: tryb diagnostyczny cen paliwa tylko dla administratora, wyszukiwarka GUS tylko dla pracowników i administratora. Bez zmian bazy i aplikacji.
- wersja `14.11` — ochrona danych: z repozytorium usunięto dane prawdziwych klientów (testy E2E na fikcyjnych danych tej samej długości, usunięte prototypy `preview-v4`). Migracja `20261103100000` (uruchamia właściciel) blokuje podrabianie wpisów dziennika zdjęć.
- wersja `14.10` — skaner naklejki QR w stylu kreatora urządzeń: biały arkusz nad kreatorem, małe napisy i przyciski, jasny podgląd aparatu.
- wersja `14.09` — naklejka QR w kreatorze urządzeń (krok 2, opcjonalna, jedna na zestaw multi), kompaktowa linia w karcie montażu, naklejki zostają przy właściwych urządzeniach po usunięciu urządzenia z montażu. Bez zmian bazy.
- wersja `14.08` — naklejki QR urządzeń: przypisanie przy montażu (opcjonalne, pracownik i administrator) i w Urządzeniach (administrator), skan aparatem iPhone'a otwiera montaż; jedna naklejka na urządzenie (multi = jedna). Migracja `20261102160000` wykonywana przez właściciela.
- wersja `14.07` — zgodność zestawu: Ukura H z agregatem Ukura (i odwrotnie) nie wywołuje już ostrzeżenia „Niezgodny zestaw Single”; inne pary rodzin nadal ostrzegają.
- wersja `14.06` — SMS: klient objęty już wysłanym SMS-em grupy (drugie urządzenie w oknie 62 dni) nie jest pokazywany jako „do wysłania” (snapshot zwraca wpisy aktywnych grup; migracja `20261102090000` tylko odczytowa, wykonywana przez właściciela); wysyłka zaznaczonych nie zatrzymuje się na pierwszej odmowie — pozostali klienci dostają SMS, odrzuceni są wymienieni z powodem.
- wersja `14.05` — aktualizacja aplikacji nie cofa już do pierwszego ekranu: po wymianie service workera przeładowanie tylko wtedy, gdy strona jest starsza niż serwer; po koniecznym przeładowaniu powrót do modułu, w którym był użytkownik (telefon i komputer). Obszar chroniony: mechanizm aktualizacji.
- wersja `14.04` — serwis: wynik urządzenia można zapisać bez kompletu sześciu czynności (co najmniej jedna; niewykonane oznaczone w PDF „✗ … — nie wykonano”); wyraźne podpowiedzi, dlaczego „Zapisz wynik” lub podpis są nieaktywne. Nowa zakładka „Wykonane” (Szukaj, Zaplanowane, Wykonane, Kosz). Migracja `20261031200000` wykonywana przez właściciela.
- wersja `14.03` — serwis: zdjęcia 1:1 jak w montażach — inicjały autora na miniaturze, krótka data bez ucinania, „Usuń” przy każdym zdjęciu także po podpisaniu (serwer chroni jedyne zdjęcie usterki w podpisanym protokole). Migracja `20261031160000` wykonywana przez właściciela.
- wersja `14.02` — serwis: podgląd zdjęć jak w montażach — miniatury w kartach (data, rozmiar, „Usuń” przed podpisem), dotknięcie otwiera zdjęcie na pełny ekran z powiększaniem i przewijaniem; usunięty mylący tekst „Zdjęcia opcjonalne…” przy usterce ze zdjęciem. Bez zmian bazy.
- wersja `14.01` — naprawa trwałego usuwania serwisu z Kosza (od 13.95 kończyło się komunikatem „Brak uprawnień do przydziału”, bez usunięcia danych): trigger przydziału przepuszcza zaufaną rolę serwerową; użytkownicy nadal muszą być administratorem. Test PostgreSQL używa realistycznej roli serwerowej bez identyfikatora użytkownika.
- wersja `14.00` — moduł serwisowy (administrator): serwer blokuje każdą zmianę wizyty w Koszu (dotąd tylko ekran); administrator może usunąć pomyłkowe zdjęcie przed podpisem; termin, uwagi i obsada zapisują się razem albo wcale. Naprawiony `version-bump.cjs` (nie kasuje poprzedniego wpisu README). Migracja wymaga osobnej decyzji właściciela przed wdrożeniem.
- wersja `13.99` — Tankowania na komputerze: zwijane sekcje bez formularza; oszczędności wg średniej ceny dla Śląska.
- wersja `13.98` — moduł serwisowy (administrator): usunięta nieaktualna instrukcja „wpisz USUN” w Koszu (jedno potwierdzenie bez zmian), historia przeglądów przy każdym urządzeniu klienta, historia wizyty (termin, status, przydział, e-maile), poprawne statusy „W trakcie” i „Oczekuje na podpis klienta”, widoczna historia wysyłek protokołu i świadome ponowienie e-maila po niepewnym wyniku zamiast trwałej blokady. Bez zmian bazy, RLS, Storage i Edge Functions.
- wersja `13.97` — oszczędności na własnym zbiorniku paliwa (administrator, komputer) wg urzędowych cen maksymalnych.
- wersja `13.96` — Kosz serwisowy: administrator usuwa serwis po jednym pytaniu „Czy na pewno chcesz trwale usunąć ten serwis?” (Anuluj/OK), bez wpisywania USUN i bez drugiego potwierdzenia. Zakres bezpiecznego kasowania bez zmian.
- wersja `13.95` — Kosz serwisów: administrator może nieodwracalnie usunąć wskazany serwis ze zdjęciami, podpisem i PDF po dwuetapowym potwierdzeniu; pozostali klienci, montaże i serwisy bez zmian.
- wersja `13.94` — serwisy: kosz tylko dla administratora (przywracanie bez utraty PDF i zdjęć), kadrowanie i walidacja podpisu jak w montażach, ponowne powiązanie PUSH sprawdzonym mechanizmem subskrypcji.
- wersja `13.93` — PUSH nowego przydziału serwisu, podpis w osobnym oknie jak przy montażu, inicjały wykonawców na nowych PDF; diagnostyka dostarczenia PUSH.
- wersja `13.92` — iPhone: data/godzina kompaktowe i wyśrodkowane bez ucinania; Piotr Wasik dostępny do przydziału serwisu.
- wersja `13.91` — mobilny serwis: data i godzina bez wyjścia poza ramkę; przydział tylko checkboxami, także podczas edycji.
- wersja `13.90` — czytelniejsze górne menu iPhone: większe, niespłaszczone etykiety w jednym rzędzie i proporcjonalne podświetlenie aktywnej zakładki. Bez zmian działania modułów.
- wersja `13.89` — pierwszy etap serwisów: mobilne wyszukiwanie klienta i urządzeń, umawianie przeglądu oraz przydziały, tylko administrator; bez udostępniania pracownikom.
- wersja `13.69` — odczyt tabliczki bez internetu wpisuje wynik czytnika telefonu (do sprawdzenia znak po znaku) zamiast zostawiać puste pola; EAN nigdy jako SN.
- wersja `13.68` — bez internetu okno „Brak internetu” z wyborem „Zamknij okno” / „Zostań w formularzu” zamiast blokującego komunikatu; „Zamknij okno” zachowuje wpisane dane do ponownego otwarcia (do zamknięcia aplikacji).
- wersja `13.60` — automatyczne potwierdzenie wystawionej faktury po wiarygodnym OID lub nowym, jednoznacznym numerze w oknie przygotowania. Dane nabywcy mogą różnić się od danych montażu, bez ryzyka nadpisania karty kontrahenta.
- wersja `13.59` — izolowany kompaktowy dialog po podpisanym protokole: dwie akcje obok siebie, bez zależności od ogólnych stylów.
- wersja `13.58` — kompaktowe okno po podpisaniu protokołu na iPhonie, dwa przyciski obok siebie, bez zmian logiki.
- wersja `13.57` — okno przypomnienia o zakończeniu po podpisanym protokole również dla mobilnego Administratora.
- wersja `13.56` — jednorazowe przypomnienie o zakończeniu montażu po podpisanym i zapisanym protokole (bez automatycznej zmiany statusu).
- wersja `13.55` — automatyczne ponowienie potwierdzania tabliczek po timeout LTE na iPhonie, z zachowaniem lokalnych zdjęć i ochroną przed duplikatami.
- wersja `13.53` — bezpieczne powiązanie faktury po ID dokumentu Fakturowni.
- wersja `13.52` — synchronizacja pola rysowania podpisu po obrocie iPhone'a, prawidłowy pierwszy dotyk.
- wersja `13.51` — kompaktowe przyciski i większe pole podpisu wyłącznie w poziomej orientacji iPhone'a.
- wersja `13.50` — automatyczna korekta pionowego podpisu na PDF z podglądem i kontrolą obrotu, bez zmiany zapisanego podpisu.
- wersja `13.38` — kompaktowe białe karty w Cenniku mobilnym (min. 44 px, padding 7 px); bez zmian funkcjonalnych.
- wersja `13.37` — skrócenie dwóch nazw Hiro Multi w Cenniku mobilnym do Jedn. Zew. / Jedn. Wew., bez zmian pozostałych modeli.
- wersja `13.36` — mniejsze przerwy i niższe karty modeli w Cenniku mobilnym; pełne nazwy i strefy dotyku co najmniej 44 px, bez zmian pozostałych modułów.
- wersja `13.35` — wyłącznie usunięcie bloku tytułu, opisu i wyszukiwarki z mobilnego Cennika; modele zaczynają się zaraz pod menu.
- wersja `13.34` — cennik mobilny: wszystkie modele zwinięte na starcie, automatyczne zwijanie poprzednio otwartego modelu, przełączanie jednej grupy naraz.
- wersja `13.33` — mobilny moduł Cennik z 36 pozycjami i VAT 8%; cztery przyciski admina mieszczą się w jednym rzędzie z pełnymi napisami, również na wąskim iPhonie.
- wersja `13.32` — kompaktowe karty urządzeń w mobilnym podglądzie protokołu, bez mocy kW, duplikacji rewizji i zawijania S/N.
- wersja `13.31` — rozdzielenie komunikatu o zapisanym protokole w mobile: administrator widzi datę i godzinę, pracownik tylko „Protokół zapisany”.
- wersja `13.30` — automatyczny PUSH wyłącznie do administratora po zapisaniu podpisanego protokołu; bez konieczności kończenia montażu i bez dodatkowych komunikatów pracownika.
- wersja `13.29` — mobilny kreator tabliczek odświeża rekord i zdjęcia z Supabase, rozpoznaje je po storage_path i bezpiecznie rozwiązuje niezależne zapisy bez nadpisywania cudzych zmian.
- wersja `13.28` — przy rozbieżności numerów SN najpierw ślepy odczyt AI nadruku; ręczne sprawdzenie wyłącznie gdy brak wiarygodnego rozstrzygnięcia.
- wersja `13.24` — desktop: krótkie „Brak zdjęć” w sekcji zdjęć montażu i dodatkowe wcięcie komunikatu pustej tabeli (24 px).
- wersja `13.23` — mobilny Protokół pod Urządzenia/Tabliczki, zablokowane Zakończ do podpisu i zapisu protokołu oraz kompletu urządzeń, dla obu ról.
- wersja `13.22` — podpis zachowany po korekcie adresu tylko dla protokołów od tej wersji, ponowny podpis i historia PDF bez usuwania oryginału.
- wersja `13.21` — komentarz w nowym montażu trafia do właściwej sekcji: administrator do admin_note, pracownik do comments, również głosowo.
- wersja `13.20` — kod pocztowy ukryty w trzech desktopowych listach montaży, bez zmian danych, dokumentów i mobile.
- wersja `13.19` — minimalnie zmniejszono odstępy w mobilnej edycji montażu administratora (6/8 px); komentarz, mikrofon i data bez zmian.
- wersja `13.18` — pole komentarza edycji administratora zmniejszone o jeden wiersz, bez ściskania pól i odstępów.
- wersja `13.17` — usunięto ciasny wariant edycji administratora przy małej wysokości iPhone; układ odniesiony do dodawania montażu.
- wersja `13.16` — widoczne odstępy i komentarz na rzeczywistych iPhone’ach; poprawiona reguła 741–860 px, kontrola 390×844.
- wersja `13.15` — większe odstępy 10 px i pole komentarza 148 px w edycji administratora na wysokich iPhone’ach; mniejsze ekrany zachowują układ i zapis.
- wersja `13.14` — mobilna edycja administratora: usunięte zbędne przyciski Wyczyść przy dacie i komentarzu, większe pole notatki i odstępy (data i mikrofon bez zmian).
- wersja `13.13` — ujednolicona edycja mobilna administratora z nowym montażem, oba mikrofony 16 px i regresje iPhone.
- wersja `13.12` — dyskretny mikrofon 16 px przy komentarzu nowego montażu, mniej pustych odstępów i test geometrii/kliknięcia na iPhonie.
- wersja `13.11` — mikrofon obok nagłówka Komentarz nowego montażu; testy dyktowania i układu iPhone.
- wersja `13.10` — usunięto zbędne trzy kropki i wysuwany panel, zachowano gesty oraz animowane szczegóły montażu.
- wersja `13.09` — rzeczywiście płynne otwieranie i zamykanie pełnych szczegółów klienta na liście montaży, naprawa natychmiastowego odmontowania; test iPhone z pomiarem ruchu.
- wersja `13.08` — wyraźnie płynniejsze otwieranie/zamykanie sekcji na iPhonie, obracane strzałki i testy czasu animacji; bez zmian funkcji.
- wersja `13.07` — mobilny panel szybkich działań z dołu oraz płynne rozwijanie sekcji z kontrolą ról i regresjami gestów.
- wersja `13.06` — naprawiono niewidoczne potwierdzenie zamknięcia kreatora urządzeń i tabliczek na telefonie; regresje iPhone dla obu ścieżek wejścia.
- wersja `13.05` — gest w prawo udostępnia Tabliczki i Protokół z kontrolą ról i danych, a gest w lewo nadal pokazuje telefon i nawigację.
- wersja `13.04` — gest przesunięcia kart montaży w lewo odsłania telefon i nawigację, bez zmiany zwykłego dotknięcia i przewijania.
- wersja `13.03` — mikrofon dyktowania komentarza administratora i pole 108 px w edycji mobilnej; poprzednia treść pozostaje zachowana.
- wersja `12.92` — automatyczne skracanie długich nazw firm na mobilnych kartach bez zmian danych.
- wersja `12.91` — pełny, wielowierszowy adres na mobilnej karcie montażu bez obcinania.
- wersja `12.90` — krótszy adres na mobilnych kartach i szczegółach montażu, bez utraty pełnych danych.
- wersja `12.89` — obowiązkowa kontrola graficznych regresji wszystkich modułów.
- wersja `12.88` — automatyczna regresja współdziałania modułów (również po CSS), wymuszona przed wydaniem.
- wersja `12.87` — jasny wygląd kadrowania tabliczki w mobilnym kreatorze, zachowany odczyt OCR.
- wersja `12.86` — naprawa niewidocznego okna odczytu tabliczki po kadrowaniu; automatyczny test hit-test na iPhonie i walidacja warstw CSS.
- wersja `12.85` — poprawka mobilnego kreatora MULTI-SPLIT: brak obciętych pól i poziomego rozjechania przy długich modelach; nowy test iPhone E2E.
- wersja `12.84` — administrator usuwa pojedyncze JW w MULTI-SPLIT; zachowane JZ oraz pozostałe JW/tabliczki, numeracja transakcyjna, minimum 2 JW.
- wersja `12.83` — Fakturownia: domyślna ilość `1` dla pozycji usługi w formularzu wystawiania; bez zmian cen, VAT i płatności.
- wersja `12.82` — Fakturownia: weryfikacja firm po poprawnym NIP nawet po aktualizacji danych przez GUS; dotychczasowe zabezpieczenia pozostały.
- wersja `12.81` — Fakturownia: ukryte pod menu przyciski awaryjne, przyspieszona weryfikacja pozytywna bez osłabienia kontroli montażu.
- wersja `12.80` — Fakturownia: serwerowy zapis stanu przed wystawieniem, automatyczne potwierdzenie jednoznacznie nowej faktury VAT po powrocie bez wpisywania numeru.
- wersja `12.79` — Fakturownia: faktury wystawione dla klientów bez mapowania external_id są znajdowane i bezpiecznie porównywane z danymi nabywcy na montażu.
- wersja `12.78` — Fakturownia: brak OID nie kończy szukania; WAWIS odnajduje dokumenty klienta do jawnego potwierdzenia, bez ryzykownego automatycznego dopasowania.
- wersja `12.77` — Fakturownia: szczegółowe powody braku automatycznego potwierdzenia, ponawianie kontroli i powiązanie wystawionej faktury po numerze z ochroną kontrahenta i montażu. Bez zmian płatności.
- wersja `12.76` — pakiet 4 Codexa: wiarygodne statusy, awaria startu, kolejka offline i nazewnictwo PUSH bez fałszywego potwierdzenia dostawy.
- wersja `12.68` — pakiet 3: weryfikacja odbiorców PUSH na serwerze, atomowe blokowanie duplikatów zdarzeń i numerowanie ponownych przypisań.
- wersja `12.67` — pakiet 2: kontrola JW/JZ przy zakończeniu, test modeli tabliczek i numer cyklu pod modelem w module SMS.
- wersja `12.66` — Pakiet 1 audytu: blokada niejednoznacznego dopasowania klientów w Fakturowni, konflikty notatek i idempotentne dostawy paliwa.
- wersja `12.65` — PUSH zapisuje etapy wysłano → odebrano → wyświetlono, z bezpiecznym tokenem receipt i bez blokowania samego powiadomienia.
- wersja `12.64` — mobilny licznik paliwa pokazuje tylko bieżący stan, a statystyki i dodawanie dostawy są rozwijane na żądanie.
- wersja `12.63` — licznik stanu zbiornika paliwa z automatycznym rozchodem tankowań.

- wersja `12.23` — SMS: nowa zakładka „Niewysłane”, ręczne ponowienie przeterminowanych wiadomości bez nadpisywania historii oraz usunięcie komunikatu o automatycznej wysyłce.

- wersja `12.22` — SMS Etap 5: przywrócenie 9 klientów do kolejki legacy, osobny odczyt „wysłane w tym miesiącu” bez limitu 300 oraz historia ograniczona do 300 ostatnich wpisów.

- wersja `12.21` — SMS Etap 4: staging claima przed SMSAPI, rozróżnienie odrzucenia i wyniku niepewnego, atomowy zapis akceptacji, `idx/check_idx`, odzyskanie przez webhook oraz fail-closed dla `{ok:false}`.

- wersja `12.20` — SMS Etap 3: harmonogram per urządzenie, kalendarzowe daty i 62 dni w Europe/Warsaw oraz ponowna serwerowa weryfikacja aktualnego numeru, zgody, włączenia przypomnień i terminu tuż przed wysyłką. Nowi klienci nadal mają SMS domyślnie włączony.
- wersja 12.04 — Fakturownia: kontrahent bez NIP jest synchronizowany jako osoba prywatna (company=false) z rozdzielonym imieniem i nazwiskiem; kontrahent z NIP pozostaje firmą.
- wersja `12.03` — desktop: po otwarciu Fakturowni aplikacja zapamiętuje istniejące faktury klienta; po powrocie sprawdza API i automatycznie oznacza „Faktura VAT wystawiona” tylko wtedy, gdy rzeczywiście powstała nowa wystawiona faktura VAT. Ręczny przycisk statusu pozostaje bez zmian i ma pierwszeństwo.
- wersja `12.02` — desktop: usunięto z formularza montażu sekcję „Instalatorzy (opcjonalnie)” i zagęszczono nowy formularz, aby mieścił się na ekranie bez przewijania przy typowym widoku desktopowym. Mobile bez zmian.
- wersja `12.01` — desktop otrzymał ten sam automatyczny lookup co mobile: kontrahent po pełnym NIP oraz kod pocztowy po miejscowości/adresie; formularz desktop dostaje klienta Supabase i od razu pokazuje znaleziony kod.
- wersja `12.00` — mobile: wpisanie pełnego NIP w nowym montażu wyszukuje istniejącego kontrahenta i automatycznie uzupełnia jego dane zamiast tworzyć duplikat.
- wersja `11.99` — naprawione przekazanie Supabase do mobilnego formularza, dzięki czemu automatyczny kod pocztowy rzeczywiście wykonuje lookup.
- wersja `11.98` — mobile: jeden główny przycisk głosowy, mniejsze pola formularza i automatyczne uzupełnianie kodu pocztowego bez czekania na wyjście z pola.
- wersja `11.97` — kod pocztowy może uzupełnić się także po samej znanej miejscowości; pełny adres nadal ma pierwszeństwo w GUGiK, a historyczny backfill adresów został zakończony.
- wersja `11.96` — automatyczne kody pocztowe z GUGiK, mobilny układ ulica → miejscowość + kod oraz przekazanie `post_code` do Fakturowni.
- wersja `11.95` — desktop: „Wystaw fakturę” synchronizuje klienta z Fakturownią i otwiera formularz faktury bez automatycznego tworzenia dokumentu.
- wersja `11.94` — dodano opcjonalny NIP do formularza klienta na desktopie i mobile; NIP zapisuje się przy kontrahencie i jest gotowy pod integrację z Fakturownią.
- wersja `11.93` — zagęszczony protokół PDF: mniejsze odstępy realizacji/płatności i adaptacyjna czcionka informacji prawnych pomagają utrzymać podpis klienta na stronie 1.
- wersja `11.92` — pustego montażu bez dodanego urządzenia nie można zakończyć; komunikat mobilny pokazuje konieczność dodania JW/JZ, a backend wymusza tę samą regułę dla każdej roli.
- wersja `11.91` — Potwierdzenie zapłaty jest stałą częścią protokołu; usunięto przełącznik Dodaj/Dodane i wymagany jest wybór Gotówka/Przelew.
- wersja `11.90` — naprawa freeze po wyjściu z protokołu: współdzielona blokada przewijania mobilnych modali jest zdejmowana dopiero po zamknięciu ostatniego modala.
- wersja `11.89` — usunięto Rodzaj / Zapłacono całość z formularza i PDF; poprawiono wyśrodkowanie i kolor daty oraz pozycję „zł”.
- wersja `11.88` — w mobilnym protokole najpierw wybiera się Gotówka/Przelew, a pole Kwota jest bezpośrednio pod spodem na pełną szerokość; nowa płatność nie ma domyślnej metody.
- wersja `11.87` — płatności w protokole ograniczone do Gotówka/Przelew; przelew może być zapisany bez kwoty (puste lub 0), a PDF nie drukuje pustej kwoty.
- wersja `11.79` — K12: spójna normalizacja kontrahentów w desktop/mobile/SQL/import; wyszukiwanie dodatkowych adresów; K14 świadomie pominięty.
- wersja `11.78` — audyt Kontrahentów etap 5: K16/K19/K21; pełne urządzenia na mobile, jawna świeżość/odświeżenie katalogu i kompletny snapshot kontrahentów bez mieszanej paginacji.
- wersja `11.77` — audyt Kontrahentów etap 4: K11/K13; poprawny import Status/Adresy (JSON)/numery wierszy i edycja istniejącego klienta ze współdzielonym telefonem lub e-mailem jako ostrzeżenie, nie blokada.
- wersja `11.76` — audyt Kontrahentów etap 3: K1/K2/K17; właściwy adres montażu, izolowana edycja urządzeń i stały okres przypomnień serwisowych dokładnie 5 lat.
- wersja `11.75` — audyt Kontrahentów etap 2: K8/K9/K15; ochrona draftu, unieważnianie starych odczytów i izolacja urządzeń po contractorId.
- wersja `11.74` — K6: bezpieczne, odzyskiwalne usuwanie montażu; brak kasowania plików Storage przed DELETE i brak zależności od niepełnego lokalnego cache zdjęć.
- wersja `11.73` — mobilne okno aplikacji ma stałą skalę 100%; pinch-zoom i ręczne pomniejszanie/powiększanie są wyłączone bez blokowania zwykłego przewijania.
- wersja `11.72` — mobilne logowanie nie czeka pozornie na dane: aplikacja pokazuje „Ładowanie danych…”, zachowuje lokalny snapshot, automatycznie ponawia przejściowe timeouty i nie dubluje pełnego refreshu po SIGNED_IN.
- wersja `11.71` — pracownik może utworzyć pierwszy protokół dla starego zakończonego montażu bez ręcznego potwierdzania `installer_ids`; monterzy są odtwarzani z historycznych przypisań tylko na potrzeby PDF.
- wersja `11.70` — na zakończonym montażu pracownik widzi neutralne `Zakończone` zamiast sprzecznego `tylko podgląd`; data zapisanego PDF jest opisana jako `Ostatnia wersja protokołu`, więc nie wygląda jak data pierwszego utworzenia dokumentu.
- wersja `11.69` — protokół PDF przełącza 3+ komplety JW/JZ na dwie kolumny bez rozdzielania kompletu; pracownik może też od razu drukować, uzupełniać i ponownie podpisywać zapisany starszy protokół bez blokady monterów.
- wersja `11.68` — jawna lista `installer_ids` oddziela monterów od `job_access`; starsze montaże wymagają potwierdzenia listy przed nowym protokołem, a edycja używa transakcyjnej kontroli konfliktów i zapisuje tylko zmienione pola.
- wersja `11.67` — po utworzeniu montażu błędy przypisań/powiadomień/PUSH nie cofają sukcesu INSERT; weryfikacja tabliczki sprawdza dokładnie nowy plik po deterministycznej ścieżce Storage.
- wersja `11.66` — pola płatności są pobierane razem z montażem; stary cache bez `payment_*` jest doładowywany przed protokołem, a zapis płatności aktualizuje kartę i listę montażów.
- wersja `11.65` — zapisane montaże nie pokazują już starych `job.devices` zamiast świeżych pól z serwera; usuwanie JW ze środka istniejącego montażu jest blokowane, żeby nie rozjechać przypisań tabliczek.
- wersja `11.64` — pełna edycja montażu wymaga połączenia i zachowuje formularz przy braku sieci; konflikt statusu offline przywraca potwierdzony stan zamiast pokazywać odrzucone „Zakończone”.
- wersja `11.63` — kliknięcie PUSH dotyczącego montażu otwiera właściwe zlecenie także przy wznowieniu już uruchomionej aplikacji PWA; aktywne okno dostaje `jobId` bezpośrednio, a deeplink URL pozostaje fallbackiem.
- wersja `11.61` — mobilna edycja klienta zachowuje powiązaną kartotekę i nadpisuje zmienione dane dla Administratora oraz Pracownika; historyczne duplikaty e-maila/telefonu nie blokują aktualizacji istniejącego klienta.
- wersja `11.60` — poprawiono parowanie Teta/Teta Mirror: jednostka zewnętrzna `TOxxXo` jest zgodna z jednostkami wewnętrznymi `TAxxXi` oraz `TMxxXi`, bez wyłączania blokady innych niezgodnych rodzin.
- wersja `11.59` — w zakończonych montażach mobile sekcja „Monterzy” startuje zwinięta, a „Komentarze i pytania” są zwinięte przy braku komentarzy i automatycznie rozwinięte, gdy komentarze istnieją.
- wersja `11.58` — moduł Paliwo obsługuje pojazdy bez numeru rejestracyjnego; dodano „Edward”, który na listach i w historii jest wyświetlany wyłącznie nazwą.
- wersja `11.57` — protokół PDF ma czarno-białą kartę „Oceń nas w Google” z kodem QR w prawym górnym rogu; sekcja realizacji zawiera tylko datę montażu i monterów, a potwierdzenie klienta zachowuje pełną szerokość.
- wersja `11.55` — podpis klienta ma wyższą rozdzielczość, wygładzanie Béziera, obsługę coalesced pointer events i naturalniejszą zmienną grubość kreski; eksport PNG zachowuje antyaliasing.
- wersja `11.54` — po `Uzupełnij protokół` dolna krawędź sekcji „Potwierdzenie klienta” jest automatycznie odsłaniana nad sticky footerem; używamy `scrollIntoView`, więc Safari samo wybiera faktyczny kontener przewijania.
- wersja `11.53` — po `Uzupełnij protokół` formularz zatrzymuje się 50 CSS px przed absolutnym końcem, zgodnie z drugim zrzutem referencyjnym użytkownika.
- wersja `11.52` — po `Uzupełnij protokół` aplikacja jedzie do absolutnego dołu faktycznie przewijanego kontenera na iPhonie, zamiast próbować korygować pozycję o stałą wartość.
- wersja `11.51` — po naciśnięciu `Uzupełnij protokół` mobilny formularz ustawia przewinięcie o wysokość nagłówka wyżej, zamiast zatrzymywać się w zbyt niskiej, mylącej pozycji.
- wersja `11.50` — desktop nie przywraca już z cache starego statusu `Potwierdzone 2/2`, gdy Supabase zwraca brak urządzeń i tabliczek.
- wersja `11.41` — uproszczono edycję danych klienta pracownika przez usunięcie sekcji urządzeń z tego formularza oraz poprawiono nakładanie się „Data utworzenia”.
- wersja `11.38` — w kroku 2 tabliczki znamionowe są nad danymi urządzenia; Marka i Model są pod zdjęciami, a pole Moc zostało usunięte z mobilnego formularza.
- wersja `11.37` — Single blokuje różne rodziny modelu JZ/JW (np. Imoto + Ukura); blokada działa podczas potwierdzania tabliczki i ponownie przy zapisie całego zestawu.
- wersja `11.36` — ekran „Sprawdź tabliczkę” wyraźnie wskazuje, czy wymagane jest zdjęcie tabliczki JZ czy JW, i pokazuje krótką instrukcję dla instalatora.
- wersja `11.35` — jasny, kompaktowy ekran weryfikacji tabliczki na mobile; niższe alerty, pola i przyciski oraz mniejszy podgląd zdjęcia.
- wersja `11.34` — mobilny grid kreatora nie rozciąga już kart; dodano test E2E na iPhonie z twardymi limitami wysokości i szerokości dla kroków 1, 2 i 4.
- wersja `11.33` — mniejsze podsumowanie urządzenia, kompaktowy przycisk dodania kolejnego urządzenia i niższe przyciski zdjęcia/galerii w tabliczkach.
- wersja `11.32` — mobilny kreator urządzeń ma mniejszy jednoliniowy nagłówek oraz bardziej kompaktowe karty Single/Multi i pola Marka/Model/Moc.
- wersja `11.31` — sam EAN z butelki/opakowania nie jest już traktowany jako dowód tabliczki; AI wymaga modelu z katalogu lub niezależnych danych technicznych tabliczki.
- wersja `11.30` — mobilna bramka tabliczek odrzuca słabe fałszywe trafienia OCR/dekodera i nie uruchamia AI dla zdjęcia bez niezależnych cech tabliczki znamionowej.
- wersja `11.29` — pole „Data zapłaty” ma osobną, stałą ramkę 38 px i na iPhonie odpowiada rozmiarem polu „Gotówka”, bez wystawania poza sekcję.
- wersja `11.06` — kreator rozróżnia przejście do podsumowania od właściwego zapisu urządzeń i tabliczek, potwierdza udany zapis i blokuje zamknięcie podczas zapisywania.
- wersja `11.05` — mobilny wskaźnik PUSH pokazuje zielone ON zgodnie z aktywną preferencją i zgodą systemową, także podczas naprawy synchronizacji; ręczne OFF nadal ma pierwszeństwo.
- wersja `11.04` — e-mail i adres w mobilnych szczegółach automatycznie zmniejszają czcionkę tylko wtedy, gdy nie mieszczą się w jednym wierszu; skrajnie długie wartości zachowują bezpieczny wielokropek.
- wersja `11.01` — mobilne szczegóły montażu są realnie zagęszczone na szerokości iPhone'a, pełny e-mail pozostaje widoczny, a wiersze urządzeń i przyciski zajmują mniej miejsca.
- wersja `11.00` — mobilne szczegóły montażu są bardziej zwarte, a e-mail, telefon, adres i nagłówki urządzeń pozostają w jednym wierszu na ekranie telefonu.
- wersja `10.74` — uzupełnij opis ostatniej poprawki po zakończeniu zmian.
- wersja `10.10` — trwały punkt wznowienia, przyrostowe odświeżanie, cicha diagnostyka, lepsza kolejka zdjęć i zewnętrzna kopia zdjęć oraz protokołów.
- wersja `9.99` — mobilny wykonawca zakończenia jest pokazany bez `Przez:` i w jednej linii, a strzałki, numery oraz wielokropek paginacji mieszczą się w jednym rzędzie.
- wersja `9.98` — data i wykonawca zakończenia są odsunięci oraz wyśrodkowani, a karty urządzeń na telefonie są domyślnie zwinięte i rozwijane osobno.
- wersja `9.97` — nagłówek i tabele protokołu powykonawczego są zwarte i wyrównane, REGON usunięto, a informacje i ustalenia mają większą czcionkę.
- wersja `9.96` — administrator może na desktopie podejrzeć, wydrukować i wysłać zapisany protokół zakończonego zlecenia.
- wersja `9.84` — protokół mobilny ma uporządkowane wiersze danych i karty urządzeń, a podpis klienta otwiera się na osobnym, nieruchomym ekranie z osobnym zatwierdzeniem.
- wersja `9.83` — protokół mobilny korzysta z tej samej pełnoekranowej obudowy i pojedynczego głównego elementu co działające okno „Dodaj urządzenie”.
- test `npm run test:smoke:technical-refresh` pilnuje, aby pełne odświeżenia nie wróciły do pojedynczych akcji, PUSH pozostał ograniczony, Centrum 360 używało cache, a timer offline nie działał przy pustej kolejce.
- wersja `9.75` — desktop i mobile mają odseparowane, ograniczone czasowo pobieranie szczegółów zlecenia; Realtime odświeża konkretne zlecenia, miniatury ładują się w tle, a chwilowy 500/504 nie zapętla spinnera ani nie usuwa ostatnich poprawnych danych.
- wersja `9.73` — usuwanie błędnego urządzenia nie rusza już fizycznych plików tabliczek pozostałych urządzeń; przypisanie tabliczki do urządzenia jest osobnym polem w bazie, a współdzielony plik jest chroniony przed usunięciem.
- wersja `9.72` — administrator może usunąć błędnie zapisane urządzenie bezpośrednio z tabeli urządzeń; usuwane są też jego tabliczki, a kolejne urządzenia są przenumerowywane.
- wersja `9.70` — PUSH jest obowiązkowy i bez możliwości wyłączenia w aplikacji; aplikacja sama naprawia brakującą subskrypcję oraz wymienia endpoint wygasły po 404/410.
- wersja `9.36` — strzałki galerii zdjęć montażu nie pokazują już tabliczek znamionowych; obie galerie są od siebie odseparowane.
- wersja `9.35` — desktopowy kreator urządzeń jest węższy, wypełnia swoją powierzchnię bez bocznych pasów i ma neutralny grafitowy wygląd premium.
- wersja `9.34` — desktopowe okno urządzeń administratora jest zwarte, profesjonalnie uporządkowane i pozbawione dużej pustej powierzchni.
- wersja `9.33` — przeciążenie Supabase pokazuje czytelny komunikat, nie udaje błędu autoryzacji i nie wylogowuje użytkownika.
- wersja `9.32` — `Odczytaj kody` korzysta z pełnego katalogu modeli Rotenso; `ES50Xi R17` daje Rotenso, Elis Silver, 5,0 kW i JW bez AI.
- wersja `9.30` — AI rozpoznaje dokładny kod Rotenso także z pełnej transkrypcji; `EO50Xo R17` uzupełnia Rotenso, Elis 5,0 kW i jednostkę zewnętrzną.
- wersja `9.29` — administrator może dodawać i edytować urządzenia oraz zdjęcia tabliczek na desktopie i mobile.
- wersja `9.26` — desktop i mobile: kolejne nagrania komentarza administratora są dopisywane do istniejącej treści zamiast ją zastępować.
- wersja `9.24` — desktop Montaże: niezależne przewijanie lewej listy i prawego panelu szczegółów po otwarciu zlecenia; kółko myszy nad tabelą przewija lewą listę.
- wersja `9.18` — mobile administratora: jawna Diagnostyka oraz bezpieczne przenoszenie zweryfikowanej subskrypcji push między kontami na tym samym iPhonie bez poluzowania RLS.
- wersja `9.17` — push administratora: automatyczna synchronizacja subskrypcji z Supabase, test push bez zamykania zlecenia oraz kontrolowany retry dla zakończeń.
- wersja `9.09` — desktop: rozdzielenie PC/EAN od SN, naprawa klasyfikacji Xi/Xo/JW/JZ i ochrona oficjalnego katalogu Rotenso przed błędnym nadpisaniem.
- wersja `9.06` — historyczna próba fallbacku MediaRecorder/OpenAI dla Firefox, wycofana w 9.07.
- wersja `9.05` — naturalne dyktowanie danych klienta bez nazw pól; telefon jest izolowany od cyfr adresu, Safari wybiera lepszą alternatywę rozpoznania, a niepełny e-mail nie jest zgadywany.
- wersja `9.00` — mobilny zapis tabliczek zamyka modal po potwierdzeniu, odświeża dane w tle i zapisuje etapy do diagnostyki.
- wersja `8.99` — po odczycie EAN/Code 128 brakujący numer seryjny jest automatycznie uzupełniany przez lokalny OCR tylko obszaru SN.
- wersja `8.98` — dodano mobilne Centrum synchronizacji zdjęć z listą kolejki, ponawianiem pojedynczym i zbiorczym oraz przejściem do zlecenia.
- wersja `8.94` — naprawiono znikanie zdjęcia i anulowanie wyniku po odświeżeniu podpisanego URL; numer seryjny z Code 128 trafia do formularza przed sprawdzaniem katalogu EAN.
- wersja `8.93` — rozdzielono odczyt EAN/Code 128, lokalny OCR i AI na osobne operacje z limitami czasu oraz anulowaniem.
- wersja `8.92` — dodano centralny katalog EAN/GTIN w Supabase i import CSV/XLSX; wymaga `nameplate-product-catalog-v8.92.sql`.
- wersja `8.91` — dodano brakujące mapowanie EAN starszego Imoto, lokalny OCR awaryjny dla nadruku modelu/SN oraz blokadę zapisania tabliczki JZ do JW lub odwrotnie.
- wersja `8.89` — poszerzono kolumnę statusu, usunięto osobną kolumnę akcji i umożliwiono otwieranie tabliczki po dotknięciu całego wiersza JZ/JW.
- wersja `8.88` — na stabilnej bazie 8.86 wdrożono pięciokolumnową mobilną tabelę urządzeń; jej krytyczne style są osadzane razem z komponentem JS, aby iPhone nie mógł użyć starego CSS dla nowego układu.
- wersja `8.86` — awaryjnie przywrócono stabilny interfejs 8.82, zachowując wiele adresów i naprawę zdjęć; dodano ochronę przed wydaniem aplikacji bez mobilnego CSS.
- wersja `8.81` — dodano wiele adresów jednego klienta, wybór lokalizacji przy tworzeniu montażu oraz zachowanie historycznego adresu na każdym zleceniu. Przed wdrożeniem uruchom w Supabase SQL Editor plik `contractor-addresses-v8.81.sql`.
- wersja `8.78` — dodano projektowy `.npmrc`, wymuszenie publicznego rejestru npm w `prepare:deps` oraz test chroniący konfigurację i obecność pliku w ZIP-ie.
- wersja `8.68` — wyłącznie desktop administratora: osobny kolorowy status pewności dla producenta, modelu i numeru seryjnego; mobile bez OCR-u i bez zmian.
- wersja `8.67` — wyłącznie desktop administratora: spójne karty JZ/JW z modelem, numerem seryjnym, tabliczką i zapisanym statusem OCR.
- wersja `8.66` — wyłącznie desktop administratora: globalne wyszukiwanie po klientach, telefonach, adresach, modelach, numerach seryjnych, numerach zleceń i monterach, z bezpośrednim otwieraniem właściwego rekordu; mobile bez zmian.
- wersja `8.65` — wyłącznie desktop administratora: ręczny OCR zapisanych tabliczek JZ/JW, edycja wyniku przed zatwierdzeniem oraz zapis do montażu i modułu Urządzenia; mobile bez OCR.
- wersja `8.64` — wyłącznie mobile: trwała kolejka zdjęć w IndexedDB z automatycznym ponawianiem po odzyskaniu internetu, czytelne statusy `Zapisano na telefonie / Wysyłanie / Zapisano w systemie`, ręczny przycisk `Wyślij ponownie`, lokalna kontrola jakości tabliczki bez OCR oraz sekcje `Ostatnio używane` i `Najczęściej wybierane` nad pełnym katalogiem Rotenso.
- wersja `8.62` — naprawiono przesunięty kadr tabliczek na iPhonie oraz wyświetlanie całego zdjęcia w mobile i desktopie. Usunięto globalny styl `img`, który rozdzielał pozycję ramki od obrazu; dodano pomiar rzeczywistego prostokąta obrazu, tryb `contain` dla podglądów tabliczek oraz zachowanie jakości wykadrowanego pliku bez drugiej stratnej kompresji.
- wersja `8.61` — pełny bieżący katalog Rotenso w kreatorze mobilnym, wyszukiwarka modeli, kategorie i moce dopasowane do wybranej rodziny.
- wersja `8.60` — hotfix bazy dla montaży bez numerów seryjnych. Uruchom w Supabase SQL Editor plik `devices-empty-serial-hotfix-v8.60.sql`; pozwala on zapisywać wiele urządzeń z pustym numerem seryjnym, zachowując unikalność numerów faktycznie wpisanych. Aplikacja mobilna rozpoznaje ten błąd i podaje czytelną instrukcję zamiast surowego komunikatu PostgreSQL.
- wersja `8.59` — wyłącznie mobile: po wykonaniu zdjęcia tabliczki otwiera się ekran kadrowania; pracownik może przesunąć i zmienić ramkę, ponowić zdjęcie oraz zapisać tylko wykadrowaną tabliczkę. OCR pozostaje wyłączony.
- wersja `8.58` — wyłącznie mobile: przebudowano widok `Urządzenia i tabliczki` w szczegółach montażu. Każda jednostka JZ/JW ma teraz jeden pełnoszeroki wiersz z oznaczeniem, modelem i prostą akcją `Dodaj` lub `Otwórz`. Usunięto z listy duże pola tabliczek, przyciski usuwania i historyczny numer seryjny; dodano czytelny status kompletu tabliczek dla każdego urządzenia.
- wersja `8.45` — dodano blokadę skanowania `Xi` do pola `JZ` i `Xo` do pola `JW` oraz testowego klienta Multi-Split z trzema JW.
- wersja `8.44` — naprawiono pełny odczyt SN `540V4020005A6130130004` z trudnej fotografii `RO50Xi R14`, ustabilizowano małą ikonę i jasny modal skanera oraz dodano pracownikowi ograniczoną akcję `Numery seryjne`.
- wersja `8.43` — rozszerzono mobilny słownik kodów Rotenso o serie, których nie było na przekazanych zdjęciach, w tym Luve Pro Black. `I35Xo R14` jest rozpoznawane jako `Imoto 3,5 kW`, `R…` oznacza Roni, a `RO…` oznacza Revio. Parser zachowuje moc, wariant `Xi/Xo` i rewizję `Rxx` oraz odrzuca nieznane moce.
- wersja `8.38` — dodano skanowanie numerów seryjnych z tabliczki znamionowej aparatem w mobilnym formularzu montażu. Przycisk `Skanuj` działa przy jednostce zewnętrznej i każdej jednostce wewnętrznej single/multi-split. Zdjęcie jest analizowane lokalnie na telefonie przez OCR, bez przesyłania tabliczki do zewnętrznej usługi; pracownik widzi podgląd, postęp, możliwe wyniki oraz edytowalne pole z przypomnieniem o sprawdzeniu znaków `0/O`, `1/I` i `5/S`. Dodano rzeczywisty E2E na profilu iPhone 14, obejmujący OCR tabliczki oraz wpisanie numerów JW/JZ. Desktop pozostaje bez zmian.
- wersja `8.37` — pracownik widzi jakość połączenia oraz stan synchronizacji zdjęć; upload, ponowienie, odświeżenie i usunięcie aktualizują wskaźnik. Dodano mobilny E2E Playwright imitujący iPhone 14 i dwie osobne sesje pracownika/administratora, który automatycznie dodaje zdjęcie, potwierdza jego pojawienie się na drugim ekranie, usuwa je i potwierdza zniknięcie w obu sesjach. Mobilny numer wersji jest teraz podbijany i weryfikowany razem z wersją główną. Desktop pozostaje bez zmian.
- wersja `8.36` — techniczne zabezpieczenie wydań mobilnych: dodano osobny `release:mobile`, włączono komplet aktualnych testów zdjęć, naprawiono test prywatnych zdjęć, dodano kontrolę numeru wersji w `RELEASE-RESULT.md` i zapis finalnego raportu przed spakowaniem ZIP-a. Funkcje oraz wygląd aplikacji mobilnej i desktopowej pozostały bez zmian.
- wersja `8.35` — synchronizacja zdjęć między urządzeniami: realtime i awaryjny polling co 10 sekund wymuszają ciche przeładowanie otwartej karty montażu po zmianach w `photos`, `comments`, `job_access` i `jobs`, więc zdjęcie dodane/usunięte na telefonie powinno pojawić się albo zniknąć na desktopie i drugiej mobilce bez wylogowania.
- wersja `8.34` — hotfix mobilnych zdjęć: po udanym uploadzie miniatura nie znika z karty montażu; aplikacja zachowuje lokalny podgląd do czasu cichej synchronizacji z signed URL z Supabase i nie nadpisuje świeżych zdjęć pustym stanem cache.
- wersja `8.33` — mobilne zdjęcia: usunięto techniczny napis `zmniejszone o ...% przed wysłaniem` z karty zdjęcia po uploadzie; kompresja dalej działa w tle, ale pracownik widzi tylko potrzebne statusy wysyłki.
- wersja `8.32` — hotfix mobilnego uploadu zdjęć: aplikacja zapisuje `uploaded_by` na podstawie aktualnej sesji `auth.uid()`, a w paczce jest SQL `mobile-photo-upload-rls-v8.32.sql` do odtworzenia polityk RLS dla zdjęć, gdyby produkcyjna baza nadal blokowała zapis.
- wersja `8.31` — mobilna kompresja zdjęć przed uploadem: aplikacja zmniejsza zdjęcia do maksymalnie 1800 px na dłuższym boku, zapisuje JPG w jakości 78% i wysyła mniejszy plik przez istniejącą kolejkę zdjęć.
- wersja `8.30` — mobilna kolejka zdjęć: po dodaniu zdjęcia od razu widać lokalną miniaturę, wysyłka działa w tle ze statusem `wysyłanie / wysłano / błąd`, a nieudane zdjęcie można ponowić bez przeładowania całej karty.
- wersja `8.29` — przyspieszenie wersji mobilnej: lekkie odświeżanie listy, doczytywanie zdjęć/komentarzy tylko dla otwartej karty, natychmiastowe podświetlanie montera oraz szybsze lokalne wylogowanie.
- wersja `8.27` — desktop-only: zamrożono mobile, opisano strukturę projektu i ujednolicono desktopowy layout administratora w modułach Montaże, Kontrahenci i Urządzenia.
- wersja `8.26` — desktopowy formularz Montaże wykrywa istniejącego klienta po telefonie/e-mailu/nazwie i pokazuje okno decyzji: podłącz istniejącego klienta do montażu albo nadpisz jego kartotekę danymi z formularza; mobile bez zmian.
- wersja `8.20` — desktopowy prawy panel szczegółów montażu ma przyklejoną górną belkę, szybkie akcje, wyraźnie zaznaczony wiersz w tabeli oraz szczegóły uporządkowane w karty; mobile i baza bez zmian.
- wersja `8.19` — desktopowy moduł `Montaże` ma niezależne przewijanie lewej tabeli i prawego panelu szczegółów po kliknięciu klienta; mobile bez zmian.
- wersja `8.13` — poprawiono szerokość desktopowego modułu `Kalendarz`, żeby prawy panel `Wybrany dzień` oraz przycisk `Następny` nie wychodziły poza ekran i żeby było widać prawą krawędź oraz zaokrąglenie.
- wersja `8.12` — w Centrum 360 poszerzono kolumnę monterów w `Nadchodzących montażach`, żeby mieściły się 4 badge’e 32x32px w jednej linii; nagłówek modułu `Montaże` na desktopie został skrócony do wysokości paska Kalendarza.
- wersja `8.11` — poprawiono badge’e monterów w Centrum 360 tak, żeby globalny CSS nie zmniejszał ich do 24px; kółka są wymuszone na 32x32px jak w tabeli Montaże.
- wersja `8.09` — w `Centrum 360` wyrównano szerokość badge’y monterów w `Nadchodzących montażach` do szerokości badge’y statusów montaży.
- wersja `8.08` — uporządkowano desktopowe nagłówki modułów: usunięto opisy pod tytułami w `Montaże`, `Urządzenia`, `SMS` i `Szablony SMS`, bez zmiany `Kalendarza` i `Kontrahentów`.
- wersja `8.07` — poprawiono Centrum 360: `SMS do wysłania` liczy dokładnie tę samą kolejkę klientów co moduł SMS, a kafelek `Montaże 7 dni` zmieniono na `Montaże bieżący tydzień` liczony od poniedziałku do niedzieli.
- wersja `8.06` — techniczne wzmocnienie bezpieczeństwa i szybkości: zdjęcia montaży przechodzą na prywatny bucket `job-photos` z czasowymi signed URL, `Centrum 360` może używać centralnego RPC `admin_get_dashboard_metrics()`, szczegóły montażu ładują zdjęcia/komentarze dopiero po kliknięciu, a migracja dodaje indeksy pod najczęstsze widoki.
- wersja `8.04` — utwardzono zabezpieczenia: Edge Function `send-assignment-push` sprawdza teraz `installation_date` po stronie serwera i pomija push dla historycznych montaży, a polityki RLS dla kasowania montaży, zdjęć i powiadomień nie używają już szerokiego `using (true)`.
- wersja `8.02` — w desktopowym module `Montaże` poszerzono całą lewą tabelę oraz kolumnę `Klient` o około 1/3 względem wersji 8.01, bez zmiany szerokości kolumny `Status` i bez cofania szerszego panelu szczegółów.
- wersja `8.00` — w desktopowym module `Montaże` zwężono kolumnę `Klient`, zmniejszono minimalną szerokość listy i poszerzono prawy panel szczegółów.
- wersja `7.99` — w desktopowej tabeli `Montaże` usunięto osobną kolumnę `Adres`; adres jest teraz pokazany pod nazwą klienta w kolumnie `Klient`, dzięki czemu tabela jest węższa i czytelniejsza.
- wersja `7.98` — poprawiono `Centrum 360`: kafelek `SMS do wysłania` liczy teraz dokładnie kolejkę klientów z modułu SMS, a w `Nadchodzące montaże` usunięto niepotrzebną godzinę z lewego badge, zostawiając samą datę.
- wersja `7.96` — poprawiono `Centrum 360`: nazwa klienta jest brana z `client/title` albo z powiązanego kontrahenta, monterzy są pobierani z przypisań/profili, a z górnych kafelków usunięto `Urządzenia`, zostawiając `Montaże dziś`, `Montaże 7 dni` i `SMS do wysłania`.
- wersja `7.95` — dodano desktopowe `Centrum 360` jako pierwszy ekran administratora oraz przeprojektowano biały sidebar zgodnie z projektem referencyjnym: większe, czytelniejsze ikony liniowe, mocniejsza typografia, aktywny kafelek i oryginalne logo Wawis.
- wersja `7.57` — w module `Montaże` dodano paginację po 10 zleceń na stronę w widoku desktopowym i mobilnym, z przyciskami przechodzenia między stronami.
- wersja `7.56` — moduły administratora `SMS`, `Kontrahenci`, `Urządzenia` i `Kalendarz` są teraz ładowane lazy loadingiem, żeby zmniejszyć główny chunk startowy aplikacji.


## Kolorowa pewność OCR 8.68
- każde pole `Producent`, `Model` i `Numer seryjny` ma osobną ocenę,
- zielony: wysoka pewność,
- pomarańczowy: warto sprawdzić,
- czerwony: brak odczytu albo podejrzany wynik,
- procent i komunikat są liczone osobno na podstawie kilku przebiegów OCR, słownika modeli oraz kodu kreskowego, gdy jest dostępny,
- po ręcznej zmianie pole ma status pomarańczowy do czasu wizualnego sprawdzenia,
- wynik nie jest zapisywany automatycznie; administrator nadal używa przycisku zatwierdzenia,
- funkcja nie jest importowana do `src/mobile791`.

## Globalne wyszukiwanie desktopowe 8.66
- jedno pole wyszukiwania jest stale dostępne na górze desktopu administratora niezależnie od otwartego modułu,
- zakres obejmuje: nazwę klienta/kontrahenta, telefon, e-mail, ulicę, miasto, model, numer seryjny, identyfikator zlecenia i nazwisko montera,
- wyszukiwanie ignoruje wielkość liter, polskie znaki i separatory w telefonach/numerach seryjnych,
- wyniki są oznaczone jako `Montaż`, `Kontrahent` albo `Urządzenie`,
- kliknięcie montażu otwiera właściwą kartę i status, kliknięcie kontrahenta otwiera jego szczegóły, a kliknięcie urządzenia otwiera właściwy rekord w module `Urządzenia`,
- skrót `Ctrl+K` ustawia kursor w polu wyszukiwania,
- funkcja jest wyłącznie desktopowa i nie jest importowana do `src/mobile791`.

## Desktopowy OCR tabliczek 8.65
- OCR jest dostępny wyłącznie dla administratora w desktopowych szczegółach montażu. Mobilna wersja pracownika pozostaje bez OCR-u i nadal traktuje zdjęcie jako źródło prawdy.
- Przy fotografii zapisanej w folderze `nameplates` przycisk `Odczytaj OCR` otwiera podgląd zdjęcia i lokalną analizę Tesseract.
- Administrator zawsze zatwierdza wynik ręcznie. Może poprawić producenta, model i numer seryjny oraz zdecydować, czy zapisać model, numer, czy oba pola.
- Zapis jest kierowany do jednostki określonej w nazwie pliku: `device-N_jz` albo `device-N_jw-X`. Multi zachowuje osobne modele i numery dla `JW1`–`JW5`.
- Po zapisie aktualizowane są pola `jobs.device_model` i `jobs.device_serial_number`, a następnie uruchamiana jest istniejąca synchronizacja modułu `Urządzenia`.
- Runtime OCR znajduje się lokalnie w `public/ocr`; aplikacja nie korzysta z zewnętrznego API OCR i nie wymaga nowej migracji Supabase.

## Hotfix pustych numerów seryjnych 8.60
Jeżeli zapis montażu pokazuje błąd `duplicate key value violates unique constraint "devices_serial_number_key"`, nie jest to błąd zdjęcia ani kadrowania. Produkcyjna baza ma historyczny indeks, który traktuje pusty numer seryjny jak zwykłą unikalną wartość.

Jednorazowa naprawa:
1. Otwórz projekt w Supabase.
2. Wejdź w `SQL Editor` i utwórz nowe zapytanie.
3. Wklej całą zawartość pliku `devices-empty-serial-hotfix-v8.60.sql`.
4. Kliknij `Run`.
5. Wróć do aplikacji i zapisz montaż ponownie.

Skrypt nie usuwa ani nie zmienia istniejących numerów seryjnych. Pozwala tylko na wiele pustych wartości; rzeczywiście wpisane numery nadal są unikalne.

## Pełny katalog Rotenso w kreatorze mobilnym 8.61
- wybór modelu Rotenso ma wyszukiwarkę i kategorie: ścienne, konsolowe, kasetonowe, kanałowe, przypodłogowo-podsufitowe oraz agregaty Multi,
- lista obejmuje bieżące rodziny m.in. Luve Pro, Mirai, Fresh, Roni, Versu, Luve, Revio, Imoto, Teta, Ukura, Elis, Aneru, Tenji, Nevo, Jato oraz Hiro N/S/HP,
- po wyborze modelu aplikacja ogranicza pole `Moc` do wariantów dostępnych dla wybranej rodziny,
- w trybie Multi dla JZ menu pokazuje agregaty Hiro N, Hiro S i Hiro HP, a dla JW pełny katalog jednostek wewnętrznych,
- pozycje `Inny model` i `Inna moc` pozostają dostępne dla urządzeń archiwalnych lub nietypowych.

## Cel aplikacji
- ekran logowania rozdziela dostęp dla pracownika i administratora
- desktopowy sidebar administratora pokazuje stały napis `Wersja {APP_VERSION}` nad kartą profilu, żeby numer aktualnej wersji był widoczny przez cały czas pracy
- `Montaże` są podstawowym modułem pracy dla obu ról
- `Centrum 360`, `SMS`, `Kontrahenci`, `Urządzenia` i `Kalendarz` są modułami tylko dla administratora

## Moduły i role
### Pracownik
- Pracownik: tylko telefon — konto pracownika działa wyłącznie na telefonie w widoku mobilnym.
- na desktopie oraz urządzeniach tabletowych/podobnych do desktopu pracownik widzi blokadę z informacją, że moduł pracownika jest tylko na telefonie.
- dostęp do modułu `Montaże`.
- na niezakończonej karcie montażu przycisk `Tabliczki` otwiera ograniczony formularz dokumentacji JZ/JW; dane klienta, komentarz administratora i przypisania pozostają poza edycją pracownika.
- do JZ i każdej JW przypisujemy osobne zdjęcie tabliczki znamionowej. OCR nie jest używany, więc aplikacja nie zgaduje modelu ani numeru seryjnego.
- model i numer seryjny pozostają opcjonalne. W szczegółach każda jednostka ma kompaktową pozycję `Tabliczka znamionowa`; fotografia otwiera się dopiero po kliknięciu, a istniejące dane tekstowe są pokazane dyskretnie pod pozycją.
- model i numer seryjny każdej JW są przechowywane nierozłącznie; przykładowo pusty numer JW1 nie może spowodować przesunięcia numeru JW2 do JW1.
- brak dostępu do modułów `SMS`, `Kontrahenci`, `Urządzenia` i `Kalendarz`.
- nie zmieniamy zachowania modułów administratora na koncie pracownika.

### Administrator
- Administrator: desktop i telefon — konto administratora działa na desktopie oraz na telefonie.
- na desktopie administrator korzysta z `AdminDesktopShell` i bocznego menu; sidebar pozostaje biały, zachowuje oryginalne logo Wawis, ma większe profesjonalne ikony liniowe, mocniejszą typografię i bez zdublowanych pozycji `Ustawienia`/`Użytkownicy`.
- na telefonie administrator korzysta z mobilnego układu i przełącznika modułów.
- dostęp do `Centrum 360`, `Montaże`, `Kalendarz`, `SMS`, `Kontrahenci`, `Urządzenia`.
- kod wycofanego modułu `Serwisy` został usunięty; proces serwisowy obsługują obecne moduły `Urządzenia` i `SMS`, a test `test:smoke:no-services-module` pilnuje, żeby martwy moduł nie wrócił.
- zarządza bazą kontrahentów, urządzeniami i kolejką SMS.
- na desktopie może opcjonalnie uruchomić OCR zapisanej tabliczki, poprawić wynik i zatwierdzić model/numer do bazy; funkcja nie jest dostępna w mobile.

## Zasady pracy nad projektem
- po każdej zmianie aktualizujemy `README.md` i `CHANGELOG.md`
- każda nowa tabela Supabase w schemacie `public` musi dostać jawny `GRANT` dla właściwej roli API (`authenticated` i/lub `service_role`) oraz `alter table ... enable row level security`; bez tego nie wypuszczamy ZIP-a
- `test:smoke:supabase-grants` skanuje pliki SQL i blokuje release, jeżeli `create table` nie ma jawnego `GRANT` lub RLS
- `supabase/migrations/archive/supabase-grants-audit-wawis.sql` służy do ręcznego audytu produkcyjnej bazy w Supabase SQL Editor; sekcja A jest tylko do odczytu, a poprawki uruchamiamy świadomie
- po każdej wersji tworzymy ZIP z całym projektem przez `npm run zip:release`
- przed buildem pilnujemy czystej i powtarzalnej instalacji zależności przez `npm run prepare:deps`
- przed wydaniem robimy podwójne sprawdzenie smoke, verify i build
- po release runnerze zapisujemy wynik w `RELEASE-RESULT.md`: smoke x2, verify x2, build x2, `verify:bundle` x2 i ZIP OK; `verify:release` blokuje wydanie, gdy numer raportu różni się od numeru aplikacji
- przy zmianach desktopowych uruchamiamy `test:smoke:desktop-only`, żeby nie wypuścić przypadkowej zmiany widoku mobilnego
- `test:smoke:calendar-sidebar` pilnuje, że kalendarz nie używa już daty utworzenia zlecenia jako terminu montażu
- skrócona procedura wydania jest w `RELEASE-CHECKLIST.md`
- `npm run release` uruchamia pełny flow wydania przez `scripts/run-release.cjs`; `npm run release:mobile` uruchamia mobilny flow ze wszystkimi testami zdjęć, a `npm run release:mobile:dry-run` pokazuje jego plan; osobno pozostają `release:desktop`, `release:desktop:dry-run` i `release:desktop:sandbox` bez `npm run build` w sandboxie
- GitHub Actions w `.github/workflows/desktop-release-checks.yml` uruchamia `npm run release:desktop -- --skip-version-bump`, żeby CI sprawdzało ten sam zestaw smoke/verify/build/ZIP co lokalny desktopowy runner
- GitHub Actions w `.github/workflows/mobile-release-checks.yml` uruchamia `npm run release:mobile -- --skip-version-bump`; publiczny npm, Playwright, wszystkie testy x2, build x2, raport i kontrola ZIP-a muszą przejść, aby wersja dostała status `ZIELONY`; dowolny błąd daje `CZERWONY`
- po każdej zakończonej wersji przygotowujemy propozycje kolejnych ulepszeń
- przy pracach nad `SMS`, `Kontrahenci`, `Urządzenia` nic nie zmieniamy dla pracownika, tylko w koncie administratora
- `test:smoke:device-save` pilnuje zapisu wielu urządzeń z formularza montażu jako uporządkowanych zestawów: model + numer seryjny JW + numer seryjny JZ
- `test:smoke:job-multi-indoor` pilnuje systemów multi-split: jedna jednostka zewnętrzna i do 5 jednostek wewnętrznych w ramach tego samego urządzenia
- `test:smoke:job-device-type-switch` pilnuje przełącznika `Single-split / Multi-split`, zachowania pustych pól JW w formularzu multi oraz zapisu bez pustych numerów seryjnych
- `test:smoke:job-device-spaces` pilnuje, że w formularzu dodawania i edycji montażu pola `Model urządzenia`, `Numer seryjny jednostki wewnętrznej` i `Numer seryjny jednostki zewnętrznej` pozwalają wpisywać spacje podczas edycji, a zapis końcowy tylko porządkuje brzegi wartości.
- `test:smoke:device-delete` pilnuje przycisku `Usuń`, modalu potwierdzenia i dwóch ścieżek usuwania urządzeń: rekord `devices` oraz urządzenie zapisane w montażu
- `test:smoke:assignment-push` pilnuje, że historyczny montaż nie wysyła pusha do instalatorów przy dodawaniu/edycji przypisania, a dzisiejsze i przyszłe montaże zachowują dotychczasowe powiadomienia
- `test:smoke:supabase-transient` pilnuje komunikatu dla `500/502/503/504` i timeoutów, zachowania lokalnej sesji podczas awarii oraz wylogowania dopiero po rzeczywistym `SIGNED_OUT`
- `test:smoke:desktop-device-wizard-polish` pilnuje szerokości 540 px, pełnego wypełnienia modalu bez bocznych pasów, neutralnej grafitowej akcji `Zapisz urządzenia` oraz braku zmian wizualnych w mobile
- `test:smoke:photo-preview-gallery-separation` pilnuje, że strzałki zwykłych zdjęć nie przechodzą do tabliczek, a podgląd tabliczek pozostaje w osobnej galerii na desktopie i mobile
- `test:smoke:source-job-id-hotfix` pilnuje hotfixa `devices.source_job_id` typu `text`, triggerów wielu urządzeń, odtworzenia funkcji raportujących przez `DROP FUNCTION` i przyjaznego komunikatu przy błędzie uuid/text z Supabase
- `test:smoke:supabase-grants` pilnuje SQL-i Supabase: każda nowa tabela `public` utworzona przez `create table` musi mieć jawny `GRANT` dla roli API oraz `alter table ... enable row level security`
- `test:smoke:center360-installer-width` pilnuje, że w `Centrum 360` poszerzona kolumna monterów mieści 4 okrągłe badge’e 32x32px w jednej linii.
- `test:smoke:center360` pilnuje, że Centrum 360 nie pokazuje fałszywego `Klient bez nazwy` przy znanym kliencie/kontrahencie, uwzględnia monterów z przypisań, nie przywraca kafelka `Urządzenia`, pokazuje monterów jako okrągłe badge inicjałów, używa tych samych klas statusów co moduł `Montaże`, pilnuje poszerzonej kolumny monterów na 4 badge’e w jednej linii w `Nadchodzących montażach` oraz liczy `Kontrahenci w bazie`, `Zlecenia bez montera`, `SMS do wysłania` i `Montaże bieżący tydzień` zgodnie z aktualnymi zasadami modułów.
- `test:smoke:desktop-jobs-client-address` pilnuje desktopowej tabeli `Montaże`: brak osobnej kolumny `Adres`, adres pod nazwą klienta oraz pionowy układ komórki klienta.
- `test:smoke:desktop-jobs-layout-width` pilnuje wersji desktopowej `Montaże`: zwężonej kolumny klienta, mniejszej minimalnej szerokości tabeli i szerszego panelu szczegółów klienta po prawej stronie.
- `test:smoke:desktop-job-details-polish` pilnuje desktopowego panelu szczegółów montażu: przyklejonej belki, szybkich akcji, kart/sekcji i wyraźnego zaznaczenia wybranego wiersza.
- `test:smoke:desktop-module-headers` pilnuje, że desktopowe nagłówki `Montaże`, `Urządzenia`, `SMS` i `Szablony SMS` nie przywrócą opisów pod tytułami oraz że nagłówek `Montaże` pozostaje kompaktowy jak pasek `Kalendarza`.
- `test:smoke:no-services-module` pilnuje, że osobny moduł `Serwisy`, stare panele 360 oraz martwe zapowiedzi serwisowe nie wrócą do UI/kodu aplikacji.


## Zasady pracy z ChatGPT
- Pracujemy nad ustalonym zakresem, bez lunatykowania i bez dopisywania funkcji poza zleceniem.
- Każda zakończona zmiana podbija wersję o jeden krok na końcu, np. `7.87 -> 7.88`.
- Po każdej zmianie aktualizujemy `README.md` oraz `CHANGELOG.md`.
- Każda nowa tabela Supabase w `public` dostaje od razu jawny `GRANT` i RLS; tego pilnuje `test:smoke:supabase-grants`, więc nie trzeba o tym przypominać przy kolejnych ZIP-ach.
- Po każdej wersji tworzymy ZIP z całym projektem przez `npm run zip:release`.
- Release ZIP nie może zawierać starych katalogów `logs*`, plików `.log`, `.tmp`, cache, coverage ani katalogów roboczych.
- W sandboxie nie uruchamiamy `npm run build`; używamy `npm run release:desktop:sandbox`, gdzie build i `verify:bundle` są jawnie wpisane jako pominięte.
- Przed wydaniem robimy podwójne smoke x2 i verify x2; poza sandboxiem również build x2 i `verify:bundle` x2.
- W bieżącym zakresie pracujemy tylko nad wersją mobilną; desktop pozostaje zamrożony. Nadal pilnujemy polityki ról: Pracownik tylko telefon, Administrator desktop i telefon.
- Na koniec każdej wersji przygotowujemy propozycje kolejnych ulepszeń.

## Architektura wysokiego poziomu
- `src/App.jsx` — główny shell aplikacji, routing modułów i guardy ról
- `src/components/AuthScreen.jsx` — ekran logowania i rejestracji
- `src/components/JobsPanel.jsx` + `src/components/JobDetailsPanel.jsx` — główny moduł montaży
- `src/components/jobs/JobsPagination.jsx` — wspólna paginacja listy montaży dla desktopu i mobile
- `src/components/dashboard/Centrum360Panel.jsx` — desktopowe centrum dowodzenia administratora z kafelkami, wykresem tygodnia, statusem zleceń i szybkimi filtrami; nazwy klientów i monterów pobiera z danych zleceń, kontrahentów oraz profili
- `src/components/sms/SmsPanel.jsx` — moduł SMS dla administratora
- `src/components/contractors/ContractorsPanel.jsx` — baza kontrahentów dla administratora
- `src/components/devices/DevicesPanel.jsx` — katalog urządzeń dla administratora
- `src/components/calendar/CalendarPanel.jsx` — kalendarz montaży dla administratora; pokazuje tylko zlecenia z ustawioną `installation_date`, a kliknięcie wpisu z panelu `Wybrany dzień` otwiera konkretny montaż w module `Zlecenia`
- `src/hooks/useAppSession.js` — sesja, profil i odświeżanie danych
- `src/hooks/useSelectedJobActions.js` — akcje na wybranym montażu
- `src/modules/*` — logika domenowa wydzielona z komponentów
- `src/modules/job-devices.js` — normalizacja wielu urządzeń w jednym montażu, obsługa numerów seryjnych JW/JZ, typów `single-split`/`multi-split`, systemów multi-split z wieloma jednostkami wewnętrznymi, wpisywania spacji w modelach i numerach podczas edycji oraz bezpieczne mapowanie na istniejące pola `device_model` i `device_serial_number` bez wymuszonej migracji starych montaży
- `src/modules/jobs-assignment.js` — logika przypisywania instalatorów i blokada pushy dla montaży z datą wcześniejszą niż dzisiejsza
- `src/lib/mockSupabaseClient.js` — testowy klient Supabase dla E2E desktopowego bez dotykania produkcyjnej bazy; zawiera też scenariusze cudzych i zakończonych montaży do kontroli uprawnień pracownika

## Wydajność
- moduły administratora `SMS`, `Kontrahenci`, `Urządzenia` i `Kalendarz` są ładowane lazy loadingiem
- widoki `MobileJobsLayout` i `DesktopJobsLayout` w `JobsPanel` też są ładowane lazy, więc start aplikacji nie bierze od razu obu layoutów
- moduł `Montaże` wyświetla maksymalnie 10 zleceń na stronę w desktopie i mobile, żeby długie listy nie ciągnęły się w jednym widoku
- import i eksport XLSX w modułach administratora są dociągane dynamicznie dopiero przy akcji użytkownika
- `JobDetailsPanel` ładuje się lazy dopiero po wybraniu montażu, więc start aplikacji nie niesie całego panelu szczegółów
- `JobFormModal` ładuje się lazy dopiero przy dodawaniu lub edycji montażu, więc cięższy formularz nie siedzi już w kodzie startowym
- eksporty modułu `Montaże` są rozbite na osobne pliki dynamiczne dla Excel i PDF, żeby łatwiej utrzymać lekki kod startowy przy dalszej integracji panelu eksportu
- `vite.config.js` rozdziela `vendor-react` i `vendor-supabase`, żeby główny chunk `index-*.js` nie rósł razem z bibliotekami bazowymi
- moduł powiadomień push jest dociągany dynamicznie w `usePushNotificationsState`, więc kod push nie trafia do ścieżki startowej logowania i pierwszego wejścia w desktop
- `npm run verify:bundle` sprawdza po buildzie, czy główny chunk `index-*.js` nie przekracza budżetu 320 KB oraz czy powstały chunki `vendor-react` i `vendor-supabase`
- paczka `ZIP` powstaje z jawnej listy plików, bez `zip -r`; nie zawiera `node_modules`, `dist`, `releases`, katalogu roboczego `supabase/.temp`, katalogów `logs*`, plików `.log`, `.tmp`, cache/coverage, roboczych plików `README-SMS-STAGE-*` ani `README-START.txt`, więc release jest czystszy i bezpieczniejszy do wdrożeń
- `verify:release` blokuje częściowy katalog `dist` po nieudanym buildzie, czyli `dist` bez `index.html` albo bez plików w `dist/assets`
- moduł SMS uruchamia bezpieczne czyszczenie starych duplikatów logów przez RPC `admin_cleanup_sms_duplicate_logs`; duplikaty po urządzeniach z jednego montażu i po kilku zleceniach tego samego klienta w tym samym terminie serwisu są scalane do jednej pozycji SMS
- moduł `Kalendarz` w desktopie ma zdjęty wrapper `.page`, a nadrzędny grid `twoColDesktopStatusLeft.singleModuleColumn` wymusza jedną pełną kolumnę bez pustej kolumny `420px`; hero, toolbar i siatka z panelem `Wybrany dzień` dochodzą do prawej strony obszaru roboczego
- panel `Wybrany dzień` w kalendarzu pokazuje status, model urządzenia i adres bez otwierania szczegółów montażu
- kratki dni w kalendarzu są lekko wyższe niż w wersji 7.72, żeby lepiej wykorzystać wolne miejsce na dole ekranu i poprawić czytelność wpisów

## Testy i kontrola jakości
### Smoke
- `npm run test:smoke` — smoke logowania i pierwszego odświeżenia danych
- `npm run test:smoke:admin-worker` — smoke guardów ról `pracownik/admin` oraz blokad RPC dla modułów administratora
- `npm run test:smoke:admin-worker` — alias smoke ścieżki `administrator kontra pracownik`, żeby release miał czytelny test pod wymaganie ról
- `npm run test:smoke:job-multi-indoor` — smoke zapisu systemów multi-split: jeden model i jedna jednostka zewnętrzna z maksymalnie 5 numerami jednostek wewnętrznych
- `npm run test:smoke:job-device-type-switch` — smoke przełącznika `Single-split / Multi-split`: tryb multi utrzymuje kilka pustych pól JW w formularzu, a zapis usuwa puste numery i zachowuje strukturalne `JW1/JW2/JZ`
- `npm run test:smoke:version` — smoke zgodności wersji w `app-version.json`, `package.json`, `src/version.js` oraz widocznej wersji na ekranie logowania i w widokach mobile/desktop
- `npm run test:smoke:delete` — smoke ścieżki usuwania montażu: przycisku, potwierdzenia i samego wywołania kasowania rekordu `jobs`
- `npm run test:smoke:device-save` — smoke ścieżki zapisu jednego lub wielu zestawów `model urządzenia + numer seryjny JW + numer seryjny JZ` przy dodawaniu i edycji montażu oraz zachowania starego pojedynczego numeru seryjnego
- `npm run test:smoke:device-client-fallback` — smoke awaryjnego połączenia urządzenia z montażem, gdy klient albo źródłowy montaż nie są dostępne wprost
- `npm run test:smoke:job-contractor-link` — smoke powiązania montażu z kontrahentem i przejścia do danych kontrahenta
- `npm run test:smoke:job-auto-contractor` — smoke automatycznego tworzenia kontrahenta z nowego zlecenia oraz awaryjnego pokazywania klientów z montaży w panelu `Kontrahenci`
- `npm run test:smoke:assignment-push` — smoke blokady push o przypisaniu instalatora: montaż z datą sprzed dzisiaj nie wysyła pusha przy dodaniu/edycji/toggle instalatora, a montaż dzisiejszy lub przyszły nadal wysyła push.
- `npm run test:smoke:supabase-transient` — smoke rozróżnienia przeciążenia Supabase od błędów autoryzacji oraz zachowania sesji przy `500/504`.
- `npm run test:smoke:source-job-id-hotfix` — smoke hotfixa `devices.source_job_id`: pilnuje migracji typu `text`, `ROLLBACK` po przerwanym SQL, `DROP FUNCTION` dla funkcji z typami `OUT/TABLE`, triggerów wielu urządzeń z `id_montażu::device-N` oraz przyjaznego komunikatu zamiast surowego błędu uuid/text z Supabase.
- `npm run test:smoke:empty-device-serial` — sprawdza migrację dopuszczającą wiele pustych numerów seryjnych oraz przyjazny komunikat mobilny.
- `npm run test:smoke:supabase-grants` — smoke SQL-i Supabase; skanuje `create table` w plikach `.sql` i wymaga jawnego `GRANT` oraz RLS dla każdej nowej tabeli w `public`.
- `npm run test:smoke:sms-summary` — smoke logiki `getSmsSummary()` oraz widocznych kart podsumowania SMS w panelu administratora: `Klienci na liście` i `Wysłane w tym miesiącu`; test pilnuje też, że oba kafelki przełączają aktywny widok modułu SMS i że kafelek `Do przypomnienia dziś` nie wraca już do UI
- `npm run test:smoke:sms-job-grouping` — smoke grupowania SMS; pilnuje grupowania montaży i urządzeń klienta oraz stałego anchoru 62 dni, w tym przypadku 1/60/120 dni.
- `npm run test:smoke:sms-durable-groups` — smoke Etapu 2; sprawdza trwałe grupy w bazie, group-level claim, kanoniczny log grupy i zgodność desktop/mobile.
- `npm run test:smoke:sms-stage3` — smoke Etapu 3: domyślne SMS=true, harmonogram per urządzenie, końce miesięcy, Europe/Warsaw, aktualny numer/zgoda/termin i blokada osieroconych urządzeń.
- `npm run test:smoke:sms-log-cleanup` — smoke Etapu 1 ochrony historii SMS; pilnuje braku fizycznego cleanupu, atomowego anulowania i trwałości historii.
- `npm run test:smoke:desktop-refresh` — smoke desktopowego shellu administratora i wiernego layoutu 1:1 modułu `SMS`; pilnuje obecności lewego sidebaru, górnego paska użytkownika, dużych kafelków, rozbudowanych filtrów i nowej tabeli desktopowej
- `npm run test:smoke:desktop-only` — smoke dla wersji desktopowej; pilnuje, że desktopowy release nie zmienił pliku `MobileJobsLayout.jsx`, że desktop i mobile nadal są rozdzielone lazy loadingiem oraz że bazowe hooki CSS widoku mobilnego nadal istnieją
- `npm run test:smoke:release-runner` — smoke planu `scripts/run-release.cjs`; sprawdza kolejność i kompletność komend pełnego, mobilnego i desktopowego release, w tym mobilne testy zdjęć oraz wariant `desktop-sandbox`
- `npm run test:smoke:windows-npm-runner` — smoke uruchamiania npm przez `prepare:deps`; sprawdza na Windows pierwszeństwo `npm_execpath` oraz awaryjne `npm.cmd`, aby błąd `spawnSync npm ENOENT` nie wrócił
- `npm run test:smoke:release-zip` — smoke `scripts/release-zip.cjs`; tworzy tymczasowy katalog z fałszywym `node_modules`, częściowym `dist` i plikami roboczymi, a potem sprawdza, że finalny ZIP ich nie zawiera
- `npm run test:smoke:release-zip-clean` — smoke czystości release ZIP; tworzy fałszywe katalogi `logs*`, `.cache`, `coverage`, `tmp`, `temp` oraz pliki `.log`, `.tmp`, `.swp` i sprawdza, że nie trafiają ani na listę release, ani do ZIP-a
- `npm run test:smoke:sidebar-settings` — smoke nawigacji bocznego menu do `Szablony SMS` i `Ustawienia`; pilnuje, że oba wpisy otwierają kartę ustawień z treścią szablonu SMS
- `npm run test:smoke:calendar-sidebar` — smoke modułu `Kalendarz`, wejścia z bocznego menu, logo WAWIS, przejścia z wpisu `Wybrany dzień` do konkretnego montażu, przycisku `Wróć do kalendarza`, dodatkowych danych w panelu dnia oraz blokady fallbacku z daty utworzenia dla montaży bez daty montażu
- `npm run test:smoke:calendar-width` — smoke pełnej szerokości desktopowego layoutu `Kalendarz`; pilnuje zdjęcia limitu szerokości strony, klas rozszerzających toolbar/siatkę, usunięcia górnego hero oraz override, który usuwa pustą prawą kolumnę `420px` z nadrzędnego grida
- `npm run test:smoke:e2e-desktop` — smoke okablowania rzeczywistych testów Playwright i trybu `VITE_SUPABASE_MODE=mock`
- `npm run test:smoke:startup-chunk` — smoke rozdzielenia vendorów React/Supabase, dynamicznego importu push i obecności `verify:bundle` w release flow
- `npm run test:smoke:regex-compat` — smoke zgodności najwrażliwszych regexów smoke z oboma stylami cudzysłowów, żeby stare testy nie blokowały release przez sam zapis stringów w kodzie
- `npm run test:smoke:mobile-private-photos` — sprawdza mobilny prywatny bucket, signed URL oraz bezpośrednie przekazanie konfiguracji zdjęć do `loadJobDetailsData`.
- `npm run test:smoke:mobile-photo-visibility-sync` — sprawdza, że świeżo wysłana miniatura nie znika przed synchronizacją z Supabase.
- `npm run test:smoke:photo-cross-device-sync` — sprawdza odświeżanie zdjęć po uploadzie, usunięciu, realtime i awaryjnym pollingu między telefonami oraz desktopem.
- `npm run test:smoke:mobile-photo-sync-indicator` — pilnuje wskaźnika jakości połączenia oraz stanów synchronizacji uploadu, ponowienia, odświeżenia i usunięcia.
- `npm run test:smoke:e2e-mobile` — sprawdza kompletność runnera, profilu iPhone 14, dwóch sesji i scenariusza dodaj/pokaż/usuń.
- `npm run test:e2e:mobile` — uruchamia rzeczywisty test Playwright na ekranie iPhone 14: pracownik dodaje zdjęcie, administrator widzi je w drugiej sesji, a usunięcie znika w obu sesjach; dodatkowo testuje klienta Multi-Split z trzema JW, trzy osobne modele JW i dodanie zdjęcia do tej realizacji.
- `npm run test:smoke:mobile-serial-scanner` — nazwa skryptu pozostaje dla zgodności release, ale test sprawdza dokumentację tabliczek bez OCR: natywny aparat i galerię, osobne zdjęcia JZ/JW, kompaktowy podgląd na żądanie, blokadę zakończenia bez kompletu oraz nierozłączne parowanie modelu i numeru JW.
- `npm run test:smoke:mobile-protocol` — sprawdza, że protokół pojawia się wyłącznie po zakończeniu zlecenia, zapisuje się prywatnie w Supabase, można go później pobrać lub przekazać do e-maila, nie zawiera numerów seryjnych i powstaje jako rzeczywisty jednostronicowy PDF z polskimi znakami.
- `npm run test:smoke:mobile-protocol-save` — symuluje zawieszony zapis protokołu, sprawdza limit 45 sekund, odblokowanie ekranu, diagnostykę `protocol.save.timeout` i brak dodatkowego odczytu po udanym zapisie.
- `npm run test:smoke:desktop-nameplate-ocr` — sprawdza lokalne zasoby OCR, przycisk dostępny wyłącznie administratorowi na desktopie, parser tabliczki, zapis do właściwej JZ/JW oraz brak akcji OCR w źródłach mobilnych.
- `npm run test:smoke:desktop-global-search` — sprawdza wyszukiwanie po kliencie, telefonie, adresie, modelu, numerze seryjnym, numerze zlecenia i monterze, nawigację do rekordów oraz brak komponentu w aplikacji mobilnej.
- mobilny `test:e2e:mobile` na profilu iPhone 14 sprawdza dokumentację JZ/JW, synchronizację dwóch sesji, trwałość zdjęcia offline po przeładowaniu, automatyczne wysłanie po odzyskaniu internetu oraz ukrywanie pustej sekcji komentarzy na zakończonym zleceniu.

### Źródła słownika Rotenso

- wykaz aktualnych serii i plików producenta: `https://rotenso.com/pl/do-pobrania/`
- aktualny wykaz rodzin pokojowych, komercyjnych i Multi-Split: `https://rotenso.com/en/air-conditioners/`
- karta producenta Hiro S potwierdzająca `H50Xm3 = Hiro S 5,3 kW`: `https://rotenso.com/pl/produkt/hiro-s/`
- karty dystrybutora producenta potwierdzające `HHP50Xm2/HHP70Xm3` jako Hiro HP oraz `UO…Xo` jako Unico
- kody rodzin są potwierdzane kartami katalogowymi producenta; w aplikacji nie dodajemy niepotwierdzonego prefiksu tylko na podstawie podobnej nazwy
- agregaty wspólne dla kilku wariantów, np. `LOP`, `VO`, `TO` lub `EO`, są opisywane bezpieczną nazwą rodziny, ponieważ sam kod jednostki zewnętrznej nie zawsze rozróżnia kolor albo panel jednostki wewnętrznej
- `npm run test:smoke:lazy` — smoke lazy loadingu modułów, przełączania widoków i dynamicznego ładowania XLSX
- `npm run test:smoke:suspense` — smoke fallbacków `Suspense` dla modułów administratora, widoków `Montaże`, panelu szczegółów i formularza montażu
- `npm run test:smoke:selection` — smoke ścieżki wyboru montażu, przekazania `selectedJob`, renderowania `JobDetailsPanel`, daty montażu oraz paginacji listy montaży po 10 zleceń na stronę w desktopie i mobile

### Verify
- `npm run verify:release` — kontrola wersji w kodzie, dokumentacji, changelogu i `RELEASE-RESULT.md`
- `npm run verify:bundle` — kontrola po buildzie: główny chunk startowy maksymalnie 320 KB oraz osobne chunki `vendor-react` i `vendor-supabase`

### E2E desktopu
- `npm run test:e2e:desktop` — prawdziwe testy Playwright na desktopie: logowanie administratora, wejście w `Montaże`, `Kalendarz`, `SMS`, logowanie pracownika i sprawdzenie braku modułów administratora
- testy Playwright używają `VITE_SUPABASE_MODE=mock`, danych `admin@wawis.test` / `pracownik@wawis.test` i klienta `src/lib/mockSupabaseClient.js`, więc nie dotykają produkcyjnej bazy Supabase
- zależność `@playwright/test` jest wpisana w `package.json`; przed pierwszym pełnym uruchomieniem E2E w nowym środowisku wykonaj `npm install`, a potem `npx playwright install chromium`

### Release runner
- `npm run release` — pełny flow wydania uruchamiany przez `scripts/run-release.cjs` zamiast długiej komendy w `package.json`; listę komend można podejrzeć przez `node scripts/run-release.cjs full --dry-run`
- `npm run release:mobile` — mobilny flow wydania: podbicie wersji, komplet mobilnych smoke testów x2 (w tym realtime, prywatne zdjęcia, kompresja, RLS, widoczność miniatur i synchronizacja między urządzeniami), verify x2, build x2, `verify:bundle` x2, finalny raport, ZIP oraz kontrola ZIP-a.
- `npm run release:mobile:dry-run` — pokazuje pełny plan mobilnego wydania bez uruchamiania testów, buildów i pakowania.
- `.github/workflows/mobile-release-checks.yml` — automatycznie wykonuje pełny `release:mobile` w GitHub Actions bez podbijania wersji; wynik zadania jest wymaganym zielonym/czerwonym potwierdzeniem przed publikacją.
- `npm run release:desktop` — desktopowy flow wydania: podbicie wersji, smoke desktopowe x2 razem z testami RLS, Centrum 360, tabliczek OCR/AI, `test:smoke:e2e-desktop`, prawdziwym `test:e2e:desktop` i `test:smoke:startup-chunk`, verify x2, build x2, `verify:bundle` x2, ZIP, verify ZIP i zapis `RELEASE-RESULT.md`.
- `npm run release:desktop:dry-run` — krótki alias do podejrzenia desktopowego planu bez uruchamiania smoke, verify, build ani ZIP

### Build
- `npm run prepare:deps` — sprawdza krytyczne zależności builda i w razie braków uruchamia czyste `npm ci --include=optional`, a następnie doinstalowuje brakujące natywne paczki z `package-lock.json`; na Windows używa `npm_execpath` bieżącego `npm.cmd`, a awaryjnie uruchamia `npm.cmd`
- `npm run build` — produkcyjny build aplikacji; skrypt sam wywołuje `prepare:deps` przed uruchomieniem Vite

Windows PowerShell, tryb testowy bez produkcyjnego Supabase:

```powershell
$env:VITE_SUPABASE_MODE="mock"
npm.cmd run build
npm.cmd run preview -- --host 0.0.0.0
```

Po komunikacie Vite otwórz podany adres lokalny. Do testu na iPhonie w tej samej sieci Wi‑Fi użyj adresu `http://ADRES-IP-KOMPUTERA:4173`.

### ZIP
- `npm run zip:release` — tworzy paczkę release w katalogu `releases/` z jawnej listy plików, bez rekurencyjnego `zip -r`

## Checklist release
Pełna, krótka procedura wydania jest w `RELEASE-CHECKLIST.md`. Dla zmian mobilnych uruchamiamy całość poleceniem `npm run release:mobile`.

Minimum dla każdej wersji:
1. Podbij wersję i uzupełnij `README.md` oraz `CHANGELOG.md`; automatyczny flow robi to przez `npm run version:bump`.
2. Uruchom wszystkie smoke testy z checklisty dwa razy; dla zmian mobilnych użyj `npm run release:mobile`, który obejmuje komplet aktualnych testów zdjęć i wspólne zabezpieczenia danych.
3. Uruchom `npm run verify:release` dwa razy.
4. Uruchom `npm run build` dwa razy.
5. Utwórz ZIP przez `npm run zip:release`.
6. Sprawdź ZIP przez `node scripts/verify-release.cjs --require-zip`.

## Synchronizacja katalogu urządzeń z montażami
- od wersji 7.83 nowe urządzenie w montażu ma trzy pola: `model`, numer seryjny jednostki wewnętrznej `JW` i numer seryjny jednostki zewnętrznej `JZ`; dane nadal zapisują się w istniejących polach `jobs.device_model` i `jobs.device_serial_number`, więc stare montaże nie są przerabiane automatycznie
- plik `supabase/migrations/archive/devices-module-stage-6-multi-job-devices.sql` aktualizuje synchronizację Supabase tak, żeby wiele urządzeń z jednego montażu trafiało do katalogu `devices` jako osobne rekordy powiązane z tym samym kontrahentem przez `contractor_id`
- pierwszy rekord urządzenia zachowuje `source_job_id = id montażu`, a kolejne dostają `source_job_id` w formacie `id_montażu::device-2`, `id_montażu::device-3` itd.; dzięki temu można je edytować i usuwać pojedynczo bez kasowania całego montażu
- plik `supabase/migrations/archive/devices-module-stage-7-source-job-id-text-production-hotfix.sql` naprawia produkcyjną bazę, w której `devices.source_job_id` zostało jako `uuid`; po hotfixie kolumna ma typ `text`, a trigger obsługuje wiele urządzeń z jednego montażu.
- stare montaże z dawnym pojedynczym numerem seryjnym są wyświetlane jako `Stary zapis numeru seryjnego` i zostają zapisane bez zmian, jeśli nie wpiszesz nowych numerów JW/JZ


## Supabase: jawne GRANT dla nowych tabel
- Od wersji `7.92` zasada jest zapisana w projekcie: każda nowa tabela w `public` tworzona w SQL/migracji musi mieć jawny `GRANT` dla właściwej roli Data API oraz włączone RLS.
- Dla zwykłych tabel aplikacji po logowaniu stosujemy najczęściej `grant select, insert, update, delete on table public.nazwa_tabeli to authenticated, service_role;`.
- Dla tabel technicznych, np. SMS/log/audyt obsługiwanych przez Edge Function lub RPC, można dać tylko `service_role`, ale GRANT nadal musi być jawny.
- `scripts/smoke-supabase-grants.cjs` i komenda `npm run test:smoke:supabase-grants` są podpięte do release runnera, więc ZIP nie powinien przejść, jeśli nowy SQL tworzy tabelę bez GRANT/RLS.
- `supabase/migrations/archive/supabase-grants-audit-wawis.sql` jest do ręcznego sprawdzenia produkcyjnej bazy w Supabase SQL Editor. Najpierw uruchamiaj sekcję A, bo tylko pokazuje obecne uprawnienia.

## Bieżące migracje SQL
- dla tej wersji bieżącym punktem wejścia jest `supabase/migrations/current/production-upgrade-v8.17.sql`; wersja 8.17 nie wymaga zmian struktury bazy.
- historyczne pliki SQL z poprzednich etapów są przeniesione do `supabase/migrations/archive/` jako archiwum/hotfixy do odtwarzania starszych wdrożeń, ale nie traktujemy ich jako nowej sekwencji do uruchamiania bez konkretnego powodu.
- każda kolejna nowa tabela nadal musi mieć jawny `GRANT` i `alter table ... enable row level security`, a `npm run test:smoke:supabase-grants` ma blokować release przy brakach.

## Naprawa produkcyjnej bazy po migracjach
- `supabase/migrations/archive/sms-module-stage-9-log-cleanup.sql` dodaje funkcję `admin_cleanup_sms_duplicate_logs`, która czyści stare duplikaty logów SMS powstałe przed grupowaniem urządzeń w wersji 7.62; funkcję uruchamia moduł SMS przy pobieraniu snapshotu i odświeżaniu kolejki.
- plik `supabase/migrations/archive/devices-module-stage-7-source-job-id-text-production-hotfix.sql` uruchamiamy w pierwszej kolejności przy błędzie `column source_job_id is of type uuid but expression is of type text`; naprawia typ kolumny, funkcje i trigger synchronizacji urządzeń z montażami.
- plik `supabase/migrations/archive/db-repair-production-post-migrations.sql` zbiera krytyczne poprawki produkcyjne w jednym miejscu
- uruchamiamy go w Supabase SQL Editor wtedy, gdy po migracjach pojawiają się błędy zapisu urządzeń albo usuwania montażu
- zakres naprawy:
  - `devices.source_job_id` — zamiana typu na `text` oraz partial unique index na zwykły unique index, żeby `id_montażu::device-N` i `ON CONFLICT (source_job_id)` działały poprawnie
  - `devices.contractor_id` — usunięcie `NOT NULL` i ustawienie FK na `ON DELETE SET NULL`
  - `photo_audit_log.job_id` — usunięcie FK do `jobs`, żeby audit log zdjęć nie blokował usuwania kart montaży
- po uruchomieniu skryptu trzeba odświeżyć aplikację i sprawdzić dwie ścieżki:
  - edycja montażu z zapisem modelu urządzenia i numeru seryjnego
  - usuwanie karty montażu z poziomu klienta


## Diagnostyka produkcyjnej bazy bez zmian
- plik `supabase/migrations/archive/db-health-check.sql` służy wyłącznie do odczytu i diagnozy; nie wykonuje żadnych `ALTER`, `DROP`, `CREATE` ani `UPDATE`
- plik `supabase/migrations/archive/db-health-check-details.sql` rozszerza diagnostykę o kolumnę z gotowymi komendami naprawczymi, dzięki czemu obok statusu `OK/CHECK` od razu widać sugerowany SQL do uruchomienia w SQL Editorze
- uruchamiamy go przed pakietem naprawczym albo po migracjach, gdy chcemy sprawdzić stan produkcyjnej bazy bez ryzyka zmian
- wynik `supabase/migrations/archive/db-health-check-details.sql` zawiera dla każdego sprawdzenia trzy kluczowe pola: status, opis problemu i `suggested_fix` z gotową komendą SQL
- zakres diagnostyki:
  - `devices.source_job_id` — sprawdza, czy kolumna ma typ `text` oraz czy indeks jest zwykłym unique indexem zgodnym z `ON CONFLICT (source_job_id)`
  - `devices.contractor_id` — sprawdza, czy kolumna dopuszcza `NULL` i czy FK działa jako `ON DELETE SET NULL`
  - `photo_audit_log.job_id` — sprawdza, czy usunięto FK do `jobs` i czy został indeks do historii audytu
## Pliki SQL i backend
- migracje i funkcje SQL są trzymane w głównym katalogu projektu
- endpointy pomocnicze i integracje są w `api/` oraz `supabase/`

## Notatka porządkowa
- starsze szczegółowe opisy etapów i hotfixów zostały przeniesione do `CHANGELOG.md` oraz osobnych plików roboczych `README-*`
- `README.md` ma być od teraz krótką, aktualną instrukcją pracy i release dla projektu

- `test:smoke:sms-client-details` — kontrola listy SMS bez kolumny statusu oraz klikalnego podglądu danych klienta
- `test:smoke:sms-navigation` — kontrola przycisków `Przejdź do montażu` i `Przejdź do kontrahenta` z podglądu klienta w module SMS
- `test:smoke:sms-street` — kontrola priorytetu ulicy w module SMS dla źródła `Urządzenie`: najpierw `device.contractor_street`, potem `linkedJob.street`
- `test:smoke:sms-street-sql` — kontrola, że funkcje SQL/RPC urządzeń zwracają `contractor_street`, więc moduł SMS dostaje ulicę kontrahenta także z backendu
- `test:smoke:sidebar-settings` — kontrola, że pozycje `Szablony SMS` i `Ustawienia` w desktopowym menu administratora naprawdę otwierają kartę ustawień SMS z treścią szablonu

## Tryb mock Supabase
- Do testów desktopowych można uruchomić aplikację z `VITE_SUPABASE_MODE=mock`.
- Dane testowe są lokalne: administrator `admin@wawis.test` / `test1234`, pracownik `pracownik@wawis.test` / `test1234`.
- Mock obsługuje podstawowe tabele `profiles`, `jobs`, `job_access`, `comments`, `photos`, `notifications`, `contractors`, `devices`, `sms_log` oraz RPC potrzebne do przejścia przez `Montaże`, `Kalendarz`, `SMS`, `Kontrahenci` i `Urządzenia`.

- `npm run test:smoke:desktop-jobs-split-scroll` — pilnuje, że desktopowy moduł Montaże ma niezależne przewijanie lewej tabeli i prawego panelu szczegółów.

- `test:smoke:mobile-photo-compression` — kontrola mobilnej kompresji zdjęć: limit 1800 px, jakość JPG 78%, wysyłka przygotowanego pliku i brak zmian w desktopowym module zdjęć.


## Test regresyjny wersji 8.63
- `node scripts/smoke-nameplate-finish-verification.cjs` sprawdza lekkie zapytanie wyłącznie do tabeli `photos`, ponowienie błędu 503 oraz poprawne rozpoznanie tabliczek JZ/JW po `storage_path`.
- `smoke-mobile-serial-scanner.cjs` i `verify-release.cjs` pilnują, aby zakończenie nie wróciło do pobierania całych szczegółów przez `reloadJobDetails`.

## Test regresyjny wersji 8.62
- `npm run test:smoke:nameplate-rendering` sprawdza zgodność ramki kadrowania z rzeczywistym obrazem oraz tryb `contain` w mobile i desktopie.


## 9.01 — uzupełnienie katalogu EAN
Dodano Teta Mirror TM35Xi R16 oraz agregaty Hiro Multi S-Line, N-Line i HP-Line. Po wdrożeniu należy uruchomić `nameplate-product-catalog-multi-teta-seed-v9.01.sql`.

- `npm run test:smoke:mobile-new-job-comment` — sprawdza kompaktowy komentarz, kontrolowane nagrywanie oraz ukrycie instalatorów przy tworzeniu nowego zlecenia.
<!-- production-redeploy: 11.63-2 -->
