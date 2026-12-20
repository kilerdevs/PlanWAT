# Odświeżanie planów: ostatnie przebiegi

> [!WARNING]
> **Ostatni przebieg: zmiana w 1 planie.** 20 gru 2026 · 11:23 · **oracle1** · **oracle2** · **oracle3** · **northflank1** · **northflank2** · ~~plebania~~ · 17 min · [przebieg #585](https://github.com/kilerdevs/PlanWAT/actions/runs/50612927043)
> Pobrano nową wersję 1 planu. Nie wszystko udało się za pierwszym podejściem, ale każdy wydział ma dane z tego przebiegu.

Ostatnie 10 przebiegów workflow „Refresh timetables”, od najnowszego, w czasie warszawskim. Przekreślony serwer był wtedy wyłączony. Ten plik pisze sam przebieg (`tools/refresh/runs.py`, opis w [docs/REFRESH.md](https://github.com/kilerdevs/PlanWAT/blob/master/docs/REFRESH.md)). Ta sama lista jest na stronie: [https://kilerdevs.github.io/PlanWAT/stan/](https://kilerdevs.github.io/PlanWAT/stan/).

| Kiedy | Wynik | Serwery | Sprawdzono | Czas | Przebieg |
|---|---|---|--:|--:|---|
| 20 gru · 11:23 | Zmiana w 1 planie | **oracle1** (IOE, WIG, WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), WLO (pomoc dla northflank1 przez Tor)) · **oracle2** (WCY, WEL, WIM, WIG (pomoc dla oracle1), WLO (pomoc dla northflank1 przez Tor), WTC (pomoc dla northflank1 przez Tor)) · **oracle3** (WEL (pomoc dla oracle2), WIM (pomoc dla oracle2), WCY (pomoc dla oracle2), WIG (pomoc dla oracle1), WLO (pomoc dla northflank1 przez Tor)) · **northflank1** (WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG) · **northflank2** (WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG) · ~~plebania~~ | 486 | 17 min | [#585](https://github.com/kilerdevs/PlanWAT/actions/runs/50612927043) |
| 20 gru · 09:23 | Zmiana w 1 planie | **oracle1** (IOE, WIG, WCY (pomoc dla oracle3), WEL (pomoc dla oracle3), WLO (pomoc dla northflank1 przez Tor)) · **oracle2** (WTC przez Tor, WIM (pomoc dla oracle3), WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), IOE (pomoc dla oracle1), WLO (pomoc dla northflank1 przez Tor)) · **oracle3** (WCY, WEL, WIM, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1)) · **northflank1** (WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG) · **northflank2** (WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG) · ~~plebania~~ | 552 | 22 min | [#584](https://github.com/kilerdevs/PlanWAT/actions/runs/50601452504) |
| 20 gru · 07:23 | Sprawdzono 7 z 8 wydziałów | **oracle1** (IOE, WIG, WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), WLO (pomoc dla oracle2 przez proxy)) · **oracle2** (WCY, WEL, WIM, WLO przez proxy, IOE (pomoc dla oracle1)) · **oracle3** (WTC przez Tor, WIM (pomoc dla oracle2), WCY (pomoc dla oracle2), WEL (pomoc dla oracle2), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WLO (pomoc dla oracle2 przez proxy)) · **northflank1** (WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG) · **northflank2** (WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG) · ~~plebania~~ | 420 | 20 min | [#583](https://github.com/kilerdevs/PlanWAT/actions/runs/50590788324) |
| 20 gru · 05:23 | Sprawdzono 7 z 8 wydziałów | **oracle1** (IOE, WIG, WCY (pomoc dla oracle3), WEL (pomoc dla oracle3), WTC (pomoc dla northflank2 przez Tor)) · **oracle2** (WIM (pomoc dla oracle3), WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), WTC (pomoc dla northflank2 przez Tor), WLO (pomoc dla northflank1 przez Tor)) · **oracle3** (WCY, WEL, WIM, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WTC (pomoc dla northflank2 przez Tor), WLO (pomoc dla northflank1 przez Tor)) · **northflank1** (WLO przez Tor, WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1)) · **northflank2** (WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG) · ~~plebania~~ | 461 | 24 min | [#581](https://github.com/kilerdevs/PlanWAT/actions/runs/50580449854) |
| 20 gru · 03:23 | Zmiany w 2 planach | **oracle1** (IOE, WIG, WCY (pomoc dla oracle3), WEL (pomoc dla oracle3)) · **oracle2** (WIM (pomoc dla oracle3), WCY (pomoc dla oracle3), WEL (pomoc dla oracle3), WIG (pomoc dla oracle1)) · **oracle3** (WCY, WEL, WIM, WTC przez proxy, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1)) · **northflank1** (WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG) · **northflank2** (WLO przez Tor, WML przez Tor, WIM (pomoc dla oracle3), WCY (pomoc dla oracle3 przez Tor), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1)) · ~~plebania~~ | 479 | 11 min | [#580](https://github.com/kilerdevs/PlanWAT/actions/runs/50570038911) |
| 20 gru · 01:23 | Zmiana w 1 planie | **oracle1** (IOE, WIG, WEL (pomoc dla oracle2), WCY (pomoc dla oracle2)) · **oracle2** (WCY, WEL, WIM, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1)) · **oracle3** (WTC przez Tor, WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1)) · **northflank1** (WLO przez Tor, WML przez Tor, WIM (pomoc dla oracle2), WCY (pomoc dla oracle2 przez Tor), WIG (pomoc dla oracle1)) · **northflank2** (WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG) · ~~plebania~~ | 643 | 15 min | [#579](https://github.com/kilerdevs/PlanWAT/actions/runs/50558949872) |
| 19 gru · 23:23 | Bez zmian | **oracle1** (IOE, WIG, WEL (pomoc dla oracle2), WCY (pomoc dla oracle2)) · **oracle2** (WCY, WEL, WIM, WTC przez proxy, WIG (pomoc dla oracle1)) · **oracle3** (WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), WIM (pomoc dla oracle2), IOE (pomoc dla oracle1), WTC (pomoc dla oracle2 przez proxy)) · **northflank1** (WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG) · **northflank2** (WLO przez Tor, WCY (pomoc dla oracle2 przez Tor), IOE (pomoc dla oracle1), WIM (pomoc dla oracle2)) · ~~plebania~~ | 483 | 20 min | [#577](https://github.com/kilerdevs/PlanWAT/actions/runs/50547407066) |
| 19 gru · 21:23 | Zmiana w 1 planie | **oracle1** (IOE, WIG, WEL (pomoc dla oracle2), WCY (pomoc dla oracle2)) · **oracle2** (WCY, WEL, WIM, WTC przez Tor, IOE (pomoc dla oracle1), WLO (pomoc dla northflank1 przez Tor)) · **oracle3** (WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2)) · **northflank1** (WLO przez Tor, WML przez Tor, WIM (pomoc dla oracle2), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1)) · **northflank2** (WIM (pomoc dla oracle2), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1)) · ~~plebania~~ | 528 | 16 min | [#576](https://github.com/kilerdevs/PlanWAT/actions/runs/50535403469) |
| 19 gru · 19:23 | Bez zmian | **oracle1** (IOE, WIG, WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), WLO (pomoc dla northflank2 przez Tor)) · **oracle2** (WCY, WEL, WIM, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1)) · **oracle3** (WIM (pomoc dla oracle2), WCY (pomoc dla oracle2), WEL (pomoc dla oracle2), IOE (pomoc dla oracle1), WLO (pomoc dla northflank2 przez Tor)) · **northflank1** (WML przez Tor, WIM (pomoc dla oracle2), WLO (pomoc dla northflank2 przez Tor)) · **northflank2** (WLO przez Tor, WTC przez Tor, WIM (pomoc dla oracle2), WIG (pomoc dla oracle1), WML (pomoc dla northflank1 przez Tor)) · ~~plebania~~ | 487 | 12 min | [#574](https://github.com/kilerdevs/PlanWAT/actions/runs/50523115053) |
| 19 gru · 17:23 | Zmiany w 2 planach | **oracle1** (IOE, WIG, WCY (pomoc dla oracle2), WEL (pomoc dla oracle2)) · **oracle2** (WCY, WEL, WIM, WTC przez Tor, IOE (pomoc dla oracle1)) · **oracle3** (WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), IOE (pomoc dla oracle1)) · **northflank1** (WLO przez Tor, WML przez Tor, WIM (pomoc dla oracle2), WIG (pomoc dla oracle1), WCY (pomoc dla oracle2 przez Tor)) · **northflank2** (WIM (pomoc dla oracle2), IOE (pomoc dla oracle1), WCY (pomoc dla oracle2 przez Tor), WIG (pomoc dla oracle1), WLO (pomoc dla northflank1 przez Tor), WML (pomoc dla northflank1 przez Tor)) · ~~plebania~~ | 541 | 10 min | [#573](https://github.com/kilerdevs/PlanWAT/actions/runs/50510610947) |

## Szczegóły

<details>
<summary><b>20 gru · 11:23</b> · Zmiana w 1 planie · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Pobrano nową wersję 1 planu. Nie wszystko udało się za pierwszym podejściem, ale każdy wydział ma dane z tego przebiegu. Przebieg uruchomiony ręcznie [#585](https://github.com/kilerdevs/PlanWAT/actions/runs/50612927043), od planu do raportu 17 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), WLO (pomoc dla northflank1 przez Tor) | 1 | 12 min, zablokowany na WTC, WML |
| **oracle2** | WCY, WEL, WIM, WIG (pomoc dla oracle1), WLO (pomoc dla northflank1 przez Tor), WTC (pomoc dla northflank1 przez Tor) | 0 | 11 min, zablokowany na WML |
| **oracle3** | WEL (pomoc dla oracle2), WIM (pomoc dla oracle2), WCY (pomoc dla oracle2), WIG (pomoc dla oracle1), WLO (pomoc dla northflank1 przez Tor) | 0 | 11 min, zablokowany na WML, WTC |
| **northflank1** | WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG | 0 | brak raportu |
| **northflank2** | WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG | 0 | brak raportu |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank1 | 100 | 0 | z pomocą oracle3, oracle2, oracle1, northflank2, przez Tor na northflank2, oracle1, oracle2, oracle3 |
| WEL | oracle2 | 132 | 1 | z pomocą oracle3, oracle1 |
| WIM | oracle2 | 66 | 0 | z pomocą northflank2, oracle3, northflank1 |
| IOE | oracle1 | 6 | 0 | z pomocą northflank1 |
| WCY | oracle2 | 103 | 0 | z pomocą oracle1, oracle3, bez planu na ten semestr: 51 |
| WML | northflank2 | 48 | 0 | przez Tor na northflank2, blokada dla oracle1, oracle2, oracle3 |
| WTC | northflank1 | 13 | 0 | z pomocą oracle2, przez Tor na oracle2, blokada dla oracle1, oracle3 |
| WIG | oracle1 | 18 | 0 | z pomocą oracle2, oracle3 |

</details>

<details>
<summary><b>20 gru · 09:23</b> · Zmiana w 1 planie · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Pobrano nową wersję 1 planu. Nie wszystko udało się za pierwszym podejściem, ale każdy wydział ma dane z tego przebiegu. Przebieg uruchomiony ręcznie [#584](https://github.com/kilerdevs/PlanWAT/actions/runs/50601452504), od planu do raportu 22 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WCY (pomoc dla oracle3), WEL (pomoc dla oracle3), WLO (pomoc dla northflank1 przez Tor) | 1 | 13 min, zablokowany na WTC, WML |
| **oracle2** | WTC przez Tor, WIM (pomoc dla oracle3), WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), IOE (pomoc dla oracle1), WLO (pomoc dla northflank1 przez Tor) | 0 | 13 min, zablokowany na WML |
| **oracle3** | WCY, WEL, WIM, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1) | 0 | 13 min, zablokowany na WTC, WML, WLO |
| **northflank1** | WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG | 0 | brak raportu |
| **northflank2** | WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG | 0 | brak raportu |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank1 | 53 | 0 | z pomocą oracle1, oracle2, przez Tor na northflank1, oracle1, oracle2, blokada dla oracle3 |
| WEL | oracle3 | 187 | 0 | z pomocą oracle1, oracle2 |
| WIM | oracle3 | 61 | 0 | z pomocą northflank1, northflank2, oracle2 |
| IOE | oracle1 | 12 | 0 | z pomocą oracle2, oracle3 |
| WCY | oracle3 | 128 | 1 | z pomocą oracle2, oracle1, bez planu na ten semestr: 51 |
| WML | northflank1 | 72 | 0 | przez Tor na northflank1, blokada dla oracle1, oracle2, oracle3 |
| WTC | oracle2 | 15 | 0 | przez Tor na oracle2, blokada dla oracle1, oracle3, odrzucone strony: 2 |
| WIG | oracle1 | 24 | 0 | z pomocą oracle3, northflank1 |

</details>

<details>
<summary><b>20 gru · 07:23</b> · Sprawdzono 7 z 8 wydziałów · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Nie wszystko zostało sprawdzone (WML). Zostają poprzednie plany, resztę dokończy następny przebieg. Przebieg uruchomiony ręcznie [#583](https://github.com/kilerdevs/PlanWAT/actions/runs/50590788324), od planu do raportu 20 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), WLO (pomoc dla oracle2 przez proxy) | 0 | 14 min, zablokowany na WTC, WML |
| **oracle2** | WCY, WEL, WIM, WLO przez proxy, IOE (pomoc dla oracle1) | 0 | 14 min, zablokowany na WTC, WML |
| **oracle3** | WTC przez Tor, WIM (pomoc dla oracle2), WCY (pomoc dla oracle2), WEL (pomoc dla oracle2), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WLO (pomoc dla oracle2 przez proxy) | 2 | 14 min, zablokowany na WML |
| **northflank1** | WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG | 0 | brak raportu |
| **northflank2** | WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG | 0 | brak raportu |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | oracle2 | 81 | 0 | z pomocą oracle3, oracle1, przez proxy (pula) na oracle1, oracle2, oracle3 |
| WEL | oracle2 | 137 | 1 | z pomocą oracle3, oracle1 |
| WIM | oracle2 | 56 | 0 | z pomocą oracle3, northflank1, northflank2 |
| IOE | oracle1 | 9 | 0 | z pomocą oracle2, oracle3, northflank1 |
| WCY | oracle2 | 109 | 1 | z pomocą oracle3, oracle1, northflank2, przez Tor na northflank2, bez planu na ten semestr: 51 |
| WML | northflank1 | – | – | blokada dla oracle1, oracle2, oracle3, brak danych z tego przebiegu |
| WTC | oracle3 | 13 | 0 | przez Tor na oracle3, blokada dla oracle1, oracle2, odrzucone strony: 2 |
| WIG | oracle1 | 15 | 0 | z pomocą northflank1, oracle3 |

</details>

<details>
<summary><b>20 gru · 05:23</b> · Sprawdzono 7 z 8 wydziałów · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Nie wszystko zostało sprawdzone (WML). Zostają poprzednie plany, resztę dokończy następny przebieg. Przebieg uruchomiony ręcznie [#581](https://github.com/kilerdevs/PlanWAT/actions/runs/50580449854), od planu do raportu 24 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WCY (pomoc dla oracle3), WEL (pomoc dla oracle3), WTC (pomoc dla northflank2 przez Tor) | 2 | 13 min, zablokowany na WML |
| **oracle2** | WIM (pomoc dla oracle3), WEL (pomoc dla oracle3), WCY (pomoc dla oracle3), WTC (pomoc dla northflank2 przez Tor), WLO (pomoc dla northflank1 przez Tor) | 0 | 10 min, zablokowany na WML |
| **oracle3** | WCY, WEL, WIM, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1), WTC (pomoc dla northflank2 przez Tor), WLO (pomoc dla northflank1 przez Tor) | 0 | 11 min, zablokowany na WML |
| **northflank1** | WLO przez Tor, WIM (pomoc dla oracle3), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1) | 0 | 11 min, niedokończony |
| **northflank2** | WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG | 0 | brak raportu |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank1 | 60 | 0 | z pomocą oracle3, oracle2, przez Tor na northflank1, oracle2, oracle3 |
| WEL | oracle3 | 188 | 1 | z pomocą oracle1, oracle2 |
| WIM | oracle3 | 39 | 0 | z pomocą northflank2, northflank1, oracle2 |
| IOE | oracle1 | 9 | 0 | z pomocą northflank1, oracle3, northflank2 |
| WCY | oracle3 | 130 | 1 | z pomocą oracle2, oracle1, bez planu na ten semestr: 51 |
| WML | northflank2 | – | – | blokada dla northflank1, oracle1, oracle2, oracle3, brak danych z tego przebiegu |
| WTC | northflank2 | 16 | 0 | z pomocą oracle1, oracle3, oracle2, przez Tor na oracle1, oracle2, oracle3 |
| WIG | oracle1 | 19 | 0 | z pomocą oracle3, northflank1 |

</details>

<details>
<summary><b>20 gru · 03:23</b> · Zmiany w 2 planach · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Pobrano nowe wersje 2 planów. Przebieg uruchomiony ręcznie [#580](https://github.com/kilerdevs/PlanWAT/actions/runs/50570038911), od planu do raportu 11 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WCY (pomoc dla oracle3), WEL (pomoc dla oracle3) | 0 | 10 min, zablokowany na WLO, WML |
| **oracle2** | WIM (pomoc dla oracle3), WCY (pomoc dla oracle3), WEL (pomoc dla oracle3), WIG (pomoc dla oracle1) | 2 | 7 min, zablokowany na WLO, WTC, WML |
| **oracle3** | WCY, WEL, WIM, WTC przez proxy, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1) | 0 | 10 min, zablokowany na WML, WLO, WCY |
| **northflank1** | WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG | 0 | brak raportu |
| **northflank2** | WLO przez Tor, WML przez Tor, WIM (pomoc dla oracle3), WCY (pomoc dla oracle3 przez Tor), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1) | 0 | 10 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank2 | 74 | 0 | przez Tor na northflank2, blokada dla oracle1, oracle2, oracle3 |
| WEL | oracle3 | 133 | 1 | z pomocą oracle2, oracle1 |
| WIM | oracle3 | 50 | 0 | z pomocą oracle2, northflank2 |
| IOE | oracle1 | 6 | 0 | z pomocą oracle3, northflank2 |
| WCY | oracle3 | 89 | 1 | z pomocą northflank2, oracle2, oracle1, przez Tor na northflank2, blokada dla oracle3, bez planu na ten semestr: 29 |
| WML | northflank2 | 96 | 0 | przez Tor na northflank2, blokada dla oracle1, oracle2, oracle3 |
| WTC | oracle3 | 12 | 0 | przez proxy (pula) na oracle3, blokada dla northflank2, oracle2, odrzucone strony: 2 |
| WIG | oracle1 | 19 | 0 | z pomocą oracle2, northflank2, oracle3 |

