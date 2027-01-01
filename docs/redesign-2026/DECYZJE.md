# Obowiązujące decyzje

Stan na 25 grudnia 2026. Historia i powody szerzej: [DZIENNIK.md](DZIENNIK.md). Źródła: [RESEARCH.md](RESEARCH.md).

Kolumna „Skąd”: **Igor** to jego życzenie, **badania** to wniosek ze źródeł, **test** to rzecz sprawdzona na stronie lub plikach, **krytyka** to uwaga z rund krytyki, **projekt** to wybór projektowy bez osobnego źródła.
Nowa strona powstaje na gałęzi roboczej i nie jest skończona. Tabele opisują cel. Co już działa, mówi ostatni wpis w dzienniku.

## Praca

| Decyzja | Powód | Skąd |
|---|---|---|
| Nowa strona trafia na `main` dopiero, gdy wszystko jest gotowe i sprawdzone. | `main` to strona widoczna publicznie. | Igor |
| Wybory projektowe zapadają bez pytania Igora o każdy z nich i są zapisywane w dzienniku. | Prosił, żeby na niego nie czekać. | Igor |
| Gra nazywa się One Means Wait, od 25 grudnia 2026. Wcześniej Tailwater. Stary adres `tailwater.html` przekierowuje na `one-means-wait.html`. | Igor wybrał nową nazwę. Do starego adresu prowadzą odnośniki. | Igor |
| Strona One Means Wait nie zdradza, co się w grze dzieje ani co znaczy tytuł. | Horror traci na wyjaśnieniach. | projekt |

## Wygląd

| Decyzja | Powód | Skąd |
|---|---|---|
| Strona powstaje od zera, bez trzymania się grafitowej wersji. | Stara wyglądała szablonowo i nie sprzedawała jego pracy. | Igor |
| Wspólnym znakiem są wycinanki: czarno-białe postacie i przedmioty z projektów, jasna krawędź cięcia, płaskie mocne tło. | Godzą różne zrzuty i łączą stronę główną z projektami. | Igor (przyjął szkic), badania |
| Pełny kolor pojawia się tylko w filmie i materiale z projektu. | Cudza grafika zachowuje swoje barwy, a strona swoje. | projekt, badania |
| Siedem kolorów pól: czerwony `#e5412b`, niebieski `#2a57d6`, żółty `#f6b91c`, różowy `#f39ab9`, zielony `#1c7a52`, papier `#f8f6f0`, tusz `#161113`. Nowych kolorów się nie dodaje. | Jedna rodzina barw na całej stronie. | projekt |
| Drobny tekst: na czerwonym, żółtym i różowym tusz, na niebieskim i zielonym papier. | Te pary mają co najmniej 4,5:1. Papier na czerwonym ma 3,79:1, więc nadaje się tylko do dużych tytułów. | test (obliczone) |
| Tytuły wyglądają jak wycięte z papieru; litery tnie skrypt z kroju Passion One. Tekst jest w kroju Poltawski Nowy. | Charakter w tytułach, spokój w czytaniu. Krój tekstu ma polski rodowód. | Igor (przyjął szkic) |
| Litery mają pod spodem prawdziwy tekst dla czytników ekranu. | Wycięte tytuły to rysunki. | projekt |
| Miękkie zdjęcia i rendery dostają raster jak w druku gazetowym (`scripts/print-cutout.py`). Rysunki i małe pliki `-s` go nie mają. | Bez kropek wyglądały jak obrazy z komputera. W małym rozmiarze kropki zmieniają się w szum. | krytyka |
| Druga wycinanka na stronie projektu leży na papierze w kolorze strony i nigdy nie zasłania tekstu. | Na Hushabye i Tailwater zasłaniała go, a kontrola tego nie mierzyła. Teraz mierzy, także przy 1920 px. | krytyka, test |
| Bez fal dźwiękowych, mierników, suwaków i konsolet. | To klisza, a Igor jej nie chce. | Igor, badania |
| Bez etykiet nad nagłówkami, numerków 01/02/03, pigułek z tagami, tabel ze statystykami i cienkich linijek. | Najczęstsze oznaki szablonu. | badania |

## Układ i obsługa

