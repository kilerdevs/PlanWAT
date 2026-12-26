# Runbook: co robić, gdy coś nie działa

Krótkie instrukcje dla opiekuna serwisu: objaw, sprawdzenie, naprawa. Jak działają poszczególne części, opisują
[REFRESH.md](REFRESH.md), [EGRESS.md](EGRESS.md), [DEPLOYMENT.md](DEPLOYMENT.md), [DASHBOARD.md](DASHBOARD.md) i
[deploy/runner/](../deploy/runner/README.md). Polecenia `gh` uruchamiaj w katalogu repozytorium.

## Zasady

- **Nie restartuj runnera w trakcie przebiegu.** Najpierw `docker logs --tail 20 <kontener runnera>`: „Running job” bez
  późniejszego „completed” znaczy, że crawl trwa. Przebiegi startują co 2 h, o parzystych godzinach UTC, około :23.
- **Nie wypisuj sekretów**: `.env`, `RUNNER_STATE`, `RUNNER_TOKEN`, `EGRESS_API_TOKEN`, `PLANWAT_RELAY_TOKEN` itd. Sprawdzaj
  tylko, czy zmienna jest ustawiona: `[ -n "$RUNNER_STATE" ] && echo jest`. `docker inspect` tylko z `--format`.
- **Zmieniony klucz SSH serwera** to powód, żeby przerwać i ustalić przyczynę, a nie go zaakceptować.
- Adresów serwerów i kluczy nie zapisuj w repozytorium.

## Szybki przegląd

| Pytanie | Gdzie |
|---|---|
| Czy plany się odświeżają? | <https://kilerdevs.github.io/PlanWAT/stan/> albo `gh run list --workflow refresh.yml -L 5` |
| Czy strona się wdraża? | `gh run list --workflow pages.yml -L 5` |
| Co jest opublikowane? | <https://kilerdevs.github.io/PlanWAT/data/build.json>: wersja, liczba grup i testów |
| Które serwery są włączone? | Settings → Actions → Runners |
| Pamięć, wyjścia, postęp | [panel floty](DASHBOARD.md) |

## Objawy

### Plany są nieaktualne (kilka przebiegów bez wyniku)

1. `gh run view <id> --log-failed` pokaże, które zadanie padło.
2. **Przebieg w ogóle nie wystartował:** sprawdź zegar (`docker compose logs --tail 20 ticker` na oracle1) i czy GitHub nie
   wyłączył harmonogramu (Actions → Refresh timetables → Enable). Ręcznie: `gh workflow run refresh.yml`.