</details>

<details>
<summary><b>20 gru · 01:23</b> · Zmiana w 1 planie · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Pobrano nową wersję 1 planu. Przebieg uruchomiony ręcznie [#579](https://github.com/kilerdevs/PlanWAT/actions/runs/50558949872), od planu do raportu 15 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WEL (pomoc dla oracle2), WCY (pomoc dla oracle2) | 0 | 11 min, zablokowany na WLO, WTC, WML |
| **oracle2** | WCY, WEL, WIM, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1) | 1 | 11 min, zablokowany na WML, WTC, WLO |
| **oracle3** | WTC przez Tor, WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1) | 0 | 10 min, zablokowany na WLO, WML |
| **northflank1** | WLO przez Tor, WML przez Tor, WIM (pomoc dla oracle2), WCY (pomoc dla oracle2 przez Tor), WIG (pomoc dla oracle1) | 0 | 11 min |
| **northflank2** | WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG | 0 | brak raportu |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank1 | 73 | 0 | przez Tor na northflank1, blokada dla oracle1, oracle2, oracle3 |
| WEL | oracle2 | 194 | 1 | z pomocą oracle1, oracle3 |
| WIM | oracle2 | 49 | 0 | z pomocą northflank1, oracle3, odrzucone strony: 1 |
| IOE | oracle1 | 9 | 0 | z pomocą oracle3, oracle2 |
| WCY | oracle2 | 120 | 0 | z pomocą northflank1, oracle3, oracle1, przez Tor na northflank1, bez planu na ten semestr: 51 |
| WML | northflank1 | 158 | 0 | przez Tor na northflank1, blokada dla oracle1, oracle2, oracle3 |
| WTC | oracle3 | 16 | 0 | przez Tor na oracle3, blokada dla oracle1, oracle2, odrzucone strony: 2 |
| WIG | oracle1 | 24 | 0 | z pomocą oracle3, northflank1, oracle2 |

