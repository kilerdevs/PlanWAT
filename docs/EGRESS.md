<div align="center">

<img src="../src/icons/icon.svg" alt="PlanWAT" width="56" height="56">

# Proxy wyjściowe (backend runnera)

**Jedno `HTTP_PROXY` dla runnera, z polityką dla każdego celu.**

[![Egress](https://github.com/kilerdevs/PlanWAT/actions/workflows/egress.yml/badge.svg)](https://github.com/kilerdevs/PlanWAT/actions/workflows/egress.yml)
![Domyślnie](https://img.shields.io/badge/domy%C5%9Blnie-odmowa%20(403)-critical?style=flat)
![Porty](https://img.shields.io/badge/porty-443%20%C2%B7%2080-blue?style=flat)
![GUI](https://img.shields.io/badge/monitoring-LAN%20%3A18080-informational?style=flat)

</div>

Zastępuje rolę tinyproxy:

| Cel | Polityka |
|---|---|
| infrastruktura (GitHub, PyPI, listy proxy, … na równi z `allow.txt`) | bezpośrednie wyjście |
| relay Cloudflare (opcjonalny Worker, zob. niżej) | bezpośrednie wyjście tylko wtedy, gdy jego dokładny hostname jest w `EGRESS_DIRECT_HOSTS`; inaczej 403 |
| wydziały (`*.wat.edu.pl`) | przez rotującą pulę publicznych proxy, inny adres wyjściowy na każde połączenie; hosty z listy `EGRESS_DIRECT_FACULTY` idą jednak bezpośrednio, bo to wyjścia puli dostają od nich blokady, a linia domowa zwykle je serwuje |
| cokolwiek innego | 403 (ta sama domyślna odmowa co w tinyproxy) |

Wyjście bezpośrednie łączy się tylko z adresem publicznym: nazwa, która rozwiązuje się na adres prywatny, CGNAT
(`100.64.0.0/10`, Tailscale), link-local (`169.254.169.254`) czy pętli zwrotnej, dostaje odmowę. Tak samo pula nie przyjmuje
proxy spod takiego adresu. Infrastruktura jest wpuszczana po sufiksie (`*.blob.core.windows.net`, `*.githubusercontent.com`):
runner GitHuba potrzebuje kont magazynu i hostów Actions, których nazw nie da się wymienić z góry. To świadomie przyjęte
ryzyko: zadanie z tokenem i tak może pisać do GitHuba, więc węższa lista nie zamknęłaby drogi wyprowadzenia danych.

<img src="diagrams/proxy-egress.svg" alt="Runner wysyła ruch przez proxy egress: infrastruktura bezpośrednio, strony wydziałów przez pulę proxy, reszta dostaje 403. Panel monitoringu w LAN odbiera raporty." width="760">

Dlaczego pula mieszka tutaj, a nie w `refresh.py`: kontener runnera nie ma bezpośredniej trasy na zewnątrz, wszystko przechodzi
przez warstwę proxy, która odrzuca kodem 403 wszystko spoza listy dozwolonych (także gołe adresy proxy). Proces w runnerze
*nie może dotrzeć* do publicznych proxy, więc rotacja musi odbywać się w warstwie wyjścia. `refresh.py` potrzebował tylko
ponowień z odczekaniem (`--retries/--retry-backoff`) i raportu przebiegu dla GUI. Od 17.10.2026 crawl raportuje też blokady
(`POST /api/block`): w tunelu CONNECT proxy nie widzi strony blokady, ale crawler ją czyta, więc mówi proxy, którego celu
dotyczyła — a to wycofuje wyjście z ostatniego tunelu do tego hosta. Bez tego pula wierzyła, że oznaczone wyjście nadal działa
(tunel się przecież udał), i podawała je dalej, dopóki cały wydział nie stanął.

## Części

- `tools/egress/pool.py`: pula proxy (wzorzec z DeadDropMGMT). Pobiera listy proxy z GitHub (proxifly, także jego osobna
  lista polskich proxy, monosans, thespeedx, roosterkid, vakhov, hookzof, ErcinDedeoglu) oraz sprawdzane listy z opisem
  sieci adresu (ProxyScrape: czy to adres hostingowy; Geonode: nazwa ISP, także osobna lista polskich; spys.me: kraj) w
  całości, najwyżej co 30 minut. Ściany wydziałów to reguły Imperva na katalogach planów, które przepuszczają polskie łącze
  domowe, a odbijają adresy centrów danych, więc pierwszeństwo mają polskie łącza domowe, potem polskie adresy, potem łącza
  domowe gdzie indziej (`priority()`; nazwa ISP z Geonode jest oceniana listą słów hostingowych), i takie proxy mogą mieć
  ping do 6 s zamiast 2,5 s. Pula sprawdza kandydatów *przez nich samych*, od najtańszej bramki: najpierw samo połączenie TCP z portem proxy (nieblokujące,
  setki naraz na jednym selektorze: większość wpisów z list jest martwa i odpada tu prawie za darmo), potem Round 1 —
  `https://cp.cloudflare.com/generate_204` (puste 204 przez TLS od końca do końca; mała strona, więc czas to opóźnienie
  samego proxy), potem Round 2 — strona planów wydziału **za jego ścianą**, ta sama, którą listuje crawler
  (`tools/refresh/sources.json`; test pilnuje zgodności). Do 13.11.2026 WLO był sprawdzany pod pisownią WEL (`/planyzajec/`,
  404), a WML na stronie `/rozklady-zajec/` usuniętej w październiku, więc żadne proxy nie mogło przejść ani jednego, choćby
  przechodziło ścianę; werdykty ze starych stron są przy wczytaniu odrzucane (`targets` w `pool.json`). Zdrowy Round 2 to 200, odpowiedni rozmiar, dodatni znacznik treści
  i brak znanych stron blokad (WAF potrafi oddać duże 200), więc fałszywe „żywe” nie trafia do puli. Wynik Round 2 jest
  zapisywany per wydział (to są wyjścia oznaczone dla wydziału, z czasem strony i licznikiem udanych i nieudanych prób);
  pudło na wydziale nie odświeża werdyktu „żywe” proxy (wcześniej odświeżało i martwe proxy wyglądały wiecznie świeżo).
  Z jednej listy zostaje najwyżej 20 000 wpisów (`LIST_CAP`), losowanych od nowa przy każdym pobraniu, a czytane jest z niej
  najwyżej 8 MB (`LIST_BYTES`), po trzy listy naraz: listy
  ErcinDedeoglu (w listopadzie 65 tys. wpisów) skoczyły 19.12.2026 do ok. 600 tys. i zwiadowi brakowało pamięci na oracle i northflanku.
  Kandydaci są brani z całych list, nie z ich początku: polskie pierwsze, reszta losowo, ale z wagą według tego, ile
  kandydatów danej listy okazało się żywych (pomiar na oracle 13.11.2026: monosans 15%, proxifly 2%, ErcinDedeoglu 1% przy
  65 tys. wpisów; licznik w `seen.json`); ten, który odpadł na połączeniu
  albo Round 1, trafia do mapy martwych (`seen.json` obok `pool.json`) i wraca do sprawdzenia po 12 h. Pełna pula (2000
  wpisów) robi miejsce, wyrzucając najpierw odrzucone, potem najdawniej sprawdzone, potem najwolniejsze; wpis z wyjściem dla
  jakiegoś wydziału zostaje. Wybór sortuje ok → nowe → błąd według opóźnienia i zapisuje `pool.json`.
  Bez zwiadu (niżej) pula odświeża się co 4 h, sprawdza do 240 kandydatów na 32 wątkach i dorabia do 56 weryfikacji na host; uszkodzone proxy
  odpoczywają 10 minut, a po całkowitej awarii list mechanizm utrzymania wraca po 5 minutach, nie po 4 h. Samo niskie pokrycie
  hosta (np. WCY za WAF-em) uruchamia ponowne odświeżenie najwyżej co 10 minut, więc nie zapętla pobierania list i sond. Osiem niepowodzeń
  w 2 minuty wyłącza wyjścia tylko dla jednego hosta (sukces zdejmuje blokadę od razu), a wybór z warstwy zweryfikowanej
  rotuje między wyjściami — jedno szybkie proxy nie dostaje całego crawla, więc nie zostaje przez to oznaczone przez WAF.
  Wyjście zweryfikowane dla hosta szereguje jego własny wynik, nie pudła na innych wydziałach. Werdykty per host, blokady
  i wezwania do leczenia dotyczą tylko znanych hostów wydziałów: wymyślone nazwy `*.wat.edu.pl` od kodu zadania nie rozdmuchują
  puli ani nie wyłączają wyjść. Znaczniki czasu monotonicznego nie są wczytywane z `pool.json` (po restarcie maszyny
  „odpoczynek” liczy się od zegara ściennego).
- `tools/egress/server.py`: proxy przekazujące `:8888` (CONNECT i zwykłe HTTP, tylko porty 443/80, nazwa celu sprowadzona do małych
  liter bez kropki na końcu i odrzucana, gdy nie jest poprawną nazwą DNS) z łączeniem łańcuchowym
  HTTP/SOCKS5/SOCKS4a (w tym adresy IPv6 w odpowiedzi SOCKS5), plus GUI monitoringu w sieci LAN `:8080` (na hoście `:18080`,
  bo `:8080` zajmuje cAdvisor na hoście runnera) (`/` panel, `GET /api/status`, `POST /api/run` skrzynka raportów,
  `POST /api/block` zgłoszenie blokady (wycofuje wyjście), `POST /api/progress` postęp przebiegu na żywo, `GET /api/progress`
  jego podsumowanie dla GUI, `POST /api/refresh` wymuszenie odświeżenia — 409, gdy puli nie ma, `POST /login` logowanie
  przeglądarki). Żądania przyjmują `X-Token` albo `Authorization: Bearer $EGRESS_API_TOKEN` (crawler wysyła oba; spacje wokół
  wartości w `.env` się nie liczą). Z ustawionym tokenem chronione są też odczyty: panel, `GET /api/progress` i pełny
  `GET /api/status` (bez tokenu ten ostatni odpowiada tylko `{"ok":true,"auth":"required"}`, więc sondy i healthchecki działają
  dalej). Panel ma własny token, `EGRESS_ADMIN_TOKEN`, którego crawler nigdy nie dostaje: tylko nim przeglądarka się loguje
  i tylko on wymusza `POST /api/refresh` (bez niego panel przyjmuje `EGRESS_API_TOKEN`, a egress ostrzega o tym przy starcie).
  Przeglądarka dostaje ciasteczko sesji (pochodne tokenu panelu, z datą wydania, ważne 12 h, `HttpOnly`, `SameSite=Strict`, bez
  `Secure`, bo panel idzie zwykłym HTTP przez `ssh -L`), które otwiera tylko odczyty — API POST zawsze wymaga tokenu w
  nagłówku. Zły token przy logowaniu kosztuje sekundę, a 10 złych w minutę blokuje logowanie na 5 minut. Egress z pulą nie
  wystartuje bez `EGRESS_API_TOKEN`: runner sięga GUI przez sieć wewnętrzną bez względu na bind portu na hoście. Otwarte API
  zostaje tylko wolontariuszom (`EGRESS_POOL=off`), gdzie GUI widzi wyłącznie ich własny crawler. Token jest sprawdzany przed
  odczytem ciała, ciało ma sufit 256 KiB, a liczba połączeń jest ograniczona (proxy: `EGRESS_MAX_CONNECTIONS`, domyślnie 96;
  GUI: stałe 32). Tunel kończy się po 120 s ciszy (i najpóźniej po 600 s w ogóle) i zachowuje półzamknięcie, więc klient,
  który skończył wysyłać, wciąż odbiera całą odpowiedź.
- `tools/refresh/relay.py`: strona crawlująca relayu (opcjonalna): zawija sesję `curl_cffi` i wysyła `GET` do Workera
  tylko dla hostów z `PLANWAT_RELAY_HOSTS`, zachowując oryginalny URL w `RelayResponse.url`, więc sterowniki dalej budują
  adresy grup ze swojej bazy, a odświeżanie warunkowe i wykrywanie blokad widzą zwykłą odpowiedź upstreamu. Bez
  `PLANWAT_RELAY_URL` moduł jest no-opem.
- `tools/egress/cloudflare/`: Worker Cloudflare (`worker.js`, `wrangler.toml`, `README.md`) z tokenem, dokładną listą
  hostów i bezpiecznym prowadzeniem przekierowań; wdrażany osobno, poza obrazem egressu.
- `Dockerfile.egress`, `requirements.txt` (curl_cffi, ta sama wersja co w odświeżaniu), `compose.fragment.yml` (fragment usługi
  do pliku compose plebanii).
- `tools/egress/prometheus-alerts.yml`, `tools/egress/blackbox-snippet.yml`: gotowy szablon alertów i sondy Blackbox dla
  Prometheusa na maszynie (jeszcze niepodłączony).

Polityka pustej puli to świadomy wybór operatora „fail-open”: ruch do wydziałów idzie bezpośrednio, a GUI pokazuje tryb DIRECT
(`PLANWAT_EGRESS_DIRECT_FALLBACK=1`). Ustaw `0`, by uzyskać „fail-closed” w stylu DeadDropMGMT (żądania do wydziałów dostają 403, aż pula
wróci do zdrowia). `EGRESS_FAIL_CLOSED` pozwala zawęzić to do wybranych hostów (nazwy rozdzielone przecinkami lub spacjami;
`1`, `true` albo `all` obejmuje wszystkie hosty `*.wat.edu.pl` jadące przez pulę, czyli spoza `EGRESS_DIRECT_FACULTY`): wpisany
host nigdy nie spada na linię domową, nawet przy fail-open — także wtedy, gdy ktoś wpisze go również na listę
`EGRESS_DIRECT_FACULTY` albo włączy `EGRESS_POOL=off` (wtedy wygrywa fail-closed, a egress ostrzega w logu przy starcie).
Wdrożenie produkcyjne wpisuje tam `planzajec.wcy.wat.edu.pl`, bo ten host jest blokowany właśnie z linii domowej i działa tylko
przez pulę. Bez zdrowego wyjścia taki host dostaje 403, a GUI pokazuje go jako `FAIL-CLOSED` (tryb puli
`FAIL-CLOSED (pula pusta)`), nie jako DIRECT.

Lista `EGRESS_DIRECT_FACULTY` (nazwy hostów rozdzielone przecinkami lub spacjami, ustawiana w `compose.yml`) wyłącza wybrane
hosty wydziałów z puli. Publiczne wyjścia dostają od nich blokady Incapsuli, a linia domowa zwykle je serwuje — ale 27.10.2026
ta sama ściana zamknęła też linię domową `77.222.244.159` dla WTC, WLO, WEL, WML, WIG i WCY (WIM i IOE nadal działały).
Dlatego w typowym wdrożeniu WEL i WIG idą przez relay Cloudflare (niżej), a WLO, WML i WTC zostają na linii plebanii, gdy
jest czysta (z zachodnich wyjść Workera dostają 403); `EGRESS_DIRECT_FACULTY` zostaje jako ścieżka bezpośrednia dla
maszyny, której linia jest czysta. WCY jest wyjątkiem: jego blokuje linia domowa, więc zostaje na puli
(`EGRESS_FAIL_CLOSED`). Host z listy pokazuje w GUI tryb `DIRECT (lista)`. Tylko hosty spoza tej listy są sprawdzane
i weryfikowane przez pulę. `EGRESS_POOL=off` to tryb wolontariusza: każdy host wydziału (także dodany później do
`faculty_targets()`) idzie bezpośrednio (w GUI `DIRECT (bez puli)`), a pula nie pobiera list, nie sonduje nikogo i nie wydaje
żadnego wyjścia, nawet ze starego `pool.json`. To przełącznik, a nie ręcznie przepisana lista hostów, która rozjeżdża się po
dodaniu wydziału.

## Relay Cloudflare dla ścian, których pula nie przechodzi

Pula nie ma wyjścia dla każdego wydziału: pomiar z 27.10.2026 na 200 kandydatach dał 37 żywych i 32 zweryfikowane, z pokryciem
WLO 1, WEL 14, WML 17, a WTC, WIG i WCY 0. Cloudflare Worker pobiera strony z adresów, które ściana wpuszcza. Sprawdzone
29.10.2026 z AMS i FRA: WEL i WIG (indeksy, listingi i grupy) przechodzą przez Workera, a strony planów WLO, WML i WTC
dostają 403 (z WLO przechodzi tylko strona główna, nie `planzajec/zima/index.xml`). Wcześniejszy pomiar z polskiej linii
27.10.2026 dawał WLO/WEL, WML i WIG po 200, ale zachodnie wyjścia Cloudflare są blokowane — dlatego WLO, WML i WTC
zostają z plebanią, której linia domowa jest czysta, a relay jest dla WEL i WIG.
Relay jest opcjonalny i domyślnie wyłączony: bez `PLANWAT_RELAY_URL` crawler zachowuje się dokładnie jak wcześniej.

Przepływ:

```text
runner -> egress (bezpośrednio, hostname Workera w EGRESS_DIRECT_HOSTS) -> Worker -> wydział
```

Runner wysyła `GET <PLANWAT_RELAY_URL>?url=<zakodowany URL>` z `Authorization: Bearer <token>`, a Worker oddaje status,
`ETag`/`Last-Modified` i treść upstreamu. `RelayResponse.url` to oryginalny adres wydziału, więc względne linki i adresy grup
nie zmieniają się. Blokady zgłaszane przez crawler nie trafiają do `POST /api/block` dla hostów relayowanych: żadne wyjście
puli nie brało w nich udziału, więc nie ma czego degradować. Gdy upstream odpowie `403`, Worker usuwa zapamiętane
ciasteczka hosta i ponawia żądanie dwa razy z czystą sesją: z różnych wyjść Cloudflare ta sama strona raz przechodzi, a raz
nie, więc pojedynczy `403` nie jest jeszcze ścianą.

Konfiguracja:

| Zmienna | Gdzie | Znaczenie |
|---|---|---|
| `PLANWAT_RELAY_URL` | runner | root Workera, np. `https://planwat-egress.<konto>.workers.dev`; puste = relay wyłączony |
| `PLANWAT_RELAY_TOKEN` | runner + sekret Workera | token bearer; ten sam po obu stronach |
| `PLANWAT_RELAY_HOSTS` | runner (opcjonalnie) | hosty relayowane, rozdzielone przecinkami/spacjami; puste = domyślna lista hostów z `relay.py`, `off` = wyłącz relay bez zmiany URL |
| `EGRESS_DIRECT_HOSTS` | egress | dokładny hostname Workera (bez `https://`), żeby egress przepuścił go bezpośrednio; nie wpisuj całego `workers.dev`, chyba że świadomie |

Worker przekazuje odpowiedź do 10 MB (plan to ułamek tego): większą deklarowaną odrzuca z 502, a strumień bez
długości ucina po przekroczeniu. Limitu żądań nie ma: Worker wymaga tokenu bearer i sięga tylko sześciu hostów WAT, więc
wyciek tokenu oznacza tyle, że trzeba go wymienić (`wrangler secret put PLANWAT_RELAY_TOKEN` i sekret runnerów). Słoik
ciasteczek jest wspólny dla przekierowań między hostami WAT celowo: WLO i WEL dzielą politykę Incapsuli z ciasteczkami dla
`.wat.edu.pl`.

Relay zastępuje żądanie bezpośrednie, nie jest fallbackiem: host z listy zawsze idzie przez Workera. Plebania, której linia
domowa przechodzi WLO, WML i WTC, powinna więc ustawić `PLANWAT_RELAY_HOSTS=wel,wig` (albo nie włączać relaya), bo
domyślna lista obejmuje też WLO, WML i WTC, a Cloudflare odpowiada im 403.

Wdrożenie Workera: [tools/egress/cloudflare/README.md](../tools/egress/cloudflare/README.md). Po `wrangler deploy` ustaw sekret
`PLANWAT_RELAY_TOKEN`, wpisz adres i token do `.env` runnera, a hostname Workera do `EGRESS_DIRECT_HOSTS` w `.env` egressu
(`deploy/runner/.env.example` ma wszystkie cztery miejsca). Sprawdzenie: `curl` z tokenem na
`?url=https://wml.wat.edu.pl/` ma zwrócić 200, bez tokenu 401, a host spoza listy 403.

Darmowy plan Cloudflare wystarcza: 100 000 żądań dziennie i 10 ms CPU na żądanie (stan 27.10.2026). Jeden pobrany dokument
to jedno żądanie Workera; pełny przebieg wszystkich wydziałów to setki–tysiące stron, a przebiegi są co 2 h, więc trzy
runnery mieszczą się w limicie. Worker nie jest otwartym proxy: token, tylko HTTPS, tylko dokładne hosty z listy, maksymalnie
trzy przekierowania i każde na liście, bez ciasteczek i bez `Authorization` wywołującego w stronę wydziału. Wyciekły token
unieważnisz nowym sekretem i aktualizacją runnerów.

WCY celowo nie ma na liście Workera: Incapsula odpowiada mu 403 również z Cloudflare, więc ten wydział zostaje na puli
(`EGRESS_FAIL_CLOSED`, wyżej). WLO, WML i WTC także dostają z zachodnich wyjść Workera 403 (AMS i FRA, 29.10.2026), więc
zostają z plebanią, gdy jej linia jest czysta. Northflank nie ma egressu, więc po ustawieniu
`PLANWAT_RELAY_URL`/`PLANWAT_RELAY_TOKEN` może brać WEL i WIG, ale jego `faculties` w `tools/refresh/fleet.json` obejmują
tylko IOE, WIG i WIM — WEL dzieli ścieżkę polityki z WLO, a te trzy działają także bez relaya.

Ten sam obraz chroni crawlery wolontariuszy (`tools/volunteer/compose.volunteer.yml`, publikowany jako
`ghcr.io/kilerdevs/planwat-crawler-egress`): crawler stoi w sieci bez trasy na zewnątrz, a proxy z `EGRESS_POOL=off` (i, dla
starszych obrazów, wszystkimi hostami wydziałów na liście `EGRESS_DIRECT_FACULTY`) działa jako zwykła lista dozwolonych hostów:
bezpośrednio GitHub (`github.com`, `api.github.com`, `codeload.github.com`, `*.githubusercontent.com`), magazyn artefaktów
GitHub Actions (`*.blob.core.windows.net`), PyPI (`pypi.org`, `*.pythonhosted.org`) i `*.wat.edu.pl`, reszta 403. Zob. [WOLONTARIUSZE.md](WOLONTARIUSZE.md#instalacja-ręczna).

## Zwiad: ciągłe szukanie szybszych wyjść

Polowanie (niżej) szuka wyjść dopiero wtedy, gdy crawl uderzy w ścianę, i ma na to 5 minut. 13.11.2026 bez plebanii nie
znalazło nic dla WLO, WML i WTC, a pula oracle stała w miejscu: 2000 wpisów, prawie wszystkie „żywe” tylko dlatego, że
pudła na WCY odświeżały ich znacznik czasu, więc nowy kandydat nie miał jak wejść, a listy były czytane tylko od początku.
Zwiad (`EGRESS_SCOUT=on`, `pool.scout_once`) szuka przez cały czas, w cyklach:

1. Ponownie sprawdza Round 1 żywe wpisy starsze niż godzina (do 200 na cykl); martwe wypadają do mapy martwych, chyba że
   mają wyjście dla wydziału (o tym decyduje wtedy sonda wydziału).
2. Bierze do `EGRESS_SCOUT_BATCH` (1500) kandydatów, których nikt jeszcze nie widział: połączenie TCP
   (`EGRESS_SCOUT_TCP` naraz, 128), potem Round 1 tych, które odpowiedziały, od najszybszego połączenia
   (`EGRESS_SCOUT_R1` naraz, 32).
3. **Testuje strony wydziałów:** każde świeżo żywe proxy z pingiem do `EGRESS_HUNT_MAX_MS` (2500 ms), polskie pierwsze,
   potem najszybsze, przechodzi Round 2 na każdym z 8 wydziałów, także tych, które linia egressu przechodzi sama. Wydział,
   który ma już `EGRESS_SCOUT_KEEP` (12) wyjść, dostaje do testu tylko proxy szybsze niż najwolniejsze z jego 12 najszybszych
   — zwiad szuka więc ciągle szybszych wyjść, a wydziały nie są zasypywane. Proxy, którego wydział nie przepuścił, nie jest na
   nim próbowane przez 12 h (ściany są trwałe). Najwyżej 400 testów stron na cykl.
4. Ponownie sprawdza 12 najszybszych wyjść każdego wydziału i do 12 pozostałych (najdawniej sprawdzone pierwsze), gdy ich
   werdykt jest starszy niż 20 minut; nieudana próba zdejmuje oznaczenie. Wyjście niesprawdzone od 40 minut jest wydawane
   dopiero, gdy brakuje świeżych. Bez zwiadu robi to samo zwykłe odświeżanie puli.
5. Czeka `EGRESS_SCOUT_PAUSE` (60 s); gdy na listach nie ma już nikogo nowego, a testy się skończyły, śpi do odświeżenia list
   (najwyżej 10 minut, żeby wyjścia wydziałów pozostały sprawdzone). Wcześniej budzi go tylko `POST /api/refresh`.

Wszystkie sondy stron wydziałów w egressie (zwiad, polowanie, sprawdzanie cudzych wyjść, zwykłe odświeżanie) przechodzą przez
jedną bramkę `EGRESS_FACULTY_PROBES` (4 naraz), a zwiad dodatkowo odstępuje 2 s między dwiema sondami jednego wydziału i
ustępuje trwającemu polowaniu. Polowanie korzysta z tego, co zwiad już ma: wyjście sprawdzone w ostatnich 10 minutach dostaje
od razu, bez nowej sondy, więc przy włączonym zwiadzie runner bez plebanii zwykle ma wyjścia przez WLO, WML i WTC, zanim
o nie poprosi. `EGRESS_NICE` obniża priorytet procesu (mała maszyna oddaje CPU crawlowi obok).

Gdzie działa:

- **oracle** (`deploy/runner/compose.yml`): `EGRESS_SCOUT=on`, `EGRESS_SCOUT_R1=24`, `EGRESS_FACULTY_PROBES=8` (wątki liczą
  się do `pids_limit`, dlatego 384; odstęp 2 s nadal trzyma najwyżej jedną sondę zwiadu na wydział co 2 s). Wdrożenie: `docker compose up -d --build egress`.
- **northflank1 i northflank2**: zwiad działa **między przebiegami**. Koniec crawla uruchamia egress z kopii kodu w
  `$RUNNER_TOOL_CACHE/planwat/egress/code/` i z własnym venv w `$RUNNER_TOOL_CACHE/planwat/egress-venv` (budowany raz),
  z `RUNNER_TRACKING_ID=0`, więc sprzątanie procesów po zadaniu go nie zabija, i ze skromnymi ustawieniami (TCP 48, Round 1
  6, sondy stron 2, partia 600, przerwa 120 s, `EGRESS_NICE=10`); stan, porty i token są w `daemon.json` (`0600`).
  Następne zadanie zatrzymuje go, zanim zainstaluje zależności: 13.11.2026 kontener (512 MB) z działającym zwiadem
  (ok. 27% pamięci), crawlem i jego `pip install` doszedł do 100% i Northflank go zrestartował, gubiąc zadanie i tool
  cache. Polowanie w trakcie crawla uruchamia egress tymczasowy na tych samych danych (`pool.json`, `seen.json`), więc
  ma wszystko, co zwiad znalazł. Ostatni krok akcji (`if: always()`) uruchamia zwiad znowu niezależnie od wyniku crawla,
  na kodzie z checkoutu tego zadania (`egress.py start --runner ... --fleet ...`: tylko dla runnera z `egress: local`;
  działający zwiad na tym samym kodzie zostaje, na starszym jest restartowany). Restart kontenera zatrzymuje zwiad do
  końca następnego zadania. `python3 tools/refresh/egress.py status` pokazuje jego stan, `... start` uruchamia go albo
  aktualizuje, `... stop` go zatrzymuje. Bez venv (np. brak sieci do
  PyPI) zwiadu nie ma, a polowanie działa jak dawniej.
- **plebania** (`tools/egress/compose.fragment.yml`): wyłączony (`EGRESS_SCOUT=off`). Linia domowa otwierająca tysiące
  połączeń z publicznymi proxy wygląda dla operatora jak skan, a plebania przechodzi te wydziały sama.

Panel pokazuje kartę „Wyjścia na wydziały”: stan ostatniego cyklu zwiadu (ile proxy na listach, ile jeszcze nieprzejrzanych,
ile nowych wyjść) i dla każdego wydziału liczbę oznaczonych wyjść oraz pięć najszybszych (kraj, czas strony, kiedy sprawdzone).
`GET /api/exits[?host=...]` (z tokenem) zwraca pełną listę wyjść per wydział.

## Tor: polskie wyjścia przez każdą ścianę

Ściany WLO, WML, WTC i WCY (reguły Imperva na katalogach planów) przepuszczają adresy z Polski, a odbijają resztę świata,
niezależnie od ciasteczek i odcisku przeglądarki (13.11.2026: z oracle, Frankfurt, każda kombinacja dostaje 403). Publiczne
listy proxy prawie nie mają żywych polskich adresów (w puli oracle: zero), za to klient Tor z `ExitNodes {pl}` i
`StrictNodes 1` dostał 200 na wszystkich czterech ścianach na każdym obwodzie, a te same wyjścia spoza Polski — 403.

Egress dostaje porty SOCKS klienta Tor w `EGRESS_TOR` (lista `socks5://host:port`, po przecinku) i trzyma je w puli jako
**przypięte** wpisy (`source: tor`, kraj PL): nigdy nie wypadają (ani przy robieniu miejsca, ani do mapy martwych), Round 1
przechodzą w każdym cyklu zwiadu (są tanie, a obwody zmieniają wyjście), a wydział, który je odbił, próbuje ich znowu po 20
minutach, nie po 12 h. Poza tym to zwykłe wyjścia: zwiad i polowanie sprawdzają je na stronach wydziałów, port polowania
je wydaje, panel oznacza je „· tor”. Każdy port SOCKS ma własny obwód (Tor nie łączy strumieni z różnych portów), więc
cztery porty to cztery wyjścia. Innym runnerom ich nie podajemy: adres `tor:9050` czy `127.0.0.1` nic dla nich nie znaczy
(`parse_proxy_url` przyjmuje tylko publiczne IP).

- **oracle** (`deploy/runner/compose.yml`): kontener `tor` (`tools/egress/Dockerfile.tor`, Alpine + `tor`, konfiguracja
  `tools/egress/torrc`) w sieci `outside`, porty 9050–9053 tylko dla sieci compose (`SocksPolicy`), bez portów na hoście;
  runner (sieć `inner`) go nie widzi. Wdrożenie: `docker compose up -d --build tor egress`. Pusty `EGRESS_TOR` wyłącza.
- **northflank1 i northflank2**: `tools/refresh/egress.py` (`LocalTor`) uruchamia Tor obok lokalnego egressu, z paczki Tor Expert Bundle
  pobranej raz do `$RUNNER_TOOL_CACHE/planwat/tor-<wersja>/` i sprawdzonej przypiętym sha256 (`TOR_SHA256`; podpis paczki
  i listy sum sprawdzony kluczem Tor Browser Developers `EF6E 286D DA85 EA2A 4BA7 DE68 4E2C 6E87 9329 8290`). Rozpakowuje
  tylko `tor`, jego biblioteki i bazy GeoIP (bez nich `{pl}` nic nie znaczy). Tor żyje razem z egressem: startuje z nim
  (czeka do „Bootstrapped 100%”, z zapisanym konsensusem trwa to sekundy), kończy się z nim, a porty zachowuje w
  `tor.json`, więc przypięte wpisy puli są te same po restarcie. Tor ze swoim `torrc`, którego `tor.json` już nie zna
  (zadanie przerwane w trakcie), jest kończony przed startem nowego: trzyma katalog danych, więc nowy by od razu padł.
  Polowanie sprawdza porty Tor na stronie wydziału zaraz po znanych wyjściach, także przed ich pierwszą rundą żywotności. Nowa wersja paczki: te same sprawdzenia, nowe
  `TOR_VERSION` i `TOR_SHA256`.
- **plebania**: bez Tora (przechodzi wydziały sama).

Tor jest wolniejszy (Round 1 ok. 1 s, strona wydziału 1–3,5 s), więc szybsze publiczne wyjścia, gdy są, idą pierwsze.

## Polowanie na wyjścia

Gdy żaden włączony runner nie przechodzi ściany wydziału z własnego adresu (bez plebanii: WLO, WEL, WML i WTC), stos
pracy ([docs/REFRESH.md](REFRESH.md#wyjścia-przez-pulę)) każe runnerowi z egressem szukać w puli wyjść, które ją przechodzą.
Egress robi to na żądanie, poza zwykłym odświeżaniem puli, także dla hostów z `EGRESS_DIRECT_FACULTY`:

- `POST /api/hunt {"hosts": [...]}` (202) zaczyna polowanie w tle albo dopisuje hosty do trwającego. Gdy świeżych żywych
  kandydatów z sensownym pingiem jest mniej niż 40 (albo są starsi niż godzina), najpierw pobiera listy i robi Round 1
  jeszcze nieznanych kandydatów, do 4 rund po 800 (świeżo uruchomiony egress zna tylko próbkę list; pierwsze polowanie
  northflanka 13.11.2026 miało przez to tylko 13 kandydatów). Potem każde żywe
  proxy z opóźnieniem Round 1 najwyżej `EGRESS_HUNT_MAX_MS` (domyślnie 2500 ms), od najszybszego, przechodzi Round 2
  dla każdego hosta, który nie ma jeszcze 4 wyjść: ta sama strona listy, znacznik treści i weto stron blokady co zwykle.
  Proxy, które przeszło jeden wydział, jest więc od razu próbowane na pozostałych. Najwyżej 4 sondy naraz (wydziały widzą
  strumyczek, nie skan), najwyżej 5 minut. Runner przestaje czekać na wynik, gdy slot skończył już ktoś inny
  (`stop` w `Egress.hunt`); egress może dokończyć polowanie w tle i zapamiętuje wynik. Host sprawdzany w ostatnich 30 minutach ma tylko powtórnie sprawdzane znane
  wyjścia, a proxy, które niedawno go nie przeszło, nie jest pytane znowu.
- `GET /api/hunt` pokazuje stan każdego hosta (`running`, `done`, `error`), liczbę wyjść i prób oraz znalezione wyjścia.
- `POST /api/exits {"host": ..., "exits": [...]}` sprawdza wyjścia, które znalazł inny runner (najwyżej 8, każde przez
  `parse_proxy_url` i Round 2 tutaj), zanim ich użyje; odpowiada tymi, które przeszły.
- **Port polowania** `EGRESS_HUNT_PORT` (domyślnie 8889): drugie proxy, które prowadzi `*.wat.edu.pl` wyłącznie przez
  wyjścia sprawdzone dla danego hosta (z rotacją), zawsze fail-closed (nigdy bezpośrednio) i tylko `CONNECT` na 443, więc TLS
  wydziału idzie od końca do końca i publiczne proxy nie może zmienić strony. Zwykłe HTTP i każdy inny cel dostają 403.
  Zgłoszenie blokady (`POST /api/block`) wycofuje wyjście, które ją przyniosło, także na tym porcie.

Wszystkie trzy endpointy wymagają tokenu jak reszta API. `EGRESS_HUNT=off` wyłącza polowanie i port; tryb wolontariusza
(`EGRESS_POOL=off`) nie ma go nigdy. `EGRESS_BIND` (domyślnie `0.0.0.0`) pozwala związać wszystkie porty z loopbackiem.
Panel pokazuje polowanie przy hoście („POLOWANIE”, potem „PULA wyjścia/próby”).

Strona crawlera to [`tools/refresh/egress.py`](../tools/refresh/egress.py): na oracle i plebanii rozmawia z egressem obok
(`PLANWAT_EGRESS_API`, domyślnie `http://egress:8080`, i `PLANWAT_EGRESS_HUNT_PROXY`, domyślnie `http://egress:8889`;
sieć wewnętrzna compose, bez zmian w `compose.yml`). Northflank, który egressu nie ma, trzyma własny na `127.0.0.1` z
losowymi portami i własnym tokenem, z każdym hostem wydziału poza zwykłą pulą (sondują tylko zwiad i polowanie): w trakcie
crawla tymczasowy, dla polowania, a między przebiegami jako zwiad („Zwiad” wyżej); `pool.json` zostaje w
`$RUNNER_TOOL_CACHE/planwat/egress` na następne zadania. Egress zbudowany przed tą zmianą odpowiada na `/api/hunt` 404:
runner wtedy nie poluje i zachowuje się jak dawniej. Na oracle wystarczy `docker compose up -d --build egress`.

## GUI monitoringu

Domyślnie tylko z maszyny: `compose.fragment.yml` wiąże port z `127.0.0.1:18080` (kontener `:8080`), więc z innego komputera
otwórz tunel `ssh -L 18080:127.0.0.1:18080 <host>` i wejdź na `http://localhost:18080/`. Żeby otworzyć panel w LAN, zwiąż adres
LAN (`"<ip-lan>:18080:8080"`) i ustaw `EGRESS_ADMIN_TOKEN`; panel poprosi o token panelu. Runner rozmawia z GUI przez sieć
wewnętrzną, której ten bind nie dotyczy.
Panel jest zbudowany w stylu resztę serwisu (te same tokeny motywu, ciemny oraz jasny z przełącznikiem Auto / Ciemny / Jasny
zapisywanym w przeglądarce) i odświeża się bez przeładowania co 4 s z `GET /api/status`. Pokazuje:

- kartę „Odświeżanie planów”: pasek postępu, licznik sprawdzonych grup, tempo (grup/s), przewidywany koniec i wiersz na każdy
  wydział z jego stanem (w kolejce, sprawdza, czeka na odblokowanie, zablokowany, brak postępu, gotowe).
- kartę „Egress”: czas działania, obsłużone żądania proxy, tunele w toku i odmowy (liczniki od startu kontenera) oraz tryb puli
  (ROTATING, DIRECT albo FAIL-CLOSED, gdy host bez awaryjnego wyjścia nie ma zdrowego proxy);
- tabelę „Wydziały”: wiersz na host z trybem (ROTATING / DIRECT (lista) / DIRECT (bez puli) / DIRECT / FAIL-CLOSED), liczbą
  potwierdzonych wyjść i połączeń
  awaryjnych, z podpowiedziami w nagłówkach kolumn;
- kartę „Pula proxy”: rozmiar, zdrowych i odrzuconych wychodów oraz p95 opóźnienia (w sekundach), a w nagłówku mediana,
  liczniki nowych wychodów i obejść; w tabeli adres, stan, ping, „pudła” (nieudane próby per host) i źródło; wiersz ma podpowiedź z czasem
  ostatniego sprawdzenia, a nagłówek tabeli zostaje na miejscu przy przewijaniu;
- „Przebiegi odświeżania”: ostatnie 10 raportów z czasem trwania i liczbą sprawdzonych oraz pominiętych grup, kodem wyjścia
  (raport bez kodu czyta się jako „nieznany”), a każdy wydział ma podpowiedź ze sprawdzonymi/zmienionymi/pominiętymi, przyczyną
  (blokady albo nieudanego wylistowania) i czasem oczekiwania. Kliknięcie wiersza rozwija szczegóły przebiegu — profil, czasy, kod wyjścia i tabelę wydziałów
  (sprawdzone, zmiany, pominięte, stan, czas oczekiwania na odblokowanie, kiedy) — a rozwinięcie przeżywa kolejne odświeżenia panelu.
  Karta postępu pokazuje wynik ostatniego przebiegu i odlicza do następnego (cron `:23` co 2 h): w bezczynności „następny ≈ 16:23
  (za 1 h 59 min)”, w trakcie przebiegu „następny za X”. Raporty są też zapisywane w `/data/runs.json`. Na wąskich ekranach
  (poniżej 640 px) wiersze przebiegów układają się w bloki, szczegóły przewijają się poziomo, a tabele wydziałów i puli chowają
  najmniej istotne kolumny („obejścia”, „źródło”).

Znaczniki czasu raportów są w UTC bez strefy — panel czyta je jako UTC i pokazuje w czasie lokalnym.

Karta postępu jest zbudowana z grubych zdarzeń, które crawler wysyła najlepszym wysiłkiem na `POST /api/progress`
(`PLANWAT_EGRESS_PROGRESS`, domyślnie `http://<egress-ip>:8080/api/progress`, puste wyłącza; `run_start`, `faculty_start`,
przycinane `tick`, `faculty_done`, `wait_start`/`wait_end`, `run_done`). Egress stempluje każdą dostawę i liczy tempo każdego
wydziału z jego własnych `tick`ów (okno 180 s, przy zbyt krótkiej historii — mediana tempa całego przebiegu), a przewidywany
koniec to suma tego, co zostało w najwolniejszej ścieżce (pasach wydziałów) plus minuta na publikację kalendarzy. Wydział,
który czeka na odblokowanie albo zamilkł, pokazuje „wstrzymane” zamiast wymyślonej godziny — jeden zgubiony `tick` psuje
tylko dokładność, nigdy sensu, a przebieg bez zdarzeń przez 10 minut czyta się jako „bez wieści”. Stanu nie zapisuje się na
dysku: raport końcowy wciąż ląduje w `/data/runs.json`. Raport „rozpoczęty”, po którym nie przyszło zakończenie, znika z panelu
po 12 h, więc zawieszony przebieg nie udaje wiecznie trwającego.

Sprawdzenie stanu: `GET /api/status` (200 = GUI działa, także bez tokenu; dodaj jako `healthcheck:` w compose, a samo
„unhealthy” nigdy nie restartuje kontenera, więc połącz z mechanizmem w stylu autoheal).

`refresh.py` raportuje najlepszym wysiłkiem przez sieć wewnętrzną (`PLANWAT_EGRESS_STATUS`, domyślnie
`http://<egress-ip>:8080/api/run`, puste wyłącza). Martwe GUI nigdy nie psuje crawla. Statystyki przebiegu dla wydziału
trafiają też do `refresh-state.json` (`faculties.<nazwa>.run`). Przebieg pogorszony, ale niezablokowany otwiera lub aktualizuje
zgłoszenie `zdegradowane` (zob. akcję odświeżania).

Alerty (szablon, jeszcze niepodłączony): `prometheus-alerts.yml` (egress nie działa 5 min: krytyczny, host utknął w DIRECT 2 h,
pula żywych < 5, dysk maszyny > 85%, runner offline) zasilany sondą `blackbox-snippet.yml` (`http_2xx`, 60 s,
`http://<host-egress>:18080/api/status`).

## Lista kontrolna wdrożenia (host runnera): NIE uruchamiać bez zgody

1. `scp -r tools/egress <użytkownik>@<host>:/opt/planwat-egress/` (wymaga SSH z hasłem: przełącz `PasswordAuthentication` w
   `/etc/ssh/sshd_config.d/00-hardening.conf` i `systemctl restart ssh`).
2. Wstaw `compose.fragment.yml` do `<katalog runnera>/compose.yml` (dodaje `egress` pod `<egress-ip>`, a tinyproxy zostaje
   nietknięty jako wycofanie). GUI jest związane z `127.0.0.1`; jeśli ma być widoczne w LAN, zmień bind na adres LAN i ustaw
   w `.env` `EGRESS_API_TOKEN` — ten sam, który widzi krok odświeżania (crawler wysyła go w `Authorization` i `X-Token`). Akcja odświeżania nie ustawia go jawnie, żeby
   pusta wartość nie nadpisała tokenu odziedziczonego z otoczenia runnera.
3. (Opcjonalnie) Wdróż relay Cloudflare według [tools/egress/cloudflare/README.md](../tools/egress/cloudflare/README.md),
   wpisz `PLANWAT_RELAY_URL`/`PLANWAT_RELAY_TOKEN` do `.env` runnera oraz dokładny hostname Workera do
   `EGRESS_DIRECT_HOSTS` w `.env` egressu. Bez tego kroku egress działa jak dotąd.
4. `docker compose up -d --build egress`, otwórz `:18080` (tunel SSH albo adres LAN) i poczekaj na odświeżenie puli → ROTATING.
5. Przełączenie: `HTTP_PROXY/HTTPS_PROXY/http_proxy/https_proxy` runnera → `http://<egress-ip>:8888` z `NO_PROXY` obejmującym
   podsieć wewnętrzną (`localhost,127.0.0.1,<inner-subnet>`, żeby zapytania GUI i statusu omijały proxy),
   `docker compose up -d runner`.
6. Uruchom mały przebieg (`--faculty wcy --limit 5 --dry-run`) i obserwuj tryb w GUI oraz tabelę przebiegów. Z relayem
   sprawdź też jeden wydział z listy (np. `--faculty wtc --limit 2`).
7. Wycofanie (przy jakichkolwiek wątpliwościach): skieruj runner z powrotem na `http://<proxy-ip>:8888`, `up -d runner`.

Zmiana `allow.txt` nie jest potrzebna: pobieranie list i sprawdzanie dzieje się wewnątrz kontenera egress na jego własnej
bezpośredniej trasie, a ruch odświeżania wciąż płynie przez jedno proxy „dozwolone w duchu”, które egzekwuje tę samą politykę.