3. **Zadania czekają na runnera:** wszystkie serwery są wyłączone, zob. „Serwer jest offline”.
4. **Push na `data` odrzucony 6 razy:** zwykle awaria GitHuba (<https://www.githubstatus.com>). Następny przebieg nadrobi.

### Jeden wydział stoi, reszta działa

To zwykle ściana (403) na stronie wydziału. Nic nie ginie: grupy zostają przy ostatnim planie, a kolejne przebiegi próbują dalej.
Sprawdź na `/stan/` przyczynę i w panelu floty, czy zwiad ma wyjścia dla tego wydziału. Gdy trwa to ponad dobę:

- na każdym serwerze działa egress i `tor`: `docker compose ps`,
- strona wydziału otwiera się w zwykłej przeglądarce. Jeśli zmieniła wygląd, poprawki wymaga konwerter w
  `tools/refresh/drivers/`.

### Serwer jest offline

Jego pracę w tym samym przebiegu przejmują pozostałe, więc to nie jest pilne, dopóki działa choć jeden.

- **Oracle:** po SSH, w `/opt/planwat/deploy/runner`: `docker compose ps`, `docker compose logs --tail 50 runner`, potem
  `docker compose up -d`.
- **Northflank:** `northflank restart service` dla `planwat-crawler` albo `planwat-crawler-2`. Zmiana zmiennych przez CLI
  **zastępuje cały zestaw**, nie dopisuje: podaj zawsze wszystkie.
- **GitHub nie zna już runnera** (w logu „registration has been deleted”): zarejestruj go od nowa według
  [deploy/runner/](../deploy/runner/README.md#utrzymanie). Na Northflanku zapisz potem nowy `RUNNER_STATE`.

### Kontenerowi brakuje pamięci

Objaw: rośnie liczba restartów (`docker inspect --format '{{.RestartCount}} {{.State.OOMKilled}}' <kontener>`), a przebiegi
urywają się bez błędu. Limity: 256 MB dla egressu na Oracle, 512 MB dla całego kontenera na Northflanku. Zdrowo (25.12.2026)
jest 130–180 MB na Oracle i około 300 MB na Northflanku. Doraźnie zrestartuj egress między przebiegami; jeśli pamięć znów
rośnie, szukaj przyczyny w `tools/egress/pool.py`.

### Wdrożenie strony pada

1. `gh run view <id> --log-failed`. Zły kalendarz z `data` nie zatrzymuje budowy: jest pomijany i widać go na `/stan/`.
2. Błąd budowy powtórz lokalnie, tak jak robi to workflow: `git fetch origin data`,
   `git worktree add ../planwat-data origin/data`, `python3 tools/scrub_staff.py --apply ../planwat-data`, potem
   `python3 build.py --overlay ../planwat-data/timetables`. Ta budowa zapisuje kalendarze w `timetables/`: po wszystkim
   cofnij zmiany (`git restore timetables`) i usuń nowe pliki, które pokaże `git status`.
3. Chwilowa awaria GitHuba: `gh run rerun <id> --failed`.

Poprzednia wersja strony działa do następnego udanego wdrożenia.

### Zła zmiana trafiła na produkcję

Produkcja powstaje tylko z `master`, więc cofnij commit i wypuść to jak poprawkę:

```bash
git switch dev && git revert -m 1 <merge commit>   # -m 1 tylko dla merge commita
git push && gh pr create --base master --head dev
```

Następne wydanie musi najpierw cofnąć ten revert, inaczej wycofane zmiany nie wrócą.

### Grupa ma zły plan

1. Porównaj stronę z oficjalnym planem wydziału. Błąd wydziału zniknie sam po jego poprawce.
2. Historia pliku: `git log --oneline origin/data -- timetables/<semestr>/<GRUPA>.ics`.
3. Błąd konwertera popraw w kodzie; nie poprawiaj kalendarza ręcznie na `data`. Crawler może go nie nadpisać (strona
   wydziału się nie zmieniła) albo nadpisać tym samym błędem.

## Kalendarze: co gdzie leży

- Gałąź **`data`** ma wszystkie semestry, także minione, razem z historią zmian. Crawl nigdy z niej nie usuwa, a strona pokazuje
  minione semestry właśnie stamtąd. Nie przepisuj jej historii: buduje się z niej „Historia zmian”.
- **`dev` i `master`** mają w `timetables/` tylko trwający i ewentualnie nadchodzący semestr: do testów, obrazu Docker i na
  wypadek, gdyby gałęzi `data` nie dało się pobrać. Dodając nowy semestr, usuń najstarszy (pilnuje tego test). Zanim go
  usuniesz, sprawdź, że jest na `data`: `git ls-tree -r --name-only origin/data timetables/<semestr> | wc -l`.
  Kilka testów czyta kalendarze z `2026-27-zima`; przy jego usuwaniu przenieś te pliki do `tests/fixtures/`.

## Wydanie

1. W `CHANGELOG.md` zamień `[Unreleased]` na `[X.Y.Z] - data` i ustaw tę samą wersję w `package.json` i `package-lock.json`:
   `npm version X.Y.Z --no-git-tag-version`. Test pilnuje, żeby się zgadzały; odznaki w README odświeżą się same po wdrożeniu.
2. Commit „Release X.Y.Z” na `dev`, PR do `master`, zielone CI, merge commit.
3. Podpisany tag na merge commicie: `git fetch origin && git tag -s vX.Y.Z -m "PlanWAT X.Y.Z" origin/master`,
   `git push origin vX.Y.Z`, potem wydanie na GitHubie.
4. Wyrównaj `dev`: `git fetch origin && git merge --ff-only origin/master`.
5. Sprawdź `data/build.json` na stronie.

Gdy zmienił się kod egressu, wydanie go nie wdraża. `/opt/planwat` na każdym Oracle to kopia plików, nie klon repozytorium:
między przebiegami skopiuj tam zmienione pliki z `tools/egress/` (poprzednie zostaw jako `.bak-<data>`), a potem w
`deploy/runner` uruchom `docker compose up -d --build --no-deps egress`. Po jednym serwerze; następny dopiero, gdy egress jest
`healthy`. Northflank bierze świeży kod przy następnym crawlu.

## Sekrety

| Sekret | Gdy wygaśnie albo wycieknie |
|---|---|
| `PLANWAT_RUNNERS_TOKEN` (Actions) | nowy token według [REFRESH.md](REFRESH.md#serwer-wyłączony); bez niego całą pracę bierze runner `always_on` |
| `PLANWAT_TICKER_TOKEN` (`.env` serwerów) | nowy token według [deploy/runner/](../deploy/runner/README.md#zegar-ticker); bez niego zostaje harmonogram GitHuba |
| `RUNNER_STATE` (Northflank) | usuń runner w Settings → Actions → Runners i zarejestruj od nowa |
| `EGRESS_API_TOKEN`, `PLANWAT_RELAY_TOKEN` | wpisz nową wartość wszędzie, gdzie jest używana, i odtwórz kontenery przez `docker compose up -d` |

Przy podejrzeniu włamania zacznij od [modelu zagrożeń](REFRESH.md#gdyby-sam-github-został-przejęty): wyłącz workflow
(`gh workflow disable refresh.yml`), usuń runnery, dopiero potem szukaj przyczyny.
