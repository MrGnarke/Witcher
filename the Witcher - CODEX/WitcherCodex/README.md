# The Witcher Codex

Pierwsza wersja statycznego frontendu encyklopedii uniwersum Wiedźmina.

## Uruchomienie

Projekt korzysta z `fetch()` dla danych i tłumaczeń, dlatego uruchom go przez lokalny serwer HTTP, a nie bezpośrednio przez `file://`.

```powershell
cd WitcherCodex
py -m http.server 8080
```

Następnie otwórz `http://localhost:8080/`.

## Struktura

- `index.html` - szkielet strony i wspólne elementy interfejsu
- `css/styles.css` - klimat, układy i responsywność
- `js/app.js` - routing i widoki aplikacji
- `js/i18n.js` - przełącznik i warstwa tłumaczeń
- `js/api.js` - konfigurowalny adapter WitcherAPI
- `data/monsters.json` - przykładowe dane bestiariusza
- `data/alchemy.json` - lokalne przykładowe eliksiry i oleje
- `data/equipment.json` - lokalne przykładowe bronie i zbroje
- `data/translations.json` - teksty interfejsu PL/EN/PT
- `assets/images/monsters` - lokalne grafiki użyte w bestiariuszu
- `assets/images/equipment` - lokalne grafiki broni i zbroi

Interfejs i przykładowe wpisy obsługują języki polski (PL), angielski (EN) i portugalski (PT).

## Dodawanie wpisów w Dev Tool

Otwórz `http://localhost:8080/#dev-tools`. Formularz obsługuje potwory, zbroje, lokacje atlasu i karty postaci. Wpisz treść w jednym z języków PL/EN/PT; pozostałe języki są automatycznie wykrywane i uzupełniane przez Google Cloud Translation. Przetłumaczone pola można poprawić ręcznie. Wpisy zapisują się w tabeli `CodexEntries` lokalnej bazy SQLite WitcherAPI.

Wymagany jest klucz Google Cloud Translation API. W PowerShell ustaw go w sesji uruchamiającej API (nie wpisuj klucza do plików frontendu):

```powershell
$env:Google__TranslateApiKey = "TWÓJ_KLUCZ"
cd ..\WitcherAPI-master\WitcherAPI
dotnet run --urls http://localhost:5000
```

Włącz usługę Cloud Translation dla projektu Google Cloud i ogranicz klucz do tej usługi. Tekst wpisywany w formularzu jest wysyłany do Google w celu tłumaczenia. Gdy API lub usługa tłumaczeń są niedostępne, formularz pokaże błąd i nie zapisze niekompletnych tłumaczeń.

Zapis i tłumaczenie są dostępne wyłącznie w środowisku Development z lokalnego połączenia. Nie wystawiaj developerskiego API publicznie; przed wdrożeniem wymagane byłoby dodanie uwierzytelniania.

Grafiki należy skopiować do `assets/images/monsters` lub `assets/images/equipment`, a w formularzu podać ścieżkę względną, np. `assets/images/monsters/wyvern.png`.

## Połączenie z WitcherAPI

W `js/api.js` ustaw `baseUrl`, na przykład:

```javascript
CodexApi.setBaseUrl("https://localhost:5001");
```

Możesz również ustawić adres w `index.html` przez `window.CodexConfig.apiBaseUrl`.

Kontrolery API są dostępne pod ścieżkami `/Monster`, `/Armor`, `/Weapon` oraz `/Codex/Monsters`, `/Codex/Armors`, `/Codex/Atlas`, `/Codex/Characters` i `/Codex/Translate`.
Frontend pobiera wpisy katalogów z API, a w razie jego niedostępności korzysta z lokalnych plików JSON.
Alchemia korzysta obecnie z lokalnego pliku JSON, ponieważ API nie udostępnia jeszcze tego działu.

Domyślnie skonfigurowany jest adres `http://localhost:5000`. Jeśli API nie odpowie lub zwróci błąd, bestiariusz i ekwipunek przełączą się na lokalne dane JSON.