</details>

<details>
<summary><b>19 gru · 23:23</b> · Bez zmian · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Sprawdzono wszystkie wydziały, żaden plan się nie zmienił. Przebieg uruchomiony ręcznie [#577](https://github.com/kilerdevs/PlanWAT/actions/runs/50547407066), od planu do raportu 20 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WEL (pomoc dla oracle2), WCY (pomoc dla oracle2) | 0 | 11 min, zablokowany na WLO, WML |
| **oracle2** | WCY, WEL, WIM, WTC przez proxy, WIG (pomoc dla oracle1) | 0 | 11 min, zablokowany na WML, WLO |
| **oracle3** | WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), WIM (pomoc dla oracle2), IOE (pomoc dla oracle1), WTC (pomoc dla oracle2 przez proxy) | 0 | 11 min, zablokowany na WLO, WML |
| **northflank1** | WLO, WEL, WIM, IOE, WCY, WML, WTC, WIG | 0 | brak raportu |
| **northflank2** | WLO przez Tor, WCY (pomoc dla oracle2 przez Tor), IOE (pomoc dla oracle1), WIM (pomoc dla oracle2) | 0 | 11 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank2 | 76 | 0 | z pomocą northflank1, przez Tor na northflank1, northflank2, blokada dla oracle1, oracle2, oracle3 |
| WEL | oracle2 | 133 | 0 | z pomocą oracle1, oracle3 |
| WIM | oracle2 | 50 | 0 | z pomocą northflank2, oracle3, northflank1 |
| IOE | oracle1 | 6 | 0 | z pomocą oracle3, northflank2 |
| WCY | oracle2 | 100 | 0 | z pomocą oracle3, northflank2, oracle1, przez Tor na northflank2, blokada dla northflank1, bez planu na ten semestr: 51 |
| WML | northflank1 | 91 | 0 | przez Tor na northflank1, blokada dla oracle1, oracle2, oracle3 |
| WTC | oracle2 | 12 | 0 | z pomocą oracle3, przez proxy (pula) na oracle2, oracle3, blokada dla northflank1, northflank2, odrzucone strony: 2 |
| WIG | oracle1 | 15 | 0 | z pomocą oracle2 |

