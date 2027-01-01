# Dziennik przebudowy portfolio

Zapis prac nad nową wersją strony, od grudnia 2026. Najnowszy wpis jest na końcu.
Zasady, które obowiązują: [DECYZJE.md](DECYZJE.md). Skrót badań ze źródłami: [RESEARCH.md](RESEARCH.md).

„Sprawdzone” oznacza tu: obejrzane w plikach, w historii gita albo w przeglądarce. Reszta jest opisana jako plan albo „w toku”.

## Punkt wyjścia: strona grafitowa, stan z 23 grudnia 2026

Commit `366a288`. W grudniu strona dwa razy mocno zmieniła wygląd: 13 grudnia dostała styl drukowany z gramofonem (`8c05dbf`), a 21 grudnia grafitowe tło (`bfb8048`). W katalogu głównym leżą też wcześniejsze studia, między innymi z falą dźwiękową, widmem i konsoletą (`concept-*.html`, `redesign-*.html`). Żadne z nich nie jest źródłem obecnej strony.

Serwis ma 24 strony: główną, muzykę, kontakt, stronę błędu 404 i 20 stron projektów. Na liście na stronie głównej jest 19 projektów. Dwudziestego, Dark Side Approaching, nie ma tam od 22 grudnia, bo jego miejsce zajął Tailwater (`4d55c13`). Strona tego projektu nadal jest w buildzie.

---

## 22–23.12.2026, etap 1: przegląd obecnej strony

**Prośba.** Obejrzeć stronę w obecnym stanie.

**Zrobione.** Wszystkie 24 strony otwarto w szerokości 1440 i 390 px. Nie było błędów skryptów, brakujących plików ani przewijania w bok. Protokolant powtórzył test na tym samym buildzie z tym samym wynikiem.

**Zapisane przy okazji.**
- Build waży 699,87 MB, a limit ustawiony w repozytorium to 700 MB. Na nowe pliki praktycznie nie ma miejsca.
- Tekst strony Tailwater przeczy sam sobie. Przykład: podpis mówi, że światło z hali prowadzi do szatni, a akapit niżej, że szatnia jest na razie w osobnym poziomie testowym.
- Strony są długie. Przy oknie 1440 × 900 Shadow Frames ma 6426 px, Tailwater 6342 px, a HUSHABYE 5915 px, czyli około siedmiu ekranów.

**Otwarte.** Limit 700 MB i tekst Tailwater trzeba załatwić w nowej wersji.

## 22–23.12.2026, etap 2: decyzja o nowej stronie

**Prośba.** Igor uznał, że strona wygląda szablonowo i nie sprzedaje jego pracy. Poprosił o nową, budowaną od zera, bez oglądania się na obecny wygląd:
- najpierw badania, potem projekt, na końcu krytyka i poprawki,
- wygląd trochę artystyczny, może awangardowy, ze spójnym kolorem; na starej stronie głównej obrazy projektów gryzły się ze sobą,
- jeden wspólny pomysł łączący stronę główną ze stronami projektów,
- jasne, gdzie kliknąć, i bez zasypywania danymi,
- opisy ludzkim głosem: co to jest, z kim powstało, co zrobił Igor; bez technicznych uzasadnień,
- animacja mile widziana, dopóki nie psuje widoku,
- żadnych sztucznych fal dźwiękowych.

**Dopisane później.** Bez długiego przewijania. Zbadać udane portfolia audio. Poprawić CV i przygotować też wersję kreatywną. Zrobić stronę „O mnie”. Nie oszczędzać na badaniach i poprawiać do skutku. Prowadzić ten dziennik.

**Decyzja.** Nowy projekt zaczyna się od zera. Prośba Igora ma pierwszeństwo przed starymi regułami tekstu z `AGENTS.md` i `HUMANIZE-GUIDE.md` tam, gdzie się kłócą.

## 22–23.12.2026, etap 3: badania

**Zrobione.** Jedenaście osobnych tematów:
- pięć o projektowaniu: wizualne oznaki szablonu, ludzkie opisy projektów, czytelność dla różnych odbiorców, źródła awangardowe, strony z charakterem,
- trzy o faktach do tekstów: filmy, gry, gry z narzędziami,
- jeden o samym Igorze i historii strony, na podstawie repozytorium,
- jeden o portfoliach audio i jeden o CV.

**Najważniejsze wnioski.**
- Szablonowy wygląd to suma domyślnych wyborów. Pojedynczy element nie przesądza.
- Techniczny ton obecnych tekstów wynikał po części z reguł w repozytorium: kazały stawiać dowód techniczny obok każdego twierdzenia.
- Kolory gryzły się, bo każda strona projektu miała własny akcent, a na liście leżały obok siebie surowe zrzuty z bardzo różnych gier i filmów.
- Sound designerów ocenia się najpierw po showreelu, dlatego musi być od razu pod ręką.

Całość w skrócie: [RESEARCH.md](RESEARCH.md).

**Odrzucone kierunki.** Badanie awangardy dało pięć propozycji: partytura graficzna, czarny pokój, karty z jednym zdaniem, ściana plakatów i kolorowe pokoje. Polecało partyturę graficzną, z jednym narysowanym znakiem na projekt. Wybrany pomysł jest najbliżej ściany plakatów, ale zamiast rysować 20 plakatów wycina postacie z samych projektów.

## 22–23.12.2026, etap 4: pomysł na wycinanki

**Zrobione.** Próba 21 wycinanek z filmów, gier i nagrań ekranu. Postacie i przedmioty są czarno-białe, z jasną krawędzią jak po nożyczkach, na płaskim mocnym kolorze.

![Pierwsza próba wycinanek: 21 czarno-białych postaci i przedmiotów na niebieskim tle](obrazy/pierwsza-proba-wycinanek.webp)