| Decyzja | Powód | Skąd |
|---|---|---|
| Strona główna mieści się na jednym ekranie komputera, każde pole projektu jest w całości klikalne. | Nikt nie lubi długiego przewijania i ma być jasne, gdzie kliknąć. | Igor, badania |
| Tytuł projektu jest widoczny bez najeżdżania myszą. | Na telefonie nie ma najeżdżania. | badania |
| Przycisk showreela jest na pierwszym ekranie, z podaną długością. Bez ekranu „wejdź”. | Studia audio zaczynają ocenę od showreela. | badania |
| Showreel wygląda jak strona: przy każdym projekcie jedno zdanie o pracy Igora i podpis cudzej muzyki lub dźwięku. Nie mówi, że Igor szuka pracy. | Film ogląda się też bez strony i krąży latami. | projekt, krytyka |
| Menu to słowa, w tym samym miejscu na każdej stronie, także na telefonie. | Ukryte menu są używane rzadziej. | badania |
| Strona projektu ma najwyżej około dwóch ekranów: film, co to jest, co zrobił Igor, z kim, następny projekt. | Krótko i zawsze jest dokąd pójść dalej. | Igor, badania |
| Muzyka: najpierw 6–8 utworów, reszta pod „All tracks”. | 46 pozycji naraz to za dużo. | badania |
| Trzy widoki do wysłania: Sound, Music, Code. | Każde zgłoszenie dostaje właściwy odnośnik. | badania |
| Dźwięk rusza po kliknięciu i gra tylko jedno źródło naraz. | Gość ma kontrolę. | badania |
| Kliknięte pole rozkłada się w stronę projektu, a powrót składa ją z powrotem do pola. Film otwiera się od kadru i składa do naciśniętego przycisku, a gest „wstecz” zamyka film, nie stronę. Inne animacje tylko odpowiadają na ruch gościa. Przy ustawieniu „ogranicz ruch” wszystko się wyłącza. | Efekt nie może psuć widoku. | Igor, badania |
| Telefon dostaje własny układ: figury wychodzą poza pola i stoją raz po prawej, raz po lewej. | Zmniejszony arkusz z komputera byłby nieczytelny, a sześć takich samych pasków nudzi. | badania, krytyka |
| Shadow Frames stoi przed One Means Wait na liście projektów, na telefonie i w „Next”. | To skończona gra zespołowa, a One Means Wait jeszcze powstaje. | krytyka |
| Poziom filmów wyrównuje się samą zmianą głośności, bez limitera i bez ruszania obrazu. | Różnice między stronami słychać od razu, a dźwięk to praca Igora. | krytyka, test |

## Teksty