</details>

<details>
<summary><b>19 gru · 21:23</b> · Zmiana w 1 planie · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Pobrano nową wersję 1 planu. Przebieg uruchomiony ręcznie [#576](https://github.com/kilerdevs/PlanWAT/actions/runs/50535403469), od planu do raportu 16 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WEL (pomoc dla oracle2), WCY (pomoc dla oracle2) | 0 | 15 min, zablokowany na WLO, WML |
| **oracle2** | WCY, WEL, WIM, WTC przez Tor, IOE (pomoc dla oracle1), WLO (pomoc dla northflank1 przez Tor) | 0 | 14 min, zablokowany na WML |
| **oracle3** | WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2) | 1 | 13 min, zablokowany na WLO, WTC, WML |
| **northflank1** | WLO przez Tor, WML przez Tor, WIM (pomoc dla oracle2), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1) | 0 | 15 min |
| **northflank2** | WIM (pomoc dla oracle2), IOE (pomoc dla oracle1), WIG (pomoc dla oracle1) | 0 | 15 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank1 | 58 | 0 | z pomocą oracle2, przez Tor na northflank1, oracle2, blokada dla oracle1, oracle3, bez listy grup na northflank2 |
| WEL | oracle2 | 185 | 0 | z pomocą oracle3, oracle1 |
| WIM | oracle2 | 39 | 0 | z pomocą northflank1, northflank2, oracle3 |
| IOE | oracle1 | 9 | 0 | z pomocą northflank1, northflank2, oracle2 |
| WCY | oracle2 | 132 | 1 | z pomocą oracle3, oracle1, blokada dla northflank1, bez listy grup na northflank2, bez planu na ten semestr: 51 |
| WML | northflank1 | 72 | 0 | przez Tor na northflank1, blokada dla oracle1, oracle2, oracle3, bez listy grup na northflank2 |
| WTC | oracle2 | 15 | 0 | przez Tor na oracle2, blokada dla oracle3, bez listy grup na northflank2, odrzucone strony: 2 |
| WIG | oracle1 | 18 | 0 | z pomocą northflank2, northflank1 |

