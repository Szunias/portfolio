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