| Decyzja | Powód | Skąd |
|---|---|---|
| Kolejność: co to jest, z kim i kiedy, co zrobił Igor, gdzie obejrzeć lub posłuchać. | Zrozumie to każdy. | Igor, badania |
| Pierwsza osoba: „I” o jego pracy, „we” o pracy zespołu. | Brzmi jak człowiek i nie myli zasług. | badania |
| Bez technicznych uzasadnień, nazw obiektów i liczb dla ozdoby. Szczegóły techniczne najwyżej pod osobnym odnośnikiem. | Nic nie mówią osobie spoza branży. | Igor |
| Podpis pod tytułem mówi, czym jest projekt i o czym, na przykład „My horror game about a babysitter”. | Same role powtarzały się i nie odróżniały projektów. | krytyka |
| Strona główna mówi jednym zdaniem, co robi Igor i że szuka pracy. Obrazek jej odnośnika o szukaniu pracy nie mówi. | Wiele osób zobaczy tylko tę stronę. Pierwsza runda to odrzuciła, druga przywróciła. Obrazek krąży latami, także gdy Igor pracę już znajdzie. | krytyka |
| 40–150 słów na projekt, bez podpisów twórców. | Krótka strona, łatwe czytanie. Liczby są zaleceniem, nie wynikiem badań. | badania |
| Najwyżej jedna anegdota na stronę, potwierdzona przez Igora. Na polach strony głównej żadnej. | Powtarzany chwyt widać jako szablon. | badania |
| Projekty zespołowe mają nazwiska i role zgodne z napisami końcowymi. | Uczciwe zasługi. | Igor, badania |
| Nie przypisywać Igorowi cudzej pracy: w Akantilado muzykę napisał Noah Bots, w Ray sound design zrobili Tijn Valcke i Charlie Vervaecke, w Shadow Frames muzykę napisał kompozytor z konserwatorium w Gandawie. | Tak podają napisy końcowe i strony projektów sprzed przebudowy. | badania |
| Przeróbki i ćwiczenia (Amorak, God of War, Baldur's Gate 3, Walter, When The Clapping Stops) są opisane jako nowe udźwiękowienie lub nowa muzyka do cudzego obrazu. | Gość nie może pomylić ich ze zleceniem. | badania |
| Covery i remiksy na liście muzyki mają obok tytułu autora. Gry z Wwise Exercises są nazwane szkolnymi ćwiczeniami, a o roli Igora strona mówi tylko, że udźwiękowił wszystkie trzy. | Gość nie może wziąć cudzej pracy za pracę Igora. | krytyka |
| Reguły tekstu w `AGENTS.md` i `HUMANIZE-GUIDE.md` są napisane od nowa (`b9d32ff`). Uczciwość faktów, brak wymyślonych danych i zwykłe nagłówki zostają. | Stare wymagały technicznego dowodu przy każdym twierdzeniu. | Igor, badania |

## Strona „O mnie”

| Decyzja | Powód | Skąd |
|---|---|---|
| Cztery miejsca po kolei: Kołobrzeg, Kortrijk, Bruksela, Graz. Przy każdym daty i to, co się tam wydarzyło. | Tak opowiedział to Igor, a miejsca z treścią mówią więcej niż logotypy. | Igor, badania |
| Widoczny adres e-mail i jeden odnośnik do CV. | Gość nie szuka kontaktu. | badania |
| Jedno prawdziwe zdjęcie jako wycinanka: bez tła, czarno-białe, twarz bez zmian. | Ten sam język co reszta strony, ale prawdziwa osoba. | badania, projekt |
| Najwyżej około dwóch ekranów. | Krótkie strony. | Igor, badania |
| DAE można nazwać jedną z najlepszych szkół gier w Europie. | Pierwsze miejsce w rankingu The Rookies w 2017, 2018 i 2021. | Igor, badania |

## CV i instytucje

| Decyzja | Powód | Skąd |
|---|---|---|
| Dwie wersje CV: prosta do formularzy (jedna kolumna, bez zdjęcia i grafik) i zaprojektowana. Strona prowadzi tylko do zaprojektowanej, prosta zostaje pod swoim adresem. | Systemy rekrutacyjne gubią kolumny i grafiki, a człowiek chętnie zobaczy ładną wersję. Dwa odnośniki obok siebie były niejasne. | Igor, badania, krytyka |
| XR Labs stoi nad projektami własnymi. | Praca w studiu waży najwięcej. | badania |
| Bez pasków umiejętności i ocen własnych. | Nic nie znaczą i wyglądają szablonowo. | badania |
| Bez ściany logotypów. Miejsca nazwane słowami, z rokiem i tym, co się tam wydarzyło. | Uczelnie mogą zabraniać użycia logo, a rząd logotypów może wyglądać na tani chwyt. | badania, na pytanie Igora |

## Do rozstrzygnięcia

- Nazwiska do potwierdzenia: animatorzy Akantilado, scenarzysta i kompozytor Shadow Frames. Do tego czasu strony podają ich szkoły.
- Wszystkie pytania do Igora są w jednym miejscu, na końcu dziennika.

## Rozstrzygnięte 23 grudnia

- Każdy projekt ma własną wycinankę. AudioQ, AutoTrim i XR Labs mają rysowane, bo nie ma w nich postaci do wycięcia. Dłonie w Mówiku i Music oraz usta w Transientice to od 1.01.2027 rendery modeli 3D w rastrze, bo rysowane nie wyglądały jak prawdziwe. Ich stare pliki SVG zostały tylko jako archiwum.
- Showreel ma 2:29. Mieści się w obu zaleceniach: 2–3 minuty i 90–150 sekund.
- Waga buildu z pełną treścią to 536 MB przy limicie 700 MB. Najwięcej ważą filmy. Pięć nagrań ekranu zakodowano lżej, bez zmiany dźwięku.
- Przycisk showreela stoi pod zdaniem o Igorze, a odnośnik „About” jest w menu.
- W wersji roboczej na stronie głównej została szóstka ze szkicu. XR Labs, Transientica i AudioQ są w pierwszych dwóch rzędach listy projektów.
