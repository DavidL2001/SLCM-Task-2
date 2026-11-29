# Task Manager

Ett enkelt ärendehanteringssystem byggt med **React + JavaScript (Vite)**. Användaren kan skapa, slutföra och ta bort uppgifter. Uppgifterna sparas i `localStorage`. Projektet innehåller enhetstester (**Vitest**), E2E-tester (**Playwright**), loggning, en monitoreringspanel, en simulerad incident och CI med **GitHub Actions**.

![Tests](https://github.com/DavidL2001/SLCM-Task-2/actions/workflows/tests.yml/badge.svg)

## Innehåll

- [Funktionalitet](#funktionalitet)
- [Kom igång](#kom-igång)
- [Tester](#tester)
- [Loggning](#loggning)
- [Monitorering](#monitorering)
- [Incident – simulerat lagringsfel](#incident--simulerat-lagringsfel)
- [GitHub Actions](#github-actions)
- [Analys och reflektion](#analys-och-reflektion)

## Funktionalitet

- Skapa en uppgift med **titel**, **beskrivning** och **status**.
- Status är antingen **Pågående** (standard) eller **Slutförd**.
- Markera en uppgift som slutförd.
- Ta bort en uppgift.
- Lista över alla uppgifter.
- Uppgifterna sparas i `localStorage` och finns kvar efter siduppdatering.
- Validering: titel krävs (blanksteg räknas inte) och får vara max 100 tecken.

### Projektstruktur

```
src/
  App.jsx              UI, formulär, lista, monitoreringspanel
  taskService.js       Ren logik: skapa/slutföra/ta bort/räkna, läsa/spara localStorage
  logger.js            Loggning med tidsstämpel till konsol + UI
  taskService.test.js  Enhetstester (Vitest)
e2e/
  tasks.spec.js        E2E-tester (Playwright)
.github/workflows/
  tests.yml            CI: kör Vitest och Playwright vid varje push
docs/screenshots/      Skärmbilder från testkörningar
```

Logiken ligger i `taskService.js` som rena funktioner. Därför kan den enhetstestas utan webbläsare. `App.jsx` anropar funktionerna och hanterar fel.

## Kom igång

Krav: Node.js 22.12+ eller 24.

```bash
npm install
npm run dev
```

Öppna sedan adressen som visas, normalt http://localhost:5173.

## Tester

### Enhetstester (Vitest)

```bash
npm test
```

> **Windows-tips:** Om Vitest visar `Cannot read properties of undefined (reading 'config')`, öppnas terminalen troligen med liten enhetsbokstav (`c:\...`). Kör från en sökväg med stort `C:\` (t.ex. `cd C:\Users\...`).

### E2E-tester (Playwright)

```bash
npx playwright install chromium   # första gången
npm run test:e2e
```

Playwright bygger och startar appen automatiskt (`webServer` i `playwright.config.js`). Inga manuella steg behövs. Varje test får en ny webbläsarkontext, så `localStorage` är tom från början.

### Testöversikt

**Enhetstester – 18 st** (`src/taskService.test.js`)

| # | Test | Område |
|---|------|------|
| 1 | Skapar uppgift med korrekt titel, beskrivning, status och id | Grundfunktion |
| 2 | Kan inte skapa uppgift utan titel | Grundfunktion |
| 3 | Ändrar status till Slutförd (och bara för rätt uppgift) | Grundfunktion |
| 4 | Tar bort en uppgift | Grundfunktion |
| 5 | Räknar antalet slutförda uppgifter korrekt | Grundfunktion |
| 6–9 | Avvisar ogiltig titel: `"   "`, `null`, `undefined`, `42` | Ogiltig inmatning |
| 10 | Trimmar blanksteg, tillåter 100 tecken, avvisar 101 | Gränsfall |
| 11 | Okänt id ändrar inte listan (slutför/ta bort) | Gränsfall |
| 12 | Sparade uppgifter läses in igen (siduppdatering) | Persistens |
| 13 | Tom lagring eller data som inte är en lista ger `[]` | Gränsfall |
| 14 | Korrupt JSON i `localStorage` kastar fel | Lagringsfel |
| 15 | Simulerat lagringsfel kastar `Failed to save task` och skriver inget | Lagringsfel |
| 16 | Full lagring (`QuotaExceededError`) kastas vidare | Lagringsfel |
| 17 | Loggrad har formatet `[INFO] 10:30:15 - ...` | Loggning |
| 18 | `logger.error` skriver till `console.error` och sparar posten | Loggning |

**E2E-tester – 7 st** (`e2e/tasks.spec.js`)

| # | Test | Område |
|---|------|------|
| 1 | Skapa uppgift: fyll i titel och beskrivning, klicka, uppgiften syns i listan | Grundfunktion |
| 2 | Slutför uppgift: status visas som Slutförd | Grundfunktion |
| 3 | Ta bort uppgift: uppgiften syns inte längre | Grundfunktion |
| 4 | Blank titel: felmeddelande visas, ingen uppgift skapas, felräknaren ökar | Ogiltig inmatning |
| 5 | Uppgift och status finns kvar efter `page.reload()` | Persistens |
| 6 | Incident: lagringsfel loggas, räknas och appen kan återställas | Lagringsfel |
| 7 | Korrupt data i `localStorage` kraschar inte appen och loggas som fel | Gränsfall |

### Motivering av de utökade testerna

- **Ogiltig inmatning** (blank titel, `null`, fel typ, för lång titel). Det är de vanligaste användarfelen. De får inte skapa trasiga uppgifter.
- **Persistens efter siduppdatering.** Det är ett kärnkrav. Det testas både i logiken (spara och läsa) och i en riktig webbläsare med `reload()`.
- **Fel vid lagring** (simulerat fel, full lagring, korrupt JSON). `localStorage` kan vara full, avstängd eller innehålla gammal eller trasig data. Appen ska då logga felet och inte krascha eller tappa data tyst.
- **Gränsfall** (exakt 100 tecken, okänt id, tom lista). Fel uppstår ofta vid gränser och i tomma tillstånd.
- **Loggformat.** Monitorering och incidentanalys bygger på att loggarna är korrekta. Därför testas formatet.

### Resultat

Lokal körning 2026-11-27:

```
 Test Files  1 passed (1)
      Tests  18 passed (18)
```

```
  ok 1 [chromium] › e2e\tasks.spec.js › Användarflöden › Test 1 – skapa uppgift
  ok 2 [chromium] › e2e\tasks.spec.js › Användarflöden › Test 2 – slutför uppgift
  ok 3 [chromium] › e2e\tasks.spec.js › Användarflöden › Test 3 – ta bort uppgift
  ok 4 [chromium] › e2e\tasks.spec.js › Gränsfall, lagring och incident › tom eller blank titel skapar ingen uppgift och visar fel
  ok 5 [chromium] › e2e\tasks.spec.js › Gränsfall, lagring och incident › uppgifter och status finns kvar efter siduppdatering
  ok 6 [chromium] › e2e\tasks.spec.js › Gränsfall, lagring och incident › incident: lagringsfel loggas, räknas och kan återställas
  ok 7 [chromium] › e2e\tasks.spec.js › Gränsfall, lagring och incident › korrupt data i localStorage kraschar inte appen och loggas som fel

  7 passed (11.5s)
```

Skärmbilder:

![Vitest](docs/screenshots/vitest.png)
![Playwright](docs/screenshots/playwright.png)

## Loggning

`src/logger.js` skriver varje händelse till webbläsarens konsol (`console.info` eller `console.error`). Posten visas också i panelen **Logg** i appen. Format: `[NIVÅ] HH:MM:SS - meddelande`.

Händelser som loggas:

| Händelse | Exempel |
|----------|---------|
| Uppgift skapad | `[INFO] 10:30:15 - Task created: "Learn Vitest"` |
| Uppgift slutförd | `[INFO] 10:31:02 - Task completed: "Learn Vitest"` |
| Uppgift borttagen | `[INFO] 10:32:10 - Task deleted: "Learn Vitest"` |
| Ogiltig inmatning | `[ERROR] 10:33:00 - Invalid task: Title is required` |
| Lagringsfel | `[ERROR] 10:35:20 - Failed to save task: "Learn Vitest"` |
| Trasig data vid start | `[ERROR] 10:36:00 - Failed to load tasks: ...` |
| Incident av/på | `[INFO] 10:34:50 - Incident simulation enabled: storage unavailable` |

## Monitorering

Panelen **Monitorering** längst ned i appen visar:

- **Skapade uppgifter**: antal lyckade skapanden under sessionen.
- **Fel**: antal fel som har inträffat (ogiltig inmatning, lagringsfel, laddningsfel).
- **Slutförda uppgifter**: beräknas med `countCompleted()`.
- **Logg**: alla loggrader i tidsordning.

![Monitorering](docs/screenshots/monitoring.png)

## Incident – simulerat lagringsfel

### Så simuleras felet

Kryssa i **Simulera lagringsfel (incident)** i monitoreringspanelen. Då kastar `saveTasks()` felet `Failed to save task` i stället för att skriva till `localStorage`. Felet beter sig som när lagringen är full eller blockerad.

### Genomförande

1. Aktivera simuleringen.
2. Skapa uppgiften "Sparas inte".
3. **Resultat:**
   - Ett rött felmeddelande visas: `Failed to save task: "Sparas inte"`.
   - Uppgiften läggs **inte** till i listan. Appen uppdaterar state först när lagringen lyckats, så UI och `localStorage` kan inte visa olika data.
   - Loggen och konsolen visar `[ERROR] HH:MM:SS - Failed to save task: "Sparas inte"`.
   - **Fel** i monitoreringen ökar från 0 till 1. **Skapade uppgifter** är oförändrad.
4. Avaktivera simuleringen. Detta återställer normalt läge och loggar `Incident simulation disabled: normal mode restored`.
5. Skapa en ny uppgift. Den sparas och finns kvar efter siduppdatering.

Hela flödet är automatiserat i E2E-test 6.

![Incident](docs/screenshots/incident.png)

### Vad hände och hur upptäcktes det?

Skrivningen till lagringen misslyckades. Utan felhantering hade användaren trott att uppgiften sparats, men den hade försvunnit vid nästa siduppdatering. Felet upptäcktes på tre sätt:

1. Användaren fick ett felmeddelande direkt i formuläret.
2. Loggen visade en `[ERROR]`-rad med tidsstämpel och den uppgift som påverkades.
3. Felräknaren i monitoreringen ökade, medan antalet skapade uppgifter stod still.

### Möjliga åtgärder

- Fånga `QuotaExceededError` och be användaren rensa gamla eller slutförda uppgifter.
- Försök igen automatiskt med backoff, eller köa ändringar i minnet och spara när lagringen fungerar igen.
- Spara i IndexedDB eller i en backend med en server-side databas i stället för `localStorage`, som har en gräns på ungefär 5 MB.
- Larma när felräknaren överstiger ett tröskelvärde under en viss tid.

## GitHub Actions

`.github/workflows/tests.yml` körs vid varje `push` och `pull_request` och har två jobb:

- **Enhetstester (Vitest)**: `npm ci` och `npm test`.
- **E2E-tester (Playwright)**: installerar Chromium, kör `npm run test:e2e` och laddar upp HTML-rapporten som artifact (`playwright-report`).

Varje jobb får en grön bock om det lyckas och ett rött kryss om det misslyckas. Det syns under fliken **Actions**, vid commiten och i badgen överst i README.

### Dokumenterad körning

- Körning: Tests #2, commit `13dec03`, branch `main`, 36 s
- Resultat: Enhetstester ✅, E2E-tester ✅



## Analys och reflektion

**Vilka typer av fel upptäcktes med enhetstester respektive E2E-tester?**
Enhetstesterna hittar logikfel i isolerade funktioner: validering (blank titel, fel typ, gränsen 100 tecken), fel uppgift som ändras eller tas bort, fel räkning av slutförda uppgifter, och att lagringsfunktionen kastar fel i rätt läge. De är snabba (under 1 s) och visar exakt vilken funktion som är fel. E2E-testerna hittar fel som bara syns när delarna kopplas ihop. Exempel: en knapp som inte anropar rätt funktion, state som inte uppdateras, data som inte överlever en riktig `reload()`, ett felmeddelande som inte visas, och att appen inte kraschar när `localStorage` innehåller trasig JSON. E2E-testet för korrupt data kontrollerar att felet fångas när appen startar (`initialTasks`). Ett enhetstest av `loadTasks` visar bara att funktionen kastar fel, inte att appen överlever det.

**Hur hjälpte loggningen dig att identifiera incidenten?**
Loggraden `[ERROR] HH:MM:SS - Failed to save task: "Sparas inte"` visar vad som hände, när det hände och vilken uppgift som påverkades. Raden `Incident simulation enabled` strax före visade orsaken. Tidsstämplarna gör det lätt att koppla felet till användarens handling.

**Vad kunde du se i monitoreringsinformationen?**
**Fel** gick från 0 till 1 medan **Skapade uppgifter** stod kvar på 0. Det visar att försöket gjordes men misslyckades. Efter återställningen ökade **Skapade uppgifter** igen och **Fel** låg stilla. Det visar att systemet var friskt.

**Hur verifierade du att problemet var löst?**
Jag stängde av simuleringen och skapade en ny uppgift. Uppgiften syntes i listan, räknaren för skapade uppgifter ökade och inga nya fel loggades. Efter `reload()` fanns uppgiften kvar, och den misslyckade uppgiften fanns inte. Samma kontroll görs automatiskt i E2E-test 6, så en regression upptäcks i CI.

**Hur skulle du kunna förbättra testningen och monitoreringen i ett större system?**
- Skicka loggar till en central tjänst (t.ex. Sentry, Datadog eller Grafana Loki) i stället för bara konsolen. Använd strukturerad JSON-loggning med användar-id och korrelations-id.
- Spara mätvärden över tid (Prometheus/Grafana) med larm vid hög felfrekvens. Mät även svarstider och tillgänglighet.
- Mät testtäckning (`vitest --coverage`) med en miniminivå i CI. Lägg till komponenttester med React Testing Library.
- Kör E2E i flera webbläsare (Firefox, WebKit) och mobila vyer. Lägg till automatiska tillgänglighetstester (axe).
- Lägg till kontraktstester och integrationstester mot en riktig backend, och smoke-tester efter varje deploy.
- Skriv runbooks och postmortems för incidenter.
