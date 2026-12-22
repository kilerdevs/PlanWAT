# Odświeżanie planów: ostatnie przebiegi

> [!WARNING]
> **Ostatni przebieg: bez zmian.** 22 gru 2026 · 01:23 · **oracle1** · **oracle2** · **oracle3** · **northflank1** · **northflank2** · ~~plebania~~ · 18 min · [przebieg #610](https://github.com/kilerdevs/PlanWAT/actions/runs/50934412823)
> Sprawdzono wszystkie wydziały, żaden plan się nie zmienił. Nie wszystko udało się za pierwszym podejściem, ale każdy wydział ma dane z tego przebiegu.

Ostatnie 10 przebiegów workflow „Refresh timetables”, od najnowszego, w czasie warszawskim. Przekreślony serwer był wtedy wyłączony. Ten plik pisze sam przebieg (`tools/refresh/runs.py`, opis w [docs/REFRESH.md](https://github.com/kilerdevs/PlanWAT/blob/master/docs/REFRESH.md)). Ta sama lista jest na stronie: [https://kilerdevs.github.io/PlanWAT/stan/](https://kilerdevs.github.io/PlanWAT/stan/).

| Kiedy | Wynik | Serwery | Sprawdzono | Czas | Przebieg |
|---|---|---|--:|--:|---|
| 22 gru · 01:23 | Bez zmian | **oracle1** (IOE, WIG, WCY (pomoc dla oracle3), WEL (pomoc dla oracle3), WLO (pomoc dla oracle2 przez proxy)) · **oracle2** (WLO przez proxy, WIM (pomoc dla oracle3), WEL (pomoc dla oracle3 przez proxy), WCY (pomoc dla oracle3), WTC (pomoc dla oracle3 przez proxy)) · **oracle3** (WCY, WEL przez proxy, WIM, WTC przez proxy, IOE (pomoc dla oracle1)) · **northflank1** (WML przez Tor, IOE (pomoc dla oracle1), WIM (pomoc dla oracle3), WIG (pomoc dla oracle1), WLO (pomoc dla oracle2 przez proxy), WTC (pomoc dla oracle3 przez proxy), WEL (pomoc dla oracle3)) · **northflank2** (WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG) · ~~plebania~~ | 382 | 18 min | [#610](https://github.com/kilerdevs/PlanWAT/actions/runs/50934412823) |
| 21 gru · 23:23 | Bez zmian | **oracle1** (IOE, WIG, WEL (pomoc dla oracle3 przez proxy)) · **oracle2** (WIM (pomoc dla oracle3), WCY (pomoc dla oracle3), WEL (pomoc dla oracle3 przez proxy), WLO (pomoc dla oracle3 przez proxy), WIG (pomoc dla oracle1)) · **oracle3** (WCY, WEL przez proxy, WIM, WLO przez Tor, WTC przez proxy, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1)) · **northflank1** (WIM (pomoc dla oracle3), WCY (pomoc dla oracle3 przez Tor), IOE (pomoc dla oracle1), WLO (pomoc dla oracle3 przez Tor), WML (pomoc dla northflank2 przez Tor), WIG (pomoc dla oracle1), WEL (pomoc dla oracle3 przez proxy)) · **northflank2** (WML przez Tor, WIM (pomoc dla oracle3), WCY (pomoc dla oracle3 przez Tor), WTC (pomoc dla oracle3 przez proxy), WLO (pomoc dla oracle3 przez Tor), WIG (pomoc dla oracle1), WEL (pomoc dla oracle3)) · ~~plebania~~ | 447 | 15 min | [#608](https://github.com/kilerdevs/PlanWAT/actions/runs/50913612961) |
| 21 gru · 21:23 | Zmiany w 14 planach | **oracle1** (IOE, WIG, WEL (pomoc dla oracle2), WCY (pomoc dla oracle2)) · **oracle2** (WCY, WEL, WIM, WTC przez proxy, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1)) · **oracle3** (WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1)) · **northflank1** (WIM (pomoc dla oracle2), IOE (pomoc dla oracle1), WCY (pomoc dla oracle2 przez Tor), WTC (pomoc dla oracle2 przez proxy), WML (pomoc dla northflank2 przez Tor), WLO (pomoc dla northflank2 przez Tor)) · **northflank2** (WLO przez Tor, WML przez Tor, WIM (pomoc dla oracle2), WCY (pomoc dla oracle2 przez Tor), WIG (pomoc dla oracle1)) · ~~plebania~~ | 559 | 12 min | [#607](https://github.com/kilerdevs/PlanWAT/actions/runs/50890876746) |
| 21 gru · 19:23 | Zmiany w 16 planach | **oracle1** (IOE, WIG, WCY (pomoc dla oracle2), WEL (pomoc dla oracle2)) · **oracle2** (WCY, WEL, WIM, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WTC (pomoc dla northflank2 przez proxy)) · **oracle3** (WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), IOE (pomoc dla oracle1), WTC (pomoc dla northflank2 przez proxy)) · **northflank1** (WLO przez Tor, WML przez Tor, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1)) · **northflank2** (WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG) · ~~plebania~~ | 509 | 20 min | [#606](https://github.com/kilerdevs/PlanWAT/actions/runs/50868477503) |
| 21 gru · 17:23 | Zmiany w 15 planach | **oracle1** (IOE, WIG, WEL (pomoc dla oracle3), WCY (pomoc dla oracle3)) · **oracle2** (WIM (pomoc dla oracle3), WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1)) · **oracle3** (WCY, WEL, WIM, IOE (pomoc dla oracle1)) · **northflank1** (WLO przez Tor, WML przez Tor, WTC przez Tor, WIM (pomoc dla oracle3)) · **northflank2** (WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG) · ~~plebania~~ | 561 | 14 min | [#605](https://github.com/kilerdevs/PlanWAT/actions/runs/50845210905) |
| 21 gru · 15:23 | Zmiany w 17 planach | **oracle1** (WEL (pomoc dla oracle2), WIG (pomoc dla oracle2)) · **oracle2** (IOE, WCY, WEL, WIG, WIM, WTC przez proxy, WLO (pomoc dla northflank1 przez proxy)) · **oracle3** (WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), IOE (pomoc dla oracle2), WTC (pomoc dla oracle2 przez proxy), WIG (pomoc dla oracle2), WLO (pomoc dla northflank1 przez Tor)) · **northflank1** (WLO przez Tor, WML przez Tor, WCY (pomoc dla oracle2 przez Tor), IOE (pomoc dla oracle2), WTC (pomoc dla oracle2 przez proxy), WIG (pomoc dla oracle2)) · **northflank2** (WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG) · ~~plebania~~ | 613 | 15 min | [#603](https://github.com/kilerdevs/PlanWAT/actions/runs/50821341329) |
| 21 gru · 13:23 | Sprawdzono 7 z 8 wydziałów | **oracle1** (IOE, WIG, WCY (pomoc dla oracle2), WEL (pomoc dla oracle2), WLO (pomoc dla northflank1 przez Tor)) · **oracle2** (WCY, WEL, WIM, IOE (pomoc dla oracle1), WTC (pomoc dla oracle3 przez Tor), WLO (pomoc dla northflank1 przez proxy)) · **oracle3** (WTC przez proxy, WEL (pomoc dla oracle2), WIM (pomoc dla oracle2), WCY (pomoc dla oracle2), WIG (pomoc dla oracle1), WLO (pomoc dla northflank1 przez Tor)) · **northflank1** (WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG) · **northflank2** (WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG) · ~~plebania~~ | 463 | 27 min | [#602](https://github.com/kilerdevs/PlanWAT/actions/runs/50799754148) |
| 21 gru · 11:23 | Zmiany w 5 planach | **oracle1** (IOE, WIG, WEL (pomoc dla oracle2)) · **oracle2** (WCY, WEL, WIM, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1)) · **oracle3** (WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), IOE (pomoc dla oracle1)) · **northflank1** (WML przez Tor, WIM (pomoc dla oracle2), WCY (pomoc dla oracle2 przez Tor), WLO (pomoc dla northflank2 przez Tor), WIG (pomoc dla oracle1)) · **northflank2** (WLO przez Tor, WTC przez Tor, WIM (pomoc dla oracle2), WCY (pomoc dla oracle2 przez Tor), WIG (pomoc dla oracle1), WML (pomoc dla northflank1 przez Tor)) · ~~plebania~~ | 491 | 9 min | [#601](https://github.com/kilerdevs/PlanWAT/actions/runs/50779578858) |
| 21 gru · 09:23 | Zmiany w 14 planach | **oracle1** (IOE, WIG, WEL (pomoc dla oracle2), WCY (pomoc dla oracle2)) · **oracle2** (WCY, WEL, WIM, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WLO (pomoc dla northflank1 przez proxy), WTC (pomoc dla northflank2 przez proxy)) · **oracle3** (WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WLO (pomoc dla northflank1 przez Tor)) · **northflank1** (WLO przez Tor, WML przez Tor, WIM (pomoc dla oracle2), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WTC (pomoc dla northflank2 przez proxy)) · **northflank2** (WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG) · ~~plebania~~ | 624 | 21 min | [#600](https://github.com/kilerdevs/PlanWAT/actions/runs/50759494642) |
| 21 gru · 07:23 | Bez zmian | **oracle1** (IOE, WIG, WCY (pomoc dla oracle2), WEL (pomoc dla oracle2)) · **oracle2** (WCY, WEL, WIM, WIG (pomoc dla oracle1)) · **oracle3** (WTC przez Tor, WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1)) · **northflank1** (WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG) · **northflank2** (WML przez Tor, WIM (pomoc dla oracle2), WCY (pomoc dla oracle2 przez Tor), WIG (pomoc dla oracle1)) · ~~plebania~~ | 482 | 19 min | [#599](https://github.com/kilerdevs/PlanWAT/actions/runs/50742454334) |

## Szczegóły

<details>
<summary><b>22 gru · 01:23</b> · Bez zmian · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Sprawdzono wszystkie wydziały, żaden plan się nie zmienił. Nie wszystko udało się za pierwszym podejściem, ale każdy wydział ma dane z tego przebiegu. Przebieg uruchomiony ręcznie [#610](https://github.com/kilerdevs/PlanWAT/actions/runs/50934412823), od planu do raportu 18 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WCY (pomoc dla oracle3), WEL (pomoc dla oracle3), WLO (pomoc dla oracle2 przez proxy) | 0 | 12 min, zablokowany na WML, WEL |
| **oracle2** | WLO przez proxy, WIM (pomoc dla oracle3), WEL (pomoc dla oracle3 przez proxy), WCY (pomoc dla oracle3), WTC (pomoc dla oracle3 przez proxy) | 0 | 12 min, zablokowany na WML, WEL |
| **oracle3** | WCY, WEL przez proxy, WIM, WTC przez proxy, IOE (pomoc dla oracle1) | 0 | 11 min, zablokowany na WML, WEL |
| **northflank1** | WML przez Tor, IOE (pomoc dla oracle1), WIM (pomoc dla oracle3), WIG (pomoc dla oracle1), WLO (pomoc dla oracle2 przez proxy), WTC (pomoc dla oracle3 przez proxy), WEL (pomoc dla oracle3) | 0 | 17 min, zablokowany na WEL |
| **northflank2** | WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG | 0 | brak raportu |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | oracle2 | 60 | 0 | z pomocą northflank1, oracle1, przez proxy (pula) na northflank1, oracle1, oracle2 |
| WEL | oracle3 | 48 | 0 | z pomocą oracle2, przez proxy (pula) na oracle2, oracle3, blokada dla northflank1, oracle1, oracle2, oracle3 |
| WIM | oracle3 | 39 | 0 | z pomocą northflank1, northflank2, oracle2 |
| IOE | oracle1 | 9 | 0 | z pomocą oracle3, northflank2, northflank1 |
| WCY | oracle3 | 114 | 0 | z pomocą oracle1, oracle2, blokada dla northflank2, bez planu na ten semestr: 51 |
| WML | northflank1 | 78 | 0 | przez Tor na northflank1, blokada dla oracle1, oracle2 |
| WTC | oracle3 | 16 | 0 | z pomocą oracle2, northflank1, przez proxy (pula) na northflank1, oracle2, oracle3, odrzucone strony: 2 |
| WIG | oracle1 | 18 | 0 | z pomocą northflank1, northflank2 |

</details>

<details>
<summary><b>21 gru · 23:23</b> · Bez zmian · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Sprawdzono wszystkie wydziały, żaden plan się nie zmienił. Nie wszystko udało się za pierwszym podejściem, ale każdy wydział ma dane z tego przebiegu. Przebieg uruchomiony ręcznie [#608](https://github.com/kilerdevs/PlanWAT/actions/runs/50913612961), od planu do raportu 15 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WEL (pomoc dla oracle3 przez proxy) | 0 | 10 min, zablokowany na WEL, WML |
| **oracle2** | WIM (pomoc dla oracle3), WCY (pomoc dla oracle3), WEL (pomoc dla oracle3 przez proxy), WLO (pomoc dla oracle3 przez proxy), WIG (pomoc dla oracle1) | 0 | 13 min, zablokowany na WML, WEL |
| **oracle3** | WCY, WEL przez proxy, WIM, WLO przez Tor, WTC przez proxy, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1) | 0 | 10 min, zablokowany na WEL, WML |
| **northflank1** | WIM (pomoc dla oracle3), WCY (pomoc dla oracle3 przez Tor), IOE (pomoc dla oracle1), WLO (pomoc dla oracle3 przez Tor), WML (pomoc dla northflank2 przez Tor), WIG (pomoc dla oracle1), WEL (pomoc dla oracle3 przez proxy) | 0 | 13 min, niedokończony |
| **northflank2** | WML przez Tor, WIM (pomoc dla oracle3), WCY (pomoc dla oracle3 przez Tor), WTC (pomoc dla oracle3 przez proxy), WLO (pomoc dla oracle3 przez Tor), WIG (pomoc dla oracle1), WEL (pomoc dla oracle3) | 0 | 13 min, niedokończony |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | oracle3 | 74 | 0 | z pomocą northflank2, northflank1, oracle2, przez proxy (pula) na oracle2, przez Tor na northflank1, northflank2, oracle3 |
| WEL | oracle3 | 81 | 0 | z pomocą northflank1, oracle2, oracle1, przez proxy (pula) na northflank1, oracle1, oracle2, oracle3, blokada dla oracle1, oracle2, oracle3 |
| WIM | oracle3 | 50 | 0 | z pomocą northflank2, oracle2, northflank1 |
| IOE | oracle1 | 6 | 0 | z pomocą oracle3, northflank1 |
| WCY | oracle3 | 104 | 0 | z pomocą northflank1, northflank2, oracle2, przez Tor na northflank1, northflank2, bez planu na ten semestr: 51 |
| WML | northflank2 | 96 | 0 | z pomocą northflank1, przez Tor na northflank1, northflank2, blokada dla oracle1, oracle2, oracle3 |
| WTC | oracle3 | 12 | 0 | z pomocą northflank2, przez proxy (pula) na northflank2, oracle3, odrzucone strony: 2 |
| WIG | oracle1 | 24 | 0 | z pomocą northflank1, oracle3, oracle2, northflank2 |

</details>

<details>
<summary><b>21 gru · 21:23</b> · Zmiany w 14 planach · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Pobrano nowe wersje 14 planów. Przebieg uruchomiony ręcznie [#607](https://github.com/kilerdevs/PlanWAT/actions/runs/50890876746), od planu do raportu 12 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WEL (pomoc dla oracle2), WCY (pomoc dla oracle2) | 4 | 10 min, zablokowany na WLO, WML |
| **oracle2** | WCY, WEL, WIM, WTC przez proxy, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1) | 0 | 10 min, zablokowany na WML, WLO |
| **oracle3** | WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1) | 9 | 10 min, zablokowany na WML, WLO |
| **northflank1** | WIM (pomoc dla oracle2), IOE (pomoc dla oracle1), WCY (pomoc dla oracle2 przez Tor), WTC (pomoc dla oracle2 przez proxy), WML (pomoc dla northflank2 przez Tor), WLO (pomoc dla northflank2 przez Tor) | 0 | 10 min |
| **northflank2** | WLO przez Tor, WML przez Tor, WIM (pomoc dla oracle2), WCY (pomoc dla oracle2 przez Tor), WIG (pomoc dla oracle1) | 1 | 10 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank2 | 69 | 0 | z pomocą northflank1, przez Tor na northflank1, northflank2, blokada dla oracle1, oracle2, oracle3 |
| WEL | oracle2 | 203 | 13 | z pomocą oracle1, oracle3 |
| WIM | oracle2 | 40 | 0 | z pomocą northflank2, northflank1, oracle3 |
| IOE | oracle1 | 13 | 0 | z pomocą oracle2, oracle3, northflank1 |
| WCY | oracle2 | 133 | 1 | z pomocą northflank1, northflank2, oracle3, oracle1, przez Tor na northflank1, northflank2, bez planu na ten semestr: 51 |
| WML | northflank2 | 67 | 0 | z pomocą northflank1, przez Tor na northflank1, northflank2, blokada dla oracle1, oracle2, oracle3 |
| WTC | oracle2 | 15 | 0 | z pomocą northflank1, przez proxy (pula) na northflank1, oracle2, odrzucone strony: 2 |
| WIG | oracle1 | 19 | 0 | z pomocą oracle2, oracle3, northflank2 |

</details>

<details>
<summary><b>21 gru · 19:23</b> · Zmiany w 16 planach · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Pobrano nowe wersje 16 planów. Przebieg uruchomiony ręcznie [#606](https://github.com/kilerdevs/PlanWAT/actions/runs/50868477503), od planu do raportu 20 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WCY (pomoc dla oracle2), WEL (pomoc dla oracle2) | 2 | 11 min, zablokowany na WLO, WML |
| **oracle2** | WCY, WEL, WIM, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WTC (pomoc dla northflank2 przez proxy) | 0 | 12 min, zablokowany na WML, WLO |
| **oracle3** | WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), IOE (pomoc dla oracle1), WTC (pomoc dla northflank2 przez proxy) | 3 | 11 min, zablokowany na WLO, WML |
| **northflank1** | WLO przez Tor, WML przez Tor, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1) | 11 | 12 min, zablokowany na WTC |
| **northflank2** | WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG | 0 | brak raportu |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank1 | 86 | 11 | przez Tor na northflank1, blokada dla oracle1, oracle2, oracle3 |
| WEL | oracle2 | 138 | 5 | z pomocą oracle1, oracle3 |
| WIM | oracle2 | 58 | 0 | z pomocą oracle3 |
| IOE | oracle1 | 10 | 0 | z pomocą northflank1, northflank2, oracle2, oracle3 |
| WCY | oracle2 | 93 | 0 | z pomocą oracle3, oracle1, blokada dla northflank2, bez planu na ten semestr: 51 |
| WML | northflank1 | 92 | 0 | przez Tor na northflank1, blokada dla oracle1, oracle2, oracle3 |
| WTC | northflank2 | 16 | 0 | z pomocą oracle2, oracle3, przez proxy (pula) na oracle2, oracle3, blokada dla northflank1 |
| WIG | oracle1 | 16 | 0 | z pomocą northflank2, oracle2, northflank1 |

</details>

<details>
<summary><b>21 gru · 17:23</b> · Zmiany w 15 planach · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Pobrano nowe wersje 15 planów. Część stron (WTC) nie przeszła kontroli, więc dla nich zostają poprzednie wersje. Przebieg uruchomiony ręcznie [#605](https://github.com/kilerdevs/PlanWAT/actions/runs/50845210905), od planu do raportu 14 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WEL (pomoc dla oracle3), WCY (pomoc dla oracle3) | 1 | 11 min, zablokowany na WLO, WTC, WML |
| **oracle2** | WIM (pomoc dla oracle3), WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1) | 0 | 9 min, zablokowany na WML, WTC, WLO |
| **oracle3** | WCY, WEL, WIM, IOE (pomoc dla oracle1) | 1 | 9 min, zablokowany na WTC, WML, WLO |
| **northflank1** | WLO przez Tor, WML przez Tor, WTC przez Tor, WIM (pomoc dla oracle3) | 13 | 12 min, odrzucone strony na WTC |
| **northflank2** | WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG | 0 | brak raportu |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank1 | 58 | 10 | przez Tor na northflank1, blokada dla oracle1, oracle2, oracle3 |
| WEL | oracle3 | 193 | 0 | z pomocą oracle2, oracle1 |
| WIM | oracle3 | 51 | 1 | z pomocą northflank2, northflank1, oracle2, odrzucone strony: 1 |
| IOE | oracle1 | 11 | 0 | z pomocą oracle3, northflank2, oracle2 |
| WCY | oracle3 | 134 | 1 | z pomocą oracle2, oracle1, bez planu na ten semestr: 51 |
| WML | northflank1 | 75 | 0 | przez Tor na northflank1, blokada dla oracle1, oracle2, oracle3 |
| WTC | northflank1 | 20 | 3 | przez Tor na northflank1, blokada dla oracle1, oracle2, oracle3, odrzucone strony: 2 z 20 |
| WIG | oracle1 | 19 | 0 | z pomocą northflank2, oracle2 |

</details>

<details>
<summary><b>21 gru · 15:23</b> · Zmiany w 17 planach · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Pobrano nowe wersje 17 planów. Przebieg uruchomiony ręcznie [#603](https://github.com/kilerdevs/PlanWAT/actions/runs/50821341329), od planu do raportu 15 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | WEL (pomoc dla oracle2), WIG (pomoc dla oracle2) | 0 | 9 min, zablokowany na WML, WTC |
| **oracle2** | IOE, WCY, WEL, WIG, WIM, WTC przez proxy, WLO (pomoc dla northflank1 przez proxy) | 5 | 10 min, zablokowany na WML |
| **oracle3** | WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), IOE (pomoc dla oracle2), WTC (pomoc dla oracle2 przez proxy), WIG (pomoc dla oracle2), WLO (pomoc dla northflank1 przez Tor) | 5 | 9 min, zablokowany na WML |
| **northflank1** | WLO przez Tor, WML przez Tor, WCY (pomoc dla oracle2 przez Tor), IOE (pomoc dla oracle2), WTC (pomoc dla oracle2 przez proxy), WIG (pomoc dla oracle2) | 7 | 14 min |
| **northflank2** | WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG | 0 | brak raportu |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank1 | 108 | 0 | z pomocą oracle3, oracle2, przez proxy (pula) na oracle2, przez Tor na northflank1, oracle3 |
| WEL | oracle2 | 134 | 1 | z pomocą oracle1, oracle3 |
| WIM | oracle2 | 62 | 6 | z pomocą oracle3, northflank2 |
| IOE | oracle2 | 12 | 5 | z pomocą northflank1, oracle3 |
| WCY | oracle2 | 97 | 1 | z pomocą northflank1, oracle3, przez Tor na northflank1, bez planu na ten semestr: 51 |
| WML | northflank1 | 163 | 1 | przez Tor na northflank1, blokada dla oracle1, oracle2, oracle3 |
| WTC | oracle2 | 12 | 4 | z pomocą oracle3, northflank1, przez proxy (pula) na northflank1, oracle2, oracle3, blokada dla oracle1, odrzucone strony: 2 |
| WIG | oracle2 | 25 | 0 | z pomocą northflank1, oracle3, oracle1 |

</details>

<details>
<summary><b>21 gru · 13:23</b> · Sprawdzono 7 z 8 wydziałów · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Nie wszystko zostało sprawdzone (WML). Zostają poprzednie plany, resztę dokończy następny przebieg. Przebieg uruchomiony ręcznie [#602](https://github.com/kilerdevs/PlanWAT/actions/runs/50799754148), od planu do raportu 27 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WCY (pomoc dla oracle2), WEL (pomoc dla oracle2), WLO (pomoc dla northflank1 przez Tor) | 0 | 11 min, zablokowany na WML |
| **oracle2** | WCY, WEL, WIM, IOE (pomoc dla oracle1), WTC (pomoc dla oracle3 przez Tor), WLO (pomoc dla northflank1 przez proxy) | 1 | 12 min, zablokowany na WML |
| **oracle3** | WTC przez proxy, WEL (pomoc dla oracle2), WIM (pomoc dla oracle2), WCY (pomoc dla oracle2), WIG (pomoc dla oracle1), WLO (pomoc dla northflank1 przez Tor) | 3 | 11 min, zablokowany na WML |
| **northflank1** | WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG | 0 | brak raportu |
| **northflank2** | WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG | 0 | brak raportu |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank1 | 60 | 0 | z pomocą oracle2, oracle3, oracle1, przez proxy (pula) na oracle2, przez Tor na northflank1, oracle1, oracle3 |
| WEL | oracle2 | 198 | 1 | z pomocą oracle3, oracle1 |
| WIM | oracle2 | 39 | 4 | z pomocą oracle3, northflank2, northflank1 |
| IOE | oracle1 | 10 | 1 | z pomocą oracle2, northflank2, northflank1 |
| WCY | oracle2 | 118 | 0 | z pomocą oracle3, oracle1, blokada dla northflank1, bez planu na ten semestr: 51 |
| WML | northflank1 | – | – | blokada dla oracle1, oracle2, oracle3, brak danych z tego przebiegu |
| WTC | oracle3 | 16 | 0 | z pomocą oracle2, przez proxy (pula) na oracle3, przez Tor na oracle2, blokada dla northflank1, odrzucone strony: 2 |
| WIG | oracle1 | 22 | 0 | z pomocą oracle3 |

</details>

<details>
<summary><b>21 gru · 11:23</b> · Zmiany w 5 planach · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Pobrano nowe wersje 5 planów. Przebieg uruchomiony ręcznie [#601](https://github.com/kilerdevs/PlanWAT/actions/runs/50779578858), od planu do raportu 9 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WEL (pomoc dla oracle2) | 0 | 7 min, zablokowany na WLO, WML, WTC |
| **oracle2** | WCY, WEL, WIM, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1) | 1 | 7 min, zablokowany na WML, WTC, WLO |
| **oracle3** | WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), IOE (pomoc dla oracle1) | 1 | 7 min, zablokowany na WLO, WTC, WML |
| **northflank1** | WML przez Tor, WIM (pomoc dla oracle2), WCY (pomoc dla oracle2 przez Tor), WLO (pomoc dla northflank2 przez Tor), WIG (pomoc dla oracle1) | 3 | 8 min |
| **northflank2** | WLO przez Tor, WTC przez Tor, WIM (pomoc dla oracle2), WCY (pomoc dla oracle2 przez Tor), WIG (pomoc dla oracle1), WML (pomoc dla northflank1 przez Tor) | 0 | 8 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank2 | 74 | 0 | z pomocą northflank1, przez Tor na northflank1, northflank2, blokada dla oracle1, oracle2, oracle3 |
| WEL | oracle2 | 136 | 0 | z pomocą oracle1, oracle3 |
| WIM | oracle2 | 59 | 0 | z pomocą oracle3, northflank2, northflank1 |
| IOE | oracle1 | 6 | 1 | z pomocą oracle2, oracle3 |
| WCY | oracle2 | 80 | 1 | z pomocą northflank2, oracle3, northflank1, przez Tor na northflank1, northflank2, bez planu na ten semestr: 51 |
| WML | northflank1 | 104 | 3 | z pomocą northflank2, przez Tor na northflank1, northflank2, blokada dla oracle1, oracle2, oracle3 |
| WTC | northflank2 | 11 | 0 | przez Tor na northflank2, blokada dla oracle1, oracle2, oracle3, odrzucone strony: 2 |
| WIG | oracle1 | 21 | 0 | z pomocą northflank2, northflank1, oracle2 |

</details>

<details>
<summary><b>21 gru · 09:23</b> · Zmiany w 14 planach · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Pobrano nowe wersje 14 planów. Przebieg uruchomiony ręcznie [#600](https://github.com/kilerdevs/PlanWAT/actions/runs/50759494642), od planu do raportu 21 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WEL (pomoc dla oracle2), WCY (pomoc dla oracle2) | 0 | 12 min, zablokowany na WML |
| **oracle2** | WCY, WEL, WIM, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WLO (pomoc dla northflank1 przez proxy), WTC (pomoc dla northflank2 przez proxy) | 0 | 12 min, zablokowany na WML |
| **oracle3** | WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WLO (pomoc dla northflank1 przez Tor) | 1 | 12 min, zablokowany na WML |
| **northflank1** | WLO przez Tor, WML przez Tor, WIM (pomoc dla oracle2), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WTC (pomoc dla northflank2 przez proxy) | 13 | 12 min |
| **northflank2** | WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG | 0 | brak raportu |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank1 | 134 | 0 | z pomocą oracle3, oracle2, przez proxy (pula) na oracle2, przez Tor na northflank1, oracle3 |
| WEL | oracle2 | 186 | 1 | z pomocą oracle1, oracle3 |
| WIM | oracle2 | 49 | 0 | z pomocą oracle3, northflank2, northflank1, odrzucone strony: 1 |
| IOE | oracle1 | 12 | 0 | z pomocą northflank1, oracle2, oracle3 |
| WCY | oracle2 | 131 | 0 | z pomocą oracle3, northflank2, oracle1, przez Tor na northflank2, bez planu na ten semestr: 51 |
| WML | northflank1 | 70 | 13 | przez Tor na northflank1, blokada dla northflank2, oracle1, oracle2, oracle3 |
| WTC | northflank2 | 17 | 0 | z pomocą oracle2, northflank1, przez proxy (pula) na northflank1, oracle2 |
| WIG | oracle1 | 25 | 0 | z pomocą oracle2, northflank1, oracle3 |

</details>

<details>
<summary><b>21 gru · 07:23</b> · Bez zmian · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Sprawdzono wszystkie wydziały, żaden plan się nie zmienił. Przebieg uruchomiony ręcznie [#599](https://github.com/kilerdevs/PlanWAT/actions/runs/50742454334), od planu do raportu 19 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WCY (pomoc dla oracle2), WEL (pomoc dla oracle2) | 0 | 12 min, zablokowany na WLO, WML, WTC |
| **oracle2** | WCY, WEL, WIM, WIG (pomoc dla oracle1) | 0 | 7 min, zablokowany na WTC, WML, WLO |
| **oracle3** | WTC przez Tor, WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1) | 0 | 7 min, zablokowany na WLO, WML |
| **northflank1** | WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG | 0 | brak raportu |
| **northflank2** | WML przez Tor, WIM (pomoc dla oracle2), WCY (pomoc dla oracle2 przez Tor), WIG (pomoc dla oracle1) | 0 | 12 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank1 | 74 | 0 | przez Tor na northflank1, blokada dla northflank2, oracle1, oracle2, oracle3 |
| WEL | oracle2 | 143 | 0 | z pomocą oracle3, oracle1 |
| WIM | oracle2 | 53 | 0 | z pomocą oracle3, northflank1, northflank2 |
| IOE | oracle1 | 9 | 0 | z pomocą oracle3, northflank1 |
| WCY | oracle2 | 81 | 0 | z pomocą northflank1, oracle3, northflank2, oracle1, przez Tor na northflank1, northflank2, bez planu na ten semestr: 51 |
| WML | northflank2 | 96 | 0 | przez Tor na northflank2, blokada dla oracle1, oracle2, oracle3 |
| WTC | oracle3 | 11 | 0 | przez Tor na oracle3, blokada dla oracle1, oracle2, odrzucone strony: 2 |
| WIG | oracle1 | 15 | 0 | z pomocą northflank1, northflank2, oracle3, oracle2 |

</details>
