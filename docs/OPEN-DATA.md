# Feedy danych: `site/data/`

Narzędzia na stronach grup („Porównaj grupy”, „Odrabianie”, „Wolne sale”, „Mapa planów”) i wyszukiwarka na stronie
błędu 404 nie liczą się na żywo — czytają gotowe pliki JSON, które budowa zapisuje obok stron
(`buildcore/data.py`, katalog `site/data/` na GitHub Pages). Plików publikuje się razem ze stroną i może z nich
korzystać ktokolwiek; dokument opisuje ich kształt tak, żeby dało się ich użyć bez czytania budowy.

## Zasady wspólne

- **UTF-8, zwarty JSON** — bez wcięć i spacji (`separators=(',', ':')`); pliki czytają telefony.
- **Dni liczone od 2000-01-01** (pole `epoch` mówi, od czego), **czasy w minutach od północy**. Dzięki temu
  zamiast dat są małe liczby całkowite.
- **Indeksy zerowe.** Powtarzalne wartości mają pulę tekstów (`names` w plikach rocznych, `rooms` w `rooms.json`),
  a rekordy wskazują na nią indeksami.
- Pliki zawierają te same dane, co strony — w tym brak danych kadry (zob. [docs/REFRESH.md]).

## Pliki

| Plik | Co jest w środku | Czyta go |
|---|---|---|
| `groups.json` | lista wszystkich grup: kod, semestr, rok studiów | „Porównaj grupy”, wyszukiwarka 404 |
| `rooms.json` | sale i każde zajęcie w nich | „Wolne sale” |
| `rooms-subjects.json` | przedmiot i rodzaj każdego zajęcia z `rooms.json` | „Plan sali” |
| `profiles.json` | profil tygodnia każdej grupy (cechy, pozycja na mapie, archetypy) | „Mapa planów” |
| `year/<ROK>.json` | wszystkie zajęcia grup jednego roku (np. `year/WCY22.json`) | „Odrabianie” |
| `build.json` | wersja strony, liczba grup i testów jednostkowych: `{"groups": 341, "version": "2.3.1", "tests": 955}` (w obrazie Docker tylko `groups`) | odznaki w README |

### `groups.json`

Tablica trójek: `[kod grupy, semestr, prefiks roku]`. Semestr to etykieta z kalendarza (`X-PLAN-TERM`), a gdy jej
nie ma — nazwa katalogu semestru; prefiks roku pusty, gdy grupa nie ma roku w kodzie.

```json
[["WCY20IT1S0", "semestr zimowy 2026/27", "WCY20"]]
```

### `rooms.json`

Obiekt:

- `epoch` — data, od której liczone są dni (`"2000-01-01"`),
- `asof` — data ostatniego sprawdzenia planów przez crawler (`"2026-10-18"`); `null` w budowie bez stanu
  odświeżenia,
- `groups` — liczba grup w budowie,
- `rooms` — posortowana lista nazw sal,
- `b` — zajęcia: **płaska tablica liczb**, po cztery na rezerwację: `[indeks sali, dzień, początek, koniec]`
  (minuty od północy; zajęcie trwa od `początek` do `koniec`).

```json
{"epoch": "2000-01-01", "asof": "2026-10-18", "groups": 341,
 "rooms": ["0.19/135", "1 S", "..."],
 "b": [0, 9784, 590, 680]}
```

Oznacza to: sala o indeksie `0`, dzień `9784` (czwartek 15.10.2026), 09:50–11:20.

### `rooms-subjects.json`

Obiekt do czytania razem z `rooms.json`:

- `names` — pary `[przedmiot, rodzaj zajęć]`,
- `n` — po jednym indeksie w `names` na każdą rezerwację z `b`, w tej samej kolejności.

```json
{"names": [["Matematyka II", "Wykład"]], "n": [0]}
```

### `profiles.json`

Plik powstaje tylko, gdy jest wystarczająco dużo planów do porównania; bez niego „Mapa planów” mówi, że za mało
danych. Obiekt:

- `asof` — jak w `rooms.json`,
- `features` — 13 cech tygodnia, po jednej kolumnie z-scores w wierszach grup: `key` (identyfikator), `name`
  (nazwa na osi), `high`/`low` (opisy skrajności), `w` (waga we współczynniku obciążenia), `unit` (jednostka),
  `def` (wyjaśnienie), `mean`/`std` (średnia i odchylenie wśród grup),