</details>

<details>
<summary><b>19 gru · 19:23</b> · Bez zmian · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Sprawdzono wszystkie wydziały, żaden plan się nie zmienił. Przebieg uruchomiony ręcznie [#574](https://github.com/kilerdevs/PlanWAT/actions/runs/50523115053), od planu do raportu 12 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), WLO (pomoc dla northflank2 przez Tor) | 0 | 10 min, zablokowany na WML, WTC |
| **oracle2** | WCY, WEL, WIM, IOE (pomoc dla oracle1), WIG (pomoc dla oracle1) | 0 | 10 min, zablokowany na WML, WTC, WLO |
| **oracle3** | WIM (pomoc dla oracle2), WCY (pomoc dla oracle2), WEL (pomoc dla oracle2), IOE (pomoc dla oracle1), WLO (pomoc dla northflank2 przez Tor) | 0 | 10 min, zablokowany na WTC, WML |
| **northflank1** | WML przez Tor, WIM (pomoc dla oracle2), WLO (pomoc dla northflank2 przez Tor) | 0 | 11 min |
| **northflank2** | WLO przez Tor, WTC przez Tor, WIM (pomoc dla oracle2), WIG (pomoc dla oracle1), WML (pomoc dla northflank1 przez Tor) | 0 | 11 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank2 | 77 | 0 | z pomocą oracle1, northflank1, oracle3, przez Tor na northflank1, northflank2, oracle1, oracle3, blokada dla oracle2 |
| WEL | oracle2 | 138 | 0 | z pomocą oracle1, oracle3 |
| WIM | oracle2 | 50 | 0 | z pomocą oracle3, northflank1, northflank2, odrzucone strony: 1 |
| IOE | oracle1 | 6 | 0 | z pomocą oracle3, oracle2 |
| WCY | oracle2 | 89 | 0 | z pomocą oracle1, oracle3, blokada dla northflank2, bez planu na ten semestr: 51 |
| WML | northflank1 | 92 | 0 | z pomocą northflank2, przez Tor na northflank1, northflank2, blokada dla oracle1, oracle2, oracle3 |
| WTC | northflank2 | 13 | 0 | przez Tor na northflank2, blokada dla oracle1, oracle2, oracle3, odrzucone strony: 2 |
| WIG | oracle1 | 22 | 0 | z pomocą oracle2, northflank2 |

</details>

<details>
<summary><b>19 gru · 17:23</b> · Zmiany w 2 planach · oracle1 · oracle2 · oracle3 · northflank1 · northflank2</summary>

Pobrano nowe wersje 2 planów. Przebieg uruchomiony ręcznie [#573](https://github.com/kilerdevs/PlanWAT/actions/runs/50510610947), od planu do raportu 10 min.

| Serwer | Wydziały | Zmienione | Stan |
|---|---|--:|---|
| **oracle1** | IOE, WIG, WCY (pomoc dla oracle2), WEL (pomoc dla oracle2) | 2 | 9 min, zablokowany na WLO, WML, WTC |
| **oracle2** | WCY, WEL, WIM, WTC przez Tor, IOE (pomoc dla oracle1) | 0 | 9 min, zablokowany na WML, WLO |
| **oracle3** | WIM (pomoc dla oracle2), WEL (pomoc dla oracle2), WCY (pomoc dla oracle2), IOE (pomoc dla oracle1) | 0 | 9 min, zablokowany na WLO, WTC, WML |
| **northflank1** | WLO przez Tor, WML przez Tor, WIM (pomoc dla oracle2), WIG (pomoc dla oracle1), WCY (pomoc dla oracle2 przez Tor) | 0 | 9 min |
| **northflank2** | WIM (pomoc dla oracle2), IOE (pomoc dla oracle1), WCY (pomoc dla oracle2 przez Tor), WIG (pomoc dla oracle1), WLO (pomoc dla northflank1 przez Tor), WML (pomoc dla northflank1 przez Tor) | 0 | 9 min |
| plebania | | | wyłączony |

| Wydział | Serwer | Sprawdzono | Zmieniono | Uwagi |
|---|---|--:|--:|---|
| WLO | northflank1 | 59 | 0 | z pomocą northflank2, przez Tor na northflank1, northflank2, blokada dla oracle1, oracle2, oracle3 |
| WEL | oracle2 | 193 | 1 | z pomocą oracle3, oracle1 |
| WIM | oracle2 | 39 | 0 | z pomocą northflank2, northflank1, oracle3 |
| IOE | oracle1 | 9 | 0 | z pomocą oracle3, northflank2, oracle2 |
| WCY | oracle2 | 130 | 1 | z pomocą oracle1, northflank1, northflank2, oracle3, przez Tor na northflank1, northflank2, bez planu na ten semestr: 51 |
| WML | northflank1 | 73 | 0 | z pomocą northflank2, przez Tor na northflank1, northflank2, blokada dla oracle1, oracle2, oracle3 |
| WTC | oracle2 | 16 | 0 | przez Tor na oracle2, blokada dla oracle1, oracle3, odrzucone strony: 2 |
| WIG | oracle1 | 22 | 0 | z pomocą northflank2, northflank1 |

</details>
