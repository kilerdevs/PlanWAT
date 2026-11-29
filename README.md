# Odświeżanie planów: ostatnie przebiegi

> [!TIP]
> **Ostatni przebieg: bez zmian.** 29 lis 2026 · 19:23 · **oracle1** · **oracle2** · **oracle3** · **northflank1** · **northflank2** · ~~plebania~~ · 7 min · [przebieg #284](https://github.com/kilerdevs/PlanWAT/actions/runs/46294910000)
> Sprawdzono wszystkie wydziały, żaden plan się nie zmienił.

Ostatnie 10 przebiegów workflow „Refresh timetables”, od najnowszego, w czasie warszawskim. Przekreślony serwer był wtedy wyłączony. Ten plik pisze sam przebieg (`tools/refresh/runs.py`, opis w [docs/REFRESH.md](https://github.com/kilerdevs/PlanWAT/blob/master/docs/REFRESH.md)). Ta sama lista jest na stronie: [https://kilerdevs.github.io/PlanWAT/stan/](https://kilerdevs.github.io/PlanWAT/stan/).

| Kiedy | Wynik | Serwery | Sprawdzono | Czas | Przebieg |
|---|---|---|--:|--:|---|
| 29 lis · 19:23 | Bez zmian | **oracle1** (IOE, WIG, WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), WML (pomoc dla northflank2 przez proxy)) · **oracle2** (WCY, WEL, WIM, WML (pomoc dla northflank2 przez proxy), WIG (pomoc dla oracle1)) · **oracle3** (WTC przez Tor, WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), IOE (pomoc dla oracle1), WML (pomoc dla northflank2 przez proxy), WIG (pomoc dla oracle1)) · **northflank1** (WIM (pomoc dla oracle2), IOE (pomoc dla oracle1), WCY (pomoc dla oracle2 przez proxy), WIG (pomoc dla oracle1), WML (pomoc dla northflank2 przez proxy), WLO (pomoc dla northflank2 przez proxy)) · **northflank2** (WLO przez proxy, WML przez proxy, WIM (pomoc dla oracle2), WCY (pomoc dla oracle2 przez Tor)) · ~~plebania~~ | 416 | 7 min | [#284](https://github.com/kilerdevs/PlanWAT/actions/runs/46294910000) |
| 29 lis · 17:23 | Bez zmian | **oracle1** (IOE, WIG, WML przez Tor, WCY (pomoc dla oracle3), WEL (pomoc dla oracle3)) · **oracle2** (WIM (pomoc dla oracle3), WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), IOE (pomoc dla oracle1), WML (pomoc dla oracle1 przez proxy), WIG (pomoc dla oracle1)) · **oracle3** (WCY, WEL, WIM, WTC przez Tor, IOE (pomoc dla oracle1), WML (pomoc dla oracle1 przez proxy), WIG (pomoc dla oracle1)) · **northflank1** (WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WCY (pomoc dla oracle3 przez proxy), WLO (pomoc dla northflank2 przez proxy), WML (pomoc dla oracle1 przez proxy)) · **northflank2** (WLO przez proxy, WIM (pomoc dla oracle3), WCY (pomoc dla oracle3 przez proxy), WML (pomoc dla oracle1 przez proxy)) · ~~plebania~~ | 424 | 7 min | [#283](https://github.com/kilerdevs/PlanWAT/actions/runs/46283698108) |
| 29 lis · 15:23 | Bez zmian | **oracle1** (IOE, WIG, WML przez Tor, WEL (pomoc dla oracle3), WIM (pomoc dla oracle3), WCY (pomoc dla oracle3), WLO (pomoc dla northflank1 przez Tor)) · **oracle2** (WIM (pomoc dla oracle3), WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), WIG (pomoc dla oracle1), WML (pomoc dla oracle1 przez proxy), WLO (pomoc dla northflank1 przez proxy)) · **oracle3** (WCY, WEL, WIM, WTC przez Tor, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WML (pomoc dla oracle1 przez Tor)) · **northflank1** (WLO przez Tor, WIM (pomoc dla oracle3), WIG (pomoc dla oracle1), WML (pomoc dla oracle1 przez proxy)) · **northflank2** (WIM (pomoc dla oracle3), WCY (pomoc dla oracle3 przez proxy), WIG (pomoc dla oracle1), WLO (pomoc dla northflank1 przez proxy)) · ~~plebania~~ | 426 | 10 min | [#282](https://github.com/kilerdevs/PlanWAT/actions/runs/46272524120) |
| 29 lis · 13:23 | Bez zmian | **plebania** (WEL, WLO, WML, WTC, WCY (pomoc dla oracle2), WIG (pomoc dla oracle1)) · **oracle1** (IOE, WIG, WCY (pomoc dla oracle2), WEL (pomoc dla plebania)) · **oracle2** (WCY, WIM, IOE (pomoc dla oracle1), WEL (pomoc dla plebania)) · **oracle3** (WIM (pomoc dla oracle2), WCY (pomoc dla oracle2), WEL (pomoc dla plebania)) · **northflank1** (WIM (pomoc dla oracle2), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1)) · **northflank2** (WIM (pomoc dla oracle2), IOE (pomoc dla oracle1), WCY (pomoc dla oracle2 przez Tor)) | 431 | 11 min | [#280](https://github.com/kilerdevs/PlanWAT/actions/runs/46261973891) |
| 29 lis · 11:23 | Zmiany w 7 planach | **oracle1** (IOE, WIG, WML przez proxy, WEL (pomoc dla oracle2)) · **oracle2** (WCY, WEL, WIM, WIG (pomoc dla oracle1), WML (pomoc dla oracle1 przez Tor), WLO (pomoc dla northflank1 przez Tor)) · **oracle3** (WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), IOE (pomoc dla oracle1), WML (pomoc dla oracle1 przez Tor)) · **northflank1** (WLO przez Tor, WIM (pomoc dla oracle2), WCY (pomoc dla oracle2 przez Tor), IOE (pomoc dla oracle1), WML (pomoc dla oracle1 przez Tor)) · **northflank2** (WTC przez Tor, WIM (pomoc dla oracle2), WCY (pomoc dla oracle2 przez Tor), WIG (pomoc dla oracle1), WML (pomoc dla oracle1 przez Tor), WLO (pomoc dla northflank1 przez Tor)) · ~~plebania~~ | 421 | 7 min | [#279](https://github.com/kilerdevs/PlanWAT/actions/runs/46252045768) |
| 29 lis · 09:23 | Zmiany w 3 planach | **oracle1** (IOE, WIG, WML przez Tor, WTC przez Tor, WCY (pomoc dla oracle2), WEL (pomoc dla oracle3)) · **oracle2** (WCY, WEL (pomoc dla oracle3), WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WML (pomoc dla oracle1 przez Tor), WIG (pomoc dla oracle1)) · **oracle3** (WEL, WIM, WCY (pomoc dla oracle2), IOE (pomoc dla oracle1)) · **northflank1** (WLO przez proxy, WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WCY (pomoc dla oracle2 przez Tor), WML (pomoc dla oracle1 przez Tor)) · **northflank2** (WIM (pomoc dla oracle3), WCY (pomoc dla oracle2 przez Tor), WIG (pomoc dla oracle1), WLO (pomoc dla northflank1 przez proxy)) · ~~plebania~~ | 427 | 7 min | [#278](https://github.com/kilerdevs/PlanWAT/actions/runs/46242334253) |
| 29 lis · 07:23 | Bez zmian | **oracle1** (IOE, WIG, WCY (pomoc dla oracle3), WEL (pomoc dla oracle3), WML (pomoc dla oracle3 przez proxy), WLO (pomoc dla northflank1 przez proxy)) · **oracle2** (WEL (pomoc dla oracle3), WIM (pomoc dla oracle3), WCY (pomoc dla oracle3), WIG (pomoc dla oracle1), WML (pomoc dla oracle3 przez proxy)) · **oracle3** (WCY, WEL, WIM, WML przez Tor, WTC przez Tor, IOE (pomoc dla oracle1)) · **northflank1** (WLO przez proxy, WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WML (pomoc dla oracle3 przez proxy)) · **northflank2** (WIM (pomoc dla oracle3), WIG (pomoc dla oracle1), WML (pomoc dla oracle3 przez proxy), WLO (pomoc dla northflank1 przez proxy)) · ~~plebania~~ | 423 | 7 min | [#277](https://github.com/kilerdevs/PlanWAT/actions/runs/46233226676) |
| 29 lis · 05:23 | Bez zmian | **oracle1** (IOE, WIG, WEL (pomoc dla oracle3), WCY (pomoc dla oracle3)) · **oracle2** (WML przez proxy, WEL (pomoc dla oracle3), WIM (pomoc dla oracle3), WCY (pomoc dla oracle3), IOE (pomoc dla oracle1), WTC (pomoc dla northflank2 przez proxy), WIG (pomoc dla oracle1)) · **oracle3** (WCY, WEL, WIM, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WML (pomoc dla oracle2 przez proxy)) · **northflank1** (WLO przez proxy, WCY (pomoc dla oracle3 przez proxy), WML (pomoc dla oracle2 przez proxy), WIG (pomoc dla oracle1)) · **northflank2** (WTC przez proxy, WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WCY (pomoc dla oracle3 przez proxy), WML (pomoc dla oracle2 przez proxy), WLO (pomoc dla northflank1 przez proxy)) · ~~plebania~~ | 430 | 7 min | [#276](https://github.com/kilerdevs/PlanWAT/actions/runs/46224554820) |
| 29 lis · 03:23 | Bez zmian | **oracle1** (IOE, WIG, WCY (pomoc dla oracle3), WEL (pomoc dla oracle3), WML (pomoc dla oracle3 przez proxy)) · **oracle2** (WTC przez proxy, WIM (pomoc dla oracle3), WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WML (pomoc dla oracle3 przez proxy)) · **oracle3** (WCY, WEL, WIM, WML przez proxy, WIG (pomoc dla oracle1)) · **northflank1** (WIM (pomoc dla oracle3), WCY (pomoc dla oracle3 przez proxy), WIG (pomoc dla oracle1), WTC (pomoc dla oracle2 przez proxy), WML (pomoc dla oracle3 przez proxy), WLO (pomoc dla northflank2 przez proxy)) · **northflank2** (WLO przez proxy, WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WCY (pomoc dla oracle3 przez proxy), WIG (pomoc dla oracle1), WML (pomoc dla oracle3 przez proxy)) · ~~plebania~~ | 415 | 6 min | [#274](https://github.com/kilerdevs/PlanWAT/actions/runs/46215531627) |
| 29 lis · 01:23 | Bez zmian | **oracle1** (IOE, WIG, WML przez proxy, WTC, WEL (pomoc dla oracle3), WCY (pomoc dla oracle3)) · **oracle2** (WIM (pomoc dla oracle3), WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), IOE (pomoc dla oracle1), WTC (pomoc dla oracle1 przez proxy), WIG (pomoc dla oracle1), WML (pomoc dla oracle1 przez proxy)) · **oracle3** (WCY, WEL, WIM, IOE (pomoc dla oracle1), WTC (pomoc dla oracle1 przez proxy), WIG (pomoc dla oracle1), WML (pomoc dla oracle1 przez proxy)) · **northflank1** (WIM (pomoc dla oracle3), WCY (pomoc dla oracle3 przez proxy), WTC (pomoc dla oracle1 przez proxy), WLO (pomoc dla northflank2 przez proxy), WML (pomoc dla oracle1 przez proxy)) · **northflank2** (WLO przez proxy, WIM (pomoc dla oracle3), WCY (pomoc dla oracle3 przez proxy), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WML (pomoc dla oracle1 przez proxy)) · ~~plebania~~ | 428 | 7 min | [#273](https://github.com/kilerdevs/PlanWAT/actions/runs/46206113190) |

## Szczegóły

<details>
<summary><b>29 lis · 19:23</b> · Bez zmian · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Sprawdzono wszystkie wydziały, żaden plan się nie zmienił. Przebieg uruchomiony ręcznie [#284](https://github.com/kilerdevs/PlanWAT/actions/runs/46294910000), od planu do raportu 7 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), WML (pomoc dla northflank2 przez proxy) | 0 | 6 min, zablokowany na WTC |
| **oracle2** | WCY, WEL, WIM, WML (pomoc dla northflank2 przez proxy), WIG (pomoc dla oracle1) | 0 | 6 min, zablokowany na WTC |
| **oracle3** | WTC przez Tor, WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), IOE (pomoc dla oracle1), WML (pomoc dla northflank2 przez proxy), WIG (pomoc dla oracle1) | 0 | 6 min |
| **northflank1** | WIM (pomoc dla oracle2), IOE (pomoc dla oracle1), WCY (pomoc dla oracle2 przez proxy), WIG (pomoc dla oracle1), WML (pomoc dla northflank2 przez proxy), WLO (pomoc dla northflank2 przez proxy) | 0 | 6 min |
| **northflank2** | WLO przez proxy, WML przez proxy, WIM (pomoc dla oracle2), WCY (pomoc dla oracle2 przez Tor) | 0 | 6 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank2 | 73 | 0 | z pomocą northflank1, przez proxy (pula) na northflank1, northflank2 |
| WEL | oracle2 | 95 | 0 | z pomocą oracle1, oracle3 |
| WIM | oracle2 | 50 | 0 | z pomocą northflank2, northflank1, oracle3 |
| IOE | oracle1 | 6 | 0 | z pomocą oracle3, northflank1 |
| WCY | oracle2 | 60 | 0 | z pomocą oracle3, northflank1, northflank2, oracle1, przez proxy (pula) na northflank1, przez Tor na northflank2, bez planu na ten semestr: 51 |
| WML | northflank2 | 103 | 0 | z pomocą oracle3, oracle2, northflank1, oracle1, przez proxy (pula) na northflank1, northflank2, oracle1, oracle2, oracle3 |
| WTC | oracle3 | 10 | 0 | przez Tor na oracle3, blokada dla oracle1, oracle2 |
| WIG | oracle1 | 19 | 0 | z pomocą oracle3, oracle2, northflank1 |

</details>

<details>
<summary><b>29 lis · 17:23</b> · Bez zmian · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Sprawdzono wszystkie wydziały, żaden plan się nie zmienił. Przebieg uruchomiony ręcznie [#283](https://github.com/kilerdevs/PlanWAT/actions/runs/46283698108), od planu do raportu 7 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WML przez Tor, WCY (pomoc dla oracle3), WEL (pomoc dla oracle3) | 0 | 6 min, zablokowany na WLO, WTC |
| **oracle2** | WIM (pomoc dla oracle3), WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), IOE (pomoc dla oracle1), WML (pomoc dla oracle1 przez proxy), WIG (pomoc dla oracle1) | 0 | 6 min, zablokowany na WLO, WTC |
| **oracle3** | WCY, WEL, WIM, WTC przez Tor, IOE (pomoc dla oracle1), WML (pomoc dla oracle1 przez proxy), WIG (pomoc dla oracle1) | 0 | 6 min, zablokowany na WLO |
| **northflank1** | WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WCY (pomoc dla oracle3 przez proxy), WLO (pomoc dla northflank2 przez proxy), WML (pomoc dla oracle1 przez proxy) | 0 | 6 min |
| **northflank2** | WLO przez proxy, WIM (pomoc dla oracle3), WCY (pomoc dla oracle3 przez proxy), WML (pomoc dla oracle1 przez proxy) | 0 | 6 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank2 | 56 | 0 | z pomocą northflank1, przez proxy (pula) na northflank1, northflank2, blokada dla oracle1, oracle2, oracle3 |
| WEL | oracle3 | 110 | 0 | z pomocą oracle1, oracle2 |
| WIM | oracle3 | 39 | 0 | z pomocą oracle2, northflank1, northflank2 |
| IOE | oracle1 | 9 | 0 | z pomocą oracle2, oracle3, northflank1 |
| WCY | oracle3 | 93 | 0 | z pomocą oracle2, oracle1, northflank2, northflank1, przez proxy (pula) na northflank1, northflank2, bez planu na ten semestr: 51 |
| WML | oracle1 | 78 | 0 | z pomocą northflank2, oracle2, northflank1, oracle3, przez proxy (pula) na northflank1, northflank2, oracle2, oracle3, przez Tor na oracle1 |
| WTC | oracle3 | 13 | 0 | przez Tor na oracle3, blokada dla oracle1, oracle2 |
| WIG | oracle1 | 26 | 0 | z pomocą oracle2, oracle3 |

</details>

<details>
<summary><b>29 lis · 15:23</b> · Bez zmian · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Sprawdzono wszystkie wydziały, żaden plan się nie zmienił. Przebieg uruchomiony ręcznie [#282](https://github.com/kilerdevs/PlanWAT/actions/runs/46272524120), od planu do raportu 10 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WML przez Tor, WEL (pomoc dla oracle3), WIM (pomoc dla oracle3), WCY (pomoc dla oracle3), WLO (pomoc dla northflank1 przez Tor) | 0 | 8 min, zablokowany na WTC |
| **oracle2** | WIM (pomoc dla oracle3), WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), WIG (pomoc dla oracle1), WML (pomoc dla oracle1 przez proxy), WLO (pomoc dla northflank1 przez proxy) | 0 | 8 min, zablokowany na WTC |
| **oracle3** | WCY, WEL, WIM, WTC przez Tor, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WML (pomoc dla oracle1 przez Tor) | 0 | 8 min |
| **northflank1** | WLO przez Tor, WIM (pomoc dla oracle3), WIG (pomoc dla oracle1), WML (pomoc dla oracle1 przez proxy) | 0 | 8 min |
| **northflank2** | WIM (pomoc dla oracle3), WCY (pomoc dla oracle3 przez proxy), WIG (pomoc dla oracle1), WLO (pomoc dla northflank1 przez proxy) | 0 | 8 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank1 | 75 | 0 | z pomocą oracle2, oracle1, northflank2, przez proxy (pula) na northflank2, oracle2, przez Tor na northflank1, oracle1 |
| WEL | oracle3 | 95 | 0 | z pomocą oracle2, oracle1 |
| WIM | oracle3 | 50 | 0 | z pomocą oracle2, oracle1, northflank1, northflank2 |
| IOE | oracle1 | 6 | 0 | z pomocą oracle3 |
| WCY | oracle3 | 55 | 0 | z pomocą northflank2, oracle2, oracle1, przez proxy (pula) na northflank2, bez planu na ten semestr: 51 |
| WML | oracle1 | 103 | 0 | z pomocą oracle3, oracle2, northflank1, przez proxy (pula) na northflank1, oracle2, przez Tor na oracle1, oracle3 |
| WTC | oracle3 | 10 | 0 | przez Tor na oracle3, blokada dla oracle1, oracle2 |
| WIG | oracle1 | 32 | 0 | z pomocą northflank1, oracle3, northflank2, oracle2 |

</details>

<details>
<summary><b>29 lis · 13:23</b> · Bez zmian · plebania · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Sprawdzono wszystkie wydziały, żaden plan się nie zmienił. Przebieg uruchomiony ręcznie [#280](https://github.com/kilerdevs/PlanWAT/actions/runs/46261973891), od planu do raportu 11 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **plebania** | WEL, WLO, WML, WTC, WCY (pomoc dla oracle2), WIG (pomoc dla oracle1) | 0 | 10 min |
| **oracle1** | IOE, WIG, WCY (pomoc dla oracle2), WEL (pomoc dla plebania) | 0 | 10 min, zablokowany na WTC, WLO, WML |
| **oracle2** | WCY, WIM, IOE (pomoc dla oracle1), WEL (pomoc dla plebania) | 0 | 11 min, zablokowany na WML, WTC, WLO |
| **oracle3** | WIM (pomoc dla oracle2), WCY (pomoc dla oracle2), WEL (pomoc dla plebania) | 0 | 10 min, zablokowany na WLO, WML, WTC |
| **northflank1** | WIM (pomoc dla oracle2), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1) | 0 | 10 min |
| **northflank2** | WIM (pomoc dla oracle2), IOE (pomoc dla oracle1), WCY (pomoc dla oracle2 przez Tor) | 0 | 10 min |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | plebania | 58 | 0 | blokada dla oracle1, oracle2, oracle3 |
| WEL | plebania | 110 | 0 | z pomocą oracle1, oracle2, oracle3 |
| WIM | oracle2 | 46 | 0 | z pomocą northflank2, northflank1, oracle3 |
| IOE | oracle1 | 9 | 0 | z pomocą northflank1, oracle2, northflank2 |
| WCY | oracle2 | 97 | 0 | z pomocą oracle3, oracle1, plebania, northflank2, przez Tor na northflank2, bez planu na ten semestr: 51 |
| WML | plebania | 78 | 0 | blokada dla oracle1, oracle2, oracle3 |
| WTC | plebania | 13 | 0 | blokada dla oracle1, oracle2, oracle3 |
| WIG | oracle1 | 20 | 0 | z pomocą plebania, northflank1 |

</details>

<details>
<summary><b>29 lis · 11:23</b> · Zmiany w 7 planach · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Pobrano nowe wersje 7 planów. Przebieg uruchomiony ręcznie [#279](https://github.com/kilerdevs/PlanWAT/actions/runs/46252045768), od planu do raportu 7 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WML przez proxy, WEL (pomoc dla oracle2) | 0 | 6 min, zablokowany na WLO, WTC |
| **oracle2** | WCY, WEL, WIM, WIG (pomoc dla oracle1), WML (pomoc dla oracle1 przez Tor), WLO (pomoc dla northflank1 przez Tor) | 1 | 6 min, zablokowany na WTC |
| **oracle3** | WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), IOE (pomoc dla oracle1), WML (pomoc dla oracle1 przez Tor) | 2 | 6 min, zablokowany na WLO, WTC |
| **northflank1** | WLO przez Tor, WIM (pomoc dla oracle2), WCY (pomoc dla oracle2 przez Tor), IOE (pomoc dla oracle1), WML (pomoc dla oracle1 przez Tor) | 2 | 6 min |
| **northflank2** | WTC przez Tor, WIM (pomoc dla oracle2), WCY (pomoc dla oracle2 przez Tor), WIG (pomoc dla oracle1), WML (pomoc dla oracle1 przez Tor), WLO (pomoc dla northflank1 przez Tor) | 2 | 7 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank1 | 73 | 0 | z pomocą oracle2, northflank2, przez Tor na northflank1, northflank2, oracle2, blokada dla oracle1, oracle3 |
| WEL | oracle2 | 95 | 0 | z pomocą oracle1, oracle3 |
| WIM | oracle2 | 53 | 7 | z pomocą oracle3, northflank1, northflank2 |
| IOE | oracle1 | 6 | 0 | z pomocą oracle3, northflank1 |
| WCY | oracle2 | 55 | 0 | z pomocą northflank1, northflank2, oracle3, przez Tor na northflank1, northflank2, bez planu na ten semestr: 51 |
| WML | oracle1 | 103 | 0 | z pomocą northflank1, northflank2, oracle2, oracle3, przez proxy (pula) na oracle1, przez Tor na northflank1, northflank2, oracle2, oracle3 |
| WTC | northflank2 | 10 | 0 | przez Tor na northflank2, blokada dla oracle1, oracle2, oracle3 |
| WIG | oracle1 | 26 | 0 | z pomocą oracle2, northflank2 |

</details>

<details>
<summary><b>29 lis · 09:23</b> · Zmiany w 3 planach · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Pobrano nowe wersje 3 planów. Przebieg uruchomiony ręcznie [#278](https://github.com/kilerdevs/PlanWAT/actions/runs/46242334253), od planu do raportu 7 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WML przez Tor, WTC przez Tor, WCY (pomoc dla oracle2), WEL (pomoc dla oracle3) | 0 | 6 min, zablokowany na WLO |
| **oracle2** | WCY, WEL (pomoc dla oracle3), WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WML (pomoc dla oracle1 przez Tor), WIG (pomoc dla oracle1) | 0 | 6 min, zablokowany na WTC, WLO |
| **oracle3** | WEL, WIM, WCY (pomoc dla oracle2), IOE (pomoc dla oracle1) | 0 | 6 min, zablokowany na WML, WTC, WLO |
| **northflank1** | WLO przez proxy, WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WCY (pomoc dla oracle2 przez Tor), WML (pomoc dla oracle1 przez Tor) | 2 | 6 min |
| **northflank2** | WIM (pomoc dla oracle3), WCY (pomoc dla oracle2 przez Tor), WIG (pomoc dla oracle1), WLO (pomoc dla northflank1 przez proxy) | 1 | 6 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank1 | 58 | 0 | z pomocą northflank2, przez proxy (pula) na northflank1, northflank2, blokada dla oracle1, oracle2, oracle3 |
| WEL | oracle3 | 110 | 0 | z pomocą oracle2, oracle1 |
| WIM | oracle3 | 39 | 3 | z pomocą northflank2, oracle2, northflank1 |
| IOE | oracle1 | 9 | 0 | z pomocą oracle3, oracle2, northflank1 |
| WCY | oracle2 | 97 | 0 | z pomocą oracle3, northflank1, oracle1, northflank2, przez Tor na northflank1, northflank2, bez planu na ten semestr: 51 |
| WML | oracle1 | 78 | 0 | z pomocą northflank1, oracle2, przez Tor na northflank1, oracle1, oracle2, blokada dla oracle3 |
| WTC | oracle1 | 13 | 0 | przez Tor na oracle1, blokada dla oracle2, oracle3 |
| WIG | oracle1 | 23 | 0 | z pomocą oracle2, northflank1, northflank2 |

</details>

<details>
<summary><b>29 lis · 07:23</b> · Bez zmian · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Sprawdzono wszystkie wydziały, żaden plan się nie zmienił. Przebieg uruchomiony ręcznie [#277](https://github.com/kilerdevs/PlanWAT/actions/runs/46233226676), od planu do raportu 7 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WCY (pomoc dla oracle3), WEL (pomoc dla oracle3), WML (pomoc dla oracle3 przez proxy), WLO (pomoc dla northflank1 przez proxy) | 0 | 6 min, zablokowany na WTC |
| **oracle2** | WEL (pomoc dla oracle3), WIM (pomoc dla oracle3), WCY (pomoc dla oracle3), WIG (pomoc dla oracle1), WML (pomoc dla oracle3 przez proxy) | 0 | 6 min, zablokowany na WTC |
| **oracle3** | WCY, WEL, WIM, WML przez Tor, WTC przez Tor, IOE (pomoc dla oracle1) | 0 | 6 min |
| **northflank1** | WLO przez proxy, WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WML (pomoc dla oracle3 przez proxy) | 0 | 6 min |
| **northflank2** | WIM (pomoc dla oracle3), WIG (pomoc dla oracle1), WML (pomoc dla oracle3 przez proxy), WLO (pomoc dla northflank1 przez proxy) | 0 | 6 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank1 | 73 | 0 | z pomocą oracle1, northflank2, przez proxy (pula) na northflank1, northflank2, oracle1 |
| WEL | oracle3 | 95 | 0 | z pomocą oracle2, oracle1 |
| WIM | oracle3 | 50 | 0 | z pomocą oracle2, northflank1, northflank2 |
| IOE | oracle1 | 6 | 0 | z pomocą northflank1, oracle3 |
| WCY | oracle3 | 60 | 0 | z pomocą oracle2, oracle1, blokada dla northflank2, bez planu na ten semestr: 51 |
| WML | oracle3 | 103 | 0 | z pomocą northflank1, oracle1, oracle2, northflank2, przez proxy (pula) na northflank1, northflank2, oracle1, oracle2, przez Tor na oracle3 |
| WTC | oracle3 | 10 | 0 | przez Tor na oracle3, blokada dla oracle1, oracle2 |
| WIG | oracle1 | 26 | 0 | z pomocą oracle2, northflank2 |

</details>

<details>
<summary><b>29 lis · 05:23</b> · Bez zmian · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Sprawdzono wszystkie wydziały, żaden plan się nie zmienił. Przebieg uruchomiony ręcznie [#276](https://github.com/kilerdevs/PlanWAT/actions/runs/46224554820), od planu do raportu 7 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WEL (pomoc dla oracle3), WCY (pomoc dla oracle3) | 0 | 6 min, zablokowany na WLO |
| **oracle2** | WML przez proxy, WEL (pomoc dla oracle3), WIM (pomoc dla oracle3), WCY (pomoc dla oracle3), IOE (pomoc dla oracle1), WTC (pomoc dla northflank2 przez proxy), WIG (pomoc dla oracle1) | 0 | 6 min, zablokowany na WLO |
| **oracle3** | WCY, WEL, WIM, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WML (pomoc dla oracle2 przez proxy) | 0 | 6 min, zablokowany na WLO |
| **northflank1** | WLO przez proxy, WCY (pomoc dla oracle3 przez proxy), WML (pomoc dla oracle2 przez proxy), WIG (pomoc dla oracle1) | 0 | 5 min |
| **northflank2** | WTC przez proxy, WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WCY (pomoc dla oracle3 przez proxy), WML (pomoc dla oracle2 przez proxy), WLO (pomoc dla northflank1 przez proxy) | 0 | 6 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank1 | 58 | 0 | z pomocą northflank2, przez proxy (pula) na northflank1, northflank2, blokada dla oracle1, oracle2, oracle3 |
| WEL | oracle3 | 110 | 0 | z pomocą oracle2, oracle1 |
| WIM | oracle3 | 39 | 0 | z pomocą oracle2, northflank2 |
| IOE | oracle1 | 9 | 0 | z pomocą northflank2, oracle3, oracle2 |
| WCY | oracle3 | 94 | 0 | z pomocą northflank1, oracle2, northflank2, oracle1, przez proxy (pula) na northflank1, northflank2, bez planu na ten semestr: 51 |
| WML | oracle2 | 78 | 0 | z pomocą oracle3, northflank1, northflank2, przez proxy (pula) na northflank1, northflank2, oracle2, oracle3, blokada dla oracle1 |
| WTC | northflank2 | 13 | 0 | z pomocą oracle2, przez proxy (pula) na northflank2, oracle2 |
| WIG | oracle1 | 29 | 0 | z pomocą northflank1, oracle3, oracle2 |

</details>

<details>
<summary><b>29 lis · 03:23</b> · Bez zmian · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Sprawdzono wszystkie wydziały, żaden plan się nie zmienił. Przebieg uruchomiony ręcznie [#274](https://github.com/kilerdevs/PlanWAT/actions/runs/46215531627), od planu do raportu 6 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WCY (pomoc dla oracle3), WEL (pomoc dla oracle3), WML (pomoc dla oracle3 przez proxy) | 0 | 6 min |
| **oracle2** | WTC przez proxy, WIM (pomoc dla oracle3), WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WML (pomoc dla oracle3 przez proxy) | 0 | 6 min |
| **oracle3** | WCY, WEL, WIM, WML przez proxy, WIG (pomoc dla oracle1) | 0 | 5 min |
| **northflank1** | WIM (pomoc dla oracle3), WCY (pomoc dla oracle3 przez proxy), WIG (pomoc dla oracle1), WTC (pomoc dla oracle2 przez proxy), WML (pomoc dla oracle3 przez proxy), WLO (pomoc dla northflank2 przez proxy) | 0 | 6 min |
| **northflank2** | WLO przez proxy, WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WCY (pomoc dla oracle3 przez proxy), WIG (pomoc dla oracle1), WML (pomoc dla oracle3 przez proxy) | 0 | 5 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank2 | 73 | 0 | z pomocą northflank1, przez proxy (pula) na northflank1, northflank2 |
| WEL | oracle3 | 95 | 0 | z pomocą oracle1, oracle2 |
| WIM | oracle3 | 50 | 0 | z pomocą northflank1, oracle2, northflank2 |
| IOE | oracle1 | 6 | 0 | z pomocą northflank2, oracle2 |
| WCY | oracle3 | 55 | 0 | z pomocą northflank1, oracle2, northflank2, oracle1, przez proxy (pula) na northflank1, northflank2, bez planu na ten semestr: 51 |
| WML | oracle3 | 103 | 0 | z pomocą oracle2, northflank2, northflank1, oracle1, przez proxy (pula) na northflank1, northflank2, oracle1, oracle2, oracle3 |
| WTC | oracle2 | 10 | 0 | z pomocą northflank1, przez proxy (pula) na northflank1, oracle2 |
| WIG | oracle1 | 23 | 0 | z pomocą oracle3, northflank1, oracle2, northflank2 |

</details>

<details>
<summary><b>29 lis · 01:23</b> · Bez zmian · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Sprawdzono wszystkie wydziały, żaden plan się nie zmienił. Przebieg uruchomiony ręcznie [#273](https://github.com/kilerdevs/PlanWAT/actions/runs/46206113190), od planu do raportu 7 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WML przez proxy, WTC, WEL (pomoc dla oracle3), WCY (pomoc dla oracle3) | 0 | 6 min, zablokowany na WLO |
| **oracle2** | WIM (pomoc dla oracle3), WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), IOE (pomoc dla oracle1), WTC (pomoc dla oracle1 przez proxy), WIG (pomoc dla oracle1), WML (pomoc dla oracle1 przez proxy) | 0 | 6 min, zablokowany na WLO |
| **oracle3** | WCY, WEL, WIM, IOE (pomoc dla oracle1), WTC (pomoc dla oracle1 przez proxy), WIG (pomoc dla oracle1), WML (pomoc dla oracle1 przez proxy) | 0 | 6 min, zablokowany na WLO |
| **northflank1** | WIM (pomoc dla oracle3), WCY (pomoc dla oracle3 przez proxy), WTC (pomoc dla oracle1 przez proxy), WLO (pomoc dla northflank2 przez proxy), WML (pomoc dla oracle1 przez proxy) | 0 | 6 min |
| **northflank2** | WLO przez proxy, WIM (pomoc dla oracle3), WCY (pomoc dla oracle3 przez proxy), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WML (pomoc dla oracle1 przez proxy) | 0 | 6 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank2 | 60 | 0 | z pomocą northflank1, przez proxy (pula) na northflank1, northflank2, blokada dla oracle1, oracle2, oracle3 |
| WEL | oracle3 | 110 | 0 | z pomocą oracle1, oracle2 |
| WIM | oracle3 | 39 | 0 | z pomocą oracle2, northflank2, northflank1 |
| IOE | oracle1 | 9 | 0 | z pomocą oracle3, oracle2, northflank2 |
| WCY | oracle3 | 97 | 0 | z pomocą northflank1, oracle2, northflank2, oracle1, przez proxy (pula) na northflank1, northflank2, bez planu na ten semestr: 51 |
| WML | oracle1 | 78 | 0 | z pomocą oracle2, oracle3, northflank2, northflank1, przez proxy (pula) na northflank1, northflank2, oracle1, oracle2, oracle3 |
| WTC | oracle1 | 13 | 0 | z pomocą oracle2, oracle3, northflank1, przez proxy (pula) na northflank1, oracle2, oracle3 |
| WIG | oracle1 | 22 | 0 | z pomocą oracle2, northflank2, oracle3 |

</details>