*Pierwsza próba techniczna, nie wersja końcowa. Postacie i przedmioty pochodzą z projektów pokazanych w portfolio i należą do autorów tych filmów i gier.*

**Decyzja.** Wspólnym znakiem strony jest papierowy kolaż w duchu polskiej szkoły plakatu. Pełny kolor pojawia się dopiero, gdy gra film.

**Dlaczego.**
- Czerń i biel godzi zrzuty, które w kolorze do siebie nie pasują.
- Ta sama wycinanka może być na stronie głównej i na stronie projektu.
- Pomysł wychodzi z jego projektów i z polskiej tradycji, a nie z ikon sprzętu audio.

**Otwarte.** Część wycinanek z próby ma ucięte boki albo za mało szczegółów, na przykład skuter, koty i portret w okularach. Trzeba je zrobić ponownie z lepszych klatek.

## 22–23.12.2026, etap 5: czy pokazać logotypy instytucji

**Prośba.** Igor zapytał, czy sekcja z logami uczelni i instytucji robiłaby wrażenie, czy raczej wyglądała na tani chwyt.

**Odpowiedź.** Bez ściany logotypów. Lepiej nazwać miejsca słowami i napisać, co się tam wydarzyło: studia, praca, warsztat, pokaz. Powody i źródła są w [RESEARCH.md](RESEARCH.md#7-cv-i-ściana-logotypów).

**Znalezione przy okazji.** Napisy końcowe Frankenstahla (sprawdzone na klatkach filmu):
- reżyseria: Jonas Kemna, Fatime Asadi, Léa Fauquant,
- muzyka i sound design: Igor Szuniewicz,
- warsztat animacji Weimar, Graz, Roubaix, 2026,
- uczelnie: Bauhaus-Universität Weimar, FH Joanneum, Piktura.

Wśród partnerów jest Kunstuni Graz, czyli uczelnia. To nie to samo co Kunsthaus Graz. Obecna strona filmu podaje reżyserów i trzy miasta, ale nie wymienia uczelni.

**Decyzja.** Uczelnie i autorzy trafiają do podpisów pod projektem.

## 22–23.12.2026, etap 6: szkic strony głównej

**Prośba.** Zobaczyć wycinanki w szkicu, szybko i tylko na jednej stronie.

**Zrobione.** Strona główna jako zszywka z kolorowych pól, na jednym ekranie 1440 × 900. Sześć pól prowadzi do projektów: Frankenstahl, Not Today, Darling!, Hushabye, Tailwater, Shadow Frames i Ray. Siódme prowadzi do wszystkich projektów. Tytuły wyglądają jak wycięte nożyczkami. Zwykły tekst jest w kroju Poltawski Nowy, współczesnej wersji Antykwy Półtawskiego.

![Szkic strony głównej: kolorowe pola z wycinankami, w lewym górnym rogu imię i nazwisko](obrazy/koncept-strona-glowna.webp)

*Szkic, który Igor zobaczył. To obraz, a nie działająca strona.*

**Odrzucone.** Dwa inne układy nie poszły dalej: zdjęcie grupowe wszystkich postaci na jednym żółtym tle oraz lista tytułów z jedną wielką postacią obok. W zdjęciu grupowym nazwisko i menu nachodziły na siebie, a podpisy ginęły między postaciami. Powstał też roboczy szkic strony projektu Frankenstahl. Igor go jeszcze nie widział.

**Czego szkic jeszcze nie ma.** Przycisku showreela, odnośnika do strony „O mnie” i układu na telefon.

## 22–23.12.2026, etap 7: kierunek przyjęty

**Prośba.** Igor przyjął kierunek pod warunkiem, że zostanie dopieszczony i dopracowany. Poprosił, żeby pomyśleć też o stronie „O mnie” i poprawiać, aż będzie dobrze.

**Ustalone na podstawie badań.**
- Showreel ma przycisk na pierwszym ekranie.
- Strona projektu ma najwyżej około dwóch ekranów: film, co to jest, co zrobił Igor, z kim, następny projekt.
- Muzyka pokazuje najpierw 6–8 utworów, reszta jest pod „All tracks”.
- Osobne widoki do wysłania: Sound, Music i Code.
- CV w dwóch wersjach: prosta do formularzy i zaprojektowana do wysłania lub wręczenia. XR Labs stoi nad projektami własnymi.
- Stare reguły tekstu w `AGENTS.md` i `HUMANIZE-GUIDE.md` zostaną napisane od nowa.

**W toku w chwili tego wpisu.**
- Ostateczne wycinanki do wszystkich projektów, z przeglądem artystycznym.
- Nowe teksty do wszystkich projektów, ze sprawdzaniem faktów.
- Badanie do strony „O mnie”.
- Nowy system stron. W katalogu roboczym zmieniają się układy, menu i kolory. Doszły kroje pisma z licencjami, skrypt, który tnie litery (`scripts/make-letters.cjs`), i pierwsze wycinanki (`src/assets/cut/`). Nic z tego nie jest jeszcze w commicie ani sprawdzone.

**Otwarte.**
- Treść stron projektów i reguły tekstu w repozytorium są jeszcze stare.
- Kilku projektom brakuje pełnych nazwisk współtwórców. Listę potwierdza Igor.
- Przed wdrożeniem trzeba sprawdzić układ na telefonie, kontrast, klawiaturę i wagę buildu.

## 23.12.2026, etap 8: działające strony na gałęzi roboczej

**Zrobione.** Sześć commitów, od `e872feb` do `540dbf6`. Stary wygląd grafitowy usunięto z kodu gałęzi (`d06d142`). `main` się nie zmienił i nadal stoi na `366a288`.

Co już działa, sprawdzone w przeglądarce na buildzie z `540dbf6`:
- **Strona główna** to jeden arkusz. Przy 1440 × 900 mieści się na ekranie bez przewijania. Doszły przycisk showreela z czasem 2:29 i odnośnik „About”, których brakowało w szkicu.
- **Projekty** to zszywka 19 pól. Widoki mają własne adresy do wysłania: Sound pokazuje 14 projektów, Music 4, Code 8.
- **Przejście:** kliknięte pole rozkłada się w stronę projektu. Działa w przeglądarkach, które obsługują przejścia między stronami. W innych strona otwiera się zwyczajnie, a przy ustawieniu „ogranicz ruch” animacji nie ma.
- **Litery** tnie skrypt z kroju Passion One i zapisuje jako kształty (`src/data/letters.json`).
- **Kolory** to siedem pól: czerwony, niebieski, żółty, różowy, zielony, papier i tusz.
- **Film i dźwięk** mają po jednym wspólnym odtwarzaczu. Przed kliknięciem strona muzyki nie pobiera żadnego nagrania.
- **Muzyka** pokazuje najpierw 8 utworów. Wszystkie 46 jest pod jednym rozwijanym nagłówkiem.
- **Pierwsze strony projektów:** Frankenstahl i Hushabye. Obie mają poniżej dwóch ekranów na komputerze.

![Działająca strona główna: pola z wycinankami, menu, przycisk showreela](obrazy/nowa-strona-glowna.webp)

*Działająca strona główna z gałęzi roboczej, 23 grudnia.*

**Waga buildu.** Spadła z 699,87 MB do 384,17 MB, bo strony nie ładują już starych nagrań. To nie jest wynik końcowy: 18 z 20 stron projektów ma na razie tylko tytuł i wycinankę. Waga wzrośnie, gdy dostaną filmy i teksty.

**Otwarte.**
- 18 stron projektów czeka na treść. Teksty są napisane do wszystkich dwudziestu, po około 95–125 słów, ale nie ma ich jeszcze na stronach.
- Część wycinanek jest zastępcza. AudioQ, AutoTrim i Mówik pokazują ten sam monitor z Hushabye, a Transientica postać z filmu Walter.
- Na niektórych polach podpis nachodzi na wycinankę, na przykład „Animated film” na koronie robota.

## 23.12.2026, etap 9: Igor obejrzał działające strony

**Decyzje Igora.**
- Nowa strona zastąpi obecną na `main` dopiero na samym końcu, gdy wszystko będzie gotowe i sprawdzone. Do tego czasu zmiany idą tylko na gałąź roboczą.
- Nie trzeba czekać na jego zgodę przy każdym wyborze. Zespół sam bierze najlepsze rozwiązanie i zapisuje je tutaj.

**Poprawione po kontroli faktów.** W danych projektów Ray jest teraz oznaczony jako muzyka, Richter jako dźwięk i muzyka, a „Sound Redesigns” jako sceny z gier, nie zwiastuny.

## 23.12.2026, etap 10: strona „O mnie”

**Prośba.** Igor sam opowiedział swoją drogę i zaproponował krótką formę w rodzaju „życie w skrócie”.

**Zrobione.** Strona idzie za jego opowieścią, w tej kolejności (`17bced9`):
- Kołobrzeg, 2013–2019: szkoła muzyczna obok zwykłej szkoły, sześć lat fortepianu i teoria muzyki,
- Kortrijk, 2023–2026: wyjazd do Belgii dla gier, trzy lata Game Sound Integration na DAE,
- Bruksela, 2026: praca w XR Labs,
- Graz, od 2026: studia magisterskie z sound designu na FH Joanneum.

![Strona „O mnie”: portret w wycinance i cztery paski z miejscami](obrazy/nowa-strona-o-mnie.webp)

*Działająca strona „O mnie”. Adres e-mail zasłonięto tylko na tym obrazku.*

**Decyzje i powody.**
- Każde miejsce ma nazwę, daty i zdanie o tym, co się tam wydarzyło. Bez logotypów.
- Widoczny adres e-mail i jeden odnośnik do CV.
- Jedno prawdziwe zdjęcie, potraktowane jak inne wycinanki: usunięte tło, czerń i biel, bez zmian w twarzy. Wycinankę obejrzano obok oryginału.
- Najwyżej około dwóch ekranów. Na komputerze jest 1,1 ekranu, na telefonie 2,1.

**Sprawdzone zdanie.** „One of the best game schools in Europe” to słowa Igora. Mają oparcie: w rankingu The Rookies DAE było pierwsze na świecie w kategorii projektowania i tworzenia gier w 2017, 2018 i 2021 roku. Źródła są w [RESEARCH.md](RESEARCH.md#8-strona-o-mnie).

**W toku w chwili tego wpisu.**
- CV w dwóch wersjach. Odnośnik „CV” na stronie prowadzi jeszcze do starego pliku.
- Testy i kontrole. Stare testy dotyczą usuniętej strony i trzeba je napisać od nowa.
- Dokumentacja projektu, w tym reguły tekstu. `AGENTS.md` i `HUMANIZE-GUIDE.md` są jeszcze bez zmian.

## 23.12.2026, etap 11: wszystkie strony mają treść

**Zrobione.** Od `1e2e11c` każdy z 20 projektów ma swoją stronę z nowym tekstem oraz filmem lub innym materiałem. W `b9d32ff` napisano od nowa testy, kontrolę w przeglądarce oraz reguły w `AGENTS.md` i `HUMANIZE-GUIDE.md`. Reguły nie wymagają już technicznego dowodu przy każdym zdaniu.

**Długość.** Przy 1440 × 900 strony projektów mają od 1,7 do 2,1 ekranu. Na telefonie jest to od 1,9 do 2,9.

**Waga buildu.** Wzrosła do 650,04 MB, tak jak zapowiadał wpis z etapu 8. Zostało 50 MB do własnego limitu. Plik showreela ma 78,36 MB przy limicie 80 MB na jeden plik.

## 23.12.2026, etap 12: pierwsza runda krytyki

**Zrobione.** Strony oceniło sześć osobnych spojrzeń, w skali do 10:

| Kto patrzył | Ocena |
|---|---|
| Kierownik artystyczny | 7,5 |
| Telefon | 7 |
| Pierwsza wizyta | 7,5 |
| Osoba rekrutująca | 7,5 |
| Redaktor | 6,5 |
| Dostępność i ruch | 7 |

Uwagi zebrano w jedną listę 40 zmian: 14 koniecznych, 19 zalecanych i 7 drobnych. Prawie wszystkie wprowadzono (`3575f64`). Najważniejsze:
- Przyciski i paski wyraźnie wyglądają na klikalne.
- Pod tytułem projektu jest zwykłym językiem napisane, co zrobił Igor, na przykład „My horror game” albo „Film music and sound”.
- Okno filmu otwiera się z naciśniętego przycisku.
- Wielowierszowe tytuły mają jeden, ciaśniejszy odstęp i czytają się jak jeden kawałek papieru.
- W stopce stron projektów jest „See all projects”.
- Shadow Frames otwiera się zwiastunem 0:55. Pełna rozgrywka, 14:03, jest niżej.
- Podpis „Made with” zniknął tam, gdzie sugerował współpracę, której nie było, na przykład przy God of War i Baldur's Gate 3.

**Lista projektów.** Frankenstahl, jako pierwszy, zajmuje dwa pola, więc ostatni rząd jest pełny. Dwa pola w tym samym kolorze nie stykają się, także po wybraniu Sound, Music lub Code. Protokolant sprawdził to w ośmiu szerokościach okna i czterech widokach.

**Odrzucone.** 19 uwag, między innymi:
- wszystkie wolne pola dla pierwszego projektu, bo przy trzech kolumnach zająłby prawie cały rząd,
- czarny przycisk do listy projektów na stronie głównej, bo konkurowałby z showreelem,
- zdanie o miksie kinowym w Akantilado, bo nie potwierdza go żadne źródło.

**Zmiana zdania.** Zbiorcza lista odradzała podpisy z rolą na wszystkich 19 polach. Ostatecznie są na każdym.

## 23.12.2026, etap 13: ostateczne wycinanki

**Zrobione.** Pracowały trzy osoby wykonujące, potem był przegląd artystyczny i druga tura. W repozytorium jest 38 wycinanek: 9 rysowanych, 27 z klatek i grafik projektów oraz 2 portrety Igora. Zastępcze obrazki z etapu 8 zniknęły.

**Metoda.** Uśrednione klatki filmu, maski robione ręcznie, szarości jak w druku i kanciasty papierowy margines. Rysunki powstały jako SVG. Według wykonawców nie użyto żadnego generatora obrazów.

**Co się zmieniło.**
- XR Labs to teraz gogle VR, a nie żołnierze.
- Richter pokazuje statek z boku.
- Sound Redesigns to topór.
- Transientica ma troje ust: dla stopy, werbla i hi-hatu.
- Shadow Frames to ręka wychodząca z polaroidu.

## 23.12.2026, etap 14: CV i obrazki odnośników

**Zrobione.**
- Dwie wersje CV, każda na jednej stronie A4 (`d74daf7`). Rysowana jest w stylu strony, z portretem i wycinankami. Prosta ma jedną kolumnę i żadnych obrazów.
- W obu XR Labs stoi nad projektami. Menu prowadzi do wersji rysowanej, a strona kontaktu także do prostej.
- Oba pliki robi `scripts/build-cv.cjs`. Podmienia je tylko wtedy, gdy przejdą kontrolę.
- Każda z 26 stron ma własny obrazek, który widać po wysłaniu odnośnika (`scripts/make-og.cjs`). Obrazkiem strony głównej jest ona sama.

## 23.12.2026, etap 15: kontrola przed drugą rundą

**Sprawdzone.** Protokolant zbudował stronę z czystej kopii `3575f64` i powtórzył obie kontrole:
- 255 testów, wszystkie przeszły.
- Kontrola w przeglądarce: 26 stron, siedem rozmiarów okna, 1407 sprawdzeń, 0 problemów.

Wcześniej kontrola wykryła tekst nachodzący na wycinanki w niskich oknach laptopów. Poprawiono to, a taki rozmiar okna jest teraz sprawdzany zawsze.

**W toku lub następne.**
- Plansze tytułowe showreela w papierowym stylu. Pliki są w katalogu roboczym, jeszcze bez commita.
- Druga runda krytyki.
- Podmiana strony na `main`. Do tej chwili `main` stoi na `366a288`.

**Pytania do Igora.**
- Kto napisał scenariusz i muzykę do Shadow Frames?
- Skąd pochodzi muzyka w Not Today, Darling!?
- Na jakiej licencji jest AutoTrim? Do czasu odpowiedzi strona nie pisze, że jest darmowy.

## 23.12.2026, etap 16: druga runda krytyki i poprawki

**Zrobione.** Stronę oceniło siedem osobnych spojrzeń, w skali do 10:

| Kto patrzył | Ocena |
|---|---|
| Osoba rekrutująca | 7 |
| Redaktor | 7 |
| Jury | 7,5 |
| Telefon | 7,5 |
| Zwykli goście | 8,3 |
| Dostępność i ruch | 7,5 |
| Kod | 6 |

Telefon, redaktor oraz dostępność i ruch dały o pół punktu więcej niż w pierwszej rundzie, osoba rekrutująca o pół punktu mniej. Kod oceniono pierwszy raz.

**Najważniejszy błąd.** Ostateczne wycinanki dziecka (Hushabye) i zaworu (Tailwater) zasłaniały tekst na komputerze: na Hushabye od szerokości 1360 px, na Tailwater od 1600 px. Kontrola w przeglądarce tego nie wykryła. Pomijała drugą wycinankę na stronie, a podstron nie otwierała szerzej niż 1440 px. Wynik „0 problemów” z etapu 15 był więc prawdziwy tylko dla tego, co kontrola mierzyła.

**Poprawka.** Obie wycinanki są mniejsze, a na Tailwater widać ją dopiero od 1760 px. Kontrola mierzy teraz obie wycinanki i ma ósmy rozmiar okna, 1920 × 1080. Protokolant policzył też osobno słowa, które wycinanka choć trochę zakrywa, w sześciu szerokościach od 1360 do 2560 px. Przed poprawką było ich 50 ze 131 na Hushabye (przy 1440 px) i 48 ze 156 na Tailwater (przy 1920 px). Po poprawce nie ma ani jednego.

**Co się zmieniło (`7abbc7f`).**
- Przejścia między stronami: plakat projektu nie znika już, gdy ktoś wychodzi przez menu, a powrót składa stronę do pola, z którego się wyszło. Lista projektów rozkłada się z pola „All projects” cała.
- Film otwiera się od kadru, dopiero potem rusza, a po zamknięciu składa się do naciśniętego przycisku.
- Strona główna na telefonie: figury wychodzą poza swoje pola i stoją raz po prawej, raz po lewej. Strona jest przez to o 100 px dłuższa (1654 px przy szerokości 390).
- Shadow Frames stoi przed Tailwater na liście projektów, na telefonie i w odnośnikach „Next”. To skończona gra zespołowa, a Tailwater jeszcze powstaje. Na komputerze układ pól strony głównej został ten sam.
- Frankenstahl, Shadow Frames, Indie Film Music Contest i Wwise Exercises mają drugą wycinankę, razem osiem stron. Każda leży na papierze w kolorze strony.
- Strona 404 pokazuje dziurę po wyciętej postaci z Ray. Nożyczki AutoTrim na komputerze leżą na boku, więc te dwa czerwone plakaty nie są już podobne.
- Wwise Exercises mówi wprost, że gry były szkolnymi ćwiczeniami, a Igor podłączał w nich dźwięki. (Sprostowanie: druga część zdania nie miała źródła i została zmieniona, zobacz etap 17.)
- Na liście muzyki przy cudzych utworach stoi autor: Plastic Bertrand, Erik Satie, The Rolling Stones.
- Shadow Frames wymienia scenarzystę i kompozytora jako studentów RITCS i konserwatorium w Gandawie, na razie bez nazwisk.

**Głośność.** Sześć filmów miało bardzo różny poziom, od −28,7 do −11,9 LUFS (to miara głośności). Teraz jest to od −21,6 do −16,4. Zmieniono sam poziom, bez limitera. Protokolant porównał pliki: obraz jest identyczny, a głośność i szczyty przesunęły się o tyle samo. Stare wersje są w historii gita. Z filmów zapisanych na stronie (bez tych z YouTube) najcichszy jest teraz zwiastun Pause & Deserve, −23,2 LUFS. Jego szczyty sięgają −2,3 dB, więc bez limitera nie da się go wyraźnie podgłośnić.

**Zmiana zdania.**
- Pierwsza runda odrzuciła zdanie o szukaniu pracy na stronie głównej jako ogólnik. Teraz tam jest: „and I’m looking for new work”. Wiele osób zobaczy tylko tę stronę.
- Podpisy pod projektami miały mówić, co zrobił Igor. „My horror game” powtarzało się trzy razy, więc teraz mówią też, o czym jest projekt, na przykład „My horror game about a babysitter”.
- Prosta wersja CV zniknęła ze strony kontaktu, bo „CV” i „Plain CV” obok siebie były niejasne. Plik zostaje pod swoim adresem.

**Sprawdzone.** Protokolant zbudował czystą kopię `7abbc7f`:
- 258 testów, wszystkie przeszły.
- Kontrola w przeglądarce: 26 stron, osiem rozmiarów okna, 1582 sprawdzenia, 0 problemów.
- Build waży 650,58 MB przy limicie 700 MB.
- Przejścia obejrzano w zwolnieniu, tylko w Chromium.

**W toku.**
- Wspólna lista z drugiej rundy.
- Showreel w papierowym stylu, jeszcze bez commita.
- `main` dalej stoi na `366a288`.

**Nowe pytania do Igora.**
- Czy XR Labs było praktyką w ramach studiów?
- Czy w CV wolno podać nazwę studia, z którym obowiązuje umowa o poufności?
- Czyje nagranie słychać w demo Transientica?
- Kto zrobił trzy gry z ćwiczeń Wwise?
- Czyim utworem jest „That’s It”? Na liście ma tylko dopisek „a cover”.

Pytania z etapu 15 są nadal otwarte.

## 23.12.2026, etap 17: raster i wspólna lista z drugiej rundy

**Zrobione.** Uwagi z drugiej rundy zebrano w listę 14 zmian, a 16 punktów odłożono jako odrzucone, już zrobione lub do zachowania. Autor listy ocenił stronę na 8,5 przed zmianami i na 9 z całą listą. 12 punktów wprowadzono w `c91db72`. Dwa czekają na Igora: zdanie w CV o pracy objętej umową o poufności i brakujące nazwiska.

**Najważniejsza zmiana wyglądu.** Siedem wycinanek było miękkich i szarych, jak obrazy z komputera: Ray, Pause & Deserve, Amorak, Sound Redesigns, AI Audio Research, Shadow Frames i niemowlę z Hushabye. Teraz składają się z kropek, jak zdjęcia w gazecie. Robi to `scripts/print-cutout.py`. Siedem plików waży razem 1014 kB, wcześniej 667 kB.

![Fragment postaci z Ray: po lewej miękkie szarości, po prawej kropki jak w druku](obrazy/raster-przed-i-po.webp)

**Bez rastra zostały:**
- rysunki, na przykład nożyczki i gogle, bo są już płaskie,
- małe pliki `-s`, bo w małym rozmiarze kropki zmieniają się w szum. Dlatego Ray i Shadow Frames na stronie głównej są gładkie.

**Reszta zmian.**
- Przycisk showreela nie dotyka już niebieskiego pola. W oknie 1366 × 768 zachodził na nie o 17 px, teraz ma 13 px odstępu. W ośmiu innych rozmiarach jest od 18 do 45 px.
- Lista projektów nie przesuwa się już w środku, gdy ktoś chodzi po niej klawiaturą. Wcześniej uciekała o 26 px i psuła szwy.
- Lista ma margines na wcięcie ekranu w telefonie trzymanym poziomo. Na prawdziwym iPhonie nikt tego jeszcze nie sprawdził.
- Na liście w telefonie widać większą część figur pod dwuwierszowymi tytułami, na przykład 57% czaszki zamiast 36%. Strona ma przez to 2,76 ekranu.
- XR Labs ma drugą wycinankę, żołnierza w goglach. Na plakacie nadal są same gogle, tak jak ustalono w etapie 13. Stron z drugą wycinanką jest teraz dziewięć.
- Zegar na stronie kontaktu stoi na środku nad swoim podpisem.
- Obrazek odnośnika strony głównej miał ucięty wiersz. Teraz jest cały i nie mówi, że Igor szuka pracy, bo taki obrazek krąży potem latami. Na samej stronie zdanie zostało.

**Sprostowanie.** Zdanie na Wwise Exercises z etapu 16 mówiło, że rolą Igora było podłączanie dźwięków. Żadne źródło nie potwierdza, że tylko to. Starszy opis tych ćwiczeń nazywał je „Three solo school projects”, więc zdanie mogło pomniejszać jego pracę. Teraz brzmi: „These were school exercises, and I put the sound into all three.” Kto zrobił same gry, nadal nie wiadomo.

**Sprawdzone.** Protokolant zbudował czystą kopię `c91db72`:
- 258 testów, wszystkie przeszły.
- Kontrola w przeglądarce: 26 stron, 1582 sprawdzenia, 0 problemów.
- Build waży 651,22 MB przy limicie 700 MB.

Tych zmian nikt nie sprawdził w Safari ani w Firefoksie.

**W toku.**
- Ostatnia kontrola przed publikacją: kod, fakty, wygląd i goście. Każde znalezisko sprawdza druga osoba.
- Showreel w papierowym stylu ma pierwszą wersję, jeszcze bez commita. Dźwięk jest identyczny jak w obecnym (v3). Plik waży 94,7 MB przy limicie 80 MB, więc powstaje mniejszy.
- `main` dalej stoi na `366a288`.

**Nowe pytania do Igora.**
- Czy PDF z uwagami jurora z konkursu Indie Film Music Contest ma zostać dostępny?
- Czy sześć filmów po zmianie głośności brzmi dobrze? Prosimy o jedno odsłuchanie.

Pytania z etapów 15 i 16 są nadal otwarte.

## 23.12.2026, etap 18: ostatnia kontrola przed publikacją

**Zrobione.** Stronę sprawdziły cztery osobne recenzje, a cztery kolejne kontrole próbowały obalić każde znalezisko:

| Kto patrzył | Ocena |
|---|---|
| Kod | 9 |
| Fakty | 9 |
| Wygląd | 9 |
| Goście | 8,7 |

Znalezisk było 33. Potwierdzono 31, dwa obalono. Żadne nie blokowało publikacji. Poprawki są w `966a69e`.

**Najważniejsze poprawki.**
- Gest „wstecz” zamyka film. Wcześniej wychodził ze strony, a kto otworzył ją z wiadomości, wypadał z niej całkiem.
- Szybkie drugie naciśnięcie filtra projektów działa. Wcześniej przez pół sekundy nic nie reagowało.
- Na liście 46 utworów każdy wiersz ma trójkąt, więc widać, że można go nacisnąć.
- „See the film” przy When The Clapping Stops prowadzi do opisu tego filmu, a nie na górę strony z innym filmem.
- Film z YouTube ma odnośnik „Open on YouTube”, na wypadek gdyby nie chciał zagrać na stronie.
- Demo AI Audio Research zaczyna się od 6,5 sekundy, tuż przed pierwszym dźwiękiem. Początek nagrania to prawie osiem sekund ciszy.
- Filtr projektów ma widoczną obwódkę, gdy ktoś używa klawiatury.
- Dark Side Approaching ma czarny plakat. Była to jedyna strona projektu bez pola koloru.

**Kadry.** Cztery obrazki (Richter, XR Labs i dwa z Wwise Exercises) miały w sobie przyciemnienie ze starej strony. Zastąpiono je jasnymi.

**Lżejsze filmy.** Pięć nagrań ekranu ważyło razem 155 MB, teraz 79 MB: demo AI Audio Research, oba klipy z Sound Redesigns, prolog Dark Side Approaching i Stomach Aches. Na słabym łączu te filmy się zacinały. Rozmiar obrazu i długość są te same, a dźwięk jest identyczny, co protokolant sprawdził sumą kontrolną. Build waży dzięki temu 560,27 MB zamiast 651,22 MB.

**Sprostowanie.** Strona AI Audio Research podawała 2,4 sekundy tuż po akapicie o ElevenLabs. Ten wynik dotyczył innego modelu, AudioGen (tabela 5.3 w pracy dyplomowej). Teraz jest: „In my tests, a new sound usually took more than two seconds to arrive.” Potwierdza to tabela 5.1, w której ElevenLabs potrzebował od 1,8 do 3,5 sekundy.

**Transientica.** Na ekranie gry widać tytuł „The Hand That Feeds”. Strona ma mówić, że ta piosenka nie jest Igora. Zmiana jest w plikach, jeszcze bez commita. Wykonawca nie jest potwierdzony.

**Sprawdzone.**
- Kontrola w przeglądarce sprawdza teraz także, czy wczytuje się każdy film i utwór. Zapisany raport: 1603 sprawdzenia, 0 problemów. Protokolant tym razem jej nie powtarzał.
- W czystej kopii `966a69e` przeszło 259 z 259 testów.

**W toku.**
- Showreel w papierowym stylu jest renderowany jeszcze raz, po uwagach krytyków. Dostanie osobny wpis.
- `main` dalej stoi na `366a288`.

**Nowe pytania do Igora.**
- Czy jego wersja Amoraka zachowuje muzykę Nacho Martineza, także pod napisami końcowymi?
- Kto wykonuje „The Hand That Feeds” w demo Transientica? Recenzent podejrzewa po tytule Nine Inch Nails. To uściśla pytanie z etapu 16.

Pytania z etapów 15, 16 i 17 są nadal otwarte.

## 23.12.2026, etap 19: showreel w papierowym stylu

**Zrobione.** Przycisk na stronie głównej otwiera nowy showreel (`cf4092e`). Trwa 2:29, a montaż i dźwięk są takie same jak w poprzedniej wersji (v3). Zmieniło się to, co leży na obrazie:
- Nazwisko jest od pierwszej klatki, potem dochodzą usta i ręka z klawiszami.
- Każdy projekt dostaje panel w swoim kolorze, z jednym zdaniem o tym, co zrobił Igor.
- Po kilku sekundach panel zwykle zmienia się w małą kartkę z nazwą. Jeśli muzyka lub dźwięk są cudze, jest tam podpis.
- Na końcu stoi adres strony, a pięć wycinanek kłania się jak obsada.

![Pierwsze sekundy showreela: nazwisko, usta i ręka z klawiszami obok kadru z gry](../../showreel/output/paper-poster.webp)

**Poprawione po krytyce.** Pierwsza wersja ważyła 94,7 MB, więcej niż limit 80 MB na plik. Dwóch krytyków zgłosiło kilkanaście uwag:
- Karta końcowa znikała na dwie klatki.
- Litery „cz” w nazwisku wymagały poprawki w pierwszej klatce.
- Paski były za szerokie, a zdania za małe na telefon.
- Usta w Transientice nie ruszały się w rytmie gry.
- Brakowało podpisu, że piosenka w Transientice jest cudza.

Skrypt `showreel/render-paper.cjs` sam przerywa teraz pracę, gdy obraz mignie na klatkę lub dwie.

**Decyzje.**
- Showreel nie mówi, że Igor szuka pracy, bo film krąży latami. Zdanie zostaje na stronie głównej.
- Piosenka w Transientice jest podpisana tylko tytułem z ekranu gry. Wykonawca dojdzie, gdy Igor go potwierdzi.

**Ograniczenia.**
- Oryginałów pięciu klipów nie ma w repozytorium i nie udało się ich pobrać z YouTube. Odtworzono je z wcześniejszych wersji filmu, więc są trochę mniej ostre, niż mogłyby być.
- Pełne renderowanie od zera trwa około godziny. Nikt nie uruchomił go jeszcze jednym poleceniem od początku do końca.

**Sprawdzone.** Protokolant obejrzał klatki z całego filmu, porównał sumę kontrolną dźwięku i liczbę klatek z v3 i zbudował czystą kopię `cf4092e`:
- 259 z 259 testów.
- Kontrola w przeglądarce: 26 stron, 1603 sprawdzenia, 0 problemów.
- Build waży 536,45 MB. Największy plik to showreel, 54,54 MB.

**Następny krok.** Publikacja na `main`. Igor zgodził się na nią na sam koniec, gdy wszystko będzie gotowe. Do tej chwili `main` stoi na `366a288`. Wynik wdrożenia będzie w osobnym wpisie.

## 23.12.2026, etap 20: nowa strona jest na żywo

23.12.2026, 03:30 UTC. `main` przeszedł z `366a288` na `a187f34`.

- Pierwsza próba (`aa67c08`) się zatrzymała, a stara strona działała dalej. Jeden sprawdzian z 1603 nie przeszedł na wolniejszym komputerze GitHuba: dźwięk kroków na stronie AI Audio Research trwa dwie sekundy i skończył się, zanim sprawdzian nacisnął pauzę. Odtwarzacz działał dobrze. Sprawdzian zapętla teraz dźwięk na czas próby i nadal sprawdza to samo.
- Druga próba przeszła w całości: testy, build, kontrola w przeglądarce, wdrożenie.
- Pod adresem igorszuniewicz.com wszystkie 27 plików HTML zgadza się co do bajtu z lokalnym buildem. Showreel, oba CV, stare adresy i strona 404 odpowiadają.
- Showreel uruchomiono na żywej stronie w Chromium w rozmiarze komputera i telefonu. Gest „wstecz” zamyka film i zostawia stronę.

## 25.12.2026, etap 21: gra nazywa się One Means Wait

**Prośba.** Igor wybrał nową nazwę swojej gry. Do tej pory nazywała się Tailwater. Zgodził się na zmianę nazwy na stronie i w CV i poprosił o lepsze zrzuty.

**Zrobione.** Praca jest na gałęzi `one-means-wait`.
- Nowe litery, tytuły, nazwy plików i adres `one-means-wait.html`. Stary adres `tailwater.html` przekierowuje na nowy. Wcześniejsze wpisy dziennika zostają przy starej nazwie.
- Nowa nazwa jest dłuższa. Na stronie gry stoi w trzech wierszach, na stronie głównej i na liście projektów w dwóch. Żółte pole na stronie głównej jest trochę szersze, a szew z Shadow Frames przesunął się w prawo.
- Pięć nowych zrzutów z gry z 25 grudnia: wielka hala, cięcie rury palnikiem, rozdzielnia, izba chorych i zejście do bramy rzecznej. Hala jest też plakatem filmu. Zrzuty nie zdradzają, co się w grze dzieje.
- Każdy zrzut ma mniejszy plik dla telefonu. Na telefonie dwa pierwsze z trzech małych zrzutów stoją obok siebie, a zejście do bramy, najciemniejsze, jest duże.
- Zrzut z izby chorych jest przycięty. Z całego kadru najbardziej rzucały się w oczy dwie czarne szafy bez drzwi.
- Na liście projektów wieszak stoi dalej od szwu i jest większy. Wcześniej szew obcinał mu but.
- Druga wycinanka zniknęła z tej strony, bo jej miejsce zajęły zrzuty.
- Podpisy pod „Made with” porównano z napisami w samej grze. Niczego nie brakowało.
- Oba CV mają nową nazwę. W zaprojektowanym przy grze stoi teraz „Horror, in development”, bo z dłuższą nazwą poprzedni dopisek nie mieścił się w wierszu.

**CV drukuje się teraz tak samo na każdym komputerze.** Na serwerze GitHuba Chromium zaokrąglał szerokość liter i strona CV urosła do dwóch. `scripts/build-cv.cjs` wyłącza to zaokrąglanie. W prostym CV nagłówki mają szersze odstępy, bo niektóre programy czytały „IgorSzuniewicz”.

**Co pokazuje wcześniejszą wersję.** Film „Watch the walk” (0:33) jest z 22 grudnia i strona mówi o tym wprost. Starsze wersje showreela w repozytorium zachowują starą nazwę. Strona do nich nie prowadzi.

**Showreel.** Pierwsze 16 sekund zrobiono jeszcze raz, z nową nazwą. Reszta obrazu i cały dźwięk to te same dane co wcześniej, co potwierdziły sumy kontrolne. `showreel/render-paper.cjs` z opcją `--only` kopiuje teraz pozostałe klipy bez ponownego kodowania.

**Sprawdzone.** Na serwerze GitHuba, w Chrome, już z nowym showreelem:
- 260 z 260 testów.
- Kontrola w przeglądarce: 26 stron, 1603 sprawdzenia, 0 problemów.
- Strona gry ma 2,40 okna na komputerze i 3,24 na telefonie. Limity to 2,6 i 3,6.
- Build waży 536,94 MB. Stara nazwa jest w nim tylko w dwóch plikach przekierowania.
- Showreel wczytuje się w Chrome i gra w sześciu sprawdzonych miejscach, od pierwszej do 148. sekundy.
- Stronę główną, listę projektów i stronę gry obejrzano po ostatnich zmianach w ośmiu rozmiarach, a XR Labs, oba CV i obrazki odnośników przed nimi.

Safari, Firefoksa i prawdziwego telefonu nikt tym razem nie sprawdził.

**Następny krok.** Publikacja na `main`. Igor już się na nią zgodził.

## 1 stycznia 2027: nowy showreel i master muzyki z „Ray”

**Showreel.** Strona główna odtwarza wersję „collage”: 2:10 zamiast 2:29. Zaczyna się wycinanką z Igorem i mikrofonem, zmontowaną do jego muzyki z „Ray”. Igor odrzucił po drodze korytarz z gry, robota, różową głowę i zbyt długi nieruchomy kadr w 15. sekundzie. Zastąpiły je inne ujęcia z One Means Wait i ruchomy film „Ray”.

**Muzyka.** Próbka na stronie „Ray” i na liście muzyki to nowy master napisów końcowych, zrobiony z pliku WAV. Ten sam master gra w showreelu. Stary plik MP3 zostaje, bo mogą do niego prowadzić linki.

**CV.** Długość showreela w zaprojektowanym CV zmieniono na 2:10.

**Czego nie ma w repozytorium.** Zdjęć ze studia i klipów z gry, z których wycięto elementy filmu. Leżą u Igora w `showreel/assets/source/`.

## Pytania do Igora, wszystkie w jednym miejscu

Stan na 23.12.2026. Lista zastępuje pytania z etapów 15–18. Żadne nie wstrzymuje publikacji.

**Kto to zrobił**
1. Shadow Frames: kto napisał scenariusz, a kto muzykę?
2. Akantilado: kto animował?
3. Not Today, Darling!: skąd pochodzi muzyka?
4. Transientica: kto wykonuje „The Hand That Feeds” w demo? Po tytule wygląda na Nine Inch Nails.
5. Amorak: czy Twoja wersja zachowuje muzykę Nacho Martineza, także pod napisami końcowymi?
6. Wwise Exercises: kto zrobił trzy gry, do których powstał dźwięk?
7. „That’s It” na liście muzyki: czyj to utwór? Teraz ma tylko dopisek „a cover”.

**Co wolno napisać**

8. XR Labs: czy to była praktyka w ramach studiów?
9. CV: czy wolno podać nazwę studia, z którym masz umowę o poufności?
10. AutoTrim: na jakiej licencji jest i czy można napisać, że jest darmowy?
11. Indie Film Music Contest: czy PDF z uwagami jurora ma zostać dostępny?

**Do sprawdzenia**

12. Posłuchaj raz sześciu filmów po zmianie głośności: demo AI Audio Research, Amorak, klip z God of War, XR Labs, Boney Boogaloo i Stomach Aches.
13. Otwórz stronę na prawdziwym iPhonie, także trzymanym poziomo. Silnik Safari i Firefox sprawdzono raz, w drugiej rundzie krytyki, na komputerze i przed późniejszymi zmianami.
