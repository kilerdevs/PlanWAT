<div align="center">

<img src="src/icons/icon.svg" alt="PlanWAT" width="64" height="64">

# Dziennik zmian

[![Keep a Changelog](https://img.shields.io/badge/changelog-Keep%20a%20Changelog-E05735?style=flat)](https://keepachangelog.com/pl/1.1.0/)
[![SemVer](https://img.shields.io/badge/wersjonowanie-SemVer-3F4551?style=flat)](https://semver.org/lang/pl/)
[![Ostatni tag](https://img.shields.io/github/v/tag/kilerdevs/PlanWAT?style=flat&label=ostatni)](https://github.com/kilerdevs/PlanWAT/tags)

</div>

Wszystkie istotne zmiany w PlanWAT są opisane tutaj. Format opiera się na
[Keep a Changelog](https://keepachangelog.com/pl/1.1.0/), a wersjonowanie na SemVer.

## [Unreleased]

## [2.3.2] - 2026-12-26

### Dodano

- **Plan bez JavaScriptu** (`buildcore/week.py`): gdy przeglądarka nie uruchamia skryptów, strona grupy pokazuje zwykłą listę
  zajęć bieżącego tygodnia i link do całego kalendarza. Ten sam tydzień dostają wyszukiwarki jako dane strukturalne
  (`EventSeries`).
- **Runbook opiekuna** ([docs/RUNBOOK.md](docs/RUNBOOK.md)): co sprawdzić i zrobić, gdy coś nie działa, oraz jak wydać wersję.
- **Odznaki z budowy** (`data/build.json`): wersja, liczba grup i liczba testów w README pochodzą z ostatniej budowy strony.

### Zmieniono

- **Lżejsza mapa kampusu** (`src/map/`): najdokładniejsze kafelki są tylko dla kampusu i okolicy, dalej, przy horyzoncie, mapa
  rysuje poziom niżej. Pliki mapy ważą po kompresji 13 zamiast 26 MB.
- **Szablon strony grupy w wielu plikach** (`src/group.html`, `src/group/`): z 7,5 tys. linii został szkielet (ok. 350 linii),
  a style, skrypty i okna przewodnika są w 49 osobnych plikach, które `build.py` skleja. Strony są bajt w bajt takie same.

### Naprawiono

- **Brakujące i przesunięte zajęcia WEL i WML** (`tools/refresh/wlo2ics.py`): wydziały łączą w jedną komórkę zajęcia, które
  powtarzają się w kolejnych tygodniach albo blokach, a konwerter czytał ją jako jedne zajęcia, gubił resztę wiersza albo
  przesuwał ją na inny tydzień. Plany obu wydziałów są przeliczane od nowa, więc będzie w nich dużo zmian naraz.
- **Plan zimowy nie trafi już pod semestr letni** (`tools/refresh/core.py`): od stycznia strona wydziału, która wciąż pokazuje
  zimę, zostałaby zapisana jako plan letni, a od 1 lutego strona grupy otwierałaby się na nim. Zimowy plan nie zniknie też,
  gdy wydział w lutym podmieni stronę na letnią.
- **Rok planu wynika z dni tygodnia, nie z daty w stopce**: plan zimowy wydrukowany w sierpniu dostawał daty sprzed roku.
- **Strona zostawiona otwarta na noc** (`src/group/`): po północy sama przechodzi na nowy dzień i wczytuje świeży plan. Dwie
  otwarte karty nie nadpisują już sobie własnych zajęć, a „teraz” liczy się według czasu w Warszawie, także za granicą.
- **Powiadomienie o zmianach planu**: ukryty przedmiot, który wydział usunął, nie jest już zmianą, a chwilowo pusty plan nie
  kasuje tego, co widziano ostatnio.
- **Nieobecności** (`src/group/tools/absences.js`): zaznaczenie zajęć, które wydział przeniósł albo usunął, można zdjąć.
- **Sesja** (`src/insights.js`, `src/ics.js`): pokazuje też egzaminy po dacie końca semestru (48 w lutym) i egzaminy z języków.
- **Gdzie odrobić?**: przy innej liczbie spotkań w tamtej grupie widać „nr 5 z 30” i ostrzeżenie. W planie innego semestru
  narzędzie się nie pojawia, a porównanie grup i mapa biorą plan tego samego semestru.
- **Sale**: plan sali rozpoznaje kilka sal w jednych zajęciach, a „AW 1”–„AW 7” prowadzą do akademików, nie do budynków 1–7.
- **Mapa** (`src/places.js`): w święta sklepy, których godziny nie mówią nic o świętach, mają „godziny nieznane”.
- **Tryb offline** (`src/sw.js`): gdy serwer zwraca błąd, otwiera się zapisany plan, a zapis na urządzeniu działa też z adresu
  z parametrami.
- **Budowa strony** (`build.py`, `buildcore/`): jeden błędny kalendarz nie zatrzymuje już publikacji pozostałych, a zepsuty
  podgląd `dev` nie zatrzymuje strony głównej.
- **Ochotnicy** (`tools/volunteer/`): jedna uszkodzona paczka albo restart w trakcie wysyłania nie gubi już przebiegu, a wygrywa
  plan, który zmienił się najpóźniej.
- **Instalatory** (`install.sh`, `install.ps1`): nocna aktualizacja nie odbiera dostępu do `.env` i nie uruchamia crawlera, który
  został zatrzymany.
- **Wyjścia do sieci** (`tools/egress/`): niedziałające wyjścia wypadają z puli, wolny odbiorca dostaje cały plik, a połączenia
  bezpośrednie idą tylko na adresy publiczne.
- **Panel i historia zmian**: przebieg kończy się dopiero, gdy skończą się wszystkie jego zadania, a dwa semestry jednej grupy
  są w porównaniach osobnymi planami.

## [2.3.1] - 2026-12-25

### Naprawiono

- **Serwery odświeżania bez pamięci** (`tools/egress/pool.py`): 19.12.2026 publiczne listy proxy ErcinDedeoglu
  skoczyły do ok. 600 tys. wpisów (w listopadzie było ich 65 tys.) i trzymane w całości przepełniały pamięć na oracle
  i northflanku, co przerywało przebiegi. Z jednej listy zostaje teraz najwyżej 20 000 losowych wpisów, przy każdym
  pobraniu innych.
- **Plan WCY27E71N5 przestał się przełączać** (`tools/refresh/sources.json`): grupę publikują WCY i WEL, a przebiegi
  nadpisywały jeden plan drugim. Grupy WCY należą teraz tylko do WCY.
- **Aktywne grupy WCY i WIG nie są już na `/stan/` opisane jako usunięte przez wydział**: crawler szukał ich także
  na stronie WEL i dostawał 404 (ok. 150 zbędnych zapytań na przebieg).

## [2.3.0] - 2026-12-24

### Dodano

- **Nieobecności** (`src/group.html`, `src/insights.js`): w zakładce Plan zaznaczysz zajęcia, na których Cię nie było,
  i ustawisz, ile wolno opuścić. Licznik jest osobny dla każdego przedmiotu i rodzaju zajęć, a odrabianie dodane z „Gdzie
  odrobić?” zdejmuje nieobecność z limitu. Opuszczone zajęcia mają w planie etykietę. Zapis tylko w przeglądarce;
  „Przenieś ustawienia” zabiera też nieobecności i limity.
- **Plan sali** (`src/group.html`, `data/rooms-subjects.json`): dotknięcie sali w „Wolnych salach” albo w „Gdzie odrobić?”
  pokazuje jej dzień: zajęcia z nazwami i godziny, w których jest wolna. Link `#sala=…` otwiera ten sam widok. Nazwy
  przedmiotów są w osobnym pliku, pobieranym dopiero przy pierwszym otwarciu planu sali.

### Zmieniono

- **Nowy semestr od czystej karty** (`src/transfer.js`): ukryte przedmioty, własne zajęcia i nieobecności są zapisane dla
  semestru. Gdy strona grupy przejdzie na nowy, zostają przy poprzednim planie, a to, co było ustawione zawczasu dla nowego,
  zaczyna obowiązywać. Własne terminy, które dopiero będą (np. poprawka), widać dalej.
- **Lżejsza strona grupy** (`src/group.html`): kod narzędzi pobiera się dopiero z pierwszym otwartym narzędziem, więc
  skrypt strony spadł z 216 do 101 KB (limit z 216 200 do 115 000 B). Narzędzia mają własny plik `group-tools-*.js`
  z limitem 138 000 B. Bez internetu działają jak dotąd.

### Naprawiono

- **Brakujące zaliczenia w sesji** (`src/insights.js`, `src/ics.js`): „Sesja egzaminacyjna” pomijała terminy, które wydziały
  zapisują skrótem („Zp.”, „Zp/lab.”, „Zal.popr.”, „wyk zal”, „Ep III”), głównie na WEL i WIM. Są teraz na liście,
  w odliczaniu i w pobranym `.ics`, a strona pisze je pełną nazwą, np. „Zaliczenie poprawkowe (lab.)”, według legendy
  z planów WEL. Limit wagi `index-support-*.js` rośnie z 29 500 do 30 800 B, bo te nazwy pokazuje też strona główna.
- **Własne terminy poza semestrem** (`src/group.html`): egzamin można dopisać do 12 tygodni po końcu semestru, a między
  semestrami także przed początkiem następnego. Taki termin ma swój tydzień w planie, podpisany „Poza semestrem”;
  numery tygodni i pasek semestru się nie zmieniają.

## [2.2.0] - 2026-12-24

### Dodano

- **Następne zajęcia po ostatnich** (`src/group.html`): karta „Teraz” nie znika już wieczorem ani w wolny dzień.
  Pokazuje najbliższe zajęcia: „Następne · jutro”, a po przerwie „Następne · czw 07.01 (za 14 dni)”; dotknięcie otwiera
  ich tydzień.
- **Etykieta przy zmienionych zajęciach** (`src/group.html`): zajęcia nowe albo przeniesione od ostatniej wizyty mają
  w planie etykietę („Nowe”, „Zmiana sali”, „Zmiana godziny”, „Zmiana terminu”), dopóki nie potwierdzisz zmian przyciskiem „OK”.
- **„Zmiany” na stronie głównej** (`src/index.html`): ulubiona grupa, której plan zmienił się od ostatniej wizyty na jej
  stronie, jest oznaczona. Porównanie dzieje się w przeglądarce, dla najwyżej dziesięciu ulubionych grup.
- **Własne terminy egzaminów** (`src/group.html`): „Sesja egzaminacyjna” ma przycisk „Dodaj egzamin lub zaliczenie”.
  Dopisany termin widać w sesji, w planie i w pobranym `.ics`, a u góry arkusza stoi najbliższy termin z odliczaniem.
- **Przenieś ustawienia** (`src/transfer.js`, `src/qr.js`): ulubione grupy, ukryte przedmioty i własne zajęcia trafiają na
  inne urządzenie linkiem albo kodem QR. Bez konta i bez serwera: dane są w adresie po znaku `#`, a strona pyta, zanim je
  zapisze. Kod QR rysuje przeglądarka, więc limit wagi `group-support-*.js` rośnie z 81 000 do 100 700 B.
- **„Co nowego”** (`src/group.html`): po wydaniu z nowościami strona grupy raz pokazuje krótki arkusz ze slajdami
  i animacjami, takimi jak w przewodniku z pierwszej wizyty. Pokazuje się tylko osobom, które widziały już przewodnik
  (przy pierwszej wizycie przewodnik wystarczy), i tylko w widoku tygodnia. Kto pominął jedno wydanie, zobaczy nowości
  z obu w jednym pokazie, od najnowszych.
- **Budowa jednej grupy** (`build.py --only`): `python3 build.py --only WCY26KY3S1` (albo kilka grup po przecinku)
  buduje tylko wskazane strony, a indeks i feedy danych robi z samych tych kalendarzy. W połączeniu z `--watch`
  daje szybką pętlę nad jedną stroną bez czekania na pozostałe setki grup. Nieznana grupa kończy budowę błędem.
- **Historia zmian planu** (`src/group.html`, `--history`): narzędzie „Historia zmian” w panelu Analiza pokazuje
  ostatnie 30 dni zmian planu grupy — dodane i usunięte zajęcia z datą i godziną, na podstawie kolejnych wersji
  kalendarza z historii gałęzi `data`. Każda zmiana to nowa wersja pliku `.ics`; commity zmieniające tylko metadane są
  pomijane, a wersje z nazwiskami kadry nigdy nie trafiają do feedu `zmiany.json`. Ze starszych wersji pokazywane są
  tylko sale i przedmioty, które plany publikują dziś, więc historia nie przywraca tekstu, który konwertery już
  usuwają. Bez historii (zwykła budowa lokalna) przycisk jest ukryty.
- **Linki do narzędzi** (`src/group.html`): każdy arkusz „Wolne sale”, „Porównaj grupy”, „Gdzie odrobić?”, „Sesja
  egzaminacyjna” i „Mapa planów” zapisuje swoje ustawienia w adresie; adres `#<narzędzie>=…` otwiera ten sam arkusz
  z tymi samymi ustawieniami po odświeżeniu lub udostępnieniu. Zmiana ustawienia w arkuszu podmienia hash bez zapełniania historii
  przeglądarki, a zamknięcie arkusza czyści adres. Linki tygodnia (`#d=…`), zajęć (`#d=…&s=…`) i skrót `#nastepne`
  działają jak dotąd.
- **Tygodnie w statystykach prowadzą do planu** (`src/insights.js`, `src/group.html`): kliknięcie słupka wykresu
  godzin w „Statystykach planu” otwiera ten tydzień i wpisuje w pasek adresu link `#d=<data>`. Wykres liczy godziny
  dydaktyczne. Tabela „Pokaż dane liczbowe” liczy teraz też egzaminy i zaliczenia w każdym tygodniu.
- **Zapis planu na urządzeniu** (`src/sw.js`, `src/group.html`): w zakładce Plan panelu narzędzi jest przycisk
  „Zapisz na urządzeniu”. Prosi on usługę (service workera) o zapamiętanie strony grupy, planu i manifestu w pamięci
  przeglądarki, więc plan otwiera się też bez internetu — nawet przy pierwszej wizycie offline. Po zapisie przycisk
  pokazuje „Zapisano na urządzeniu”, a gdy się nie uda, toast informuje o problemie. Zapis działa tylko po rejestracji usługi i na
  adresach tej samej strony.
- **Bot różnic planów w pull requestach** (`tools/plan_diff.py`, `.github/workflows/plan-diff.yml`): PR, który
  zmienia pliki w `timetables/`, dostaje komentarz dla każdej grupy — dodane i usunięte zajęcia, te, które tylko się
  przeniosły (nowa data, godzina albo sala), tygodnie zmian i kontrolę, czy nowa wersja nie zawiera danych kadry (takie
  pliki odrzuca budowa, więc bot mówi o tym, zanim powie CI). Komentarze przy kolejnych pushach aktualizują się na
  miejscu; podsumowanie wymienia wszystkie grupy. Porównanie zna te same klucze zajęć co narzędzia strony — zajęcia
  poza semestrem są przycinane, więc bot nie raportuje zmian, których strona i tak nie pokaże.

### Zmieniono

- **Sesja egzaminacyjna i Moje dodatkowe zajęcia** (`src/group.html`): oba arkusze mają jedną, zwartą listę z kolorem
  przedmiotu. Terminy sesji stoją przy dacie, własne zajęcia są ułożone od najbliższych, a minione są przygaszone.
  Formularz jest krótszy i od razu sprawdza kolizje, a „Pobierz terminy” wygląda na nieaktywne, gdy nie ma czego pobrać.
- **Pozostałe narzędzia w „Analizie”** (`src/group.html`): Statystyki, Porównaj grupy, Wolne sale, Mapa planów i Historia
  zmian mają te same listy co sesja, krótsze opisy i jeden układ. Porównanie pokazuje wspólne zajęcia raz, z listą grup,
  a „Wolne sale” mają krótszy formularz i jedno zdanie o każdej sali.
- **Eksport** (`src/group.html`): „Dodaj do kalendarza” dzieli się na subskrypcję i jednorazowy plik, a uwaga
  o przypomnieniach stoi przy kalendarzu, którego dotyczy. W „Udostępnij” każdy przycisk jest pod tym, co wysyła. Obraz
  dnia ma wiersze jak w planie i większe litery, gdy zajęć jest mało.
- **Zakładka Plan** (`src/group.html`): „Moje przedmioty” to lista z kolorem i liczbą zajęć każdego przedmiotu, a przyciski
  są zawsze widoczne pod nią. „Przenieś ustawienia” wymienia z nazwy to, co przenosi i co zapisze. Najpierw stoją rzeczy
  własne, potem zapis i instalacja, a na końcu pomoc. Teksty przewodnika są krótsze i mówią, w której zakładce szukać.

### Naprawiono

- **Analiza na małym telefonie** (`src/group.html`): w „Porównaj grupy” kod grupy nachodził na nazwę przedmiotu, a tabela
  w Statystykach nie mieściła się w arkuszu. Napis „Twój plan” na mapie planów jest czytelny także w jasnym motywie.
- **Przycisk „Narzędzia” na bardzo wąskim ekranie** (`src/group.html`): poniżej 320 px przycisk wychodził za krawędź
  i narzędzi nie dało się otworzyć.
- **Wydruk tygodnia na jednej kartce** (`src/group.html`): pełny tydzień zajmował dwie strony, a druga miała tylko stopkę.
  Każde zajęcia są znów jedną linią. Widoki Lista i Miesiąc drukują to, co widać, bez tygodnia i przycisku na początku,
  a dalsze strony listy mają marginesy.
- **Przewodnik na małym telefonie** (`src/group.html`): rysunki nachodziły na siebie i wychodziły za ramkę, a końcówki
  tekstów były ucięte.
- **Szybkie „Dalej” w Safari** (`src/group.html`): dotknięcie w trakcie przesuwania slajdu czasem nic nie robiło.
- **Zajęcia przeniesione na inny dzień** (`src/ics.js`, `src/group.html`, `tools/plan_diff.py`): „Historia zmian” pokazywała
  je jako nowe i usunięte. Teraz to jedno przeniesienie ze starą i nową datą, godziną i salą. Tak samo działają komunikat
  o zmianach, etykieta w planie („Zmiana terminu”) i komentarze bota w pull requestach.
- **Puste miejsce w kartach tygodnia** (`src/group.html`): na komputerze dopisek o okienku albo przejściu rozciągał wszystkie
  zajęcia o tej samej godzinie. Teraz stoi między kartami, więc karty mają tylko tyle miejsca, ile potrzebują.
- **Długie arkusze z klawiatury w Safari** (`src/group.html`): np. „Historię zmian” można przewijać klawiszami.
- **Zapisany plan przetrwa aktualizację strony** (`src/sw.js`): każda zmiana dowolnego planu tworzyła nową wersję pamięci
  offline i kasowała poprzednią, razem z planami z „Zapisz na urządzeniu”. Teraz pamięć jest jedna: aktualizacja usuwa
  tylko style i skrypty, których nie używa żadna zapisana strona, a plany zapisane przez starszą wersję są przenoszone.
- **Przeniesione zajęcia to jedna zmiana** (`src/ics.js`, `src/group.html`): w „Historii zmian” i w „Zmianach w planie”
  nowa sala albo godzina jest jednym wierszem („sala 203 65 → sala 314 S”), a nie parą dodane i usunięte. Reguła jest ta
  sama, co w bocie różnic planów (`tools/plan_diff.py`).
- **Ukrycie przedmiotu nie jest zmianą planu** (`src/group.html`): „Moje przedmioty” wywoływały komunikat o usuniętych
  zajęciach. Nowy semestr też nie jest już zgłaszany jako setki zmian.
- **Karty społecznościowe grup trafiają do wdrożenia** (`buildcore/og.py`): przy budowie z względną ścieżką wyjścia
  (jak w `pages.yml`) karty zapisywały się w katalogu kodu zamiast w budowanej stronie, więc strony dalej pokazywały
  logo. Strzelanie dostaje teraz ścieżki bezwzględne.
- **Odmieniony tytuł przed nazwiskiem** (`buildcore/ical.py`, `tools/refresh/wlo2ics.py`): „dra”, „drem” liczą się
  jak „dr”, więc uwaga w rodzaju „tylko podgrupa dra …” nie trafia już do opublikowanego planu.

## [2.1.0] - 2026-12-19

### Dodano

- **Odrabianie w planie** (`src/group.html`): termin znaleziony w „Gdzie odrobić?” otwiera plan tamtej grupy na tym
  tygodniu i podświetla te zajęcia (link `#d=<data>&s=<godzina>`, po użyciu znika z adresu; wstecz wraca do Twojego
  planu). Przycisk „Dodaj do planu” wstawia je do Twojego planu jako „Odrabianie · Ćwiczenia nr 4 · <grupa>”, tylko w
  tej przeglądarce, jak „Moje dodatkowe zajęcia”. Usuniesz je trzema drogami: tym samym przyciskiem („Usuń z planu”),
  dotknięciem zajęć w planie (arkusz z „Otwórz w planie grupy” i „Usuń z planu”) albo z listy „Moje dodatkowe
  zajęcia” (bez „Edytuj”: godzina należy do tamtej grupy). Dodane odrabianie nie zmienia wyników „Gdzie odrobić?”,
  postępu przedmiotów ani statystyk.
- **Link do tygodnia w pasku adresu** (`src/group.html`): przełączanie tygodni wpisuje do adresu `#d=<data>` (bez
  zapełniania historii przeglądarki), więc możesz wysłać komuś dokładnie ten tydzień, który oglądasz, albo odświeżyć
  stronę i wrócić do niego. Powrót do bieżącego tygodnia czyści adres, więc odświeżenie po kilku dniach pokazuje
  „teraz”, a nie stary tydzień. „Kopiuj link do tygodnia” w panelu wyboru tygodnia kopiuje taki link. Otwarcie strony z
  hashem daty pokazuje ten tydzień (data spoza semestru jest ignorowana), a hash `#nastepne` skacze do najbliższych
  zajęć — dziś najpierw te, które jeszcze przed nami, potem kolejne dni — i po użyciu adres jest czysty.
- **Oglądany tydzień na pasku postępu semestru** (`src/group.html`): gdy przechodzisz do innego tygodnia niż bieżący,
  pasek „Postęp semestru” pokazuje go jako spokojny odcinek, który przesuwa się w przód i w tył razem z tygodniem;
  na bieżącym tygodniu znacznik znika.
- **Skrót „Następne zajęcia” w aplikacji grupy** (`buildcore/seo.py`): zainstalowany na ekranie telefonu plan grupy
  dostaje w swoim menu skrót, który otwiera jej stronę i skacze do najbliższych zajęć (adres `#nastepne`). Aplikacja
  z listy grup zostaje bez tego skrótu: jej stroną startową jest lista, a nie plan.
- **Kod QR grupy** (`buildcore/qr.py`, `vendor/qrcode/`, `src/group.html`): budowa z `--site-url` rysuje dla każdej
  grupy kod QR jej publicznego adresu (`<grupa>/qr.svg`, na białym tle, z logo PlanWAT w środku — najwyższa korekcja
  błędów, więc logo nie przeszkadza w skanowaniu; enkoder python-qrcode, BSD-3-Clause, dostarczony w `vendor/`).
  Zakładka Plan narzędzi dostaje „Kod QR”: kod na białej karcie z kodem grupy i adresem, „Pobierz kod” (SVG, ostry
  w każdym rozmiarze wydruku) i „Kopiuj link”. W budowie lokalnej (bez `--site-url`) przycisku nie ma — kod zawsze
  wskazuje na publiczny adres, nigdy na podgląd z komputera.
- **Karta społecznościowa grupy** (`buildcore/og.py`, `.github/workflows/pages.yml`): publikowana strona
  (budowa z `--site-url` i `--og`) dostaje dla każdej grupy własną kartę — ciemny obraz 1200×630 z kodem grupy,
  wydziałem, semestrem z datami oraz liczbą przedmiotów, zajęć i godzin w semestrze, strzelany Playwrightem (jedna przeglądarka na wszystkie karty) z szablonu składanego
  przy budowie. Nieudane strzelanie nigdy nie zatrzymuje wdrożenia — grupy bez karty zostają przy logo. Link do planu grupy
  wysłany w komunikatorze czy na profil społecznościowy pokazuje kod grupy zamiast ogólnego logo; strony bez
  karty (lista grup, mapa, /stan/) dalej mają logo. Budowy lokalne kart nie strzelają — nie mają publicznego
  adresu, do którego odnosiłaby się karta.
- **Dokumentacja feedów danych** ([docs/OPEN-DATA.md](docs/OPEN-DATA.md)): pliki JSON, na których działają narzędzia
  stron („Porównaj grupy”, „Odrabianie”, „Wolne sale”, „Mapa planów”), mają opisany kształt — `groups.json`,
  `rooms.json`, `profiles.json` i roczne `year/<rok>.json`, razem z regułami (dni od 2000-01-01, minuty od północy,
  zerowe indeksy). Testy pilnują, by build nie zmienił tego kształtu po cichu; stabilnym interfejsem zostaje
  `plan.ics`.
- **Tryb obserwacji budowy** (`build.py`, `--watch`): przy poprawianiu stron albo kalendarzy strona przebudowuje
  się sama przy każdej zmianie w `src/` lub `timetables/` (`--interval` ustawia co ile sekund sprawdzać zmianę,
  domyślnie 2). Odrzucona budowa (zły kalendarz) jest zgłaszana, a obserwacja trwa dalej — poprawka pliku
  wyzwala kolejną budowę. Zmiany w samym kodzie budowy (`build.py`, `buildcore/`) wymagają restartu.

### Zmieniono

- **Nowa strona grupy** (`src/group.html`): na komputerze przełącznik widoku, tydzień ze strzałkami i „Narzędzia” to
  jeden przyklejony pasek. Lista nie
  zwęża już strony, więc nagłówek i pasek nie skaczą przy zmianie widoku; nazwa dnia stoi w lewej kolumnie obok zajęć.
  „Postęp przedmiotów” i „Legenda” to dwa zwinięte wiersze jednej karty pod planem. Postęp semestru to większy pasek z
  datami semestru pod nim, a wydział i daty zmiany i sprawdzenia stoją w jednej linii. Na telefonie narzędzia nie
  stoją już między tytułem a planem: otwiera je okrągły przycisk obok przełącznika widoku, jako arkusz od dołu (na
  tablecie panel z boku, jak na komputerze). Pierścień „Dziś” w pustym dniu obejmuje tylko nagłówek dnia.
- **Postęp przedmiotów według rodzaju zajęć** (`src/group.html`, `PlanInsights.subjectProgress`): przedmiot z wykładem
  i ćwiczeniami ma osobny kafelek z paskiem dla każdego rodzaju. Dotknięcie kafelka pokazuje spotkania tego rodzaju
  jako numerowane daty (odbyte pełne, przyszłe obrysowane, w opisie godzina i sala). Wybranie spotkania ćwiczeń, laboratorium, seminarium lub projektu (także sprzed dwóch tygodni) otwiera „Gdzie
  odrobić?” dla tego spotkania. Wykładów, egzaminów i spotkań organizacyjnych się nie odrabia, więc „Gdzie odrobić?”
  (w postępie i po dotknięciu zajęć w planie) dotyczy już tylko tamtych rodzajów (`PlanInsights.canCatchUp`).
- **Animacje i nowe slajdy w „Jak korzystać”** (`src/group.html`): pokaz na każdym slajdzie rusza od początku, gdy slajd wjeżdża
  w widok, a sąsiednie slajdy są przygaszone i lekko pomniejszone. Data tygodnia zmienia się razem z przesuwanym
  planem, pokaz „Dotknij daty” kończy się wyborem następnego tygodnia, a odpowiedzi „Gdzie odrobić?” i liczby
  statystyk wchodzą po kolei. Slajd o odrabianiu mówi już o ćwiczeniach i laboratoriach. Dwa nowe slajdy: „Postęp
  przedmiotów” (kafelek rodzaju zajęć, jego spotkania i odrabianie starszego spotkania) oraz „Udostępnij, wydrukuj,
  zapisz PDF”. Na najwęższych telefonach kropki i przyciski pod przewodnikiem mieszczą się w jednym wierszu.
- **Powiadomienia w jednym miejscu** (`src/group.html`): offline, zmiana planu od ostatniej wizyty, ukryte
  przedmioty, plan jeszcze nieopublikowany, błąd wczytania oraz przerwy i sesja w danym tygodniu stoją w jednym stosie
  kart nad planem, od najważniejszego. Pusty tydzień nieopublikowanego planu nie powtarza już tej samej wiadomości, a
  krótkie potwierdzenia („Dodano do ulubionych”) wysuwają się w tym samym miejscu, tuż pod paskiem.

- **Grupy „jeszcze nieopublikowane” są pytane co najwyżej co 4 h zamiast 12 h** (`NOT_READY_CAP_HOURS`). Kilkadziesiąt
  takich grup WCY i WME wypadało z okna 6 h, więc „Sprawdzone w ostatnich 6 h” na /stan/ stało na ok. 97%; teraz
  mieści się w nim każda grupa. Kawałki WCY rozchodzą się po wszystkich serwerach, więc przebieg wydłuża się o sekundy.

### Naprawiono

- **Przełączanie tygodni przy przewiniętym planie** (`src/group.html`): przełącznik widoku i „Narzędzia” nie znikają
  już na moment pod przyklejonym paskiem tygodnia, a miejsce, w którym czytasz plan, zostaje przy zmianie tygodnia.
  Krótszy tydzień przewija stronę tylko tyle, ile trzeba, żeby kończył się u dołu ekranu, a pusty pokazuje się od
  początku, tuż pod paskiem — bez skoku strony i rozciągniętej animacji (plan ma co najmniej wysokość ekranu).
- **Kalendarz z uszkodzoną regułą powtarzania nie zatrzymuje już całej budowy** (`build.py`, `src/ics.js`): oba
  czytniki kalendarzy mają teraz testy fuzzingowe z powtarzalnym ziarnem — obcięte i niedomknięte pliki, błędne
  kodowanie, linie bez dwukropka, bajty NUL, psute reguły `RRULE` i `DURATION`. Testy złapały prawdziwe awarie:
  nieczytelny `INTERVAL` w regule, `COUNT`, który wygląda jak liczba, a nią nie jest (jak `²`), i absurdalne
  `DURATION`, potrafiące wyjść poza datę. Teraz nieczytelny `INTERVAL` liczy się jako 1, nieczytelny `COUNT` jako
  brak limitu (reguła trwa do `UNTIL` albo końca semestru), a absurdalne `DURATION` pomija tylko wadliwy przedmiot —
  zdrowe przedmioty tego samego kalendarza wczytują się dalej, a `build.py` wciąż odrzuca do publikacji każdy
  kalendarz, który powinien.
- **Przyciski i formularze na stronie grupy** (`src/group.html`): przyciski tekstowe na telefonie mają znów 32 px
  wysokości zamiast 44 px (obszar dotyku nadal 44 px), więc nie są już dużymi owalami obok małych etykiet. „Gdzie
  odrobić?”, „Pokaż wszystkie terminy przedmiotu” i „Dodaj do planu” to jedna mała niebieska pigułka z ikoną.
  Przycisk pod akapitem nie przylega już do tekstu. Przełącznik widoku i „Narzędzia” stoją na jednej linii z tygodniem.
  Dzień tygodnia w „Moich dodatkowych zajęciach” i przypomnienie w kalendarzu i sesji to jeden równy rząd
  krótkich nazw; wybrany dzień jest teraz podświetlony (wcześniej podświetlenie zostawało na starym dniu). W sesji
  godzina i sala stoją pod nazwą przedmiotu, a rodzaj nie powtarza się obok etykiety. Pole wyboru nie jest już
  wcięte względem etykiet.

- **WIM znów się pobiera.** Obok prawdziwego `index.html` wydział przywrócił wrześniowy szkielet `index.xml` (jeden
  prowadzący, żadnej grupy). Crawler brał pierwszą odpowiedź 200, czyli pusty XML, i każdy przebieg kończył się „no
  groups listed”. Wykaz Plansoftu bez żadnej grupy ustępuje teraz drugiemu eksportowi (`plansoft.fetch_listing`);
  to samo naprawia odczyt grup WIM, których WCY nie przejmuje.

- **WML znów się pobiera.** Semestr 2026_sem_zima wydział opublikował jako `index.html` (bez `index.xml` obok), a
  sterownik szukał w menu tylko linków do `index.xml`, więc od tej zmiany każdy przebieg kończył się „gone: no index.xml
  for 2026_sem_zima linked yet”. Sterownik czyta teraz oba eksporty Plansoftu (jak WIM i WLO), a sonda puli wyjść
  sprawdza `index.html` z markerem `Plansoft` zamiast nieistniejącego `index.xml`, przez co polowanie na wyjścia do
  WML zwracało 0 trafień.

- **Tor znów się instaluje na nowych runnerach** (`tools/refresh/egress.py`). dist.torproject.org trzyma tylko
  najnowsze wydania i usunął przypiętą wersję 16.0.1, więc runner bez zapisanej paczki (northflank2) dostawał HTTP 404
  i szukał wyjść do WLO, WML i WTC bez Tora. Paczka pobiera się teraz z archive.torproject.org, które trzyma każde
  wydanie; przypięty sha256 się nie zmienił.

### Usunięto

- **Nadrabianie po powrocie serwera** (`refresh-wake.yml`, `fleet.py owed`, `plan --catchup`, wejście `catchup` w
  `refresh.yml`). Wydziały wyłączonego serwera biorą w tym samym przebiegu pozostali, więc każde nadrabianie od 25.11
  kończyło się „nic nie jest winien”. Zadanie plan nie potrzebuje już `actions:write`, a lista przebiegów w Actions
  nie pokazuje wiecznie czekającego „Wait for plebania”.

## [2.0.0] - 2026-11-24

### Dodano
- **Zegar poza GitHubem** (`tools/refresh/ticker.py`, usługa `ticker` w `deploy/runner/compose.yml` i we fragmencie
  plebanii, [`deploy/runner/README.md`](deploy/runner/README.md) „Zegar”): harmonogram GitHuba uruchamiał przebiegi
  około 3 razy na dobę zamiast 12, więc te same pory uruchamiają też oracle1, oracle2, oracle3 i plebania, każdy kilka
  minut po poprzednim i tylko wtedy, gdy przebieg tej pory jeszcze nie ruszył. Cron GitHuba zostaje rezerwą, a
  `refresh.yml` puszcza tylko najwcześniejszy pełny przebieg danej pory. Token zegara ma tylko jego własny kontener.
- **Panel floty** (`tools/dash/`, `tools/refresh/telemetry.py`, [`docs/DASHBOARD.md`](docs/DASHBOARD.md)): lokalna
  aplikacja tylko na komputerze operatora (`127.0.0.1:8765`), która na żywo pokazuje przebieg: wydziały z kawałkami w
  kolorach runnerów, drogi (własny adres, Tor, wyjścia z puli, ściany, polowania), runnery z obciążeniem, odpowiedziami
  według dróg, Torem i polowaniami, oś czasu pasów i zdarzenia z filtrami. Do tego historię: czas przebiegów,
  wykorzystanie i udział runnerów, drogi do wydziałów i kolejkę GitHuba. Telemetria jedzie na biciu serca runnera,
  zaszyfrowana kluczem `PLANWAT_DASH_KEY`, więc w publicznym repozytorium nikt poza operatorem jej nie odczyta.
- **Runnery `oracle2` i `oracle3`** (`tools/refresh/fleet.json`, `deploy/runner/README.md`): drugi i trzeci darmowy VPS
  Oracle (Ampere A1, aarch64) z tym samym zestawem co oracle1 (runner, egress ze zwiadem, Tor), które pomagają na stosie
  pracy.
- **Czwarty runner `northflank2`** (`tools/refresh/fleet.json`, `deploy/runner/README.md`): druga darmowa usługa
  Northflank z tym samym obrazem i tymi samymi zasadami co pierwsza, więc przebieg ma o jedną parę rąk więcej na stosie
  pracy. Pierwszy runner Northflank nazywa się odtąd `northflank1` (etykieta `planwat-northflank1`), a pierwszy VPS
  Oracle `oracle1` (etykieta `planwat-oracle1`, dawniej `oracle`, a w GitHubie `oracle-vps`).
- **Pełny przebieg bez prywatnych serwerów** (od 13 listopada 2026): wszystkie osiem wydziałów sprawdzają same serwery w
  chmurze (oracle i northflank), a domowy serwer tylko pomaga, gdy jest włączony. Mówią o tym README i `/stan/`.
- **Nowa strona `/stan/`** (`build.py`, `src/stan.html`, `tools/refresh/runs.py`, `tools/refresh/stack.py`): kto co
  sprawdził w przebiegu widać jako graf, z serwerami po lewej i wydziałami po prawej. Linia ciągła oznacza, że serwer prowadził
  wydział, przerywana, że pomagał; niebieska to przejście przez publiczne proxy, fioletowa przez Tor, czerwone kropki to
  blokada. Ten sam graf jest w każdym rozwiniętym przebiegu, a pełne listy serwerów i wydziałów zostają w „Szczegółach”.
  Nowy wykres „Pokrycie w czasie” pokazuje udział planów sprawdzonych w ostatnich 6 h po każdym przebiegu z 14 dni
  (`coverage` w `refresh-runs.json`). Strona nadal działa bez skryptu.
- **Tor z polskimi wyjściami w puli egressu** (`tools/egress/pool.py`, `server.py`, `Dockerfile.tor`, `torrc`,
  `deploy/runner/compose.yml`, `tools/refresh/egress.py`): ściany WLO, WML, WTC i WCY przepuszczają tylko adresy z Polski, a
  publiczne listy nie mają żywych polskich proxy. Klient Tor z `ExitNodes {pl}` przechodzi wszystkie cztery. Egress trzyma
  jego porty (`EGRESS_TOR`) jako przypięte wpisy puli, które nigdy nie wypadają i są sprawdzane co cykl; oracle ma kontener
  `tor`, northflank uruchamia Tor z paczki Tor Expert Bundle (przypięty sha256) obok swojego egressu.
- **Nowe źródła proxy z opisem sieci** (`tools/egress/pool.py`): ProxyScrape (czy adres jest hostingowy), Geonode (nazwa
  ISP, także lista polskich proxy) i spys.me (kraj). Pierwszeństwo w zwiadzie i polowaniu mają polskie łącza domowe, potem
  polskie adresy, potem łącza domowe gdzie indziej — tych ściany wydziałów nie odbijają jak centrów danych — i mogą mieć
  ping do 6 s.
- **Zwiad egressu: ciągłe szukanie szybszych wyjść przez ściany** (`tools/egress/pool.py` `scout_once`, `server.py`,
  `tools/refresh/egress.py`): egress na oracle i northflanku przez cały czas bierze z list proxy kandydatów, których
  jeszcze nie widział, odsiewa martwych samym połączeniem TCP, robi Round 1 na żywych i każde nowe proxy z sensownym pingiem
  sprawdza na stronach wszystkich 8 wydziałów, oznaczając, które przepuszcza. Wydział z 12 wyjściami dostaje do testu tylko
  szybsze proxy, a najszybsze wyjścia każdego wydziału są sprawdzane co 20 minut, więc polowanie bez plebanii oddaje gotowe
  wyjścia przez WLO, WML i WTC od razu. Panel egressu ma kartę „Wyjścia na wydziały”, a `GET /api/exits` je zwraca.
  Northflank uruchamia zwiad między przebiegami (kopia kodu i venv w tool cache, bez zmian w obrazie), a zadanie zatrzymuje
  go na swój czas: 512 MB kontenera nie mieści zwiadu, crawla i `pip install` naraz. Plebania ma zwiad wyłączony.
- **Polowanie na wyjścia przez ściany, gdy plebania jest wyłączona** (`tools/egress/pool.py` `hunt`/`adopt`,
  `server.py`, `tools/refresh/egress.py`, `stack.py`): gdy żaden włączony runner nie przechodzi ściany wydziału z
  własnego adresu (bez plebanii WLO, WEL, WML i WTC), runner z egressem każe mu sprawdzić każde żywe publiczne proxy z
  sensownym pingiem (Round 1 do 2,5 s) na stronie listy wydziału — proxy, które przeszło jeden wydział, od razu na
  pozostałych — i crawluje przez znalezione wyjścia nowym portem polowania (8889: tylko sprawdzone wyjścia, tylko HTTPS,
  nigdy bezpośrednio). Znalezione wyjścia trafiają na stos pracy, więc drugi runner sprawdza je własnym egressem i
  pomaga. Northflank uruchamia egress z checkoutu na własnym loopbacku, bierze WLO, WEL, WML, WTC i WCY wyłącznie przez
  pulę, a przy WCY pomaga oracle zawsze, gdy zostało dość pracy. Historia przebiegów mówi „przez proxy (pula) na …”.
  Oracle potrzebuje przebudowanego egressu; starszy odpowiada 404 i oracle po prostu nie poluje.
- **Nadrabianie po powrocie serwera** (`.github/workflows/refresh-wake.yml`, `fleet.py owed`, `plan --catchup`): gdy
  przebieg zastaje runner wyłączony, kolejkuje na niego czekające zadanie, które GitHub uruchamia w chwili, gdy maszyna
  połączy się z GitHubem. Wtedy rusza przebieg tylko z tego, co opuszczone przebiegi zostawiły dla niego (dla plebanii
  zwykle WLO, WML i WTC), z pomocą pozostałych tam, gdzie nie stoi ich ściana. Na runner czeka najwyżej jedno zadanie
  (odnawiane po 20 h, przed limitem kolejki GitHuba), a własny runner nie dostaje przy tym żadnego tokenu. Historia
  przebiegów nazywa taki przebieg „nadrabiający za serwer …”.
- **Relay Cloudflare dla wydziałów, których nie wpuszcza żadne wyjście puli** (`tools/refresh/relay.py`,
  `tools/egress/cloudflare/`): opcjonalny Worker z tokenem i dokładną listą hostów pobiera z adresów Cloudflare strony,
  które ściana Incapsuli serwuje normalnie, a runnerowi oddaje status, `ETag`/`Last-Modified` i treść. Relay włącza się
  tylko przez `PLANWAT_RELAY_URL` (plus `PLANWAT_RELAY_TOKEN`; `PLANWAT_RELAY_HOSTS` zawęża listę), a egress przepuszcza
  jego hostname bezpośrednio przez `EGRESS_DIRECT_HOSTS`. Oryginalny URL wydziału zostaje w `RelayResponse.url`, więc
  adresy grup, odświeżanie warunkowe i wykrywanie blokad działają bez zmian; raport blokady nie trafia do puli dla hosta
  relayowanego, bo żadne jej wyjście nie brało w nim udziału. 27.10.2026 Worker przechodził WLO, WEL, WML i WIG, a WTC
  tylko z polskiej linii testowej; 29.10.2026 z zachodnich wyjść Cloudflare (AMS i FRA) przechodziły już tylko WEL i WIG,
  a strony planów WLO, WML i WTC dostawały 403 — dlatego zostają one z plebanią. WCY nadal odpowiadał mu `403` — dlatego
  WCY zostaje na puli (`EGRESS_FAIL_CLOSED`). Domyślnie relay jest wyłączony.
  Wdrożenie: [tools/egress/cloudflare/README.md](tools/egress/cloudflare/README.md).
- **Numer zajęć w subskrypcji kalendarza:** tytuł każdego zdarzenia w `plan.ics` i `plan-przypomnienia.ics` mówi, które
  to spotkanie przedmiotu danego rodzaju, np. „Matematyka I (Wykład 3/15)”, tak jak strona pokazuje „Wykład · 3/15”.
  Liczone tak samo jak na stronie (cały semestr, po dacie, zajęcia wpisane dwa razy raz); jednorazowe zajęcia mają sam
  rodzaj. Pobrany ze strony plik `.ics` też ma numery, a strona zdejmuje je przy czytaniu kalendarza.
- **Trzeci runner, northflank** (darmowy kontener Northflank, `tools/refresh/fleet.json`): bierze IOE, WIG i WIM.
  Z włączonym relayem Cloudflare przechodzą mu jeszcze WEL i WIG, ale WLO, WML i WTC odpowiadają z zachodnich wyjść
  Workera 403 (sprawdzone 29.10.2026 z AMS i FRA), a WEL dzieli ścieżkę polityki z WLO — dlatego `faculties` obejmują
  tylko IOE, WIG i WIM, a te trzy działają także bez relaya. WCY wymaga puli, której northflank nie ma. Plan skraca
  czekanie na ścianę do 5 minut tylko wtedy, gdy każdy wydział udziału mógłby przejąć inny włączony runner: oracle bez
  plebanii czeka nadal pełne 30 minut, bo northflank nie bierze WLO, WEL, WML ani WTC.
- **Pomoc między runnerami w trakcie przebiegu** (`tools/refresh/steal.py`, `board.py`): runner, który skończył swój
  udział, odciąża ten, który jeszcze crawluje: najpierw bierze część grup wydziału crawlowanego właśnie teraz
  (podzieloną według `speed`), a gdy ściana tego wydziału go nie wpuszcza, kolejno wydziały jeszcze niezaczęte. Właściciel
  zablokowany na ścianie oddaje całą resztę i przestaje czekać. Runnery rozmawiają przez dokumenty JSON na własnych
  referencjach gita (`refs/planwat/pass/…`, każdą pisze tylko jeden runner), które zadanie report usuwa po przebiegu.
  Oddawane grupy są rezerwowane, zanim zgoda zostanie wypchnięta, więc żadna nie jest crawlowana dwa razy ani nie ginie;
  milczący runner przestaje być uznawany po 4 minutach. Wyniki udziałów mówią, co kto wziął i oddał (`took`, `gave`),
  a `combine` i handoff liczą wydział podzielony między runnery i oddanie bez potwierdzenia jako niedokończone. Czekanie
  na ścianę kończy się wcześniej, gdy nie ma już na co czekać. Historia przebiegów i `/stan/` pokazują, kto komu pomógł.
  Pomocnik, który nie może wziąć niczego z pracy pozostałych (wydziały spoza jego listy albo za ścianą), kończy od razu
  i wypycha swoje wyniki, zamiast czekać na koniec cudzego udziału.
  Pomoc zaczyna się od pierwszej wolnej ścieżki, nie dopiero po całym własnym udziale (`--lanes` liczy własne ścieżki i
  pomoc razem, pomoc nie wchodzi do grupy polityki własnej ścieżki). Ściana odmawia jednemu wydziałowi, nie całej
  polityce, więc oracle odbity od WLO bierze WEL z tej samej ścieżki. Runner zostawiony przed ścianą czeka, aż pracujący
  runner przejmie jego wydział jeszcze w tej samej fali, zamiast zostawiać go handoffowi; prośba o wydział, który
  właśnie się zaczął, dostaje od razu część, a czekający na odpowiedź czyta tablicę co 5 s.
- **WIG w automatycznym odświeżaniu** (sterownik `wig`): plany wydziału, dotąd dodawane ręcznie, są czytane z otwartych
  listingów jego katalogów plików (strony Joomli Incapsula blokuje adresom centrów danych, listingów i PDF-ów nie). Katalogi
  kierunków wymienia `dirs` w `sources.json`. Każdy PDF to wydruk strony Plansoft; sterownik odtwarza z linii
  siatki tabelę, skleja wiersze przecięte przez koniec strony, rozpoznaje oba układy (stacjonarny i niestacjonarny) i
  oddaje ją konwerterowi `wlo2ics`, więc kalendarze WIG przechodzą te same reguły co reszta wydziałów Plansoft, bez nazwisk
  kadry. Semestr i grupa pochodzą z nagłówka PDF-u; PDF innego semestru czeka jako „jeszcze nieopublikowany”
  (`core.NotReady`). Grupy `WIG..BW` zostają przy WEL, którego kopia jest świeższa. `wlo2ics` przyjmuje `--year`.
- **Preferowany runner** (`prefers` w `tools/refresh/fleet.json`): ścieżka z preferowanych wydziałów trafia do swojego
  runnera zawsze, gdy jest włączony. Oracle preferuje WIG (sprawdzony z obu runnerów, po dwa przebiegi, identyczne wyniki)
  i IOE, a plebania WTC, którego ściana odrzuca adres VPS: WTC nie traci już przebiegu na czekanie i przekazanie.
- **Spis wydziału** (`refresh.py --census`, `census` w `fleet.json`): raz na dobę plebania przechodzi drzewo Joomli WIG i
  zapisuje katalogi wszystkich wymienionych tam PDF-ów (`found` w `refresh-state.json`). Wykrywanie WIG czyta je na każdym
  runnerze, więc grupy nowego kierunku trafiają na stronę, zanim katalog zostanie dopisany do `sources.json`.
- **Crawlery wolontariuszy** ([docs/WOLONTARIUSZE.md](docs/WOLONTARIUSZE.md)):
  - **Kto i jak:** zaproszone osoby z rejestru na gałęzi `volunteers` mogą odświeżać plany ze swojego łącza, obrazem Docker
    (`ghcr.io/kilerdevs/planwat-crawler` z poświadczeniem pochodzenia) albo runnerem na własnym forku.
  - **Przydział:** każdy sprawdza tylko swoją część grup. Przydział zmienia się co 2 godziny, a strona wydziału dostaje
    najwyżej dwa zapytania na grupę na okno.
  - **Kiedy wynik trafia na stronę:** koordynator `collect.yml` przyjmuje plan od osoby zaufanej albo dopiero wtedy, gdy
    zgodzi się dwóch wolontariuszy. Każdy kalendarz przechodzi pełną walidację serwisu.
  - **Rozliczalność:** przy każdym przyjętym wyniku widać login, kto go dostarczył, i da się go cofnąć jednym poleceniem.
  - **Panel uprawnień** (`python3 tools/volunteer/manage.py`): lokalna strona, na której opiekun dodaje i usuwa
    wolontariuszy, przełącza Zaufany / Równorzędny / Wstrzymany i wydziały, widzi ich stan u koordynatora (czy działają,
    wersja, odmowy, blokady, wygasające tokeny) i pokrycie wydziałów, i zapisuje
    zmianę jednym podpisanym commitem. Działa po najwyżej 30 minutach, bez wydania. Koordynator przyjmuje rejestr tylko z
    commita zweryfikowanego jako podpisany przez opiekuna.
  - **Instalacja jednym poleceniem** na Linuksie (Debian, Ubuntu, Raspberry Pi OS, Fedora, RHEL, Arch, openSUSE, WSL2),
    macOS i Windows: instalator doinstalowuje Dockera i GitHub CLI, prowadzi przez fork i token (wypełnione linki),
    sprawdza pochodzenie obrazów, zanim cokolwiek w nich uruchomi, sprawdza, które wydziały odpowiadają z łącza, daje
    wypełnione zgłoszenie i startuje crawler. Potem polecenie `planwat-crawler` (`status`, `logs`, `doctor`, `setup`,
    `update`, `uninstall`…).
  - **Codzienne, zweryfikowane aktualizacje** z wycofaniem, gdy nowa wersja nie wstaje; można z nich zrezygnować
    (`planwat-crawler autoupdate off`).
  - **Crawler sam o siebie dba:** poprawia rozjechany zegar, nie crawluje, gdy paczka i tak zostałaby odrzucona (brak
    w rejestrze, odsunięcie, stara wersja), dociąga dane przyrostowo, pamięta tempo i blokady swojego łącza, robi jeden
    przebieg na okno przydziału i mówi w `status` / `doctor`, co koordynator powiedział o jego ostatniej paczce.
  - **Mądrzejszy przydział:** grupy wolontariusza, który przestał wysyłać paczki albo którego łącze blokuje wydział,
    same przechodzą do innych.
  - **Obrazy dla amd64 i arm64** (Raspberry Pi).
  - **Ochrona przed błędami:** wolontariusz, którego wyniki stale nie zgadzają się z innymi, jest automatycznie
    odsuwany, ale tylko za niezgodność z planem, który wszyscy już widzieli; głosy starsze niż ostatnie zaufane
    sprawdzenie grupy nigdy nie nadpisują nowszego planu.
- „Sprawdzono” na stronie grupy uwzględnia także sprawdzenia wolontariuszy, a domowy runner pomija grupy, które
  wolontariusze właśnie potwierdzili.
- **Dwa runnery odświeżania z podziałem pracy** ([docs/REFRESH.md](docs/REFRESH.md#runnery-i-podział-pracy)):
  każdy przebieg sprawdza, które runnery są włączone, i dzieli wydziały między szybką, ale często wyłączoną plebanię a
  wolny, zawsze włączony VPS, według ich szybkości (`tools/refresh/fleet.json`). Gdy plebania śpi, wszystko robi VPS, a
  żadne zadanie nie wisi w kolejce. Runnery wypychają na `data` równolegle i scalają stan zamiast się nadpisywać, każdy
  pamięta tempo i blokady własnego łącza, a zgłoszenia o blokadzie liczą się z wyników wszystkich.
- **Przejmowanie zablokowanych wydziałów:** gdy wydział zablokuje się na jednym runnerze (albo runner go nie skończy,
  padnie lub w ogóle nie ruszy), przebieg pyta GitHub, kto jest teraz włączony, i oddaje go drugiemu runnerowi, który
  zaczyna tam, gdzie tamten skończył. Gdy przejęcie jest możliwe, runner czeka na ścianę 5 minut zamiast 30. Przebieg
  liczy wydział tak, jak zostawił go ostatni runner, a historia przebiegów pokazuje, kto co od kogo przejął
  ([docs/REFRESH.md](docs/REFRESH.md#runnery-i-podział-pracy)). Gdy drugi runner zgaśnie przed przejęciem, wydział
  wraca do pierwszego na resztę 30 minut („ponowna próba”), więc nikt nie traci pełnego czekania. Przejmowany jest też
  udział, który GitHub anulował w kolejce.
- **Limit czasu odświeżania obejmuje cały przebieg:** `--max-minutes` liczył się osobno dla każdego wydziału, więc runner
  z kilkoma wydziałami albo długim czekaniem na ścianę mógł przekroczyć 110 minut zadania i stracić wszystko, czego nie
  wypchnął. Teraz po 90 minutach każda ścieżka kończy bieżącą stronę, czekanie na ścianę nie wychodzi poza limit, a
  wynik trafia na `data`.
- **Historia przebiegów odświeżania** ([docs/REFRESH.md](docs/REFRESH.md#historia-przebiegów)): ostatnie 10 przebiegów
  na GitHubie (`README.md` gałęzi `data` i podsumowanie przebiegu) i na nowej stronie `/stan/` (link w stopce). Każdy
  przebieg pokazuje wynik, serwery, które go zrobiły (plebania, oracle: wydziały, czas, stan), te, które były wyłączone, i
  liczby dla każdego wydziału. Oba widoki powstają z jednego pliku `refresh-runs.json`, a strona nie uruchamia skryptu.
  Przebieg, który skończył się inaczej niż poprzedni (inny wynik albo inne serwery), od razu odbudowuje stronę; taki sam
  jak poprzedni czeka na regułę 6 h. Zanim zapisze się pierwszy przebieg, link „historia przebiegów na GitHubie” prowadzi
  do listy przebiegów workflow zamiast do jeszcze nieistniejącego pliku.
- **Statystyki planów na `/stan/`:** jak dawno sprawdzono plany każdego wydziału (pasek: do 6 h, 6–24 h, 1–3 dni,
  dawniej, bez potwierdzenia), w jakim dniu plany zmieniły się ostatnio (wykres 14 dni), plany najdawniej sprawdzone,
  ostatnio zmienione i najdłużej bez zmian, z linkami do stron grup. Wszystko liczone na koniec ostatniego przebiegu, z
  tabelą liczb pod każdym wykresem; strona dalej nie uruchamia skryptu.
- **Ruch na `/stan/` jak w reszcie serwisu:** to samo wejście strony co na stronie grupy (narastanie z rozmyciem na
  komputerze, kolejne bloki co 60 ms), wiersze przebiegów pojawiają się po kolei, przebiegi i tabele liczb rozwijają się
  płynnie, strzałka ma sprężynę, a liczby w kafelkach (także procent) rosną od zera. Słupki wykresów rosną od osi, gdy
  wykres podjedzie na piątą część ekranu (tam, gdzie przeglądarka to umie; inaczej przy wejściu), i zawsze do końca:
  przewijanie tylko je uruchamia, więc żaden słupek nie zatrzyma się w połowie i nie pokaże nieprawdziwego udziału. Przy
  ograniczonym ruchu nic się nie animuje. Kafelki mówią „w ostatnich 6 h” i „w ostatnich 7 dniach”.
- **Wejście strony głównej po kolei, do końca:** wszystkie sekcje wydziałów pojawiają się płynnie (wcześniej tylko
  pierwsze cztery), a także linia „Wyświetlono … grup”, „Teraz w Twoich grupach” i zapisane grupy (ulubione, ostatnio
  oglądane), każde w swojej kolejce od góry do dołu. Sekcja pokazana później, np. po pierwszej gwiazdce, pojawia się od
  razu, bez czekania na swoją kolej z wejścia.
- **Ruch na stronie prywatności jak w reszcie serwisu:** to samo wejście co na stronie grupy, a każda sekcja wjeżdża,
  gdy jej nagłówek pojawi się na ekranie (nagłówek pierwszy, wiersze tabeli porównania po kolei). Przewijanie tylko to
  uruchamia, więc żaden tekst nie zostaje w połowie przezroczysty; strona dalej nie uruchamia skryptu.

### Zmieniono
- **Nowa strona główna** (`src/index.html`, `build.render_index`): zamiast chipów wydziałów, rozwijanych list i arkusza
  „Nie znasz kodu grupy?” jest jedna droga: karty wydziałów, potem roczniki, potem grupy jako kafelki z gwiazdką.
  Wybrany wydział i rocznik siedzą w adresie (`?w=WCY&r=2026`), więc gest wstecz wraca do kart, a powrót ze strony grupy
  przywraca widok. Wyszukiwarka trzyma się góry ekranu i zawsze przeszukuje wszystkie grupy, a jej podpowiedź skraca
  się, gdy pole jest wąskie. Semestr większości grup stoi raz w nagłówku; kafelek podaje swój tylko wtedy, gdy jest inny.
  Na komputerze strona jest szersza (cztery kolumny).
- **Wspólna stopka** (`.sitefoot` w `src/theme.css`, przycisk motywu w `src/theme.js`): strona główna i strony grup mają
  tę samą krótką, wyśrodkowaną stopkę. Jej linki i motyw to jeden rząd ikon, a „Motyw” zamienia go w miejscu w
  przełącznik Auto / Ciemny / Jasny.
- **Nowa strona prywatności** (`src/prywatnosc.html`): obietnica bez e-maila w wyróżnionej karcie, cztery kafelki „W
  skrócie” i spis treści z linkami do sekcji (na komputerze przyklejony obok tekstu). Porównanie z serwisem z logowaniem
  na telefonie to karty zamiast tabeli przewijanej w bok, a listy ustawień i zasad są pogrupowanymi wierszami. Strona
  ma wspólną stopkę (bez przycisku motywu, bo nadal nie uruchamia żadnego skryptu), a data ostatniej zmiany stoi pod
  tytułem. Stopka na wszystkich stronach ma równe kolumny, więc jej rząd jest dokładnie wyśrodkowany.
- **Nowa strona odświeżania** (`src/stan.html`, `build.render_status_runs`): na komputerze ostatni przebieg zajmuje całą
  szerokość (werdykt obok kafelków z liczbami, pasek ostatnich przebiegów pod nimi, graf „Kto co sprawdził” z legendą
  z boku), a niżej obok siebie stoją „Plany na stronie” i „Ostatnie przebiegi”. Na telefonie pasek przebiegów jest tuż
  pod liczbami, przed grafem. Serwery przebiegu to jedna cicha linia zamiast pigułek, pominięte kalendarze mają własną
  kartę, śródtytuły są zwykłymi zdaniami zamiast kapitalików, rozwijane tabele mają strzałkę, a strona ma wspólną
  stopkę.
- **Przebiegi dzielą ponowne sprawdzenia po równo** (`core.recheck_due`, [`docs/REFRESH.md`](docs/REFRESH.md)): każda
  grupa wraca do sprawdzenia na punkcie własnej siatki, najpóźniej po pełnej przerwie, nigdy później. Wcześniej prawie
  wszystkie grupy wracały razem co trzeci przebieg (około 800 stron i 10 minut), a dwa następne nie miały prawie nic do
  zrobienia.
- **Tabela porównawcza (README i `/prywatnosc/`) zgodna z aktualną polityką serwisu z logowaniem kodem:** pełne nazwy
  i sale tylko po zalogowaniu, rejestr pobrań z grupą i adresem IP, `.ics` tylko w Premium (14,99 zł za rok), analityka
  po zgodzie.
- **Bicie serca runnera co 15 s zamiast 30 s** (`tools/refresh/stack.py`), żeby panel floty był świeży. Raport
  przebiegu zachowuje ostatnie dokumenty stosu na `refs/planwat/archive/` przez 30 dni (`board.py archive`), zanim go
  usunie.
- **Nikt nie stoi, gdy jeden runner crawluje wydział przez wyjścia** (`tools/refresh/stack.py`): runner na wyjściach
  puli (`via: pool`) nie liczy się już jako docierający bezpośrednio, więc pozostałe runnery z egressem szukają własnych
  wyjść (zwykle własnego Tora) i pomagają, dopóki zostało co najmniej 24 grup. Ścieżka po kawałku najpierw otwiera
  nieotwarty slot swojej grupy polityki (WLO obok WEL), więc ściana WLO jest znana w pierwszych minutach, a nie po WEL.
- **Ręczny przebieg może sprawdzić wszystkie grupy** (`refresh.yml`, `refresh-crawl.yml`, akcja `refresh`): opcja
  `force` przekazuje `--force`, czyli sprawdza także grupy sprawdzone w ostatniej godzinie.
- **Szybsze przebiegi odświeżania** (`tools/refresh/stack.py`, `refresh.py`, `egress.py`, `.github/actions/refresh`):
  - rozmiar kawałka na stosie nie jest już stały (8 grup), tylko zależy od pracy, która została, i liczby runnerów na
    chodzie: od 3 do 24 grup, duże na początku i małe na końcu;
  - polowanie na wyjścia kończy się, gdy slot skończył już inny runner. Wcześniej trwało do 8 minut po zakończeniu pracy
    i przedłużało przebieg;
  - ściany trafione przez wyjścia puli mają osobny mnożnik tempa i nie spowalniają już crawla z własnego adresu runnera;
  - środowisko Pythona crawla jest budowane raz na runnera i wersję zależności (w tool cache), a nie w każdym zadaniu.
  - na slocie są dzielone tylko publiczne proxy: lokalne porty Tor innych maszyn zajmowały tam 7 z 8 miejsc.
- **Nowy podział pracy między serwerami: wspólny stos pracy** (`tools/refresh/stack.py`, `board.py`). Plan niczego już
  nie przydziela: każdy włączony runner bierze pracę ze wspólnego stosu przebiegu (jeden dokument na wydział na
  referencji gita, zmieniany atomowo przez compare-and-swap). Lider wydziału wylicza go i tnie na kawałki po 8 grup,
  bierze je od przodu, a pomocnicy od tyłu. Serwery mają **preferencje**: wydział, który ktoś preferuje (`prefers`),
  otwiera i prowadzi tylko on, dopóki jest włączony, a inni pomagają mu kawałkami. Kolejność to preferowane, potem
  wydziały, których nikt inny nie może wziąć, potem największe; praca wyłącznie danego runnera (WML na plebanii) ma
  pierwszeństwo na jego ścieżkach. Limity zostają: jedno zapytanie naraz na politykę Incapsula z jednego adresu i listy
  `faculties`. Odtworzone przebiegi #135 i #136 kończą się na dolnej granicy (24 i 22 min), a northflank od pierwszej
  minuty pomaga przy IOE i WIG, zamiast stać bezczynnie po WIM.
- **Odporność na awarie pomocniczych serwerów.** Runner, który nie może wyliczyć wydziału (ściana, błąd, zniknięta
  strona), zapisuje to, zanim cokolwiek weźmie, więc nic nie utyka. Ściana w połowie kawałka oddaje resztę na stos.
  Kawałki runnera, który padł, przestał bić sercem (150 s) albo zawiesił ścieżkę (10 min), bierze inny. Kawałek, który
  dwa razy wywraca konwersję, jest zamykany jako nieudany. Nieosiągalny stos to samodzielny udział zapasowy, a znikający
  w trakcie oznacza dokończenie wydziałów, które się prowadzi. Na ścianę czeka się tylko wtedy, gdy nikt inny włączony
  nie może wziąć wydziału. Zasada: każda grupa co najmniej raz, rzadko dwa razy.
- **Flota wraca do wydziałów, które naprawdę przechodzą przez relay** (`tools/refresh/fleet.json`, `docs/`): 29.10.2026
  strony planów WLO, WML i WTC odpowiadały Workerowi `403` z AMS i FRA (z WLO przechodziła tylko strona główna), a WEL
  i WIG działały. Northflank bierze więc znowu tylko IOE, WIG i WIM, a plebania preferuje WTC, WLO i WEL, żeby jej czysta
  linia domowa dostawała je pierwsza; relay zostaje dla WEL i WIG. Przy wszystkich runnerach plan daje plebanii WLO, WEL
  i WTC, oracle IOE, WIG, WCY i WML, a northflankowi WIM; przy samym northflanku WLO, WEL, WCY, WML i WTC zostają
  nieprzydzielone, zamiast trafiać do ściany.
- **Jednakowy `speed` całej floty** (`tools/refresh/fleet.json`): plebania, oracle i northflank mają teraz `speed` 1,
  więc plan dzieli pracę po równo zamiast dawać plebanii cztery razy większy udział. Różnicowanie indeksów nadal
  działa, ale nie jest już domyślnym ustawieniem; szybsza maszyna po swoim udziale pomaga pozostałym (`steal.py`).
- **Plan pamięta, kogo która ściana zatrzymuje** (`fleet.py walled_runners`, z `refresh-runs.json`): runner zablokowany
  na wydziale w każdym z ostatnich 3 przebiegów (co najmniej 2) dostaje go tylko wtedy, gdy nikt inny nie może, nie
  skraca innym czekania na ścianę do 5 minut i nie dostaje go w handoffie. 27.10.2026 plebania odpuściła WLO, WEL, WML
  i WTC po 5 minutach, bo oracle „mógł przejąć”, a oracle od rana stoi przed tymi ścianami.
- **Spis WIG raz na tydzień, po crawlu i w jego tempie:** wcześniej szedł raz na dobę, przed crawlem, co 1–2 s. Cztery
  sekundy po nim ściana Incapsula zamknęła łączu plebanii WLO, WEL, WML i WTC naraz. Przebieg, który trafił na ścianę,
  zostawia spis następnemu.
- **Bez daremnego czekania na ścianę** (`refresh.py`): ściany, na którą runner już raz czekał co najmniej 15 minut na
  próżno, nie odczekuje ponownie, aż któryś przebieg przez nią przejdzie. Pierwsze zapytanie o listę zostaje próbą, a
  przy odmowie wydział jest odpuszczany od razu. Oracle czekał tak pół godziny na WLO, WML i WTC w każdym przebiegu,
  więc przebieg kończy się zaraz po ostatnim wydziale, który dał się pobrać.
- **Grupy „jeszcze nieopublikowane” poza sezonem publikacji** (`refresh.py`, `core.not_ready_wait`): przerwa przed
  ponownym zapytaniem podwaja się do 12 h; w sierpniu, styczniu i lutym są sprawdzane przy każdym przebiegu. Wciąż
  liczą się jako niegotowe. 38 takich grup WCY kosztowało kilka minut najdłuższej ścieżki w każdym przebiegu.
- **Plan na pierwszym ekranie komputera:** na szerokim ekranie (od 1080 px) nagłówek strony grupy jest niższy, a
  tydzień zaczyna się ok. 340 px od góry zamiast 565 px. Narzędzia (Plan, Eksport, Analiza) wysuwają się z boku po
  kliknięciu „Narzędzia” obok przełącznika widoku. Zamyka je Esc, kliknięcie obok albo ×. Telefony i tablety bez zmian.
- **Proxy wyjściowe (egress) szybsze i odporniejsze:** pula odświeża się co 4 h, sprawdza równolegle do 240 kandydatów,
  odrzuca strony blokad udające indeks wydziału i nie zamraża się na 4 h po nieudanym pobraniu list (ponowna próba po 5 min).
  Awaria jednego wydziału nie wyłącza pozostałych, a hosty celowo kierowane bezpośrednio nie obciążają puli. Wolontariusz,
  który ma wszystkie wydziały na liście bezpośredniej, nie pobiera list i nie sonduje nikogo.
- **Bezpieczniejsze API egressu:** token przyjmowany jako `X-Token` albo `Authorization: Bearer` i sprawdzany przed odczytem
  ciała (z limitem 256 KiB), nagłówki bezpieczeństwa i CSP na panelu oraz twarde limity połączeń. Produkcyjnie
  `planzajec.wcy.wat.edu.pl` nie spada już na linię domową, gdy pula nie ma dla niego wyjścia (`EGRESS_FAIL_CLOSED`).
- **Szkielety w trakcie wczytywania:** gdy dane jeszcze się wczytują, strona pokazuje zarys tego, co się pojawi, zamiast
  pustego miejsca lub napisu „Wczytywanie…”. Dotyczy to karty „Teraz w Twoich grupach” na stronie głównej, wolnych sal,
  porównania grup, „Gdzie odrobić”, mapy planów oraz listy zajęć dnia na mapie kampusu. Szkielet tygodnia na
  szerokim ekranie zajmuje wszystkie kolumny dni. Szkielet od razu zajmuje miejsce, więc układ nie skacze. Pojawia się
  dopiero po 200 ms, więc plan z pamięci podręcznej lub szybkiego łącza nie mignie. Wszystko to czyste CSS, bez dodatkowych
  zapytań i timerów.

### Naprawiono
- **Historia przebiegu ginęła przy awarii GitHuba** (`refresh.yml`, akcja `refresh`): zapis na gałąź `data` próbował
  pięć razy w ciągu ok. 40 s, więc minuta błędów 500 po stronie GitHuba gubiła wpis przebiegu. Teraz sześć prób z
  rosnącą przerwą (łącznie do 3 min).
- **Klawisze w widokach Miesiąc i Lista** (`src/group.html`): strzałki, `T` i `Esc` działały tylko w tygodniu. Teraz w
  miesiącu strzałki zmieniają miesiąc, a `T` wraca do bieżącego; na liście `T` przewija do trwających albo najbliższych
  zajęć. Wyróżniony przedmiot przygasza w miesiącu dni bez niego, więc `Esc` ma tam co czyścić. Podpowiedź pod planem
  zmienia się razem z widokiem i podaje jego klawisze (albo gest).
- **Ilustracja „Gdzie odrobić?” w samouczku**: przy szerszej czcionce systemowej godzina wychodziła poza kartę; karta
  rośnie teraz do szerokości swoich wierszy.
- **Kalendarze, które przestały się odświeżać**:
  - trzy grupy WLO były odrzucane w każdym przebiegu od 29 października, bo uwaga wydziału przy zajęciach wymieniała
    prowadzącego; konwerter ucina ją teraz przed tytułem (`wlo2ics.public_note`);
  - strona grupy bez żadnych zajęć daje pusty kalendarz zamiast zostawiać stare zajęcia (WEL24EX1S0–EX3S0);
  - grupy, które wydział usunął z indeksu, są dalej sprawdzane pod dawnym adresem (WMT24AW*, WEL24EX4S0–EY7S0 stały
    od października); strona `404` oznacza grupę jako zdjętą, która nie obniża już pokrycia na `/stan/`;
  - `/stan/` wymienia w „Pominięte kalendarze” grupy, których nowy kalendarz odrzucono, i grupy zdjęte przez wydział.
- **Strona blokady WML brana za przeniesiony plan**: strona startowa, która nie jest witryną wydziału, jest teraz ścianą
  do przeczekania, a nie „zniknięciem”, po którym przebieg się poddawał.
- **Typ zajęć `Rp)(w`** w kalendarzach WIM: typ to teraz ostatni nawias w komórce, więc „Ppu.(Rp)(w)” daje wykład.
- **Northflank**: zwiad egressu zatrzymuje się przed pobraniem repozytorium, a nie po nim (checkout trwał 22 minuty), a
  raporty do nieistniejącego tam hosta `egress` nie są już wysyłane.
- **Mniej szumu w logach przebiegu**: bez ostrzeżeń o prowadzących (i tak nigdy niepublikowanych), znane kody zajęć
  wydziałów bez ostrzeżeń, `pymupdf` zamiast przestarzałego `fitz`.
- **Obraz Docker na nginx 1.30.7** (`Dockerfile`): ostatni etap to `alpine:3.24` z nginx Alpine zamiast
  `nginx-unprivileged:stable-alpine`, którego obraz wciąż ma nginx 1.30.6 z krytycznymi CVE (Grype zatrzymywał CI).
- **Crawler sięga tylko stron wydziałów** (`tools/refresh/refresh.py`, `drivers/wml.py`, `drivers/wig.py`): każde
  żądanie i każde przekierowanie musi iść po `https` do `*.wat.edu.pl`, inaczej nie zostaje wysłane. WML bierze tylko
  odnośniki z własnej strony, a WIG tylko pliki z przeglądanego katalogu; wcześniej odnośnik ze strony wydziału mógł
  poprowadzić crawler dokądkolwiek, także na runnerach Northflank, które nie mają egressu.
- **Kalendarz przepuszcza tylko to, co pisze PlanWAT** (`build.py`): lista dozwolonych właściwości dla każdego
  komponentu zamiast listy zakazanych, bez odnośników w tekście, z limitami długości i sprawdzeniem każdego
  `DESCRIPTION`, nie tylko pierwszego ([ICS-FORMAT.md](docs/ICS-FORMAT.md#tylko-to-co-wyżej)). `URL`, `ATTACH` i `VALARM`
  nie trafią już do kalendarzy subskrybentów.
- **Jeden zły kalendarz nie zatrzymuje strony** (`build.py --overlay`, `.github/workflows/pages.yml`): odświeżone plany
  są nakładane po jednym; plik, którego budowa nie przyjmie, jest pomijany, grupa zostaje przy wersji z repozytorium, a
  `/stan/` pokazuje go w „Pominiętych kalendarzach”. `scrub_staff.py` nie przerywa już kroku. Dowiązania symboliczne
  z gałęzi `data` i `map` są usuwane przed użyciem, budowa ich nie czyta, a crawler, kolektor i `scrub_staff.py` nigdy
  przez nie nie piszą.
- **Egress** (`tools/egress/server.py`, `pool.py`): egress z pulą nie wystartuje bez `EGRESS_API_TOKEN`; panel ma
  własny `EGRESS_ADMIN_TOKEN`, którego crawler nie zna, ciasteczko sesji wygasa po 12 h, a 10 złych tokenów w minutę
  blokuje logowanie na 5 minut. Wyjście bezpośrednie łączy się tylko z adresami publicznymi, a pula nie przyjmuje proxy z
  adresów CGNAT (`100.64.0.0/10`).
- **Relay Cloudflare przekazuje najwyżej 10 MB** (`tools/egress/cloudflare/worker.js`).
- **Czytelna linia polowania** (`tools/egress/pool.py`, `tools/refresh/egress.py`): zamiast mylącego „0 tried” log
  mówi, ile wyjść było świeżo sprawdzonych i ile prób wykonało samo polowanie.
- **Runner nie zamiera po przegranym wyścigu w magazynie** (`tools/refresh/board.py`): przerwa przed ponowieniem
  zamiany trzymała blokadę wszystkich wywołań gita runnera, więc jedna ścieżka potrafiła na ok. 50 s zatrzymać pozostałe
  i bicie serca.
- **Tor na northflanku znów startuje** (`tools/refresh/egress.py`): Tor zgubiony przez `tor.json` (zadanie przerwane w
  trakcie) trzymał katalog danych, więc każdy nowy kończył się od razu. Przed startem egress kończy każdy Tor ze swoim
  `torrc`.
- **Wyjście, przez które idzie dobra strona WLO, nie jest już odrzucane** (`tools/egress/pool.py`): sprawdzenie wyjścia
  uznawało za stronę blokady każdą stronę ze słowem „incapsula”, a dobre strony wydziałów niosą skrypt czujnika Incapsuli
  (`_Incapsula_Resource`). Liczą się teraz tylko słowa samej strony blokady (numer incydentu), jak w crawlerze.
- **Polowanie sprawdza własny Tor, nawet świeżo uruchomiony** (`tools/egress/pool.py`): porty Tor wchodziły do
  polowania dopiero po pierwszej rundzie żywotności, a tymczasowy egress northflanka uruchamia Tor razem z polowaniem.
  northflank1 szukał więc tylko wśród publicznych proxy i nie wszedł do WLO ani WCY, choć jego Tor je przechodził.
  Polowanie sprawdza teraz porty Tor na stronie wydziału zaraz po znanych wyjściach.
- **Northflank znów pomaga przy WCY** (`pool_help`, `tools/refresh/stack.py`): warunek liczył wolne kawałki, a odkąd
  kawałki są cięte przy braniu, otwarty slot ma zwykle jeden duży; liczy się teraz wolne grupy.
- **Przebieg, który wisiał na jednym kawałku albo jednym wyliczaniu** (`tools/refresh/stack.py`, `board.py`,
  `.github/actions/refresh`):
  - wynik kawałka, którego magazyn nie przyjął po przegranych wyścigach, przepadał, a kawałek zostawał zajęty przez
    runnera, który już po niego nie wracał; inne runnery czekały na niego do końca zadania. Zamiana jest teraz ponawiana,
    a ścieżka, która się kończy, oddaje to, co jeszcze trzyma. Magazyn próbuje 10 razy z rosnącą przerwą zamiast 6;
  - wybór następnego kawałka z próby, która przegrała wyścig, zostawał ważny: runner zaczynał kawałek innego runnera i od
    razu go przerywał;
  - lider, który zawiesił się na wyliczaniu wydziału, blokował slot: po 4 minutach bez postępu otwiera go inny runner;
  - anulowane zadanie zostawiało działający crawl i jego egress (na Northflanku). Krok kończy teraz całą ich grupę procesów.
- **Log crawla zalany jednym ostrzeżeniem** (`tools/refresh/rozklad2ics.py`): „unknown subject …; assigned fallback colour”
  szło przy każdych zajęciach WCY, ok. 11 tys. linii, 95% logu przebiegu. Kolor zastępczy jest deterministyczny i dotyczy
  większości przedmiotów, więc ostrzeżenie zniknęło.
- **Sonda WLO pytała o nieistniejący `index.xml`** (`tools/egress/server.py`): WLO publikuje listę grup już tylko jako
  `planzajec/<sezon>/index.html` (`index.xml` daje 404 także z Polski; crawler przechodzi na `index.html` sam), więc
  żadne wyjście nie mogło przejść sondy. Sonda pyta teraz o `index.html` i szuka `Plansoft`.
- **Sondy WLO i WML nigdy nie mogły przejść** (`tools/egress/server.py` `faculty_targets`): WLO był sprawdzany pod
  pisownią WEL (`/planyzajec/`, 404), a WML na stronie `/rozklady-zajec/` usuniętej w październiku, więc polowanie i
  zwiad odrzucały każde proxy, także takie, które przechodzi ścianę. Ściany to reguły Imperva na katalogach planów (z VPS-a
  403 na `/planzajec/`, `/Plany/`, `/rozklady_zajec/`, `/pl/rozklad`; strony główne 200), więc sonda pyta teraz o tę samą
  stronę, którą listuje crawler (WML: indeks bieżącego semestru), sezon liczy się z daty, a test pilnuje zgodności z
  `sources.json`. Werdykty ze starych stron są odrzucane.
- **Crawl przez pulę zapętlał się na martwych wyjściach** (`tools/refresh/stack.py`): gdy jedyne znalezione wyjście
  umarło między polowaniem a listowaniem, port polowania odpowiadał 403, a runner ponawiał listowanie co 18 s przez
  godzinę (dla trasy przez pulę każdy błąd był pomijany). Teraz każdy błąd listowania przez pulę gubi trasę jak ściana:
  w tym przebiegu runner poluje znowu tylko wtedy, gdy inny dopisze do slotu nowe wyjścia.
- **Pula proxy stała w miejscu** (`tools/egress/pool.py`): pudło na stronie wydziału odświeżało werdykt „żywe” proxy, więc
  pula oracle trzymała 2000 wpisów, prawie wszystkie rzekomo żywe, a usuwanie przy pełnej puli wyrzucało tylko odrzucone —
  nowy kandydat nie miał jak wejść. Listy były czytane tylko od pierwszych 80 wpisów każdej (około 640 proxy w ogóle) i
  pobierane od nowa w każdej rundzie polowania. Teraz pudło na wydziale to werdykt tylko tego wydziału, pełna pula robi
  miejsce kosztem odrzuconych, nieaktualnych i najwolniejszych (nigdy wyjść wydziałów), kandydaci są brani z całych list
  (polskie pierwsze), listy są trzymane 30 minut, martwi czekają 12 h w `seen.json`, a Round 1 to puste 204 Cloudflare
  zamiast kafelka OSM.
- **WIM znowu jest crawlowny**: wydział zamienił `index.xml` na `index.html` (listopad 2026), a sterownik Plansoft znał
  tylko XML, więc przebieg uznawał listę grup za usuniętą, a plany WIM zostawały z października. Sterownik czyta teraz
  oba eksporty (po 404/410 sięga po drugi) i z HTML bierze wyłącznie pierwszą kolumnę „Grupy”, żeby nie crawlować stron
  wykładowców i sal. WCY sprawdza tak samo, czy WIM nadal wymienia swoje `WME…B…`, a sonda puli proxy bada stronę
  `rozklady-zajec` zamiast nieistniejącego już `index.xml`.
- **Relay Cloudflare nie poddaje się pojedynczemu `403`** (`tools/egress/cloudflare/worker.js`): Cloudflare wychodzi na
  zewnątrz różnymi adresami i ta sama strona raz przechodzi, a raz dostaje `403`, więc Worker po `403` usuwa zapamiętane
  ciasteczka hosta i ponawia żądanie dwa razy z czystą sesją; ciasteczka strony blokady nie trafiają do Cache API.
  Wcześniej jeden pechowy `403` wystarczał, by runner uznał WLO albo WML za zablokowane i zostawił wydział handoffowi
  (przebieg 88 przy wyłączonej plebanii).
- **Anulowany przebieg nie zapisuje się jako zablokowany** (`.github/workflows/refresh.yml`): zadanie report ma teraz
  `!cancelled()`, więc anulowanie całego przebiegu (np. gdy w połowie zgaśnie plebania) nie dopisuje do
  `refresh-runs.json` wyniku `blocked` ani nie otwiera zgłoszenia. Przebieg, który po prostu nie ma wyniku, nie jest
  przebiegiem nieudanym.
- **WIM: grupy, których plan jest tylko na stronie WCY** (`WME25BX3S1` i 5 innych `WME…B…`): nikt ich nie crawlował, bo
  indeks WIM ich nie wymienia. Teraz bierze je WCY, ale tylko te, których WIM nie ma, więc żadna grupa nie ma dwóch
  kalendarzy.
- **WTC: nazwisko w kolumnie sali** nie odrzuca już całego planu (WTC22CO1S0 odrzucany w każdym przebiegu): ta część sali
  jest pomijana, reszta planu trafia na stronę.
- **WCY: wspólne strumienie zajęć** (`WCY26*Fiz1a`, `WCY26*M1`, …): crawl pomijał 16 grup z gwiazdką w nazwie, bo
  menu wydziału podaje je jako `%2A`. Teraz są pobierane jako `WCY26_Fiz1a`, pod kodem, pod jakim strona je publikuje
  (15 z nich nie było nigdy sprawdzonych; `WCY26*M1` ma już plan zimowy).
- **Plan, który wydział naprawdę obciął, w końcu trafia na stronę:** strażnik „nie więcej niż 40% zdarzeń mniej” odrzucał
  go w każdym przebiegu, więc na stronie zostawały nieistniejące zajęcia (WCY25IX4S0: 157 zajęć zimą zamiast 46). Ten
  sam mniejszy plan widziany w 3 przebiegach przez co najmniej 12 h jest przyjmowany.
- **`/stan/` odróżnia „wydział nie ma planu” od „bez potwierdzenia”:** grupy, których strona pokazuje jeszcze inny
  semestr (38 grup WCY zimą 2026/27), mają własny kolor i nie wyglądają już jak zaniedbane przez crawl.
- **Liczba „niegotowych” w części wziętej od innego runnera** nie jest już liczona drugi raz (WCY pokazywał 76
  zamiast 38).
- **WML znów odświeżany:** wydział usunął stronę `/rozklady-zajec/` (404), z której ramki crawl brał adres planów. Sterownik
  bierze teraz `index.xml` bieżącego semestru z odnośników strony głównej (najnowszą rewizję katalogu), a semestr jeszcze
  niepodlinkowany traktuje jako nieopublikowany.
- **Strona listy, której nie ma (404/410), to nie ściana:** wcześniej przeniesiona strona wyglądała w przebiegu jak blokada
  Incapsula i nie była nawet odczekiwana. Teraz wydział jest od razu oznaczany jako niewylistowany i `degraded` (zgłoszenie),
  bez ponowień.
- **Ściana jednego runnera nie przechodzi na drugi:** zasiew stanu łącza z gałęzi `data` pomija ściany, czekania i otwarte
  blokady runnera, który zapisał rekord, a epizod ściany liczy się tylko dla runnera, który go zapisał. Plebania pomijała
  WML z powodu ściany oracle.
- **`/stan/` mówi po ludzku:** pod wynikiem przebiegu jest zdanie, co znaczy dla planów („Część stron (WEL) nie
  przeszła kontroli, więc zostają dla nich poprzednie plany”). Serwer, który tylko odrzucił strony, nie jest już
  „niedokończony”, przejęcie ma podpis, krótki udział to „<1 min”, a nie „0 min”, „pominięte” to „odrzucone strony”,
  przebieg z harmonogramu to „automatyczny”, a nie „zaplanowany”. Szczegóły przebiegu mają osobne listy „Serwery” i
  „Wydziały” z liniami między wierszami, pasek ostatnich przebiegów mówi, że najnowszy jest z prawej, a liczby w kafelkach
  stoją w jednej linii, nawet gdy podpis się zawija. Na dole jest objaśnienie pojęć.
- **Formularz „Moje dodatkowe zajęcia”:** przycisk „Anuluj” nie jest już wysokim owalem obok „Zapisz”, pola mają odstępy,
  główny przycisk jest wyróżniony, a nowe zajęcia mają przycisk „Dodaj zajęcia” (nie „Zapisz zmiany”) i podlegają limitowi
  liczby zajęć, który wcześniej pomijały. Podpowiedź mówi, czego brakuje albo co jest nie tak z godzinami.
- **„Dziś” nie zasłania nazwy dnia:** w tygodniu z siedmioma kolumnami etykieta „Dziś” nachodziła na „Poniedziałek”.
  W wąskiej kolumnie dzisiejszy dzień ma teraz nazwę w kolorze akcentu (etykietę nadal czyta czytnik ekranu).
- **Pusty tydzień mówi to raz:** tydzień bez żadnych zajęć pokazuje tylko komunikat „Brak zajęć w tym tygodniu”, bez
  rzędu nazw dni, z których każdy powtarzał „Brak zajęć”.
- **Panel narzędzi nie mignie już przy wejściu z listy grup:** w Firefoksie na szerokim ekranie strona grupy otwarta
  linkiem ze strony głównej pokazywała przez chwilę panel narzędzi, który od razu odjeżdżał. Panel przesuwa się teraz
  tylko wtedy, gdy ktoś go otwiera albo zamyka.
- **Strona nie jest już wdrażana po każdym przebiegu odświeżania:** bramka `pages.yml` nie przekazywała swojej decyzji
  (brakowało wyjścia zadania, więc budowa szła zawsze), a do tego pomijała tylko przebiegi, które nic nie wypchnęły, choć
  prawie każdy wypycha nowe godziny sprawdzeń. Strona szła więc na produkcję kilkanaście razy dziennie.
  Teraz zmiana kalendarza wdraża od razu, a same godziny sprawdzeń dopiero, gdy opublikowana wersja ma ponad 6 h.
- **Sterowanie głosem na stronie grupy:** link „Mapa” w nagłówku dnia i dni w widoku miesiąca mają nazwy dostępne,
  które zawierają to, co widać (WCAG 2.5.3), więc da się je wywołać, mówiąc to, co jest na ekranie. Dzień miesiąca
  jest nazwany własną treścią, a na wąskim ekranie słowo „bloki” jest ukryte tylko wizualnie.
- **Egress: błędy, które psuły tunele i panel:** SOCKS5 z adresem domenowym w odpowiedzi zjadał pierwszy znak nazwy i wisiał
  do timeoutu, a nieznany typ adresu albo odmowa HTTP CONNECT kończą się teraz czystym błędem. Sonda Blackboxa mierzyła sam
  eksporter zamiast GUI, a alert „host utknął w DIRECT” obejmował hosty celowo kierowane bezpośrednio. Raport rozpoczęty bez
  zakończenia znika z panelu po 12 h, a `%BANNER%` w danych przebiegu nie psuje już osadzonego JSON-a.
- **Nazwiska prowadzących w kalendarzach:** serwis sprawdzał nazwiska tylko w kilku polach wydarzenia, więc nazwisko
  doklejone do nazwy przedmiotu (WTC: „Podstawy toksykologii plk dr …”) trafiało do publikowanego kalendarza. Teraz
  kalendarz z tytułem przed nazwiskiem w dowolnym polu, z `ORGANIZER`/`ATTENDEE` albo z obcym opisem jest odrzucany,
  `scrub_staff.py` takie fragmenty wycina, a parser legendy WTC nie dokleja już prowadzącego do przedmiotu.
- **Crawlery wolontariuszy i koordynator** (audyt):
  - **Głosy i stan:** głosy odsuniętego wolontariusza nie liczą się już do kworum, odsunięcia nie omija zmiana wielkości
    liter w loginie, czas głosu nie może wyjść poza jego paczkę, a uszkodzony `volunteer-state.json` zatrzymuje
    koordynatora zamiast zostać po cichu nadpisany. Przebieg próbny nie zakłada już publicznych zgłoszeń.
  - **Odporność koordynatora:** zepsuty manifest odrzuca jedną paczkę zamiast całego przebiegu, przebieg ma budżet
    pobierania (rozmiar, czas, liczba pobrań na fork), awaria sieci nie wygląda jak „brak gałęzi crawl”, a `revert`
    działa na płytkim klonie gałęzi `data`.
  - **Rejestr:** koordynator i crawler pamiętają ostatnio użyty commit rejestru i odrzucają starszą podpisaną wersję,
    a crawler wypychający do innego forka niż ten z rejestru nie crawluje na próżno.
  - **Crawler:** paczka, która nie dotarła do forka, kończy przebieg jako nieudany (z powodem w `status` i `doctor`),
    wypychanie i kroki przebiegu mają limity czasu, a restart w trakcie okna wznawia przebieg bez ponownego pytania
    wydziałów o już sprawdzone grupy.
  - **Panel, doctor i instalatory:** świeży rejestr nie wymaga już nieistniejącej wersji crawlera, `uninstall` bez
    odpowiedzi nic nie usuwa, nieudana aktualizacja zawsze się wycofuje, `doctor` wykrywa zatrzymany crawler, zły fork
    i niedostępną gałąź `data`, a panel zgłasza błędy pobierania, uszkodzony rejestr i niezweryfikowany podpis.
  - **CI:** instalator jest w CI aktualizowany, wycofywany i instalowany ze zweryfikowanych obrazów, a `:latest`
    przesuwa tylko wydanie `vX.Y.Z`.
- **Egress wolontariusza i panel produkcyjny:** prawdziwy tryb bez puli (`EGRESS_POOL=off`), `EGRESS_FAIL_CLOSED`
  zawsze wygrywa z listą bezpośrednią, wymyślone hosty `*.wat.edu.pl` nie psują już stanu puli ani bezpiecznika, a
  wyczerpane 429/5xx są zgłaszane i ponawiane jak blokada. Panel produkcyjny słucha domyślnie tylko na `127.0.0.1`, a
  z ustawionym tokenem pełny `/api/status` i panel wymagają tokenu (sonda zdrowia dalej dostaje krótkie `ok`).
- **Ruch na mapie kampusu:** krzywa `--ease-out` na stronie mapy wskazywała sama na siebie, więc przeglądarka ją
  odrzucała. Przez to nie działały wejście nagłówka, wyszukiwarki i panelu ani płynne zwijanie panelu. Teraz ma tę samą
  wartość co na pozostałych stronach.

### Usunięto
- Etap **handoff/takeover** (druga fala zadań) i wymiana próśb między runnerami (`steal.py`): to, czego jeden runner nie
  zrobił, wraca na stos i bierze to inny w tym samym przebiegu. Raport czyta werdykt każdego wydziału ze stosu
  (`stack.py summary`), a historia przebiegów pokazuje lidera, pomoc i odmowy („blokada dla oracle”, „bez listy grup”).

## [1.1.1] - 2026-10-22

### Zmieniono
- **Rodzaj zajęć w tytule wydarzenia** (pomysł z [#34](https://github.com/kilerdevs/PlanWAT/pull/34)): w subskrybowanych
  i pobieranych kalendarzach (`plan.ics`, `plan-przypomnienia.ics`, plik z „Kalendarza” i z „Moich przedmiotów”) tytuł to
  „Matematyka I (Wykład)” zamiast „Matematyka I”, więc Google Calendar i iPhone pokazują rodzaj od razu. Dopisek powstaje przy
  budowie z `CATEGORIES`, a pliki w `timetables/` się nie zmieniają. Strona zdejmuje go przy czytaniu, więc kolory, „Moje
  przedmioty”, statystyki i liczniki nadal grupują po przedmiocie. Subskrypcje dostaną nowe tytuły przy najbliższej synchronizacji.

## [1.1.0] - 2026-10-22

### Dodano
- **Comiesięczna aktualizacja mapy kampusu:** workflow `map.yml` pobiera świeże kafelki i resztę mapy, testuje zbudowaną stronę
  (testy budowy i testy przeglądarkowe mapy) i publikuje ją na gałęzi `map`, którą Pages nakłada przed budową. Gałąź ma jeden
  commit, więc historia repozytorium nie rośnie co miesiąc.
- **Mądrzejsza strona 404:** link do grupy wpisany małymi literami (`/wcy26ky3s1/`) prowadzi prosto do grupy, a przy
  literówce strona podsuwa najbliższe kody grup i wyszukiwanie na liście.
- **Sesja egzaminacyjna** na stronie grupy: osobny arkusz z egzaminami i zaliczeniami z planu (filtr rodzaju, licznik dni,
  eksport samych terminów do `.ics` z wybranym przypomnieniem). Bloki „Sesja …” i przerwy nie są już pokazywane jako zajęcia:
  tydzień dostaje czytelny baner z datą, a dzień tylko notkę.
- **Uczciwe statystyki:** godziny dydaktyczne liczone bez rezerwacji sal, przerw, świąt i bloków sesji; te pozycje są pokazane
  osobno, żeby nie zawyżały średniej tygodniowej ani wykresów.
- **Udostępnianie dnia:** arkusz „Udostępnij” z wyborem dnia, podglądem tekstu i obrazu PNG 1080 × 1350; obok niego link do całego
  planu.
- **Szybki wybór w „Wolnych salach”:** „Teraz”, „Po zajęciach” i „Jutro rano” ustawiają datę, godzinę i długość okna jednym dotknięciem.
- **Własne dodatkowe zajęcia:** SKS, konsultacje, projekt — dodawane lokalnie, widoczne tylko w tej przeglądarce, z kontrolą kolizji
  i bez wpływu na oficjalne statystyki, porównania i pobierany plan.
- **Wybór przypomnienia w kalendarzu:** pobierany `.ics` jest generowany w przeglądarce, więc można wybrać brak przypomnienia,
  15 min, 30 min, 1 h albo 1 dzień; subskrypcje zachowują stałe 15 min.
- **Skróty aplikacji:** manifest PWA dostaje skróty „Wszystkie plany” / „Mój plan” i „Mapa kampusu”.
- **Szukanie grupy bez kodu:** na stronie głównej arkusz „Nie znasz kodu grupy?” prowadzi przez wydział i rok naboru do kodu grupy.
- **Mapa:** filtry „Otwarte teraz” i „Dostępne” czytają tagi `opening_hours` i `wheelchair` z OpenStreetMap. Nieznane godziny i brak
  danych o dostępności są pokazywane jako nieznane, wyłączone z filtrów i policzone w nocie pod filtrami.
- **Mapa:** miejsca wokół kampusu jako opisane plakietki: przystanki tramwajowe i autobusowe, akademiki, Domki Radiowa,
  stołówki, bufety, restauracje, bary, sklepy, paczkomaty i parkingi. Panel „Miejsca” przełącza kategorie, wyszukiwarka
  znajduje miejsca, a karta miejsca daje trasę pieszo. Dane w `src/places.js`, odtwarzane przez `tools/places/make_places.py` z
  OpenStreetMap.
- **Mapa:** bogatszy ciemny styl z zielonymi parkami i trawą, niebieską wodą, odcieniami zabudowy i chłodniejszą paletą brył 3D.
- **Przewodnik** po pierwszym otwarciu (telefon i pulpit): przesuwany arkusz z ośmioma krokami (zmiana tygodnia przesunięciem,
  skok z daty, „Gdzie odrobić?”, przycisk „Mapa” i podkreślone sale, porównywanie grup, wolne sale, statystyki, kalendarz, przedmioty i
  aplikacja) i małymi, zapętlonymi animacjami. Pokazuje się raz w przeglądarce, a przycisk „Jak korzystać” (z ikoną `?`) w
  wierszu narzędzi wywołuje go ponownie.
- **Okienka** (przerwy i czas przejścia) także na siatce pulpitu, u dołu zajęć, po których następują.
- **Motyw jasny:** domyślnie według systemu, z przełącznikiem Auto / Ciemny / Jasny na stronie głównej i grupy (zapis tylko
  w przeglądarce; mapa pozostaje ciemna).
- **„Drukuj / PDF”** daje teraz jeden czysty arkusz A4 na tydzień: czarno na białym, jedna linia na zajęcia, bez przycisków ani
  nagłówka i stopki przeglądarki.
- **Aplikacja instalowana:** przycisk „Zainstaluj aplikację” na stronach grup (nie na stronie głównej), gdy przeglądarka
  oferuje instalację (Chrome, Edge, Android), podpowiedź dla Safari na iOS, znaczniki iOS, manifest także na mapie. Testy
  czytają własną kontrolę instalowalności Chromium dla strony głównej, grupy i mapy.
- **„Moje przedmioty”** na stronie grupy: odznacz przedmioty, na które nie chodzisz (przedmioty do wyboru, języki). Znikną z
  widoków, statystyk i pobranego `.ics`. Zapis tylko w przeglądarce, a plik subskrypcji pozostaje pełnym planem.
- **Dwa semestry na grupę:** strona grupy dostaje przełącznik Zima / Lato (`?t=<semestr>`), gdy istnieje drugi semestr, a
  kalendarze drugiego semestru są publikowane jako `plan-<semestr>.ics` (i `plan-<semestr>-przypomnienia.ics`).
- **Odświeżanie:** gdy publikowany jest nadchodzący semestr (sierpień, styczeń–luty), jest odświeżany obok trwającego, z własnym
  stanem, a kalendarze, których zajęcia w większości wypadają poza semestrem, są odrzucane.
- **Odświeżanie obejmuje WCY:** lista grup z menu skoku wydziału, etykieta i daty semestru ustawiane przez sterownik, a strony
  wciąż pokazujące zajęcia poprzedniego semestru są pomijane zamiast trafiać do nowego.
- Strona grupy: gdy wszystkie zajęcia planu poprzedzają semestr (wydział nie opublikował jeszcze nowego planu), widać
  stosowną informację.
- Strona grupy: czas przejścia między zajęciami w różnych budynkach („Do bud. 65 · ~6 min pieszo”, z linkiem do mapy), z
  ostrzeżeniem, gdy jest dłuższy niż przerwa. Karta „Teraz” dolicza go do następnych zajęć.
- **Offline i instalacja:** Service Worker (`/sw.js`, najpierw sieć) zachowuje otwarte strony i plany, strona grupy mówi, kiedy
  pokazuje zapisaną kopię, a manifesty i ikony pozwalają dodać każdą grupę do ekranu głównego.
- **Przypomnienia w kalendarzu:** `<GRUPA>/plan-przypomnienia.ics`, ten sam kalendarz z przypomnieniem 15 minut przed zajęciami,
  włączany przełącznikiem w „Dodaj do kalendarza”.
- **Podstawy publicznej strony:** `/prywatnosc/` (informacja o prywatności i zasady), notka w stopce, że PlanWAT nigdy nie prosi o
  adres e-mail, `robots.txt`, `/.well-known/security.txt` i `build.py --noindex` dla podglądu `dev`.
- Strona grupy: link „Wszystkie grupy” nad nazwą grupy wraca do listy grup.
- Strona grupy: każde zajęcia pokazują, które to spotkanie z przedmiotu i rodzaju w semestrze, np. „Wykład · 3/15” (jednorazowe
  zajęcia bez numeru).
- Strona grupy: dotknięcie zajęć otwiera „Gdzie odrobić?” dla tego konkretnego spotkania (ten sam przedmiot, rodzaj i numer w
  innych grupach rocznika), z linkiem do wszystkich terminów przedmiotu.
- **Mapa kampusu** (`/mapa/`): wszystkie budynki WAT na ciemnej mapie 3D (MapLibre GL JS, kafelki OpenFreeMap), pokolorowane
  według wydziałów, z wyszukiwarką, legendą wydziałów, przełącznikiem 2D/3D, przyciskiem całego kampusu, trasą pieszo i linkami
  `?b=<budynek>`. Wraca do zwykłej listy budynków, gdy mapa nie może się załadować. Sale na stronie grupy prowadzą do budynku, a
  „Mapa” przy dniu otwiera zajęcia i budynki tego dnia (`?g=<GRUPA>&d=<data>`). Tylko ta strona może ładować silnik mapy i
  kafelki, a CSP pozostałych stron się nie zmienia.
- Strona grupy: daty „Zaktualizowano” i „Sprawdzono” z odświeżania oraz zobowiązanie opiekuna, że PlanWAT pozostanie darmowy
  (także w stopce strony głównej).
- **Automatyczne odświeżanie:** zaplanowany workflow ponownie czyta strony planów WLO, WEL i WIM (sterowniki WCY i WTC
  przygotowane, wyłączone), waliduje kalendarze i publikuje je przez gałąź `data`, którą nakłada budowa Pages. Działa wyłącznie
  na własnym runnerze, bo strony wydziałów blokują adresy centrów danych GitHub. Zob. docs/REFRESH.md.
- Strona główna: karty „Teraz w Twoich grupach” (co jest teraz lub zaraz w ulubionych grupach), chipy filtra wydziałów,
  nagłówki roczników, gwiazdki przy każdej grupie, rozwiń/zwiń wszystko, `/` do wyszukiwania, linki `?q=`, przyciski czyszczenia
  i przepisana stopka (nieoficjalny projekt, brak cookies).
- Plany 23 grup WTC (np. `WTC26NX1S1`, `WTC22CO1S0`) skonwertowane z planów Plansoft WTC (`WTC zima 2026/2027`, semestr zimowy 2026/27).
- Strona grupy: widoki listy i miesiąca, przerwy między zajęciami, postęp przedmiotów, statystyki, porównywanie grup (ze
  wspólnym wolnym czasem), „Gdzie odrobić?” (te same zajęcia w innych grupach rocznika), subskrypcja kalendarza (Google, Apple,
  link), udostępnianie, druk / PDF i informacja, że plan zmienił się od ostatniej wizyty. Wszystko za darmo i zapisywane tylko w
  przeglądarce.
- Strona główna: ulubione i ostatnio oglądane grupy. Enter otwiera jedyną pasującą grupę.
- Budowa: `site/data/` (lista grup, rezerwacje sal, zajęcia roczników) dla powyższych narzędzi.
- Plany grup WCY26KY1S1, WCY26KY2S1, WCY26KY4S1, WCY26KY5S1, WCY26KY6S1 i WCY26KYAS1 (semestr zimowy 2026/27). Przy wielu
  grupach strona główna wyświetla listę zamiast przekierowywać.
- Plany 16 kolejnych grup (np. `WCY26_M1`, `WCY26_Fiz1a`, `WCY26IB1bS6`): kody grup mogą zawierać małe litery i podkreślenia, a
  `X-PLAN-GROUP` każdego pliku zgadza się z jego nazwą.
- Strona główna: wyszukiwanie grupy, listy wydziałów domyślnie zwinięte i otwierane przy pasującym wyszukiwaniu.
- Strona grupy: w sobotę i niedzielę bez zaplanowanych zajęć od razu otwiera się następny tydzień.
- Testy przeglądarkowe dla wyboru wydziału, wyszukiwania grup, przejścia przez weekend i skanu dostępności strony głównej,
  a plan WCY26KY3S1 jest przypięty w `tests/fixtures/wcy26ky3s1.plan.json` zamiast w pierwszym eksporcie.
- Podgląd `dev`: każde wdrożenie Pages publikuje szczyt `dev` pod `/dev/`, z wzajemnymi linkami do produkcji.
- Dokumentacja: cała dokumentacja Markdown przepisana na polski, z diagramami, wykresami i plakietkami.

- **Wolne sale** wróciły w nowym wydaniu: wybierasz dzień, godzinę, czas, którego potrzebujesz (od 30 min do 3 h), budynek
  i numer sali, a każda sala dostaje pasek dnia z zajęciami (czerwone) i wolnym oknem (zielone). „Pokaż też sale wolne
  później” dopisuje sale, które zwolnią się w ciągu dnia, a nazwa budynku prowadzi na mapę. Sale bez zajęć w pobliżu
  danego dnia są pominięte i policzone zamiast zgadywane. Dane z `data/rooms.json` pochodzą z planów wszystkich grup.
- **Narzędzia w trzech zakładkach** zamiast jednego rzędu dwunastu przycisków: Plan (ulubione, moje przedmioty, jak korzystać,
  instalacja), Eksport (pobranie, kalendarz, udostępnianie, drukowanie) i Analiza (statystyki, porównanie grup, wolne sale,
  mapa planów). Strzałki, Home i End przechodzą między zakładkami, a ostatnia użyta zakładka jest zapamiętana na urządzeniu.
- **Mapa planów** (przycisk w narzędziach, zakładka Analiza) ma cztery zakładki: Twój plan (współczynnik z podziałką, archetyp,
  Twój tydzień na tle typowego, to, co wyróżnia plan, z Twoją wartością i średnią), Mapa (kropki, numerowana lista archetypów
  z definicją i typowym tygodniem, dotknięcie archetypu zostawia na mapie tylko jego plany), Podobne (czym inny plan różni się
  od Twojego) i Metoda (definicja każdej z 13 cech z wagą, tabela archetypów, opis mapy). „Współczynnik przejebania™” to liczba od 0 do 100: jaka część porównanych planów jest lżejsza od Twojego (godziny, okienka, długość dni, wczesne starty, weekendy, zmiany budynków). Liczone przy każdej budowie z planów opublikowanych przez wydziały (`profiles.py`: PCA i k-średnie, bez uczenia modeli) i zapisane w `data/profiles.json`.
- **Prywatność:** tabela „PlanWAT kontra serwis z logowaniem kodem” z README także na stronie `/prywatnosc/`.
- **Aktualizacja planów** co 2 godziny zamiast raz na dobę, a strona jest odbudowywana zaraz po zakończeniu przebiegu.
- **Wychowanie fizyczne** ma salę: Ośrodek Szkoleniowo-Sportowy WAT, także jako punkt na mapie.
- **Odświeżanie:** zgłoszenia blokad z crawla do proxy wyjściowego (`POST /api/block`): proxy wycofuje wyjście puli, które
  przewiozło stronę blokady, a lista `EGRESS_DIRECT_FACULTY` prowadzi wybrane wydziały linią domową — jedno oznaczone wyjście
  nie psuje już całego wydziału (zob. docs/EGRESS.md).
- **Egress:** panel monitoringu w stylu serwisu (te same tokeny, ciemny i jasny motyw z przełącznikiem Auto / Ciemny / Jasny,
  odświeżanie bez przeładowania) z kartą postępu odświeżania na żywo: pasek, licznik sprawdzonych grup, tempo, przewidywany
  koniec i wiersz stanu każdego wydziału (w kolejce, sprawdza, czeka na odblokowanie, brak postępu, gotowe). Crawler raportuje
  postęp najlepszym wysiłkiem (`PLANWAT_EGRESS_PROGRESS`, `POST /api/progress`), a egress liczy ETA z własnych pomiarów tempa
  i mówi „wstrzymane”, gdy wydział czeka na odblokowanie — zgubione zdarzenie psuje tylko dokładność, nigdy crawl.
- **Egress:** karta postępu odlicza do następnego odświeżenia („następny ≈ 16:23 (za 1 h 59 min)”, także w trakcie przebiegu),
  a kliknięcie wiersza przebiegu rozwija jego szczegóły: profil, czasy, kod wyjścia i tabelę wydziałów ze sprawdzonymi, zmianami,
  pominiętymi, stanem (zablokowany, zdegradowany, nadchodzący) i czasem oczekiwania na odblokowanie.
- **Ukrywanie części przedmiotu** ([#31](https://github.com/kilerdevs/PlanWAT/issues/31)): w „Moich przedmiotach” przedmiot
  prowadzony w kilku formach rozwija się strzałką na wykłady, ćwiczenia, laboratoria itd. Każdą z nich można odznaczyć osobno,
  np. przy zwolnieniu z ćwiczeń. Ukryte zajęcia znikają z widoków, statystyk, pobranego pliku .ics i dnia na mapie kampusu,
  a wcześniej zapisane wybory całych przedmiotów działają jak dotąd.

### Zmieniono
- **Mapa kampusu w całości z samej strony:** silnik MapLibre GL JS (te same bajty co wcześniej, sprawdzane tą samą sumą SRI), styl
  OpenFreeMap `dark`, wektorowe kafelki, glify etykiet i ikony leżą w `src/map/` i są publikowane pod `mapa/`. Kafelki obejmują
  każdy widok, na jaki mapa pozwala (także przechylenie do 60° przy granicy kampusu), co wylicza sam MapLibre
  (`tools/map/coverage.js`); `tools/map/vendor_map.py` odświeża całość. CSP żadnej strony nie wymienia już innego serwera.
- **Krój Inter z samej strony** zamiast z Google Fonts: żadna strona poza mapą nie łączy się już z cudzym serwerem, CSP
  zezwala tylko na `font-src 'self'`, a przeglądarka pobiera tylko te podzbiory, którymi faktycznie rysuje (urządzenia Apple
  używają SF Pro i nie pobierają nic).
- **Obraz do udostępniania mówi więcej:** karta PNG (1080 × 1350) mieści teraz całe nazwy zajęć i sale (zawija zamiast ucinać),
  rodzaj i numer spotkania, datę wygenerowania planu, wydział, semestr i numer tygodnia. Doszły kafelki podsumowania (liczba zajęć,
  pierwsze i ostatnie zajęcia, czas w planie, okienka), etykiety okienek z czasem dojścia między budynkami oraz pasek całego tygodnia
  z liczbą zajęć każdego dnia i wyróżnionym wybranym dniem. Stopka podaje adres strony, z której pochodzi plan.
- **Wykres pokrycia wydziałów już się nie zestarzeje:** `build.py` rysuje `pokrycie-wydzialow.svg` przy każdej budowie
  z tych samych grup, które publikuje, a README pokazuje plik z wdrożonej strony zamiast kopii w repozytorium. Ręcznie
  robiony `docs/diagrams/pokrycie-wydzialow.svg` i kolumna liczb w tabeli wydziałów znikają — liczby widać na wykresie.
- **Strony dzielą wspólne style i skrypty:** to, co dotąd każda strona niosła w swoim HTML-u, build zapisuje raz w plikach
  `assets/` o nazwie z haszu treści; znacznik wczytuje je z sumą `integrity`, a bloki zostające w HTML nadal działają
  wyłącznie z hashy CSP. Przeglądarka i Service Worker biorą je raz na wydanie, a całe wdrożenie repozytoryjnego zestawu
  schudło z ~157 MB do ~55 MB — offline działa jak dotąd.
- **CI w dwóch prędkościach:** push na `dev` uruchamia tylko szybkie konteksty (testy jednostkowe i budowa). Matryca
  przeglądarek i skan obrazu Dockera odpalają się wyłącznie w przeglądzie wydania `dev → master`, gdzie wymagane konteksty
  ochrony gałęzi `master` i tak ich szukają — ten sam commit nie jest już badany dwa razy za jednym pushem. Każdy przypadek
  dostaje limit czasu, żeby zawieszony test nie pochłaniał godzin. Konteksty przeglądarkowe czytają przeglądarki Playwright
  z pamięci podręcznej (pliki pobierane raz na podbicie zależności, nie raz na przebieg) i biegną na czterech wątkach
  runnera GitHub (4 vCPU), który domyślnie zostawiał połowę rdzeni bezczynnymi. Audyt zależności developerskich wykonuje się
  raz na przebieg (w testach jednostkowych), nie osobno w każdej przeglądarce.
- `SAST` (CodeQL) nie odpala się już po pushu: kod pokrywają przeglądy wydania i poniedziałkowy przebieg zaplanowany,
  a CodeQL z pusha powielał tylko wynik przeglądu wydania.
- **Pages** pomija budowę i wdrożenie po cichym przebiegu odświeżania: przebieg bez nowych kalendarzy nie zmienia strony,
  więc identyczne wdrożenie nic nie dodaje, a zaplanowana codzienna przebudowa i tak dogoni przełomy semestru. Bramka czyta
  plik wyniku, który przebieg odświeżania wysyła jako artefakt.
- Skany dostępności (axe) w testach czekają na koniec animacji wejścia: Firefox i WebKit potrafiły skanować sekcję jeszcze
  w połowie pojawiania się — jej wtedy półprzezroczyste kolory czytane były jako niski kontrast, co dawało fałszywe
  czerwone w CI. Skany teraz emulują `prefers-reduced-motion` i czekają, aż animacje przestaną biegać — jak robiły to już
  skany arkusza grupy.
- **Odświeżanie rozciąga przerwy cichym grupom:** każdy zakończony check z tym samym planem (również `304`) podwaja przerwę
  tej grupy przed następnym sprawdzeniem, do sufitu `--adaptive-hours` (w akcji 4 h), więc spokojny semestr kosztuje mniej
  więcej połowę zapytań do Incapsuli. Zmiana planu zeruje przerwę i grupa wraca na pełne tempo natychmiast.
- **Obraz self-hosted kompresuje mocniej:** `gzip_comp_level 5` i `gzip_vary on` zamiast poziomu 1 z domyślnym.
- **Strony dla studentów:** spokojniejsze wejście (nagłówek, wyszukiwarka i karty wydziałów na stronie głównej; panel mapy i
  znaczniki budynków na mapie; nagłówek 404 i prywatności) — jedna krótka animacja, wyłączona przy `prefers-reduced-motion`.
  Strona 404 jest wyśrodkowana, ma ikonę kalendarza i dwa wyjścia (lista planów, mapa kampusu). Wiersze przewijane w bok
  (filtry wydziałów, narzędzia planu, budynki w „Wolnych salach”) bledną na uciętej krawędzi, dopóki jest co przesunąć, a tabela
  porównawcza na telefonie dostaje podpis „Przesuń tabelę w bok” (strona prywatności nadal nie ma ani linijki JavaScriptu).
- **Plan:** ✓ przy każdych skończonych zajęciach, nie tylko dzisiejszych.
- **Mapa:** w widoku dnia pozostałe budynki cofają się, karta budynku jest zwarta, więc dotknięte zajęcia zostają widoczne,
  zwinięcie arkusza ponownie ustawia mapę, dotknięcie mapy zamyka legendę, a podpowiedź wyszukiwarki nie jest już ucięta w
  połowie litery.
- Testy podążają za grupami w `timetables/` zamiast zakładać jedną: każda grupa musi dostać stronę i kalendarz bajt w bajt, a
  każda strona grupy musi renderować się w przeglądarce bez błędów i naruszeń CSP. Przekierowanie dla pojedynczej grupy pokrywa
  syntetyczny test budowy.
- **Odświeżanie:** szybsze i szersze: przerwy 1,5–4 s, próg świeżości 60 minut, sześć torów (wszystkie polityki Incapsula
  naraz), a odpowiedź blokady jest ponawiana na świeżym połączeniu (`--block-retries`, domyślnie 2) zamiast od razu kończyć
  wydział; pula rotuje wyjścia w obrębie warstwy zweryfikowanej.
- **Odświeżanie:** strony WCY z planem innego semestru (albo pustą siatką) liczą się jako jeszcze nieopublikowane, bez
  oznaczania przebiegu jako pogorszony.
- `CI`, `Egress` i `SAST` nie uruchamiają się już po pushu na `master`: pull request wydania zdążył je wykonać.
- **Egress:** karta bezczynnego postępu mówi jedno: chip „bez przebiegu” plus wiersz harmonogramu z odliczaniem (zdublowane
  „brak aktywnego przebiegu” zniknęło), kolumna czasu w szczegółach przebiegu nazywa się „kiedy” zamiast „o”, a liczebniki
  odmieniają się po polsku: „1 sprawdzony”, „72 pominięte”, „2 próby”.
- **Płynniejsze animacje na wszystkich stronach:**
  - zaznaczenie w przełącznikach (widok, narzędzia, mapa planów) przesuwa się;
  - miesiące przewijają się jak tygodnie;
  - zmiana widoku, otwierane panele, powiadomienia i pola formularzy łagodnie się pojawiają;
  - wykresy w statystykach rosną od osi;
  - zmiana motywu przechodzi płynnie;
  - na stronie głównej wydziały zwijają się płynnie, a wyszukiwarka grup także się chowa z animacją.

  Przyciski reagują na dotyk, a ruch ustępuje całkowicie przy „ogranicz ruch” w systemie.

### Naprawiono
- **Kontrast w jasnym motywie:** daty minionych dni, opis dnia w kolumnie „Dziś” i plakietka „Dziś” miały kontrast 4,0–4,4:1,
  a zielona godzina w „Wolnych salach” 3,7:1, zamiast wymaganych 4,5:1. Odcienie `--past-2`, `--t3`, `--accent-text` i `--free`
  są odrobinę ciemniejsze, a wynik na mapie planów (szary w środku skali, 2,8:1) przybiera w jasnym motywie odcień tekstu. Skan axe wcześniej tych miejsc nie oceniał.
- **Postęp semestru liczony z pustych miesięcy:** 31 kalendarzy WCY (np. `WCY25IX1S0`) miało daty zeszłego semestru letniego
  (np. 02.03–27.07.2026), bo konwerter brał początek semestru z pozostawionych na stronie wydziału zajęć z marca. Siatka tygodni
  zaczynała się wtedy w marcu, a „Postęp semestru” pokazywał 69% zamiast 15%. `build.py` sprawdza teraz początek semestru
  każdego kalendarza: gdy nie należy do jego semestru (albo koniec wypada przed początkiem), kalendarz dostaje daty, na które
  zgadzają się pozostałe kalendarze tego wydziału, a bez nich daty wynikające z samych zajęć albo całe okno semestru. Koniec
  nigdy nie wypada przed ostatnimi zajęciami grupy, a poprawne daty (także koniec w marcu przy późniejszym starcie) zostają bez
  zmian. Zabłąkane zajęcia z innego semestru nie przesuwają już początku semestru, a sterownik WCY liczy go tylko z zajęć
  tego semestru.
- **Strona prywatności wymienia wszystko, co zostaje w przeglądarce:** doszły motyw, zakładka narzędzi, przewodnik, ukryte
  przedmioty i własne zajęcia. Test pilnuje, żeby każde nowe ustawienie zapisywane w `localStorage` trafiło na tę listę.
- **Odstępy w arkuszach:** wiersz szybkich wyborów nie klei się już do pola powyżej (data w „Udostępnij”), przycisk pobierania
  `.ics` ma powietrze po wyborze przypomnienia, a lista „Podobne plany” nie dotyka rzędu filtrów na mapie. Reguły są punktowe,
  więc inne arkusze zachowują dotychczasowy rytm.
- **Rezerwacje:** bloki zarezerwowanych godzin nie pokazują już samotnego „-” ani licznika spotkań („Rezerwacja · 22/114”);
  w planie, pasku „teraz / następne”, porównaniu i zmianach widnieją jako „Rezerwacja”, nie otwierają „Gdzie odrobić?” i nie
  trafiają do legendy, postępu przedmiotów, liczby przedmiotów w statystykach ani „Moich przedmiotów”.
- **Sale:** kody z ukośnikiem są zapisywane bez spacji (`54/ 62` → `54/62`, `29/ 54 30/ 54` → `29/54 30/54`) w planie,
  na stronie głównej i w porównaniu.
- **Strona grupy:** przewijany nagłówek nie wjeżdża już na przyciski narzędzi i przełącznik widoku (skaluje się do dolnej
  krawędzi zamiast przesuwać w dół), etykiety słupków w statystykach nie łamią słów w środku („międzysemestraln / a”), wiersz
  „Dodaj grupę” w porównaniu mieści się na 360 px, a stopka nie zostawia podwójnego odstępu na unoszący się przycisk tygodnia.
- **Egress:** panel monitoringu znów mieści swoje dane: nagłówki kart się nie łamią, tabela wydziałów nie ucina ostatnich kolumn
  (sztywny układ, liczby do prawej), wartości kafelków się nie zawijają (opóźnienia w sekundach, np. `5,7 s`), a raport bez kodu
  wyjścia czyta się jako „nieznany” zamiast „undefined”. Godziny raportów są w końcu lokalne (były w UTC czytanym jak lokalny),
  tabela wychodów ma kolumnę „pudła” (nieudane próby), przyklejony nagłówek i podpowiedź z ostatnim sprawdzeniem, a nowa karta
  Egress pokazuje obsłużone żądania proxy, tunele w toku, odmowy i czas działania kontenera.
- **Odświeżanie WTC:** indeks wydziału jest znów czytany poprawnie (płaski `/Plany/index.xml` w miejsce nieistniejącego
  `Plany/<semestr>/index.xml`), a PDF-y są plikowane tylko wtedy, gdy indeks nazywa odświeżany semestr — plany WTC są w końcu
  odświeżane automatycznie.
- **Odświeżanie WCY:** nowy kalendarz jest porównywany ze starym po przycięciu starego do odświeżanego semestru — plik zasiany
  13.10 niósł jeszcze lekcje poprzedniego lata, więc jego oczyszczenie (np. 621 → 309 wydarzeń) było odrzucane jako podejrzanie
  urwany plan; teraz WCY publikuje właściwe, jednosemestralne kalendarze i nie degraduje przebiegu.
- **Odświeżanie:** raporty przebiegu znów docierają do GUI proxy (proxy odpowiadało na nie 403, bo szły przez nie samo); raport
  leci teraz połączeniem omijającym proxy, przez sieć wewnętrzną.
- **Odświeżanie:** wydział, któremu nie udało się wylistować grup (np. chwilowa awaria proxy egress w trakcie przebiegu), nie
  przepisuje już do raportu zeszłego wpisu — dostaje świeży wpis z przyczyną `listing` i flagą zdegradowany, więc panel i
  zgłoszenie mówią, co naprawdę się stało, a stara degradacja nie ciągnie się przez kolejne przebiegi.
- **Egress:** panel nie przelewa się na wąskich ekranach: wiersze przebiegów układają się w bloki, a szczegóły przewijają się
  poziomo w swojej własnej tabeli (zamiast rozsypywać kolumny i wypychać kartę poza ekran), tabela wydziałów i pula chowają
  najmniej istotne kolumny („obejścia”, „źródło”), a kafelki nie przycinają etykiet (np. „odrzuconych”). Panel znosi też
  powiększoną czcionkę przeglądarki: nagłówki kolumn liczb mają zapas (w najgorszym razie kończą się wielokropkiem zamiast
  nachodzić na siebie), długie etykiety kafelków dzielą się z myślnikiem, a licznik nowych wychodów przeniósł się do nagłówka
  karty puli.
- **Prywatność:** aliasy prowadzących (inicjał i nazwisko sklejone w polu sali, np. `AKowalski`) nie trafiają już do planów.
  Konwerter je odrzuca, `build.py` odmawia zbudowania kalendarza z takim polem, a `tools/scrub_staff.py` czyści już opublikowane.
- **iPhone:** przyciski nad planem są zwarte zamiast dużych owali, „Zainstaluj aplikację” pokazuje kroki dodania do
  ekranu początkowego, a arkusz szczegółów na mapie da się przewijać do ostatnich zajęć.
- **Crawler:** wydziały za różnymi politykami Incapsula są przeglądane równolegle, stan zapisuje się co 25 sprawdzeń także
  przy odpowiedziach 304, a zapis stanu jest bezpieczny przy pracy wielu torów.
- **Dane kadry w `LOCATION`:** przy części komórek WLO konwerter wpisywał do pola sali także prowadzących (np. `dr inż. …, 255 S`),
  przez co 8 kalendarzy publikowało nazwiska. Konwerter odrzuca teraz każdą część sali będącą tytułem z nazwiskiem, a build odmawia
  kalendarza, w którego `LOCATION` taka część występuje. Gałąź `data` została oczyszczona wraz z historią.
- Niewidoczny przycisk instalacji pojawiał się na iOS, mimo że miał być ukryty (reguła CSS nadpisywała atrybut `hidden`).
- Alerty CodeQL: nazwa pliku semestru powstaje z zweryfikowanej wartości zapytania, a nie z tekstu strony. Wyrażenie regularne w
  teście przestało pomijać znaczniki pisane wielkimi literami. Zamiana średnika w teście nie jest już tożsamościowa.

### Usunięto
- **Wszystkie dane osobowe kadry:** nazwiska, imiona i tytuły naukowe zniknęły z kalendarzy, strony, konwerterów, testów i całej
  historii Gita. Kalendarze nie zawierają już linii `CONTACT` ani prowadzącego, a build odrzuca każdy kalendarz, który je ma.

## [1.0.0] - 2026-10-11

Pierwsze publiczne wydanie.

### Dodano
- Strona planu grupy: karta „Teraz” dla trwających lub następnych zajęć (sala, godziny, postęp), pogrupowane listy dni na
  telefonach i siatka dzień × godzina na szerokich ekranach, arkusz wyboru tygodnia, nawigacja strzałkami, przesunięciem i
  klawiaturą, pastylka „Bieżący tydzień”, legenda przedmiotów, przewijanie telefonu do bieżących zajęć i pobieranie `.ics`.
- Plany jako pliki iCalendar w `timetables/<semestr>/<GRUPA>.ics`, czytane w przeglądarce przez `src/ics.js` (składane linie,
  escapowanie, czas lokalny i UTC, powtarzanie tygodniowe i dzienne, wykluczone daty, pominięte zdarzenia odwołane i całodniowe).
- `build.py`: jedna strona na grupę pod `/<GRUPA>/` z bieżącym semestrem (wybieranym po dacie), lista grup w katalogu głównym,
  przekierowująca przy jednej grupie, strona 404 i Content-Security-Policy z hashami na każdej stronie.
- Wdrożenie GitHub Pages po każdym pushu na `master` i codziennie, więc nowy semestr startuje pierwszego dnia.
- Samodzielnie hostowany obraz Docker: dwuetapowa budowa, nginx bez uprawnień i tylko do odczytu, nagłówki bezpieczeństwa i CSP
  w nagłówku generowane ze zbudowanych stron.
- CI: testy czytnika kalendarza z progami pokrycia, testy budowy, testy przeglądarkowe Playwright (Chromium, Firefox, WebKit;
  pulpit i telefon) ze skanem WCAG axe, skan obrazu Docker (Grype) i test dymny, CodeQL oraz Dependabot.

[Unreleased]: https://github.com/kilerdevs/PlanWAT/compare/v2.3.2...HEAD
[2.3.2]: https://github.com/kilerdevs/PlanWAT/compare/v2.3.1...v2.3.2
[2.3.1]: https://github.com/kilerdevs/PlanWAT/compare/v2.3.0...v2.3.1
[2.3.0]: https://github.com/kilerdevs/PlanWAT/compare/v2.2.0...v2.3.0
[2.2.0]: https://github.com/kilerdevs/PlanWAT/compare/v2.1.0...v2.2.0
[2.1.0]: https://github.com/kilerdevs/PlanWAT/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/kilerdevs/PlanWAT/compare/v1.1.1...v2.0.0
[1.1.1]: https://github.com/kilerdevs/PlanWAT/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/kilerdevs/PlanWAT/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/kilerdevs/PlanWAT/releases/tag/v1.0.0
