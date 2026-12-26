<div align="center">

<img src="src/icons/icon.svg" alt="PlanWAT" width="88" height="88">

# PlanWAT

**Nieoficjalny plan zajęć WAT, który czyta się na telefonie. Bez konta, bez e-maila, bez opłat.**

Jeden stały link dla każdej grupy zawsze otwiera bieżący tydzień. Widzisz, co jest teraz, co za chwilę i w której sali,
a plan możesz wpiąć do kalendarza w telefonie jedną subskrypcją. Wszystko powstaje z publicznych plików iCalendar.

[![CI](https://github.com/kilerdevs/PlanWAT/actions/workflows/ci.yml/badge.svg)](https://github.com/kilerdevs/PlanWAT/actions/workflows/ci.yml)
[![SAST](https://github.com/kilerdevs/PlanWAT/actions/workflows/sast.yml/badge.svg)](https://github.com/kilerdevs/PlanWAT/actions/workflows/sast.yml)
[![Pages](https://github.com/kilerdevs/PlanWAT/actions/workflows/pages.yml/badge.svg)](https://github.com/kilerdevs/PlanWAT/actions/workflows/pages.yml)
[![Wersja](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fkilerdevs.github.io%2FPlanWAT%2Fdata%2Fbuild.json&query=%24.version&label=wersja&prefix=v&color=blue&style=flat)](CHANGELOG.md)
[![Grupy](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fkilerdevs.github.io%2FPlanWAT%2Fdata%2Fbuild.json&query=%24.groups&label=grupy&color=blue&style=flat)](https://kilerdevs.github.io/PlanWAT/)
[![Licencja: MIT](https://img.shields.io/badge/licencja-MIT-green?style=flat)](LICENSE)
[![Ostatni commit](https://img.shields.io/github/last-commit/kilerdevs/PlanWAT?style=flat&logo=github&label=ostatni%20commit)](https://github.com/kilerdevs/PlanWAT/commits)
[![Zgłoszenia](https://img.shields.io/github/issues/kilerdevs/PlanWAT?style=flat&logo=github&label=zg%C5%82oszenia)](https://github.com/kilerdevs/PlanWAT/issues)

![Python 3.12+](https://img.shields.io/badge/Python-3.12%2B-3776ab?style=flat&logo=python&logoColor=white)
![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-339933?style=flat&logo=nodedotjs&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-nginx%20read--only-2496ED?style=flat&logo=docker&logoColor=white)
![GitHub Pages](https://img.shields.io/badge/hosting-GitHub%20Pages-222?style=flat&logo=github&logoColor=white)
![Zależności w runtime](https://img.shields.io/badge/zale%C5%BCno%C5%9Bci%20w%20runtime-zero-brightgreen?style=flat)
![Frameworki](https://img.shields.io/badge/frameworki-brak-brightgreen?style=flat)

![Bez konta](https://img.shields.io/badge/konto-niepotrzebne-blue?style=flat)
![Bez śledzenia](https://img.shields.io/badge/%C5%9Bledzenie-brak-blue?style=flat)
![Bez reklam](https://img.shields.io/badge/reklamy-brak-blue?style=flat)
![CSP](https://img.shields.io/badge/CSP-hash--pinned-blue?style=flat)
![PWA](https://img.shields.io/badge/PWA-offline-5a0fc8?style=flat&logo=pwa&logoColor=white)
![WCAG 2.1 AA](https://img.shields.io/badge/WCAG-2.1%20AA-0a84ff?style=flat)

![Testy jednostkowe](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fkilerdevs.github.io%2FPlanWAT%2Fdata%2Fbuild.json&query=%24.tests&label=testy%20Node%20%2B%20Python&color=success&style=flat)
![E2E](https://img.shields.io/badge/E2E-Playwright%20%C2%B7%20Chromium%20%C2%B7%20Firefox%20%C2%B7%20WebKit-45ba4b?style=flat&logo=playwright&logoColor=white)
![axe](https://img.shields.io/badge/axe--core-skan%20w%20CI-success?style=flat)
![CodeQL](https://img.shields.io/badge/CodeQL-JS%20%C2%B7%20Python%20%C2%B7%20Actions-success?style=flat&logo=github&logoColor=white)
![Grype](https://img.shields.io/badge/obraz%20Docker-Grype-success?style=flat)

[**Szybki start**](#szybki-start) ·
[**Funkcje**](#funkcje) ·
[**Jak to działa**](#jak-to-działa) ·
[**Aktualizacja planów**](#automatyczna-aktualizacja-planów) ·
[**Bezpieczeństwo**](#bezpieczeństwo-i-prywatność) ·
[**Rozwój**](#rozwój) ·
[**Dziennik zmian**](CHANGELOG.md) ·
[**Polityka bezpieczeństwa**](SECURITY.md)

</div>

---

## Zastrzeżenie

> [!NOTE]
> PlanWAT to **nieoficjalny projekt studentów**. Nie jest związany z Wojskową Akademią Techniczną ani przez nią
> popierany i nie używa jej znaków. Wiążące w sprawie zmian i dodatkowych terminów pozostają oficjalny plan oraz
> e-dziekanat, a strona przypomina o tym w każdym tygodniu bez regularnych zajęć.

---

## Spis treści

| | |
|---|---|
| **Start** | [Przegląd](#przegląd) · [Dlaczego PlanWAT](#dlaczego-planwat) · [Szybki start](#szybki-start) · [Funkcje](#funkcje) |
| **Działanie** | [Jak to działa](#jak-to-działa) · [Pokrycie wydziałów](#pokrycie-wydziałów) · [Automatyczna aktualizacja planów](#automatyczna-aktualizacja-planów) · [Dodawanie lub poprawianie planu](#dodawanie-lub-poprawianie-planu) |
| **Wdrożenie** | [Wdrożenie](#wdrożenie) · [Dokumentacja](#dokumentacja) |
| **Jakość** | [Bezpieczeństwo i prywatność](#bezpieczeństwo-i-prywatność) · [Testy](#testy) · [Rozwój](#rozwój) |
| **Projekt** | [Struktura repozytorium](#struktura-repozytorium) · [Gałęzie i wydania](#gałęzie-i-wydania) · [Licencja](#licencja) |

---

## Przegląd

Oficjalny plan to wielka tabela zbudowana pod pulpit. PlanWAT zamienia te same dane w widok tygodnia, który dobrze
wygląda na telefonie, pokazuje, co dzieje się **teraz** i **za chwilę**, i daje każdej grupie jeden stały adres, który
zawsze prowadzi do bieżącego tygodnia.

<table>
<tr>
<td width="50%" valign="top">

**Dla studentów**
- Adres grupy w czacie grupy i gotowe: `…/<GRUPA>/`
- Karta „Teraz”: sala, godziny i postęp zajęć na żywo
- Numer spotkania (np. „Wykład · 3/15”), okienka i czas przejścia między budynkami
- Subskrypcja kalendarza (Google, Apple, link) z przypomnieniami 15 minut przed zajęciami
- Mapa kampusu 3D z akademikami, stołówkami, przystankami i paczkomatami
- Działa offline i da się ją zainstalować jak aplikację

</td>
<td width="50%" valign="top">

**Dla opiekunów**
- Plany to zwykłe pliki `.ics`, a źródłem prawdy jest repozytorium
- Codzienna, automatyczna aktualizacja ze stron wydziałów (bez commitów na `master`)
- Walidacja każdego kalendarza przed publikacją, brak danych kadry
- Statyczna strona z CSP przypiętym hashami, bez frameworków i trackerów
- Dwa sposoby wdrożenia: GitHub Pages albo obraz Docker z nginx
- Podgląd gałęzi `dev` pod adresem `/dev/`

</td>
</tr>
</table>

| | |
|---|---|
| Strona grupy | `https://kilerdevs.github.io/PlanWAT/<GRUPA>/`, np. [`/WCY26KY3S1/`](https://kilerdevs.github.io/PlanWAT/WCY26KY3S1/) |
| Plik kalendarza | `…/<GRUPA>/plan.ics`: pobierz albo zasubskrybuj w aplikacji kalendarza |
| Wszystkie grupy | [`https://kilerdevs.github.io/PlanWAT/`](https://kilerdevs.github.io/PlanWAT/): lista z wyszukiwarką i filtrem wydziałów |
| Mapa kampusu | [`…/mapa/`](https://kilerdevs.github.io/PlanWAT/mapa/) |
| Odświeżanie planów | [`…/stan/`](https://kilerdevs.github.io/PlanWAT/stan/): ostatnie przebiegi i serwery, które je zrobiły |

Interfejs jest po polsku. Kod i nazwy techniczne są angielskie, dokumentacja w tym repozytorium: polski.

---

## Dlaczego PlanWAT

Plan zajęć jest publiczny, więc nie ma czego chronić logowaniem. Są serwisy, które mimo to chowają pełne nazwy przedmiotów
i sale za logowaniem (kodem wysyłanym na adres uczelniany). Ta droga ma kilka słabych punktów, których u nas po prostu nie
ma:

| | **PlanWAT** | **Serwis z logowaniem kodem na adres uczelniany** |
|---|---|---|
| Logowanie | **Nie ma i nie będzie** | Bez niego tylko godziny i skróty przedmiotów; pełne nazwy i sale dopiero po zalogowaniu, choć plan jest publiczny |
| Co o Tobie wiemy | **Nic: ani adresu, ani konta** | Adres uczelniany, stały identyfikator przeglądarki, daty ostatniego logowania i aktywności, przy każdym pobraniu planu grupa, adres IP i godzina, a przy zakupie imię, nazwisko i adres |
| Co wycieknie przy włamaniu | **Nie ma czego wykradać** | Adresy uczelniane z datami aktywności i historią płatności oraz rejestr pobrań planów z grupami i adresami IP z ostatnich 90 dni |
| Phishing | **Nikt nie prosi Cię o kod, więc nie ma czego podrobić** | Przyzwyczaja do wpisywania kodów z poczty uczelnianej na stronie osoby trzeciej, czyli dokładnie tak, jak działają wyłudzacze |
| Obowiązki wobec RODO | **Żadne: nie zbieramy danych osobowych** | Zgody, polityka przetwarzania, obsługa próśb o wgląd i usunięcie danych |
| Eksport i subskrypcja kalendarza (`.ics`) | **Za darmo, dla każdego** | Tylko w płatnym Premium (eksportu nie ma nawet w 7-dniowym okresie próbnym) |
| Reklamy, śledzenie, cookies | **Brak** | Analityka zachowania po zgodzie w banerze, zdarzenia z pseudonimizowanym IP trzymane 365 dni |
| Cena | **0 zł, na zawsze** | Premium 14,99 zł za rok, kartą odnawiane automatycznie |
| Kod źródłowy | **Otwarty, na licencji MIT** | Zamknięty: opis z polityki prywatności trzeba przyjąć na słowo (trust me bro) |

> [!IMPORTANT]
> **PlanWAT nigdy nie poprosi Cię o adres e-mail**: ani studencki, ani prywatny, ani żaden inny, a także o hasło czy kod.
> Jeśli ktoś prosi o nie „w imieniu PlanWAT”, to szemrane zachowanie i warto je zgłosić. Zawsze możesz to sprawdzić
> samodzielnie: serwis nie ma żadnego formularza logowania i żadnego miejsca, w którym takie dane mogłyby zostać zapisane.

Opiekun projektu zobowiązuje się, że PlanWAT pozostanie darmowy dla wszystkich studentów. To zobowiązanie widnieje też
w stopce strony.

---

## Szybki start

**Jako student:** otwórz [stronę główną](https://kilerdevs.github.io/PlanWAT/), wpisz kod swojej grupy (np. `WCY26KY3S1`),
dotknij gwiazdki, żeby dodać grupę do ulubionych, i wyślij link do czatu grupy. Przy pierwszej wizycie pokaże się krótki
przewodnik. Można go wywołać ponownie przyciskiem **„Jak korzystać”**.

**Jako programista:**

```bash
git clone https://github.com/kilerdevs/PlanWAT.git
cd PlanWAT
git switch dev

python3 build.py                  # zbuduj site/ na dziś
node tests/e2e/serve.js           # podgląd: http://127.0.0.1:4173 (tak jak GitHub Pages)
```

> [!TIP]
> Do samego budowania wystarcza Python 3.12+ i biblioteka standardowa. Node.js jest potrzebny tylko do testów. Strona nie
> ma żadnych pakietów npm w środowisku uruchomieniowym.

---

## Funkcje

### Plan grupy

- **Karta „Teraz”**: zajęcia trwające teraz albo następne, sala, godziny i postęp. Po ostatnich zajęciach pokazuje
  najbliższy dzień z zajęciami („jutro”, „czw 07.01 (za 14 dni)”). Dotknięcie przeskakuje do zajęć w tygodniu.
- **Widok tygodnia**: na telefonie dzień to lista w grupie, na szerokim ekranie tydzień zamienia się w siatkę
  dzień × godzina. Minione dni i skończone zajęcia przygasają, a każde skończone zajęcia mają ✓.
- **Trzy widoki**: Tydzień, Lista (od dziś) i Miesiąc.
- **Nawigacja**: strzałki, przesunięcie palcem, klawiatura (`←` `→` `T` `Esc`), arkusz wyboru tygodnia i przycisk
  „Bieżący tydzień”. Telefon otwiera się na bieżących zajęciach.
- **Numer spotkania**: każde zajęcia pokazują, które to spotkanie z danego przedmiotu i rodzaju, np. „Wykład · 3/15”.
- **Okienka**: przerwa od 30 minut jest podpisana „Okienko”, także na siatce pulpitu. Między budynkami plan dolicza czas
  przejścia („Do bud. 65 · ~6 min pieszo”) i ostrzega, gdy przerwa jest krótsza.
- **Dwa semestry**: gdy grupa ma drugi semestr, pojawia się przełącznik Zima / Lato.
- **Moje przedmioty**: odznacz przedmioty, których nie masz (lektoraty, przedmioty do wyboru). Znikną z widoków,
  statystyk i pobranego `.ics`. Zapis tylko w przeglądarce.
- **Przedmioty**: legenda podświetlająca przedmiot w całym tygodniu oraz postęp (zajęcia odbyte z wszystkich).

### Narzędzia

Narzędzia są w trzech zakładkach pod tytułem planu: **Plan** (ulubione, moje przedmioty i zajęcia, nieobecności, zapis na urządzeniu, instalacja, przenoszenie ustawień, kod QR, przewodnik), **Eksport**
(pobranie `.ics`, kalendarz, udostępnianie, drukowanie) i **Analiza** (statystyki, porównanie grup, wolne sale, mapa planów).

- **Gdzie odrobić?** znajduje te same zajęcia (ten sam przedmiot, rodzaj i numer) w innych grupach rocznika i zaznacza
  terminy kolidujące z Twoim planem.
- **Porównaj grupy**: plany do czterech grup obok siebie i godziny, w których wszyscy mają wolne.
- **Wolne sale**: dzień, godzina, czas od 30 min do 3 h, budynek i numer sali; przy każdej sali pasek dnia z zajęciami i wolnym
  oknem, a „pokaż też sale wolne później” dopisuje te, które zwolnią się w ciągu dnia. To nie jest rezerwacja.
- **Plan sali**: dotknięcie sali pokazuje jej zajęcia danego dnia i godziny, w których jest wolna.
- **Nieobecności**: zaznaczasz opuszczone zajęcia i ustawiasz, ile wolno opuścić; odrabiane w innej grupie nie liczą się do
  limitu. Zapis tylko w przeglądarce.
- **Mapa planów** (cztery zakładki: Twój plan, Mapa, Podobne, Metoda): „Współczynnik przejebania™” (0–100, jaka część
  porównanych planów jest lżejsza od Twojego), archetyp, to, co plan wyróżnia, mapa wszystkich planów z numerowaną listą
  archetypów, wyszukiwanie planu podobnego, lżejszego albo z mniejszą liczbą okienek i definicje wszystkich cech. Liczone w
  `profiles.py` z opublikowanych planów (PCA i k-średnie), bez uczenia modeli. To żart oparty na danych, nie ocena grupy.
- **Statystyki**: godziny w tygodniu, według dni i rodzajów zajęć, najwcześniejszy początek, najdłuższy dzień, okienka.
- **Kalendarz**: pobranie `.ics`, subskrypcja (Google, Apple przez `webcal`, link), wariant z przypomnieniem 15 minut
  przed zajęciami (`plan-przypomnienia.ics`), udostępnianie.
- **Drukuj / PDF**: jeden czysty arkusz A4 na tydzień, czarno na białym, jedna linia na zajęcia.
- **Sesja egzaminacyjna**: egzaminy i zaliczenia z planu, terminy dopisane przez Ciebie, odliczanie do najbliższego i eksport
  do `.ics`.
- **Zmiany planu**: informacja, co zmieniło się od ostatniej wizyty, etykieta przy zmienionych zajęciach i oznaczenie „Zmiany”
  przy ulubionej grupie na stronie głównej. Nowa data, godzina albo sala to jedna zmiana („sala 203 65 → sala 314 S”).
- **Przenieś ustawienia**: link albo kod QR z ulubionymi grupami, ukrytymi przedmiotami, własnymi zajęciami i nieobecnościami, bez konta
  i bez serwera.
- **Ulubione i ostatnie grupy** na stronie głównej. Zapis wyłącznie w pamięci przeglądarki.

### Mapa kampusu

Strona `/mapa/` pokazuje wszystkie budynki WAT na mapie 3D, pokolorowane według wydziałów.

- Wyszukiwarka budynków, wydziałów i miejsc, przełącznik 2D/3D, widok całego kampusu i trasa pieszo.
- Przy każdym dniu w planie jest przycisk „Mapa”, który pokazuje budynki zajęć tego dnia po kolei. Podkreślona sala
  otwiera mapę przy jej budynku.
- **Miejsca wokół kampusu** (z OpenStreetMap): przystanki tramwajowe i autobusowe, akademiki, Domki Radiowa, stołówki,
  bufety, restauracje, bary, sklepy, paczkomaty i parkingi, każde jako oznaczona ikona, z przełącznikami kategorii
  w panelu „Miejsca”.
- Zielone tereny, woda, rodzaje zabudowy i bryły 3D mają własną, spójną kolorystykę.

### Wygląd i dostępność

- **Motyw jasny i ciemny**: domyślnie według systemu, z przełącznikiem Auto / Ciemny / Jasny. Mapa zawsze jest ciemna.
- **Aplikacja offline**: Service Worker zachowuje otwarte strony i plany, a każdą grupę można dodać do ekranu głównego.
- **Przewodnik** przy pierwszej wizycie: osiem krótkich kroków z animowanymi przykładami (także „Znajdź wolną salę”).
- **WCAG 2.1 AA**: kontrast, obsługa klawiatury i czytników ekranu, szanowane `prefers-reduced-motion`.
- Bez frameworka, bez skryptów firm trzecich, płynnie na przeciętnym telefonie.

System wizualny („Apple, ale ciemny”) opisuje [DESIGN.md](DESIGN.md), a założenia produktu [PRODUCT.md](PRODUCT.md).

---

## Jak to działa

<img src="docs/diagrams/budowa-strony.svg" alt="Pliki .ics z katalogu timetables przechodzą przez build.py, który waliduje je i zapisuje statyczną stronę site/ z CSP przypiętym hashami. Strona trafia na GitHub Pages albo do obrazu Docker. Świeże kalendarze z gałęzi data są nakładane na timetables przed budową." width="760">

```
timetables/<semestr>/<GRUPA>.ics        źródło prawdy: jeden plik iCalendar na grupę i semestr
            │
            ▼  python3 build.py         waliduje każdy kalendarz, wybiera bieżący semestr grupy,
            │                           zapisuje strony i wspólne pliki assets/ z polityką Content-Security-Policy
            ▼
site/index.html                         lista grup z wyszukiwarką (przekierowanie przy jednej grupie)
site/<GRUPA>/index.html                 strona planu
site/<GRUPA>/plan.ics                   bajt w bajt kopia kalendarza bieżącego semestru
site/<GRUPA>/plan-<semestr>.ics         drugi semestr grupy (jeśli istnieje)
site/mapa/index.html                    mapa kampusu
site/data/…                             lista grup i zajęcia z roczników: „Porównaj”, „Gdzie odrobić?” i „Wolne sale”
            │
            ▼  GitHub Pages             wdrożenie po każdym pushu na master i codzienna przebudowa,
                                        dzięki której nowy semestr startuje pierwszego dnia
```

W przeglądarce strona grupy pobiera `plan.ics` i renderuje go za pomocą [`src/ics.js`](src/ics.js), niewielkiego czytnika
RFC 5545 (składane linie, znaki specjalne, strefy czasowe, powtarzanie tygodniowe, wykluczone daty). Nic nie jest
generowane wcześniej do HTML, więc kalendarz i strona nie mogą się rozjechać. [`src/insights.js`](src/insights.js) liczy
statystyki, postęp, zmiany planu, wspólny wolny czas i zajęcia do odrobienia, a [`src/campus.js`](src/campus.js) i
[`src/places.js`](src/places.js) obsługują budynki i miejsca na mapie.

<img src="docs/diagrams/zadanie-http.svg" alt="Student pobiera stronę z GitHub Pages, potem plik plan.ics. Przeglądarka renderuje tydzień, a Service Worker zapisuje kopię, z której korzysta bez sieci." width="760">

---

## Pokrycie wydziałów

Plany ze stron wydziałów są odświeżane automatycznie. Wykres powstaje przy każdej publikacji strony, więc pokazuje
liczbę udostępnionych grup na bieżąco.

<img src="https://kilerdevs.github.io/PlanWAT/pokrycie-wydzialow.svg" alt="Wykres słupkowy liczby udostępnionych grup według wydziału." width="760">

| Wydział | Sterownik | Uwagi |
|---|---|---|
| WML | `wml` | strony Plansoft, aktualny `index.xml` odnajdywany przez ramkę strony głównej |
| WCY | `wcy` | lista grup z menu skoku, ze wspólnymi strumieniami (`WCY26*Fiz1a` jako `WCY26_Fiz1a`); strony z planem poprzedniego semestru są pomijane |
| WEL | `plansoft` | wspólna polityka dostępu z WLO |
| WLO | `plansoft` | |
| WIM | `plansoft` | |
| WTC | `wtc` | plany w PDF konwertowane przez `pymupdf` |
| IOE | `plansoft` | zimowe plany leżą pod katalogiem `lato/`, siatka jest transponowana |
| WIG | `wig` | plany w PDF (wydruki Plansoft) z listingów katalogów wydziału; siatka odtwarzana z linii tabeli i konwertowana przez `wlo2ics` |

Brakuje swojej grupy? Zgłoś [prośbę o plan](https://github.com/kilerdevs/PlanWAT/issues/new?template=timetable.yml) z kodem
grupy i linkiem do oficjalnego planu.

---

## Automatyczna aktualizacja planów

<img src="docs/diagrams/aktualizacja-planow.svg" alt="Codziennie w nocy runner odczytuje strony wydziałów przez proxy z listą dozwolonych hostów, konwertuje plany do kalendarzy, waliduje je i wypycha na gałąź data. Pages nakłada je na strony i publikuje." width="760">

- Zaplanowany workflow co 2 godziny czyta strony wydziałów, konwertuje plany, **waliduje** je i wypycha wyłącznie zmienione
  kalendarze na gałąź `data`. Pages nakłada je na strony przed budową, więc **żaden commit na `master` ani `dev` nie jest
  potrzebny**.
- **Od 13 listopada 2026 pełny przebieg nie zależy od prywatnych serwerów.** Wszystkie wydziały sprawdzają same serwery
  w chmurze (oracle1, oracle2, oracle3, northflank1 i northflank2), także te, których strony wpuszczają tylko polskie adresy: przechodzą przez Tor z
  polskimi wyjściami i pulę proxy ([docs/EGRESS.md](docs/EGRESS.md)). Domowy serwer tylko pomaga, gdy jest włączony.
- Crawler jest uprzejmy: jedno żądanie naraz, losowe przerwy, `robots.txt`, warunkowe pobieranie (`304`), ominięcie grup
  sprawdzonych niedawno. Po napotkaniu blokady wydział jest odkładany, a nie obchodzony.
- Każda strona grupy pokazuje **Zaktualizowano** (kiedy plan faktycznie się zmienił) i **Sprawdzono** (kiedy go ostatnio
  zweryfikowano).
- W sierpniu oraz od stycznia do lutego odświeżany jest także **nadchodzący semestr**, we własnym katalogu.
- Opublikowane kalendarze **nie zawierają danych kadry**: konwertery nie zapisują ani nazwisk, ani tytułów, a `build.py`
  odrzuca każdy kalendarz, który by je miał.

- **Wolontariusze** mogą uruchamiać własne crawlery (instalacja jednym poleceniem na Linuksie, macOS i Windows, albo runner
  na swoim forku). Ich wyniki trafiają na stronę dopiero po weryfikacji: od osoby zaufanej albo gdy zgodzi się dwóch
  wolontariuszy. Jak dołączyć: [docs/WOLONTARIUSZE.md](docs/WOLONTARIUSZE.md).

Szczegóły, w tym model zagrożeń dla samego runnera, opisuje [docs/REFRESH.md](docs/REFRESH.md).

---

## Dodawanie lub poprawianie planu

1. Umieść kalendarz w `timetables/<semestr>/<GRUPA>.ics`, np. `timetables/2027-lato/WCY26KY3S1.ics`.
   - `<semestr>`: małe litery, cyfry i myślniki. `<GRUPA>`: kod grupy WAT (litery, cyfry, podkreślenia).
   - Plik musi być w UTF-8 z zakończeniami linii CRLF (pilnuje tego `.gitattributes`).
2. Zastosuj [format kalendarza](docs/ICS-FORMAT.md): standardowe zdarzenia i kilka właściwości `X-PLAN-*` dla nagłówka.
3. Uruchom `python3 build.py` (odrzuci zły kalendarz i powie dlaczego) oraz `npm test`.
4. Otwórz pull request do gałęzi `dev`.

W repozytorium leży tylko trwający i ewentualnie nadchodzący semestr. Minione zostają na gałęzi `data`, skąd bierze je strona.

Grupa może mieć kilka semestrów. Budowa pokazuje semestr trwający w dniu budowy, między semestrami następny, a po ostatnim
najnowszy. Starsze semestry zostają w repozytorium jako historia.

Nie czujesz się pewnie z Gitem? Otwórz [zgłoszenie planu](https://github.com/kilerdevs/PlanWAT/issues/new?template=timetable.yml).

---

## Wdrożenie

| Sposób | Opis |
|---|---|
| **GitHub Pages** (docelowy) | [`pages.yml`](.github/workflows/pages.yml) buduje i wdraża po każdym pushu na `master` lub `dev`, codziennie i na żądanie. Produkcja zawsze powstaje z `master`, a `dev` jako podgląd pod `/dev/`. |
| **Docker** (własny hosting) | `docker compose up -d --build` buduje stronę w obrazie i serwuje ją z nginx tylko do odczytu, bez uprawnień roota, na `127.0.0.1:8088`, z nagłówkami bezpieczeństwa. |

Jak przenieść własną domenę na Pages i jak odtworzyć nagłówki, których Pages nie wysyła, opisuje
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

---

## Dokumentacja

| Dokument | O czym |
|---|---|
| [PRODUCT.md](PRODUCT.md) | Użytkownicy, cel produktu, ograniczenia i zasady |
| [DESIGN.md](DESIGN.md) | System wizualny: kolory, typografia, komponenty, ruch |
| [docs/ICS-FORMAT.md](docs/ICS-FORMAT.md) | Format kalendarza, który czyta PlanWAT |
| [docs/OPEN-DATA.md](docs/OPEN-DATA.md) | Pliki JSON na stronie (`site/data/`): kształty feedów dla chętnych |
| [docs/REFRESH.md](docs/REFRESH.md) | Automatyczna aktualizacja planów i model zagrożeń runnera |
| [docs/EGRESS.md](docs/EGRESS.md) | Proxy wyjściowe runnera |
| [docs/WOLONTARIUSZE.md](docs/WOLONTARIUSZE.md) | Crawlery wolontariuszy: dołączanie, uruchomienie, zasady, model zaufania |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | GitHub Pages, Docker, domena i nagłówki |
| [docs/RUNBOOK.md](docs/RUNBOOK.md) | Runbook opiekuna: awarie, wydania, sekrety |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Jak współtworzyć projekt |
| [SECURITY.md](SECURITY.md) | Zgłaszanie podatności |
| [CHANGELOG.md](CHANGELOG.md) | Dziennik zmian |

---

## Bezpieczeństwo i prywatność

- Każda strona ma **Content-Security-Policy przypiętą do kodu**: bloki wpisane w HTML działają tylko z hashów, a wspólne
  pliki `assets/` mają nazwę z hashem treści i sumę `integrity` na znaczniku, który je wczytuje. Żadna strona niczego nie
  pobiera z innych serwerów: krój Inter i cała mapa kampusu (MapLibre GL JS ze sprawdzaną sumą SRI, styl, kafelki, glify i
  ikony z OpenFreeMap) leżą w repozytorium i są serwowane z samej strony.
- Tekst z kalendarza trafia do strony wyłącznie przez `textContent`, a w budowie jest escapowany. Kolory przyjmowane są tylko
  jako `#rrggbb`.
- Service Worker buforuje tylko strony, kalendarze i pliki aplikacji z własnej domeny.
- **Nie ma kont, adresów e-mail ani plików cookie.** Ulubione grupy, wybór motywu i ukryte przedmioty zapisują się wyłącznie w
  pamięci przeglądarki. Nic nie jest wysyłane do serwera, bo serwera nie ma.
- CI uruchamia CodeQL (JavaScript, Python, workflowy), skan obrazu Docker (Grype) i audyty zależności. Akcje są przypięte do
  skrótów commitów, a obrazy bazowe do digestów.
- Notatka o prywatności i zasadach korzystania: `/prywatnosc/` w serwisie.

Podatności zgłaszaj prywatnie. Zasady i terminy opisuje [SECURITY.md](SECURITY.md).

---

## Testy

<img src="docs/diagrams/pipeline-testow.svg" alt="Push na dev uruchamia szybkie bramy (testy Node i testy Python), a przegląd wydania (pull request do master) uruchamia wszystkie pięć bram: dołącza Playwright z axe, skan obrazu Docker i CodeQL. Wszystkie bramy muszą przejść, by włożyć commit do master." width="760">

| Warstwa | Narzędzie | Co sprawdza |
|---|---|---|
| Czytnik kalendarza | `node:test` | RFC 5545, strefy, powtarzanie, błędne dane |
| Logika planu | `node:test` | statystyki, postęp, porównanie grup, odrabianie, budynki i miejsca |
| Budowa i aktualizacja | `unittest` | walidacja kalendarzy, CSP, wybór semestru, crawler, konwertery |
| Przeglądarka | Playwright | pełne przepływy na zamrożonym zegarze, w trzech silnikach, na pulpicie i telefonie |
| Dostępność | axe-core | brak naruszeń WCAG w jasnym i ciemnym motywie |
| Obraz | Grype + test dymny | podatności i działanie kontenera |

---

## Rozwój

Wymagania: **Python 3.12+** (budowa, tylko biblioteka standardowa) oraz **Node.js 22+** (tylko testy).

```bash
npm ci                                  # narzędzia testowe: Playwright i axe-core
npx playwright install chromium         # raz; dodaj firefox webkit dla pełnej macierzy

python3 build.py                        # zbuduj site/ na dziś
npm run test:unit                       # czytnik (node:test) i testy budowy (unittest)
npm run build && npm run test:e2e       # testy przeglądarkowe na site/ z zamrożonym zegarem
npm test                                # wszystko powyższe
```

Konwencje i listę kontrolną pull requesta opisuje [CONTRIBUTING.md](CONTRIBUTING.md).

---

## Struktura repozytorium

```
build.py                  generator strony (tylko biblioteka standardowa): wiersz poleceń i przebieg budowy
buildcore/                części build.py: kalendarze i semestry, dane, zasoby i CSP, strony, historia
                          odświeżeń (/stan/), wyszukiwarki i pliki aplikacji
src/group.html            szablon strony grupy: szkielet, w który build.py wkleja pliki z src/group/ (@@INCLUDE …@@);
                          styl i skrypty trafiają do wspólnych plików assets/
src/group/                części strony grupy: css/ (style), html/ (ikony, przewodnik, „Co nowego”), app/ (skrypt strony),
                          tools/ (narzędzia, pobierane z pierwszym otwartym)
src/index.html, 404.html  lista grup i strona błędu
src/mapa.html             mapa kampusu (/mapa/)
src/ics.js                czytnik iCalendar
src/insights.js           statystyki, postęp, porównanie, odrabianie
src/campus.js             budynki kampusu, sala → budynek, wyszukiwanie
src/places.js             miejsca wokół kampusu (generowany z OpenStreetMap)
src/theme*.css, theme.js  motyw jasny i ciemny
src/sw.js                 Service Worker (tryb offline)
timetables/               <semestr>/<GRUPA>.ics: dane
tools/refresh/            crawler, konwertery i sterowniki wydziałów
tools/egress/             proxy wyjściowe runnera
tools/places/             generator src/places.js
tools/plan_diff.py        bot PR-ów: zmiany w planach grup (plan-diff.yml)
tests/                    Node, Python i Playwright (e2e/)
deploy/nginx.conf         szablon nginx dla obrazu Docker
docs/                     dokumentacja i diagramy
```

---

## Gałęzie i wydania

- Praca trafia na **`dev`**, a wydania to pull requesty z `dev` do **`master`**, który wdraża produkcję.
- `master` wymaga **podpisanych commitów** i zielonych testów (jednostkowe, budowa, przeglądarkowe, obraz Docker, CodeQL).
- Zmiany opisuje [CHANGELOG.md](CHANGELOG.md) ([Keep a Changelog](https://keepachangelog.com/pl/1.1.0/), SemVer).

---

## Licencja

[MIT](LICENSE). Ikony pochodzą z [Lucide](https://lucide.dev) (ISC), krój Inter (SIL OFL 1.1) jest serwowany z samej strony,
a dane mapy to © współtwórcy OpenStreetMap (ODbL). Szczegóły: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

<div align="center">

<sub>PlanWAT to nieoficjalny projekt studentów. Nie prosimy o Twój e-mail. Nigdy. Naprawdę.</sub>

</div>
