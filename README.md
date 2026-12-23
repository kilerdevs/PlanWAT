# Odświeżanie planów: ostatnie przebiegi

> [!WARNING]
> **Ostatni przebieg: sprawdzono 7 z 8 wydziałów.** 23 gru 2026 · 13:23 · **oracle1** · **oracle2** · **oracle3** · **northflank1** · **northflank2** · ~~plebania~~ · 16 min · [przebieg #633](https://github.com/kilerdevs/PlanWAT/actions/runs/51331241439)
> Nie wszystko zostało sprawdzone (WML). Zostają poprzednie plany, resztę dokończy następny przebieg.

Ostatnie 10 przebiegów workflow „Refresh timetables”, od najnowszego, w czasie warszawskim. Przekreślony serwer był wtedy wyłączony. Ten plik pisze sam przebieg (`tools/refresh/runs.py`, opis w [docs/REFRESH.md](https://github.com/kilerdevs/PlanWAT/blob/master/docs/REFRESH.md)). Ta sama lista jest na stronie: [https://kilerdevs.github.io/PlanWAT/stan/](https://kilerdevs.github.io/PlanWAT/stan/).

| Kiedy | Wynik | Serwery | Sprawdzono | Czas | Przebieg |
|---|---|---|--:|--:|---|
| 23 gru · 13:23 | Sprawdzono 7 z 8 wydziałów | **oracle1** (IOE, WIG, WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), WLO (pomoc dla oracle2 przez proxy)) · **oracle2** (WLO przez proxy, WIM (pomoc dla oracle3), WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), WIG (pomoc dla oracle1), WTC (pomoc dla oracle3 przez proxy)) · **oracle3** (WCY, WEL, WIM, WTC przez proxy, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WLO (pomoc dla oracle2 przez proxy)) · **northflank1** (WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG) · **northflank2** (WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG) · ~~plebania~~ | 475 | 16 min | [#633](https://github.com/kilerdevs/PlanWAT/actions/runs/51331241439) |
| 23 gru · 11:23 | Zmiany w 5 planach | **oracle1** (IOE, WIG, WEL (pomoc dla oracle3), WCY (pomoc dla oracle3)) · **oracle2** (WTC przez proxy, WEL (pomoc dla oracle3), WIM (pomoc dla oracle3), WCY (pomoc dla oracle3), WIG (pomoc dla oracle1)) · **oracle3** (WCY, WEL, WIM, IOE (pomoc dla oracle1), WTC (pomoc dla oracle2 przez proxy), WIG (pomoc dla oracle1)) · **northflank1** (WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG) · **northflank2** (WLO przez Tor, WML przez Tor, WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WCY (pomoc dla oracle3 przez Tor), WTC (pomoc dla oracle2 przez proxy)) · ~~plebania~~ | 473 | 19 min | [#631](https://github.com/kilerdevs/PlanWAT/actions/runs/51308515093) |
| 23 gru · 09:23 | Zmiany w 2 planach | **oracle1** (IOE, WIG, WCY (pomoc dla oracle3), WEL (pomoc dla oracle3)) · **oracle2** (WTC przez Tor, WIM (pomoc dla oracle3), WCY (pomoc dla oracle3), WEL (pomoc dla oracle3), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1)) · **oracle3** (WCY, WEL, WIM, IOE (pomoc dla oracle1), WTC (pomoc dla oracle2 przez Tor)) · **northflank1** (WLO przez Tor, WML przez Tor, IOE (pomoc dla oracle1), WIM (pomoc dla oracle3), WIG (pomoc dla oracle1)) · **northflank2** (WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG) · ~~plebania~~ | 562 | 16 min | [#630](https://github.com/kilerdevs/PlanWAT/actions/runs/51285776785) |
| 23 gru · 07:23 | Zmiana w 1 planie | **oracle1** (IOE, WIG, WCY (pomoc dla oracle2), WEL (pomoc dla oracle2)) · **oracle2** (WCY, WEL, WIM, WTC (pomoc dla oracle3 przez proxy), WIG (pomoc dla oracle1)) · **oracle3** (WTC przez proxy, WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), WIG (pomoc dla oracle1)) · **northflank1** (WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG) · **northflank2** (WLO przez Tor, WIM (pomoc dla oracle2), IOE (pomoc dla oracle1), WCY (pomoc dla oracle2 przez Tor), WIG (pomoc dla oracle1), WTC (pomoc dla oracle3 przez proxy), WML (pomoc dla northflank1 przez proxy)) · ~~plebania~~ | 478 | 21 min | [#629](https://github.com/kilerdevs/PlanWAT/actions/runs/51265213447) |
| 23 gru · 05:23 | Zmiany w 2 planach | **oracle1** (IOE, WIG, WEL (pomoc dla oracle2), WCY (pomoc dla oracle2)) · **oracle2** (WCY, WEL, WIM, WTC (pomoc dla oracle3 przez proxy), WIG (pomoc dla oracle1)) · **oracle3** (WTC przez proxy, WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1)) · **northflank1** (WLO przez Tor, WIM (pomoc dla oracle2), IOE (pomoc dla oracle1)) · **northflank2** (WML przez Tor, IOE (pomoc dla oracle1), WCY (pomoc dla oracle2 przez Tor), WTC (pomoc dla oracle3 przez proxy), WIG (pomoc dla oracle1), WLO (pomoc dla northflank1 przez Tor)) · ~~plebania~~ | 537 | 11 min | [#628](https://github.com/kilerdevs/PlanWAT/actions/runs/51246394776) |
| 23 gru · 03:23 | Zmiany w 3 planach | **oracle1** (IOE, WIG, WTC, WEL (pomoc dla oracle3), WCY (pomoc dla oracle3)) · **oracle2** (WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1)) · **oracle3** (WCY, WEL, WIM, WTC (pomoc dla oracle1 przez proxy), WIG (pomoc dla oracle1)) · **northflank1** (WIM (pomoc dla oracle3), WCY (pomoc dla oracle3 przez Tor), WML (pomoc dla northflank2 przez Tor), WTC (pomoc dla oracle1 przez Tor), WIG (pomoc dla oracle1), WLO (pomoc dla northflank2 przez Tor)) · **northflank2** (WLO przez Tor, WML przez Tor, WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WCY (pomoc dla oracle3 przez Tor), WTC (pomoc dla oracle1 przez Tor)) · ~~plebania~~ | 498 | 9 min | [#626](https://github.com/kilerdevs/PlanWAT/actions/runs/51227488031) |
| 23 gru · 01:23 | Zmiany w 3 planach | **oracle1** (IOE, WIG, WEL (pomoc dla oracle3), WCY (pomoc dla oracle3)) · **oracle2** (WTC przez proxy, WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1)) · **oracle3** (WCY, WEL, WIM, IOE (pomoc dla oracle1), WTC (pomoc dla oracle2 przez proxy)) · **northflank1** (WLO przez Tor, WML przez Tor, WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WCY (pomoc dla oracle3 przez Tor), WIG (pomoc dla oracle1)) · **northflank2** · ~~plebania~~ | 532 | 12 min | [#625](https://github.com/kilerdevs/PlanWAT/actions/runs/51207518432) |
| 22 gru · 23:23 | Zmiany w 2 planach | **oracle1** (IOE, WIG, WEL (pomoc dla oracle3), WCY (pomoc dla oracle3)) · **oracle2** (WIM (pomoc dla oracle3), WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1)) · **oracle3** (WCY, WEL, WIM, WTC przez Tor, WIG (pomoc dla oracle1)) · **northflank1** (WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WCY (pomoc dla oracle3 przez Tor), WIG (pomoc dla oracle1), WLO (pomoc dla northflank2 przez Tor), WML (pomoc dla northflank2 przez Tor)) · **northflank2** (WLO przez Tor, WML przez Tor, WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WCY (pomoc dla oracle3 przez Tor)) · ~~plebania~~ | 509 | 11 min | [#624](https://github.com/kilerdevs/PlanWAT/actions/runs/51185499991) |
| 22 gru · 21:23 | Zmiana w 1 planie | **oracle1** (IOE, WIG, WTC, WCY (pomoc dla oracle2), WEL (pomoc dla oracle2), WLO (pomoc dla northflank2 przez proxy)) · **oracle2** (WCY, WEL, WIM, WIG (pomoc dla oracle1), WTC (pomoc dla oracle1 przez proxy), WLO (pomoc dla northflank2 przez proxy)) · **oracle3** (WEL (pomoc dla oracle2), WIM (pomoc dla oracle2), WCY (pomoc dla oracle2), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WTC (pomoc dla oracle1 przez proxy), WLO (pomoc dla northflank2 przez proxy)) · **northflank1** (WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG) · **northflank2** (WLO przez proxy, IOE (pomoc dla oracle1), WIM (pomoc dla oracle2), WCY (pomoc dla oracle2 przez Tor), WIG (pomoc dla oracle1), WML (pomoc dla northflank1 przez Tor)) · ~~plebania~~ | 543 | 22 min | [#622](https://github.com/kilerdevs/PlanWAT/actions/runs/51160798729) |
| 22 gru · 19:23 | Zmiany w 18 planach | **oracle1** (IOE, WIG, WEL (pomoc dla oracle3)) · **oracle2** (WIM (pomoc dla oracle3), WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), IOE (pomoc dla oracle1), WTC (pomoc dla northflank2 przez proxy)) · **oracle3** (WCY, WEL, WIM, WIG (pomoc dla oracle1), WTC (pomoc dla northflank2 przez proxy)) · **northflank1** (WIM (pomoc dla oracle3), WCY (pomoc dla oracle3 przez Tor), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WLO (pomoc dla northflank2 przez Tor), WML (pomoc dla northflank2 przez Tor)) · **northflank2** (WLO przez Tor, WML przez Tor, WTC przez proxy, WIM (pomoc dla oracle3), WCY (pomoc dla oracle3 przez Tor), IOE (pomoc dla oracle1)) · ~~plebania~~ | 509 | 14 min | [#621](https://github.com/kilerdevs/PlanWAT/actions/runs/51135126359) |

## Szczegóły

<details>
<summary><b>23 gru · 13:23</b> · Sprawdzono 7 z 8 wydziałów · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Nie wszystko zostało sprawdzone (WML). Zostają poprzednie plany, resztę dokończy następny przebieg. Przebieg uruchomiony ręcznie [#633](https://github.com/kilerdevs/PlanWAT/actions/runs/51331241439), od planu do raportu 16 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), WLO (pomoc dla oracle2 przez proxy) | 0 | 11 min, zablokowany na WML |
| **oracle2** | WLO przez proxy, WIM (pomoc dla oracle3), WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), WIG (pomoc dla oracle1), WTC (pomoc dla oracle3 przez proxy) | 4 | 11 min, zablokowany na WML |
| **oracle3** | WCY, WEL, WIM, WTC przez proxy, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WLO (pomoc dla oracle2 przez proxy) | 1 | 11 min, zablokowany na WML |
| **northflank1** | WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG | 0 | brak raportu |
| **northflank2** | WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG | 0 | brak raportu |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | oracle2 | 60 | 0 | z pomocą oracle3, oracle1, przez proxy (pula) na oracle1, oracle2, oracle3 |
| WEL | oracle3 | 202 | 1 | z pomocą oracle2, oracle1 |
| WIM | oracle3 | 46 | 0 | z pomocą northflank1, oracle2, northflank2 |
| IOE | oracle1 | 9 | 0 | z pomocą northflank2, northflank1, oracle3 |
| WCY | oracle3 | 118 | 1 | z pomocą oracle2, northflank2, oracle1, przez Tor na northflank2, bez planu na ten semestr: 51 |
| WML | northflank1 | – | – | blokada dla oracle1, oracle2, oracle3, brak danych z tego przebiegu |
| WTC | oracle3 | 17 | 3 | z pomocą oracle2, przez proxy (pula) na oracle2, oracle3, blokada dla northflank1, odrzucone strony: 2 |
| WIG | oracle1 | 23 | 0 | z pomocą oracle3, oracle2, northflank2 |

</details>

<details>
<summary><b>23 gru · 11:23</b> · Zmiany w 5 planach · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Pobrano nowe wersje 5 planów. Przebieg uruchomiony ręcznie [#631](https://github.com/kilerdevs/PlanWAT/actions/runs/51308515093), od planu do raportu 19 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WEL (pomoc dla oracle3), WCY (pomoc dla oracle3) | 0 | 9 min, zablokowany na WLO, WML |
| **oracle2** | WTC przez proxy, WEL (pomoc dla oracle3), WIM (pomoc dla oracle3), WCY (pomoc dla oracle3), WIG (pomoc dla oracle1) | 3 | 15 min, zablokowany na WLO, WML |
| **oracle3** | WCY, WEL, WIM, IOE (pomoc dla oracle1), WTC (pomoc dla oracle2 przez proxy), WIG (pomoc dla oracle1) | 0 | 10 min, zablokowany na WML, WLO |
| **northflank1** | WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG | 0 | brak raportu |
| **northflank2** | WLO przez Tor, WML przez Tor, WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WCY (pomoc dla oracle3 przez Tor), WTC (pomoc dla oracle2 przez proxy) | 2 | 15 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank2 | 74 | 0 | przez Tor na northflank2, blokada dla northflank1, oracle1, oracle2, oracle3 |
| WEL | oracle3 | 136 | 1 | z pomocą oracle1, oracle2 |
| WIM | oracle3 | 56 | 0 | z pomocą northflank1, oracle2, northflank2 |
| IOE | oracle1 | 6 | 0 | z pomocą oracle3, northflank2 |
| WCY | oracle3 | 75 | 1 | z pomocą northflank2, oracle2, oracle1, przez Tor na northflank2, blokada dla northflank1, bez planu na ten semestr: 51 |
| WML | northflank2 | 99 | 2 | przez Tor na northflank2, blokada dla northflank1, oracle1, oracle2, oracle3 |
| WTC | oracle2 | 12 | 1 | z pomocą oracle3, northflank2, przez proxy (pula) na northflank2, oracle2, oracle3, odrzucone strony: 2 |
| WIG | oracle1 | 15 | 0 | z pomocą oracle2, oracle3 |

</details>

<details>
<summary><b>23 gru · 09:23</b> · Zmiany w 2 planach · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Pobrano nowe wersje 2 planów. Przebieg uruchomiony ręcznie [#630](https://github.com/kilerdevs/PlanWAT/actions/runs/51285776785), od planu do raportu 16 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WCY (pomoc dla oracle3), WEL (pomoc dla oracle3) | 0 | 9 min, zablokowany na WLO, WML |
| **oracle2** | WTC przez Tor, WIM (pomoc dla oracle3), WCY (pomoc dla oracle3), WEL (pomoc dla oracle3), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1) | 2 | 9 min, zablokowany na WLO, WML |
| **oracle3** | WCY, WEL, WIM, IOE (pomoc dla oracle1), WTC (pomoc dla oracle2 przez Tor) | 0 | 9 min, zablokowany na WML, WLO |
| **northflank1** | WLO przez Tor, WML przez Tor, IOE (pomoc dla oracle1), WIM (pomoc dla oracle3), WIG (pomoc dla oracle1) | 0 | 10 min, zablokowany na WTC |
| **northflank2** | WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG | 0 | brak raportu |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank1 | 92 | 0 | przez Tor na northflank1, blokada dla oracle1, oracle2, oracle3 |
| WEL | oracle3 | 190 | 1 | z pomocą oracle2, oracle1 |
| WIM | oracle3 | 42 | 0 | z pomocą northflank1, northflank2, oracle2 |
| IOE | oracle1 | 12 | 0 | z pomocą oracle3, northflank1, oracle2 |
| WCY | oracle3 | 121 | 1 | z pomocą oracle2, oracle1, bez planu na ten semestr: 51 |
| WML | northflank1 | 65 | 0 | przez Tor na northflank1, blokada dla oracle1, oracle2, oracle3 |
| WTC | oracle2 | 16 | 0 | z pomocą oracle3, przez Tor na oracle2, oracle3, blokada dla northflank1, odrzucone strony: 2 |
| WIG | oracle1 | 24 | 0 | z pomocą northflank1, oracle2 |

</details>

<details>
<summary><b>23 gru · 07:23</b> · Zmiana w 1 planie · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Pobrano nową wersję 1 planu. Przebieg uruchomiony ręcznie [#629](https://github.com/kilerdevs/PlanWAT/actions/runs/51265213447), od planu do raportu 21 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WCY (pomoc dla oracle2), WEL (pomoc dla oracle2) | 0 | 8 min, zablokowany na WML, WLO |
| **oracle2** | WCY, WEL, WIM, WTC (pomoc dla oracle3 przez proxy), WIG (pomoc dla oracle1) | 0 | 8 min, zablokowany na WML, WLO |
| **oracle3** | WTC przez proxy, WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), WIG (pomoc dla oracle1) | 1 | 8 min, zablokowany na WML, WLO |
| **northflank1** | WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG | 0 | brak raportu |
| **northflank2** | WLO przez Tor, WIM (pomoc dla oracle2), IOE (pomoc dla oracle1), WCY (pomoc dla oracle2 przez Tor), WIG (pomoc dla oracle1), WTC (pomoc dla oracle3 przez proxy), WML (pomoc dla northflank1 przez proxy) | 0 | 16 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank2 | 76 | 0 | z pomocą northflank1, przez Tor na northflank1, northflank2, blokada dla oracle1, oracle2, oracle3 |
| WEL | oracle2 | 140 | 1 | z pomocą oracle1, oracle3 |
| WIM | oracle2 | 50 | 0 | z pomocą oracle3, northflank1, northflank2, odrzucone strony: 1 |
| IOE | oracle1 | 6 | 0 | z pomocą northflank1, northflank2 |
| WCY | oracle2 | 74 | 0 | z pomocą northflank2, northflank1, oracle3, oracle1, przez Tor na northflank1, northflank2, bez planu na ten semestr: 45 |
| WML | northflank1 | 98 | 0 | z pomocą northflank2, przez proxy (pula) na northflank2, blokada dla oracle1, oracle2, oracle3 |
| WTC | oracle3 | 12 | 0 | z pomocą northflank2, oracle2, przez proxy (pula) na northflank2, oracle2, oracle3, odrzucone strony: 2 |
| WIG | oracle1 | 22 | 0 | z pomocą northflank2, oracle2, oracle3 |

</details>

<details>
<summary><b>23 gru · 05:23</b> · Zmiany w 2 planach · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Pobrano nowe wersje 2 planów. Przebieg uruchomiony ręcznie [#628](https://github.com/kilerdevs/PlanWAT/actions/runs/51246394776), od planu do raportu 11 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WEL (pomoc dla oracle2), WCY (pomoc dla oracle2) | 0 | 9 min, zablokowany na WLO, WML |
| **oracle2** | WCY, WEL, WIM, WTC (pomoc dla oracle3 przez proxy), WIG (pomoc dla oracle1) | 1 | 9 min, zablokowany na WML, WLO |
| **oracle3** | WTC przez proxy, WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1) | 0 | 10 min, zablokowany na WLO, WML |
| **northflank1** | WLO przez Tor, WIM (pomoc dla oracle2), IOE (pomoc dla oracle1) | 0 | 10 min |
| **northflank2** | WML przez Tor, IOE (pomoc dla oracle1), WCY (pomoc dla oracle2 przez Tor), WTC (pomoc dla oracle3 przez proxy), WIG (pomoc dla oracle1), WLO (pomoc dla northflank1 przez Tor) | 1 | 10 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank1 | 60 | 0 | z pomocą northflank2, przez Tor na northflank1, northflank2, blokada dla oracle1, oracle2, oracle3 |
| WEL | oracle2 | 196 | 0 | z pomocą oracle1, oracle3 |
| WIM | oracle2 | 39 | 0 | z pomocą oracle3, northflank1 |
| IOE | oracle1 | 9 | 0 | z pomocą oracle3, northflank1, northflank2 |
| WCY | oracle2 | 126 | 2 | z pomocą northflank2, oracle3, oracle1, przez Tor na northflank2, blokada dla northflank1, bez planu na ten semestr: 51 |
| WML | northflank2 | 73 | 0 | przez Tor na northflank2, blokada dla northflank1, oracle1, oracle2, oracle3 |
| WTC | oracle3 | 16 | 0 | z pomocą northflank2, oracle2, przez proxy (pula) na northflank2, oracle2, oracle3, blokada dla northflank1, odrzucone strony: 2 |
| WIG | oracle1 | 18 | 0 | z pomocą northflank2, oracle2, oracle3 |

</details>

<details>
<summary><b>23 gru · 03:23</b> · Zmiany w 3 planach · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Pobrano nowe wersje 3 planów. Przebieg uruchomiony ręcznie [#626](https://github.com/kilerdevs/PlanWAT/actions/runs/51227488031), od planu do raportu 9 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WTC, WEL (pomoc dla oracle3), WCY (pomoc dla oracle3) | 0 | 8 min, zablokowany na WLO, WML |
| **oracle2** | WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1) | 3 | 8 min, zablokowany na WLO, WML |
| **oracle3** | WCY, WEL, WIM, WTC (pomoc dla oracle1 przez proxy), WIG (pomoc dla oracle1) | 0 | 8 min, zablokowany na WML, WLO |
| **northflank1** | WIM (pomoc dla oracle3), WCY (pomoc dla oracle3 przez Tor), WML (pomoc dla northflank2 przez Tor), WTC (pomoc dla oracle1 przez Tor), WIG (pomoc dla oracle1), WLO (pomoc dla northflank2 przez Tor) | 0 | 8 min |
| **northflank2** | WLO przez Tor, WML przez Tor, WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WCY (pomoc dla oracle3 przez Tor), WTC (pomoc dla oracle1 przez Tor) | 0 | 8 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank2 | 74 | 0 | z pomocą northflank1, przez Tor na northflank1, northflank2, blokada dla oracle1, oracle2, oracle3 |
| WEL | oracle3 | 143 | 1 | z pomocą oracle1, oracle2 |
| WIM | oracle3 | 50 | 0 | z pomocą northflank1, northflank2, oracle2 |
| IOE | oracle1 | 6 | 0 | z pomocą northflank2, oracle2 |
| WCY | oracle3 | 103 | 2 | z pomocą oracle2, northflank2, northflank1, oracle1, przez Tor na northflank1, northflank2, bez planu na ten semestr: 51 |
| WML | northflank2 | 94 | 0 | z pomocą northflank1, przez Tor na northflank1, northflank2, blokada dla oracle1, oracle2, oracle3 |
| WTC | oracle1 | 12 | 0 | z pomocą northflank2, northflank1, oracle3, przez proxy (pula) na oracle3, przez Tor na northflank1, northflank2 |
| WIG | oracle1 | 16 | 0 | z pomocą oracle3, northflank1, oracle2 |

</details>

<details>
<summary><b>23 gru · 01:23</b> · Zmiany w 3 planach · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Pobrano nowe wersje 3 planów. Przebieg uruchomiony ręcznie [#625](https://github.com/kilerdevs/PlanWAT/actions/runs/51207518432), od planu do raportu 12 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WEL (pomoc dla oracle3), WCY (pomoc dla oracle3) | 1 | 9 min, zablokowany na WLO, WML |
| **oracle2** | WTC przez proxy, WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1) | 2 | 9 min, zablokowany na WLO, WML |
| **oracle3** | WCY, WEL, WIM, IOE (pomoc dla oracle1), WTC (pomoc dla oracle2 przez proxy) | 0 | 9 min, zablokowany na WML, WLO |
| **northflank1** | WLO przez Tor, WML przez Tor, WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WCY (pomoc dla oracle3 przez Tor), WIG (pomoc dla oracle1) | 0 | 10 min |
| **northflank2** |  | 0 | 2 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank1 | 66 | 0 | przez Tor na northflank1, blokada dla oracle1, oracle2, oracle3 |
| WEL | oracle3 | 188 | 1 | z pomocą oracle1, oracle2 |
| WIM | oracle3 | 40 | 0 | z pomocą oracle2, northflank1, odrzucone strony: 1 |
| IOE | oracle1 | 10 | 0 | z pomocą oracle2, northflank1, oracle3 |
| WCY | oracle3 | 120 | 2 | z pomocą oracle2, oracle1, northflank1, przez Tor na northflank1, bez planu na ten semestr: 51 |
| WML | northflank1 | 68 | 0 | przez Tor na northflank1, blokada dla oracle1, oracle2, oracle3 |
| WTC | oracle2 | 16 | 0 | z pomocą oracle3, przez proxy (pula) na oracle2, oracle3, odrzucone strony: 2 |
| WIG | oracle1 | 24 | 0 | z pomocą oracle2, northflank1 |

</details>

<details>
<summary><b>22 gru · 23:23</b> · Zmiany w 2 planach · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Pobrano nowe wersje 2 planów. Przebieg uruchomiony ręcznie [#624](https://github.com/kilerdevs/PlanWAT/actions/runs/51185499991), od planu do raportu 11 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WEL (pomoc dla oracle3), WCY (pomoc dla oracle3) | 0 | 9 min, zablokowany na WLO, WML, WTC |
| **oracle2** | WIM (pomoc dla oracle3), WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1) | 2 | 9 min, zablokowany na WLO, WTC, WML |
| **oracle3** | WCY, WEL, WIM, WTC przez Tor, WIG (pomoc dla oracle1) | 0 | 7 min, zablokowany na WML, WLO |
| **northflank1** | WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WCY (pomoc dla oracle3 przez Tor), WIG (pomoc dla oracle1), WLO (pomoc dla northflank2 przez Tor), WML (pomoc dla northflank2 przez Tor) | 0 | 10 min |
| **northflank2** | WLO przez Tor, WML przez Tor, WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WCY (pomoc dla oracle3 przez Tor) | 0 | 10 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank2 | 85 | 0 | z pomocą northflank1, przez Tor na northflank1, northflank2, blokada dla oracle1, oracle2, oracle3 |
| WEL | oracle3 | 143 | 1 | z pomocą oracle2, oracle1 |
| WIM | oracle3 | 53 | 0 | z pomocą northflank1, northflank2, oracle2 |
| IOE | oracle1 | 8 | 0 | z pomocą northflank2, northflank1, oracle2 |
| WCY | oracle3 | 80 | 1 | z pomocą northflank2, oracle2, northflank1, oracle1, przez Tor na northflank1, northflank2, bez planu na ten semestr: 48 |
| WML | northflank2 | 107 | 0 | z pomocą northflank1, przez Tor na northflank1, northflank2, blokada dla oracle1, oracle2, oracle3 |
| WTC | oracle3 | 12 | 0 | przez Tor na oracle3, blokada dla oracle1, oracle2, odrzucone strony: 2 |
| WIG | oracle1 | 21 | 0 | z pomocą northflank1, oracle3, oracle2 |

</details>

<details>
<summary><b>22 gru · 21:23</b> · Zmiana w 1 planie · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Pobrano nową wersję 1 planu. Przebieg uruchomiony ręcznie [#622](https://github.com/kilerdevs/PlanWAT/actions/runs/51160798729), od planu do raportu 22 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WTC, WCY (pomoc dla oracle2), WEL (pomoc dla oracle2), WLO (pomoc dla northflank2 przez proxy) | 1 | 12 min, zablokowany na WML |
| **oracle2** | WCY, WEL, WIM, WIG (pomoc dla oracle1), WTC (pomoc dla oracle1 przez proxy), WLO (pomoc dla northflank2 przez proxy) | 0 | 12 min, zablokowany na WML |
| **oracle3** | WEL (pomoc dla oracle2), WIM (pomoc dla oracle2), WCY (pomoc dla oracle2), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WTC (pomoc dla oracle1 przez proxy), WLO (pomoc dla northflank2 przez proxy) | 0 | 12 min, zablokowany na WML |
| **northflank1** | WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG | 0 | brak raportu |
| **northflank2** | WLO przez proxy, IOE (pomoc dla oracle1), WIM (pomoc dla oracle2), WCY (pomoc dla oracle2 przez Tor), WIG (pomoc dla oracle1), WML (pomoc dla northflank1 przez Tor) | 0 | 13 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank2 | 71 | 0 | z pomocą oracle3, oracle1, northflank1, oracle2, przez proxy (pula) na northflank1, northflank2, oracle1, oracle2, oracle3 |
| WEL | oracle2 | 198 | 1 | z pomocą oracle1, oracle3 |
| WIM | oracle2 | 39 | 0 | z pomocą northflank1, oracle3, northflank2 |
| IOE | oracle1 | 12 | 0 | z pomocą oracle3, northflank1, northflank2 |
| WCY | oracle2 | 117 | 0 | z pomocą northflank2, oracle1, oracle3, przez Tor na northflank2, blokada dla northflank1, bez planu na ten semestr: 51 |
| WML | northflank1 | 66 | 0 | z pomocą northflank2, przez proxy (pula) na northflank1, przez Tor na northflank2, blokada dla oracle1, oracle2, oracle3 |
| WTC | oracle1 | 15 | 0 | z pomocą oracle2, oracle3, przez proxy (pula) na oracle2, oracle3, blokada dla northflank1 |
| WIG | oracle1 | 25 | 0 | z pomocą northflank1, oracle3, oracle2, northflank2 |

</details>

<details>
<summary><b>22 gru · 19:23</b> · Zmiany w 18 planach · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Pobrano nowe wersje 18 planów. Przebieg uruchomiony ręcznie [#621](https://github.com/kilerdevs/PlanWAT/actions/runs/51135126359), od planu do raportu 14 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WEL (pomoc dla oracle3) | 0 | 7 min, zablokowany na WLO, WML |
| **oracle2** | WIM (pomoc dla oracle3), WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), IOE (pomoc dla oracle1), WTC (pomoc dla northflank2 przez proxy) | 3 | 9 min, zablokowany na WLO, WML |
| **oracle3** | WCY, WEL, WIM, WIG (pomoc dla oracle1), WTC (pomoc dla northflank2 przez proxy) | 0 | 8 min, zablokowany na WML, WLO |
| **northflank1** | WIM (pomoc dla oracle3), WCY (pomoc dla oracle3 przez Tor), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WLO (pomoc dla northflank2 przez Tor), WML (pomoc dla northflank2 przez Tor) | 6 | 13 min |
| **northflank2** | WLO przez Tor, WML przez Tor, WTC przez proxy, WIM (pomoc dla oracle3), WCY (pomoc dla oracle3 przez Tor), IOE (pomoc dla oracle1) | 9 | 13 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank2 | 86 | 12 | z pomocą northflank1, przez Tor na northflank1, northflank2, blokada dla oracle1, oracle2, oracle3 |
| WEL | oracle3 | 140 | 2 | z pomocą oracle2, oracle1 |
| WIM | oracle3 | 53 | 0 | z pomocą northflank2, oracle2, northflank1 |
| IOE | oracle1 | 11 | 3 | z pomocą oracle2, northflank2, northflank1 |
| WCY | oracle3 | 88 | 1 | z pomocą northflank2, northflank1, oracle2, przez Tor na northflank1, northflank2, bez planu na ten semestr: 49 |
| WML | northflank2 | 98 | 0 | z pomocą northflank1, przez Tor na northflank1, northflank2, blokada dla oracle1, oracle2, oracle3 |
| WTC | northflank2 | 13 | 0 | z pomocą oracle3, oracle2, przez proxy (pula) na northflank2, oracle2, oracle3, odrzucone strony: 2 |
| WIG | oracle1 | 20 | 0 | z pomocą northflank1, oracle3 |

</details>