- `archetypes` — klastry grup: `name`, `n` (liczba grup) i `typical`: `[godziny, dni, okienka (min), średni dzień (min)]`,
- `explained` — ile zmienności pokrywa rzut dwuwymiarowy (ułamek),
- `groups` — wiersze grup: `[kod, wydział, x, y, percentyl obciążenia, numer archetypu, obciążenie, z1 … z13]`;
  `x` i `y` w skali 0–1000, percentyl i obciążenie w 0–100, z-scores pomnożone przez 100 (kolejność cech jak
  `features`).

```json
{"asof": "2026-10-18",
 "features": [{"key": "hours", "name": "Godziny zajęć", "high": "dużo zajęć", "low": "mało zajęć",
               "w": 1.0, "unit": "h", "def": "Suma godzin zajęć w typowym tygodniu.",
               "mean": 20.006, "std": 6.689}],
 "archetypes": [{"name": "zajęcia w stałych salach · mało przedmiotów", "n": 34,
                 "typical": [14.2, 2.9, 130.0, 326.1]}],
 "explained": 0.65,
 "groups": [["WCY22IL1S0", "WCY", 844, 494, 86, 6, 67, 148, 138, "…"]]}
```

### `year/<ROK>.json`

Wszystkie zajęcia grup jednego roku studiów (`ROK` to prefiks roku z kodu grupy, np. `WCY22`). Obiekt:

- `epoch`, `groups` — lista kodów grup roku (kolejność to indeksy w rekordach),
- `names` — pula tekstów: przedmioty, kategorie („Egzamin poprawkowy”) i sale, bez powtórzeń,
- `e` — zajęcia: **płaska tablica liczb**, po siedem na zajęcia: `[indeks grupy, indeks przedmiotu, indeks kategorii,
  indeks sali, dzień, początek, koniec]`.

```json
{"epoch": "2000-01-01",
 "groups": ["WCY22IL1S0", "WCY22IT1S0"],
 "names": ["Metody symulacji komputerowej", "Egzamin poprawkowy", "314 S", "…"],
 "e": [[0, 0, 1, 2, 9767, 700, 795]]}
```

Oznacza to: pierwsza grupa, przedmiot `names[0]`, kategoria `names[1]`, sala `names[2]`, poniedziałek 28.09.2026
(`9767`), 11:40–13:15.

### `<GRUPA>/zmiany.json`

Historia zmian planu grupy, budowana tylko z `--history` (pełna historia gałęzi `data`; w `pages.yml` checkout `data`
ma `fetch-depth: 0`). Leży obok `plan.ics`, bo dotyczy bieżącego semestru grupy. Obiekt:

- `days` — okno historii w dniach (domyślnie 30, liczone wstecz od najnowszego commitu),
- `changes` — lista zmian od najnowszej, najwyżej 20: `at` (czas commitu w czasie warszawskim,
  `YYYY-MM-DDTHH:MM`), `added` i `removed` — listy zajęć w kolejności
  `[data, początek, koniec, przedmiot, typ, sala]`. Zajęcie, któremu zmieniła się sala lub godzina, jest na obu
  listach; duplikaty z kalendarza są pokazywane raz; rezerwacja ma przedmiot `-` i typ jako nazwę.

```json
{"days": 30, "changes": [{"at": "2026-12-05T06:30",
  "added": [["2026-10-05", "08:00", "09:35", "Matematyka", "Wykład", "314 S"]],
  "removed": [["2026-10-05", "08:00", "09:35", "Matematyka", "Wykład", "1.16/16"]]}]}
```

Commity zmieniające tylko metadane kalendarza (np. datę wygenerowania) nie tworzą zmiany, pierwsza publikacja
kalendarza też nie, a wersja, której tekst wskazuje kadrę, jest pomijana. Bez `--history` pliku nie ma i przycisk
„Historia zmian” zostaje ukryty.

## Stabilność

Publicznym, stabilnym interfejsem PlanWAT jest **`plan.ics`** wraz z formatem z [docs/ICS-FORMAT.md]. Pliki w
`data/` to wewnętrzne API strony: opisano je, żeby dało się z nich korzystać bez zgadywania, ale ich kształt może się
zmienić między wersjami — budowa jest jedynym autorytetem. Zmiany kształtu złapie test w
`tests/test_build.py`.

## Skąd się biorą dane

Z kalendarzy wydziałowych (`timetables/` oraz odświeżone kopie z gałęzi `data` — zob. [docs/REFRESH.md]).
PlanWAT nie zbiera niczego więcej: te same pliki, co na stronach, tylko w innej notacji.
