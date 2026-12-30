# Architettura

## Processi

Olifogli è composto da quattro processi Node.js, più i servizi esterni:

```
Browser ──HTTP──► Next.js (porta 3000) ──publish──► Redis
Browser ──WS────► ws-server (porta 4001) ◄─subscribe── Redis
                  ws-server ◄── change stream ── MongoDB
                  olifogli-worker ──► MongoDB, Redis, Olimanager
```

- **Next.js** (`app/`): pagine, API REST e GraphQL via HTTP (query e mutation),
  esposto su `/graphql`.
- **ws-server** (`ws-server.ts`): solo subscription GraphQL via WebSocket.
  Carica lo stesso `schema.gql` e gli stessi resolver di Next.js.
- **olifogli-worker** (`olifogli-worker.ts`): lavori in background, vedi
  [worker.md](worker.md).
- **Redis**: Pub/Sub tra i processi e stato dei cursori.
- **MongoDB**: dati, in replica set (servono transazioni e change stream).

Redis serve perché Next.js, `ws-server` e worker sono processi separati, e
Next.js può girare su più istanze dietro Nginx (variante multiapp: `app1`,
`app2`, `app3`): le notifiche pubblicate da una qualunque istanza raggiungono
tutti i client collegati al `ws-server`. I dettagli del deploy sono
in [deploy.md](deploy.md).

La scansione OMR dei PDF e la generazione dei fogli personalizzati sono nel
progetto separato **archiomr** (worker Python `oliscan` e `olisheet`), che
comunica con Olifogli tramite directory condivise (`SCANS_SPOOL_DIR`,
`SCANS_DATA_DIR`, `SHEETGENDATA_DIR`) e le collezioni `scan_jobs`,
`scan_results` e `scan_sheet_jobs`. Vedi [omr.md](omr.md).

## Struttura del codice

```
app/
├── api/                  # Route REST: auth (NextAuth), upload, rows
├── components/           # Componenti React
├── graphql/
│   ├── schema.gql        # Schema GraphQL (fonte di verità)
│   ├── resolvers.ts      # Registro dei resolver
│   ├── resolvers/        # Un file per query/mutation/subscription
│   ├── generated.ts      # Generato da `npm run codegen`, non modificare a mano
│   └── route.ts          # Endpoint HTTP /graphql
├── lib/
│   ├── models.ts         # Tipi dei documenti MongoDB (fonte di verità)
│   ├── mongodb.ts        # Connessione e accesso alle collezioni
│   ├── schema.ts         # Registro degli schemi dei fogli
│   ├── schema/           # Schemi dei fogli: campi, validazione, punteggi
│   ├── pubsub.ts         # Redis Pub/Sub e topic
│   ├── redis.ts          # Redis chiave-valore (cursori)
│   └── olimanager*.ts    # Integrazione Olimanager e lavori in background
├── workbook/[workbookId] # Pagine del raccoglitore
├── sheet/[sheetId]       # Pagina del foglio
├── scan/, scansheet/     # Scansioni e fogli generati
└── users/                # Gestione utenti
migrations/               # Migrazioni migrate-mongo
scripts/                  # Script di manutenzione e setup Olimanager
tests/                    # Test automatici, vedi tests/README.md
ws-server.ts              # Server WebSocket
olifogli-worker.ts        # Worker dei lavori in background
```

### Tabelle

Tutte le tabelle tranne quella di immissione dei dati del foglio (`my-table`)
e quelle chiave → valore (`commondata`) hanno intestazioni e celle centrate; le
celle con testo lungo (nomi, scuole, email, nomi di file, messaggi) hanno la
classe `long` e restano a sinistra (`app/globals.css`). I codici, compresi i
codici meccanografici, usano lo stesso font del resto. Le tabelle con
ordinamento, filtri e «Mostra più» usano `DataTable`
(`app/components/DataTable.tsx`), con l'opzione `long` sulle colonne:
l'allineamento è deciso per colonna, mai in base al valore della cella. Nella
tabella dei fogli nome, schema e attributi dei fogli (`commonData`) sono a
sinistra, tranne il codice meccanografico (`codice_meccanografico` o
`Codice_meccanografico`); contatori, data e stato al centro. Le celle degli
attributi hanno la classe `attr-<attributo>` (spazi sostituiti da `_`), così lo stile di una
colonna si cambia in `app/globals.css`; il foglio si apre con il
pulsante «Apri» della prima colonna dopo le caselle di selezione (il nome non è un link). Le icone
di ordinamento, filtro e «nascondi la colonna» compaiono al passaggio del mouse
sull'intestazione (le icone attive restano accanto al titolo); sopra la tabella
un pulsante «N colonne nascoste» apre l'elenco delle colonne nascoste, dove un
clic le riapre. Nascondere una
colonna toglie il suo filtro e il suo ordinamento. Le colonne nascoste sono
ricordate nel browser (`localStorage`, opzione `storageKey`), a partire da
quelle nascoste di default (`defaultHidden`: nella tabella dei fogli di un
raccoglitore il nome, il contest Olimanager, i contatori tranne righe e valide
e la data di aggiornamento,
`DEFAULT_HIDDEN_COLUMNS` in `Sheets.tsx`). La tabella dei fogli tiene invece
filtri e ordinamento nell'URL. Con al più 10 fogli (`COMPACT_MAX_SHEETS`) sopra
la tabella dei fogli c'è solo il totale di fogli e righe, senza la barra dei
filtri (`SheetsFilter`, che allora non si applica) né il download CSV.

## Dati

I tipi dei documenti sono definiti in `app/lib/models.ts`, che è la fonte di
verità; qui ne è riassunto il ruolo.

| Collezione | Contenuto |
|---|---|
| `users`, `accounts` | Utenti e account NextAuth; `isAdmin` e `isSupervisor` sono i ruoli globali |
| `workbooks` | Raccoglitori di fogli, con `commonData` chiave-valore |
| `sheets` | Fogli: `schema`, `permissions`, `commonData`, stato (`closed`, `locked`) e contatori denormalizzati |
| `rows` | Righe: `data` secondo lo schema del foglio, `error` di validazione, collegamento `olimanager`, eventuale `encrypted_data` |
| `row_history` | Storico delle righe: righe cancellate e versioni precedenti delle righe modificate (vedi «Storico delle righe») |
| `deleted_sheets` | Fogli cancellati |
| `scan_jobs`, `scan_results` | Importazione delle scansioni OMR |
| `scan_sheet_jobs` | Generazione dei fogli personalizzati |
| `settings` | Impostazioni globali |
| `olimanager_jobs`, `olimanager_job_items` | Lavori in background e singole righe |
| `olimanager_job_credentials` | Token OAuth delegati ai lavori (non esposti via GraphQL) |
| `olifogli_workers` | Segnale di presenza dei worker di Olifogli |
| `omr_workers` | Segnale di presenza dei worker archiomr, scritto da `oliscan` e `olisheet` (vedi [omr.md](omr.md)) |

I contatori di `sheets` (`nRows`, `nValidRows`, `nEmptyRows`, `nSyncedRows`,
`nOlimanagerErrors`, `anomalies`, `nScanJobs`, `nScanSheetJobs`) sono aggiornati nella stessa
transazione che modifica le righe o i lavori collegati. Il contributo di ogni
riga è calcolato da `rowCounters` (`app/lib/rowCounters.ts`), usato da tutti i
resolver che modificano righe; `COUNTER_ACCUMULATORS` applica le stesse regole
in MongoDB (`recountSheet`, e una copia in `scripts/consistency-check.js`).

**Righe vuote.** Una riga è vuota se tutti i valori di `data` sono vuoti o
fatti di soli spazi (`isEmptyRowData`); la cifratura conserva le iniziali, quindi
non cambia questa condizione. `nRows` conta tutte le righe, `nEmptyRows` quelle
vuote, `nValidRows` le righe senza errore **e non vuote**: una riga vuota non è
mai valida, anche se lo schema non segnala errori. Nell'interfaccia «righe»
indica le righe non vuote (`nonEmptyRows`, cioè `nRows - nEmptyRows`): così
nella tabella del foglio (con il conteggio «vuote» a parte, e nessuna icona
di validità sulle righe vuote), nel pannello informazioni, nell'elenco dei fogli
(colonna «vuote», anche nel CSV) e nella rubrica Olimanager, dove `nRows` di
`OlimanagerAddressBookSheet` è già al netto delle righe vuote. Per chiudere un
foglio basta che tutte le righe non vuote siano valide
(`nValidRows === nRows - nEmptyRows`). Il pannello del foglio calcola i conteggi
dalle righe caricate, non dai contatori di `getSheet`, che le modifiche alle
righe non ricaricano; accanto al pulsante «chiudi» disabilitato c'è il motivo.
`closeSheet` cancella le righe vuote
nella stessa transazione in cui chiude il foglio: passano da `moveRowsToTrash`,
quindi restano nello storico delle righe e si possono ripristinare.

**Righe omonime.** Un responsabile non può chiudere un foglio con righe omonime
nella stessa classe: stesso nome e cognome (senza distinguere maiuscole, accenti
e spazi, anche scambiati), stesso anno di corso e stessa sezione oppure stessa
data di nascita. È la regola con cui Olimanager riconosce uno studente già
esistente (`CompetitorMember.match`), quindi queste righe finirebbero sullo
stesso partecipante. La sezione «4D» coincide con «D» al quarto anno. Il
controllo è `findHomonyms` (`app/lib/homonyms.ts`), usato da `closeSheet` nella
transazione e dal pannello del foglio, che accanto a «chiudi» elenca i gruppi
(«Morgana Giorgia, 4ª D (2 righe)»). Gli amministratori possono chiudere lo
stesso (due studenti diversi con lo stesso nome) e vedono un avviso. Le righe
vuote e quelle cifrate, che conservano solo le iniziali, non sono confrontate.

La migrazione
`20261205000000-sheet-empty-rows` ha aggiunto `nEmptyRows` e ricalcolato
`nValidRows` dei fogli esistenti.

**Errori Olimanager.** `nOlimanagerErrors` conta le righe con
`olimanager.error` non vuoto, cioè con l'ultimo trasferimento a Olimanager
fallito (nuvola rossa nella tabella del foglio). Oltre che da `rowCounters`,
come gli altri, è aggiornato dove l'errore viene scritto fuori da quei percorsi:
il worker (`olimanagerJobs.ts`, nella transazione che salva gli esiti) e i
resolver `olimanagerUpdateExtraFields` e `olimanagerCreateParticipant`, che lo
ricalcolano dalle righe dei fogli coinvolti con `recountOlimanagerErrors`.
L'elenco dei fogli lo mostra agli amministratori nella colonna «errori o-s»,
nascosta di default come «sincronizzate» (in rosso se maggiore di zero; sempre
nel CSV); il pannello del foglio indica
«N errori Olimanager» calcolandoli dalle righe caricate. Nello schema GraphQL il
campo è nullable: vale `null` sui fogli che la migrazione
`20261230000000-sheet-olimanager-errors` non ha ancora aggiornato.

Le cancellazioni di righe e fogli
passano da `moveRowsToTrash`/`moveSheetsToTrash` (`rowTrash.ts`), che leggono le
righe con la sessione della transazione, ne conservano una copia in
`row_history` (e i fogli in `deleted_sheets`) e aggiornano i contatori, compreso
`nSyncedRows`.
`patchRow` ripete il controllo su `updatedOn` come condizione dell'aggiornamento
nella transazione: di due salvataggi concorrenti della stessa riga ne riesce
uno solo. `validateRows` ricalcola le righe e imposta i contatori nella stessa
transazione. Import CSV (`addRows`) e `validateRows` pubblicano `sheetUpdated`:
i client ricaricano righe e foglio via HTTP. `npm run consistency-check`
confronta tutti i contatori con i dati (`--fix` li corregge). Non sono modificabili via
`updateSheet`: se risultano disallineati, un amministratore li ricalcola dalle
righe con la mutation `recountSheet` (pulsante **Sincronizza** nel pannello del
foglio).

### Export CSV

Tutti gli export passano da `unparseCsv` e `csvBlob` (`app/lib/csv.ts`): CSV
standard (RFC 4180) con separatore `,` e codifica UTF-8 con BOM. Il BOM serve a
Excel per riconoscere le lettere accentate. Il separatore resta `,` anche se
Excel in italiano, aperto con doppio clic, si aspetta `;` e mette tutto in una
colonna: per aprire il file in Excel usare *Dati → Da testo/CSV*, che chiede
separatore e codifica. Non si usa la riga `sep=,` in testa al file: Excel con
quella riga ignora il BOM e gli altri programmi la leggono come dati.
I testi che sembrano formule ricevono un apostrofo iniziale, tolto da
`unescapeCsvValue` quando il file viene reimportato; numeri e risposta nulla
`-` restano invariati.

### Storico delle righe

`row_history` contiene copie delle righe (`RowHistoryEntry` in `models.ts`): gli
stessi campi della riga, con un `_id` proprio e l'`_id` della riga in `rowId`,
più il motivo (`reason`), l'istante (`at`) e l'email di chi ha agito (`by`). La
copia è sempre la versione **precedente** e si scrive nella stessa transazione
della modifica:

- `reason: 'deleted'`: la riga cancellata (`moveRowsToTrash`);
- `reason: 'modified'`: la versione sostituita, solo se la modifica cambia o
  cancella un valore già inserito (`overwritesData` in `app/lib/rowHistory.ts`).
  Riempire celle vuote non crea copie. I campi non modificabili (punteggio) non
  contano, e le risposte si confrontano senza la correzione allegata, quindi i
  ricalcoli non creano copie. Scrivono copie `patchRow` (anche gli import delle
  scansioni, che lo usano), `validateRows` quando la normalizzazione riscrive un
  valore, e il lavoro `match_or_create_participants` quando sostituisce un
  collegamento Olimanager esistente. Gli altri lavori aggiornano solo i metadati
  della sincronizzazione (`resultsUpdatedOn`, errori) e non creano copie.

Lo storico di una riga, cancellazione compresa, si legge per `rowId` ordinando
per `at` (indici `{ rowId, at }` e `{ sheetId, at }`).

**Storico nel pannello.** Responsabili, aiutanti e amministratori trovano in
fondo al pannello del foglio il pulsante **Apri lo storico delle righe**
(`RowHistory.tsx`). Elenca in un'unica tabella le righe cancellate non ancora
ripristinate e le versioni precedenti delle righe modificate (query
`rowHistory`, controllo `check_user_can_view_row_history`), anche a foglio
chiuso. Nelle versioni precedenti sono evidenziati i valori diversi dalla riga
attuale. La casella «solo l'ultima voce di ogni riga» lascia per ogni riga la
voce più recente. L'elenco filtrato si scarica in CSV.

Il ripristino (mutation `restoreRowHistory`) richiede di poter modificare le
righe (`check_user_can_edit_rows`: non su fogli chiusi o finalizzati, salvo gli
amministratori). Avviene in una transazione e segna le voci con `restoredOn` e
`restoredBy`. Si possono ripristinare insieme più voci, cancellazioni e
versioni, purché di righe diverse: altrimenti la richiesta è rifiutata. Dal
pannello si ripristinano in blocco le voci mostrate dai filtri.

- **riga cancellata**: la reinserisce con il suo `_id` originale, ricalcola la
  validazione (i dati comuni del foglio possono essere cambiati) e aggiorna i
  contatori. Le righe cifrate si ripristinano come sono state salvate, con i
  campi sensibili troncati e senza ricalcolo. Salta le voci la cui riga esiste
  di nuovo.
- **versione precedente**: sostituisce i dati della riga attuale con quelli
  della versione, come una modifica: controllo su `updatedOn`, ricalcolo,
  contatori e copia della versione sostituita nello storico, così anche il
  ripristino si può annullare. Riporta solo i dati, non il collegamento
  Olimanager, e rispetta i campi protetti delle righe importate da Olimanager
  come `patchRow`. È rifiutato se la riga è stata cancellata (va prima
  ripristinata la cancellazione) o se la riga o la versione sono cifrate.

Dopo il ripristino pubblica `sheetUpdated`, così le tabelle aperte ricaricano
righe e contatori.

Dopo una cancellazione dalla tabella compare «N righe eliminate» con il
pulsante **Ripristina** (`DeletedRowsNotice` in `TableActions.tsx`): `deleteRows`
restituisce gli id delle voci dello storico, che il pulsante passa a
`restoreRowHistory`. Il messaggio resta finché le righe non sono ripristinate,
non lo si chiude o non si eliminano altre righe.

I lavori `crypt_sheets` e `decrypt_sheets`, dopo le righe, cifrano o
decifrano con la stessa chiave anche lo storico dei fogli riservati
(`cryptRowHistory` in `olimanagerJobs.ts`), comprese le righe cancellate; le
voci non elaborate rendono il lavoro `completed_with_errors` e un nuovo lavoro
le riprende. `npm run rows:cleanup` elimina le voci più vecchie del periodo di
conservazione (vedi [deploy.md](deploy.md)). La migrazione
`20261129120000-row-history` ha spostato in `row_history` le righe della
vecchia collezione `deleted_rows`.

Le migrazioni usano `migrate-mongo` (`npm run migrate:status`, `migrate:up`,
`migrate:create`).

## Schemi dei fogli

Ogni foglio ha uno schema, registrato in `app/lib/schema.ts`: `ArchimedeBiennio`,
`ArchimedeTriennio`, `GaraPrime`, `Distrettuale`, `AmmissioneSenior`, `Scuole`,
`ImportazionePartecipantiDistrettuale`, `Distretti`. Lo schema definisce i campi,
la validazione delle righe e, per le gare, il calcolo del punteggio
(`Competition.computeDerivedData`).

Archimede e Gara delle prime calcolano il punteggio con le chiavi di correzione
e le permutazioni delle impostazioni `permutations_*` del raccoglitore, lette da
`buildPermutationObject` (`app/lib/schema/PERMUTATIONS.ts`) nel
`validationContext` dello schema (`setPermutationObject`). Senza queste
impostazioni, o se sono incomplete o incoerenti, le righe vengono comunque
salvate, ma ogni riga non assente ha l'errore «errore di configurazione della
raccolta: …» e nessun punteggio (`permutation_error`, riportato da
`Competition.calculateRowData`). Dopo aver corretto le impostazioni, le righe
già salvate vanno rivalidate (`validateRows`). Controlli
(`checkPermutationObject`): devono esserci tutti e quattro i
punteggi (`permutations_points_correct`, `_wrong`, `_empty`, `_invalid`), ogni
`permutations_questions_*` deve essere una permutazione di 1…n con lo stesso n,
ogni `permutations_answers_*` una permutazione di `ABCDE` e ogni
`permutations_correct*` lunga n, con sole lettere A-E, `X` o `-`. Per Archimede
la prima cifra del codice compito deve corrispondere allo schema
(`variant_years`: 2 e 4 per il biennio, 3 e 5 per il triennio); un codice di un
altro anno dà "codice compito non valido" invece di essere corretto con la
chiave sbagliata. Le cifre 4 e 5 sono le prove di riserva
(`reserve_variant_years`), con domande diverse: si correggono con
`permutations_correct_4` e `permutations_correct_5`, mentre le permutazioni
(`permutations_questions_*`, `permutations_answers_*`) sono comuni e i codici
delle prove di riserva possono usarne di proprie. Il Distrettuale usa
impostazioni diverse (`correct_answers`, `points_*`), con punteggio 0 per i
valori mancanti.

Per aggiungere uno schema: creare la classe in `app/lib/schema/`, registrarla in
`app/lib/schema.ts` e, se serve la scansione OMR, aggiungere il template nel
progetto **archiomr**.

## Permessi

### Ruoli globali

- **Amministratore** (`isAdmin`): può fare tutto. Gli utenti in `ADMIN_EMAILS`
  ricevono il ruolo all'avvio dell'applicazione.
- **Supervisore** (`isSupervisor`): può vedere tutti i fogli e i fascicoli dei
  testi di gara (`docs/documenti.md`), senza modificarli.

### Ruoli sul foglio

Ogni foglio ha un elenco `permissions` di coppie `{ email, role }`, con ruolo
`manager` (responsabile), `editor` (aiutante) o `viewer` (osservatore)
(`SheetPermissionRole` in `app/lib/models.ts`). Gli amministratori globali
hanno il ruolo `manager` su tutti i fogli, i supervisori globali il ruolo
`viewer`. Fino alla versione 1.12 i ruoli si chiamavano `admin` e `view`
(«supervisore»), nomi che si confondevano con i ruoli globali; la migrazione
`20261117030000-rename-sheet-roles` li ha rinominati.

Fogli e raccoglitori non hanno un proprietario: `createdBy` conserva l'email di
chi li ha creati, solo a titolo informativo, e non dà alcun permesso. Un
raccoglitore è visibile a chi ha accesso ad almeno uno dei suoi fogli e solo gli
amministratori globali possono modificarlo. Fino alla versione 1.12 esistevano
`ownerId` e il ruolo `owner`; le migrazioni
`20261117000000-replace-sheet-owner-with-created-by` e
`20261117010000-remove-workbook-owner` li hanno sostituiti con `createdBy` e con
il ruolo di responsabile.

Le scansioni seguono i permessi del foglio: chi vede il foglio vede i job e i
loro risultati, chi può modificarne le righe le carica e le cancella. Anche qui
`createdBy` (chi ha caricato il PDF) è solo informativo; la migrazione
`20261117020000-replace-scan-job-owner-with-created-by` ha sostituito `ownerId`,
che riservava risultati e cancellazione a chi aveva caricato il PDF.

### Stati del foglio

| Stato | Righe | Metadati e permessi | Chi cambia stato |
|---|---|---|---|
| Aperto (`closed=false`, `locked=false`) | `editor` o superiore | `manager` del foglio | il responsabile può chiudere, se tutte le righe non vuote sono valide e non ci sono righe omonime nella stessa classe; le righe vuote vengono cancellate |
| Chiuso (`closed=true`) | nessuno, nemmeno il responsabile | `manager` del foglio | il responsabile può riaprire; l'amministratore globale può bloccare |
| Bloccato/finalizzato (`locked=true`) | solo amministratori globali | solo amministratori globali | solo l'amministratore globale può sbloccare |

Il nome del foglio fa eccezione: solo gli amministratori globali lo cambiano, in
qualunque stato (`updateSheet` con `name`, campo «⚙ Nome» in cima alle
informazioni del foglio). Il nome viene ripulito dagli spazi iniziali e finali
e non può essere vuoto.

Flusso tipico: il foglio è aperto durante la raccolta dei dati, il responsabile
lo chiude al termine, l'amministratore globale lo finalizza. Le operazioni
verso Olimanager richiedono fogli finalizzati. Un foglio riservato a un lavoro in
background (`olimanagerJobId`) non può essere sbloccato o riaperto.

## GraphQL

Lo schema è `app/graphql/schema.gql`; i resolver sono registrati in
`app/graphql/resolvers.ts`, uno per file in `app/graphql/resolvers/`. Dopo una
modifica allo schema o alle query del client va eseguito `npm run codegen`, che
rigenera `app/graphql/generated.ts`.

Per aggiungere un'operazione: dichiararla in `schema.gql`, scrivere il resolver
in `app/graphql/resolvers/`, registrarlo in `resolvers.ts`, eseguire
`npm run codegen` e riavviare il `ws-server`, che carica lo schema all'avvio.

## Aggiornamenti in tempo reale

### Subscription

| Subscription | Topic Redis o sorgente | Uso |
|---|---|---|
| `rowChanged(sheetId)` | `ROW_CHANGED.<sheetId>` | Riga aggiunta o modificata |
| `rowsDeleted(sheetId)` | `ROWS_DELETED.<sheetId>` | Righe cancellate (array di ID) |
| `sheetUpdated(sheetId)` | `SHEET_UPDATED.<sheetId>` | Metadati del foglio |
| `cursorChanged(sheetId)` | `CURSOR_CHANGED.<sheetId>` | Cursori degli altri utenti |
| `workbookUpdated(workbookId)` | `WORKBOOK_UPDATED.<workbookId>` | Qualcosa nel raccoglitore è cambiato |
| `scanJobUpdated(sheetId)` | change stream di `scan_jobs`, `scan_results` | Importazione scansioni |
| `scanSheetJobUpdated(sheetId)` | change stream di `scan_sheet_jobs` | Fogli generati |
| `olimanagerJobsUpdated` | change stream di `olimanager_jobs` | Lavori in background (solo amministratori) |

I topic sono definiti in `app/lib/pubsub.ts`. Le subscription basate sui change
stream ricevono anche gli aggiornamenti scritti dai worker esterni. Molte
subscription trasportano solo un segnale (`Boolean`): il client rilegge i dati
via HTTP.

### Connessione e autenticazione

Il client (`app/lib/webSocketConnection.ts`) si collega a
`ws://localhost:4001/graphql` in sviluppo e a `/ws/graphql` in produzione,
dove Nginx inoltra al `ws-server`.

Il `ws-server` autentica le connessioni con il cookie di sessione NextAuth
inviato dal browser, anche nella variante HTTPS `__Secure-` e suddiviso in
chunk; per questo deve avere gli stessi `NEXTAUTH_SECRET` e `NEXTAUTH_URL` di
Next.js. I parametri di connessione non autenticano l'utente: servono solo per
il `tabId`. Il trasporto WebSocket accetta solo subscription. La sessione viene
verificata alla connessione e a ogni nuova operazione. Il `ws-server` non serve
GraphQL via HTTP: le richieste HTTP ordinarie ricevono 404, query e mutation
passano solo da Next.js (`/graphql`).

Dopo il login il client apre la connessione e ne controlla la disponibilità,
anche prima di aprire un foglio. Se il servizio non risponde compare un avviso;
su `localhost` l'avviso indica anche il comando di avvio. Il client ritenta e
nasconde l'avviso quando il server conferma la connessione. Un ping ogni
15 secondi verifica che il servizio resti raggiungibile: senza pong entro
5 secondi la connessione viene chiusa e ritentata. Si ritenta ogni 3 secondi
anche quando il socket non riesce ad aprirsi e il browser segnala un errore
invece di una chiusura, come al risveglio del computer prima che torni la rete
(`shouldRetry` in `app/lib/webSocketConnection.ts`); si smette solo con i codici
di chiusura che graphql-ws considera definitivi.

Gli eventi pubblicati mentre il socket è disconnesso vanno persi: graphql-ws
ripristina le subscription, ma non li recupera. Per questo, quando la
connessione torna dopo essere stata segnalata come non disponibile,
`webSocketConnection.ts` avvisa chi si è registrato con
`subscribeWebSocketReconnect` e `apolloClient.ts` rilegge via HTTP tutte le query
attive (`refetchQueries({ include: 'active' })`). Le subscription degli scan e
dei lavori Olimanager inviano inoltre un primo segnale a ogni nuova iscrizione.

### Permessi sulle subscription

Le subscription dei fogli (`sheetSubscription.ts`) verificano utente e permessi
di lettura in MongoDB al momento dell'iscrizione. Prima di consegnare un evento
li verificano di nuovo se l'ultimo controllo risale a più di
`SHEET_SUBSCRIPTION_RECHECK_MS` (30 secondi): una revoca, la rimozione
dell'utente o del foglio o la perdita del ruolo di amministratore chiudono la
subscription con un errore entro quell'intervallo. Anche un errore del database
durante il controllo chiude la subscription.

`workbookUpdated` è filtrata con `withFilter`. Il payload, costruito da
`workbookUpdatedPayload` (`app/lib/pubsub.ts`), contiene le email con accesso al
foglio (`_allowedEmails`). Amministratori e supervisori ricevono sempre
l'evento, gli altri utenti solo se la loro email è nell'elenco; un payload senza
elenco non viene consegnato.

### Cursori condivisi

Gli utenti che guardano lo stesso foglio vedono la posizione dei cursori degli
altri, anche tra schede dello stesso utente.

1. Quando l'utente sposta il cursore, `Table.tsx` invia la mutation `moveCursor`
   (debounce di 300 ms).
2. Il resolver verifica il permesso di lettura sul foglio, pubblica
   `{ email, lineKey, fieldName, tabId }` su `CURSOR_CHANGED.<sheetId>` e salva
   il cursore nell'hash Redis `SHEET_CURSORS.<sheetId>` (campo
   `<userId>:<tabId>`, vedi `CURSOR_FIELD`); con `lineKey` nullo lo rimuove.
3. `Sheet.tsx` riceve `cursorChanged`, scarta il proprio cursore e aggiorna lo
   stato; `TableRow.tsx` evidenzia la cella attiva.

All'apertura del foglio la query `cursors(sheetId)`, riservata a chi può vedere
il foglio, legge l'hash Redis, così i cursori già presenti compaiono subito.
Alla disconnessione il `ws-server` rimuove dall'hash i cursori salvati da
quell'utente con quel `tabId` e, solo per quelli effettivamente rimossi,
pubblica un evento con `lineKey: null`.

Ogni scheda genera un `tabId` casuale (`crypto.randomUUID()`) tenuto solo in
memoria, così le schede duplicate non ereditano lo stesso ID. Il colore del
cursore deriva dall'email (`emailToColor`), quindi è stabile per ogni utente.

### Cancellazione delle righe

`deleteRow` pubblica `ROWS_DELETED.<sheetId>` con un solo ID; `deleteRows`
raggruppa gli ID e pubblica un evento per foglio. `Sheet.tsx` rimuove fino a 20
righe direttamente dalla cache Apollo; oltre, ricarica il foglio.

### Raccoglitori

Le mutation che modificano i dati di un raccoglitore (`addRow`, `patchRow`,
`deleteRow`, `deleteRows`, `updateSheet`, …) pubblicano
`WORKBOOK_UPDATED.<workbookId>`. L'elenco dei fogli usa
`useWorkbookUpdated(workbookId, callback, delay=500ms)`, che ricarica i dati
500 ms dopo l'ultimo evento di una raffica (per esempio un'importazione).

Le linguette dei report usano `useWorkbookReportUpdated`: il primo evento
programma una ricarica dopo 10 secondi e gli altri eventi nel frattempo non la
rimandano. Se gli eventi continuano, c'è al massimo una ricarica ogni 10 secondi
per linguetta, con un'ultima ricarica che include gli eventi rimasti. Il limite
vale solo per gli eventi della sottoscrizione, non per il caricamento iniziale
o i cambi di filtro.

## Modifica delle celle

`Table` mantiene la cella attiva e le modifiche delle righe da salvare.
`useCellEditor` distingue navigazione e modifica: la bozza contiene cella, campo,
testo e selezione del cursore. Il primo carattere viene fornito come valore
iniziale, senza reinviare l'evento dopo il montaggio dell'input.

`Field.editKey` interpreta le regole specifiche del campo e restituisce valore,
posizione del cursore ed eventuale avanzamento, oppure un rifiuto esplicito che
conserva valore, selezione e modalità corrente. Nelle risposte i caratteri non
validi vengono rifiutati e `X` si inserisce solo con `X` o `x`. Testo normale e
cancellazioni interne restano affidati all'input nativo; date e risposte
implementano le proprie conversioni. `Table` esegue gli spostamenti e
`TableCellInput` applica focus e selezione con un layout effect, senza timer.

La conferma della bozza passa da `useCellEditor.commit`, che verifica
`Field.editingError` e normalizza il valore prima di aggiornare la riga. Una
conferma rifiutata mantiene la bozza e restituisce un esito esplicito che blocca
il cambio di cella o il salvataggio. `DateField` blocca solo le date malformate o
inesistenti; il valore vuoto è consentito durante la compilazione, anche se la
validazione della riga richiede poi una data. Un'età fuori dai limiti attesi
rispetto all'anno della gara non blocca: `Field.editingWarning` restituisce un
avviso, mostrato sotto la cella durante la modifica (solo con l'anno a quattro
cifre) e poi nel `title` della cella evidenziata come `anomalous`.

Anche `AnswerField` segnala come `anomalous` le risposte `X` (non valutabili),
per invitare a verificare eventuali errori di acquisizione della scansione.
Il controllo riconosce sia `X` sia i valori con correzione allegata, come
`X [AXA]` o `X [42]`. L'avviso non blocca il salvataggio e non cambia il
punteggio. Ogni risposta `X` contribuisce al contatore delle anomalie quando
la riga supera la validazione dei campi, come le date di nascita inconsuete;
le celle sono evidenziate anche nelle righe non valide. Per aggiornare i
contatori delle righe già presenti occorre eseguire `validateRows`.
Quando il foglio ha anomalie, il pannello del foglio (`SheetInfo`) spiega sotto
il conteggio i criteri che le determinano, ricavati dai campi dello schema
(`AnswerField` e i limiti di età dei `DateField`). Poiché molti inseriscono
`X` invece di `-` per una domanda lasciata in bianco, sia la spiegazione sia
l'avviso sulla cella ricordano che la risposta in bianco si indica con `-`.
Per correggere in blocco, l'azione «Converti risposte «X» in «-»» del menu
delle righe selezionate (`handleConvertXToDash` in `TableActions.tsx`)
sostituisce `X` con `-` nelle risposte a scelta multipla (`ChoiceAnswerField`)
delle righe selezionate, con un `patchRow` per riga.

Negli schemi di gara, `affectsScore` identifica risposte, codice compito e
assenza. Una modifica confermata a questi campi avvia subito il salvataggio; le
modifiche arrivate durante una richiesta vengono inviate dopo la sua conferma. Il
vecchio punteggio viene nascosto durante la modifica e in attesa del risultato.
Il calcolo resta sul server, dove sono disponibili le chiavi di correzione:
`Competition.computeDerivedData` calcola il punteggio indipendentemente dai dati
anagrafici, conservando gli errori di validazione della riga. Risposte incomplete
o non valide, codice compito non valido e assenza producono un punteggio vuoto.
L'errore è mostrato accanto all'input con `aria-invalid` e un messaggio
accessibile.

Cambi di cella, Invio, Esc e perdita del focus usano questo percorso. Esc
conferma, salva e torna in navigazione quando il valore è accettato.
L'autosalvataggio conferma una copia normalizzata senza alterare testo e cursore
della bozza attiva. Le risposte del server eliminano solo le modifiche
effettivamente salvate, conservando quelle successive.

Ctrl+Z annulla le modifiche alle celle, dalla più recente, fino a 100 passi per
scheda. Durante la modifica scarta prima la bozza non confermata; altrimenti
`Table` riporta il cursore sulla cella dell'ultima modifica confermata
(`UndoEntry` in `undoStack`), ripristina il valore precedente e salva la riga.
Gli autosalvataggi e le modifiche consecutive della stessa cella formano un solo
passo. Se nel frattempo la cella è cambiata (per esempio salvata da un altro
utente) o la riga non c'è più, Ctrl+Z non modifica nulla e mostra un avviso.
Un avviso compare anche quando non resta niente da annullare.

Ctrl+Shift+Z (Cmd+Shift+Z su Mac) e Ctrl+Y ripetono i passi annullati con
Ctrl+Z, dal più recente (`redoStack`): riportano il cursore sulla cella,
riapplicano il valore, salvano la riga e rimettono il passo fra quelli
annullabili. Una nuova modifica svuota i passi da ripetere. Durante la modifica
di una bozza cambiata il comando non fa nulla, e una bozza scartata con Ctrl+Z
non si ripete. Se la cella nel frattempo è cambiata o la riga non c'è più, o se
non c'è niente da ripetere, mostra un avviso. Ctrl+W non si usa: nel browser
chiude la scheda. Le due storie sono solo in memoria e si perdono ricaricando la
pagina.

Le celle hanno `tabIndex={-1}`: ricevono il focus dalla tabella ma non sono
nell'ordine di tabulazione del browser, così un Tab non gestito non porta il
focus sulla prima cella del foglio. Quando una riga viene aggiornata da altri,
`Table` la ricarica mantenendo la sua chiave (`Line.key`), da cui dipendono
cursore, bozza e storia delle modifiche.

Se un salvataggio fallisce (errore GraphQL, per esempio un conflitto con la
modifica di un altro utente, o errore di rete), la riga torna modificabile,
conserva i valori non salvati e mostra l'errore in una riga sotto di essa
(`Line.error`). L'autosalvataggio non ritenta una riga in errore: la nuova
modifica di una cella o l'uscita dalla riga la salvano di nuovo. Gli avvisi
generati durante la riconciliazione delle righe (riga modificata o cancellata da
altri) sono mostrati dopo il render, non dentro gli aggiornamenti di stato.
Nella linguetta dei dati la tabella è in sola lettura sui fogli chiusi o
finalizzati; gli amministratori li modificano dalla linguetta **⚙ MODIFICA DATI**.

`Sheet.tsx` ignora gli eventi `rowChanged` generati dalla propria scheda
(`sourceTabId`). Per questo, dopo `addRow`, `Table.tsx` aggiunge la riga creata
alla lista `rows` in cache (`cache.modify`); se la riga arriva comunque prima
della risposta, `acknowledgeSave` tiene una sola riga.

## Report del raccoglitore

Le pagine del raccoglitore mostrano, nel rispetto dei permessi dell'utente, solo
i dati dei fogli accessibili:

- **Risultati**: classifica per punteggio, una tabella per schema (senza filtro
  sullo schema il server restituisce una classifica per ciascuno). Comprende prove ordinarie e di riserva; queste ultime hanno il
  segno «R» accanto ai punti e «riserva» nella colonna «Prova» del CSV;
- **Distribuzione**: grafico della distribuzione dei punteggi;
- **Distribuzione Quesiti**: per ogni quesito risposte giuste, sbagliate, vuote
  (`-`) e nulle (`X`, e le celle vuote, che la validazione non produce)
  (`workbookExerciseReport`). L'istogramma del singolo quesito
  (`AnswerDistributionChart`) mostra le risposte date e, in grigio, la colonna
  «X» con vuote e nulle sommate, in percentuale sul totale del quesito;
- **Partecipanti**: scuole e alunni per indirizzo (`schoolsByIndirizzo`: le
  scuole per codice meccanografico, contate una volta anche con fogli di
  biennio e triennio; gli alunni sono le righe valide, `nValidRows`) e
  distribuzioni per età e anno di corso. L'età è l'anno della gara
  (`contest_year` del raccoglitore, altrimenti l'anno corrente) meno l'anno di
  nascita, letto da `gg/mm/aaaa` (`birthYear` in
  `workbookAgeDistributionReport.ts`);
- **⚙ Anomalie** (amministratori e supervisori): indici statistici per trovare fogli e
  distretti con punteggi anomali; vedi [Anomalie](#anomalie);
- **Configurazione**: campi `commonData` del raccoglitore ed eliminazione. Sotto
  l'editor, «Variabili riconosciute» descrive le variabili lette dal codice
  (`app/components/WorkbookVariablesHelp.tsx`): aggiornare l'elenco quando se ne
  aggiunge una.

I filtri sopra i report (`SheetsFilter.tsx`) sono salvati nell'URL
(`SheetsFilterQuery.ts`) e valgono per tutte le linguette: schema, distretto,
stato del foglio e, se almeno un foglio ha un codice meccanografico
riconosciuto, macroarea (NO, NE, C, S, IS) e indirizzo (LS, AL, TP, NI).
Macroarea e indirizzo non sono salvati nel foglio: `classifySchoolCode`
(`app/lib/schoolCode.ts`) li ricava dalla sigla della provincia e dal tipo di
scuola del codice, preso da `commonData.Codice_meccanografico` o, in mancanza,
dal nome del foglio; `getAllSheets` li applica dopo la query. Distribuzione dei
punteggi e dei quesiti hanno anche il filtro per anno di corso, che seleziona
le righe (`data.classYear`) e non i fogli: il conteggio di fogli e righe accanto
ai filtri non ne tiene conto. Allo stesso modo, se un foglio ha uno schema con
prove di riserva, separano prove ordinarie (predefinite) e di riserva
(`provaFilter=riserva` nell'URL, argomento `reserve` delle query) secondo la
prima cifra del codice compito (`variantRowFilter` in `Competition.ts`): le due
prove hanno domande diverse e non vanno mescolate. Gli schemi senza prove di
riserva mostrano tutte le righe tra le ordinarie e nessun report tra quelle di
riserva.

Lo schema è un filtro come gli altri: vuoto vuol dire tutti gli schemi. I
resolver dei report raggruppano comunque i fogli trovati per schema e
restituiscono un report per ciascuno, perché schemi diversi hanno punteggi e
quesiti diversi; le pagine mostrano una sezione per schema.

### Anomalie

La linguetta «⚙ Anomalie» (`WorkbookAnomalies.tsx`, query
`workbookAnomalyReport`, che rifiuta chi non è amministratore o supervisore) cerca fogli e
distretti la cui **coda alta è più pesante di quella prevista dal loro
livello**: il profilo di un corpo di punteggi normale con sopra un secondo
gruppo di punteggi alti. Un indice sulla sola media o sulla sola coda non
basta: una scuola che allena gli studenti va meglio senza che ci sia nulla di
strano. Il calcolo è in `app/lib/anomalyIndices.ts` (funzioni pure, provate
da `tests/anomaly-indices.test.cjs`).

Il **riferimento** sono le righe valide con punteggio dei fogli scelti dal
filtro, con lo stesso schema e la stessa prova (ordinaria o di riserva) e, se
scelto, lo stesso anno di corso: senza filtri è tutto il raccoglitore.

- **Coda**: i punteggi almeno pari alla soglia, il punteggio più basso
  raggiunto al più dal 3% del riferimento (`highScoreThreshold`; nel 2026 56
  punti nel biennio e 62 nel triennio).
- **Livello**: la mediana del foglio o del distretto.
- **Coda prevista**: la quota di studenti del riferimento che supera la
  soglia una volta spostati tutti i punteggi di (mediana del foglio − mediana
  del riferimento), per il numero di studenti. Una scuola forte ha la mediana
  alta e quindi molti studenti in coda previsti.
- **Rapporto**: studenti in coda osservati / previsti.
- **Probabilità** di avere per caso almeno quegli studenti in coda:
  - fogli: binomiale con la quota prevista (`binomialAtLeast`), solo da 10
    studenti in su, perché la mediana di pochi studenti è troppo incerta;
  - distretti: gli studenti di un distretto non sono indipendenti, le scuole
    differiscono davvero. Si estraggono 1000 volte (con un seme fisso, così i
    valori non cambiano ricaricando la pagina) tanti fogli quanti sono quelli
    del distretto dagli altri distretti, e si conta quante volte il loro
    rapporto è almeno quello del distretto. Il minimo è «< 1 su 1000».

Ogni tabella (Distretti, se i fogli hanno almeno due valori di
`commonData.Distretto`, e Fogli) è ordinata dalla probabilità più piccola. Le
colonne: studenti, un **mini-istogramma** a fasce di 5 punti con in arancione
le fasce della coda (`MiniHistogram`), media, mediana, studenti in coda e
previsti, rapporto, probabilità (gialla sotto 1 su 100, rossa sotto 1 su
1000; «—» da 1 su 2 in su). Per i distretti anche il numero di fogli con
probabilità sotto 1 su 100. Sopra la tabella dei fogli il loro numero è
confrontato con l'1% atteso.

Verifica sui dati 2026 (Archimede): sotto 1 su 100 il 2–3% dei fogli; nessuno
dei 20 fogli con la mediana più alta; nei distretti segnalati l'eccesso viene
per lo più da due o tre scuole, con istogrammi che mostrano il secondo gruppo.
Altre misure provate e scartate: probabilità sulla media, sulla quota in coda
e sulla forma (χ²) segnalavano quasi tutte le scuole forti; il dip test di
Hartigan e la distanza dall'istogramma unimodale più vicino non vedevano un
secondo gruppo spalmato su tutta la parte alta.

Il report è calcolato a ogni richiesta (meno di un secondo per 57 000
studenti), non salvato. Sono indizi da verificare, non prove.

### Confronto tra serie

In Distribuzione, Distribuzione Quesiti e Partecipanti, «+ Aggiungi serie»
aggiunge una **serie**, cioè un'altra scelta di filtri, che nasce come copia
della prima. Ogni serie ha distretto, stato, macroarea, indirizzo e anno di
corso; schema e prova sono comuni a tutte le serie. Con più serie i filtri
diventano una riga comune e una riga per serie, con il colore della serie, il
suo conteggio di fogli e righe e il pulsante × per toglierla.

Nell'URL la prima serie usa i parametri di sempre; le altre hanno il prefisso
`s2_`, `s3_`, … (`seriesParam` in `SheetsFilterQuery.ts`) e `series=N` dice
quante sono, perché una serie con tutti i filtri vuoti non lascia altri
parametri. Togliendo una serie le successive vengono rinumerate: togliendo la
prima, la seconda passa ai parametri senza prefisso. Le pagine che
non confrontano serie (Fogli, Risultati, Distribuzione Temporale) usano solo la
prima.

Il backend non cambia: `useSeriesReports` esegue la query del report una volta
per serie e `groupBySchema` (`app/lib/reportSeries.ts`) allinea i risultati
schema per schema. Con una sola serie i grafici sono quelli di sempre; con più
serie i valori sono in percentuale sul totale di ciascuna serie, ogni serie ha
un colore fisso (la prima resta blu) e un'etichetta ricavata dai filtri attivi
(`seriesLabel`, ad esempio «Pisa · LS · 2° anno», oppure «Tutti»):

- Distribuzione: barre affiancate per punteggio, una linea dei percentili per
  serie e una tabella con studenti, μ e σ di ogni serie;
- Distribuzione Quesiti: per ogni quesito la percentuale di risposte giuste di
  ogni serie (conteggi completi nel tooltip e nel dettaglio); nel dettaglio le
  risposte date, con la giusta segnata da ✓ e «X» per vuote e nulle;
- Partecipanti: una riga per serie con scuole e alunni (biennio, triennio,
  totali), la ripartizione degli alunni per indirizzo in percentuale e le
  distribuzioni per età e anno di corso in percentuale. Il report non
  filtra per anno di corso, che quindi non entra nell'etichetta.

## Autenticazione

- Provider: Olimanager, OAuth2/OIDC con authorization code e PKCE, tramite
  NextAuth. Configurazione in [olimanager.md](olimanager.md#login-oauth).
- Sessione: JWT firmato con `NEXTAUTH_SECRET`, in cookie HttpOnly. Il client
  non rilegge la sessione quando la scheda torna in primo piano
  (`refetchOnWindowFocus={false}` in `SessionProviderWrapper.tsx`): con la rete
  ancora assente, ad esempio al risveglio del computer, next-auth 4 trasforma la
  richiesta fallita in una sessione nulla e la pagina sembrerebbe disconnessa
  fino al ricaricamento. I server verificano comunque la sessione a ogni
  richiesta e il logout si propaga tra le schede.
- Scope: `openid email profile api`, a ogni login; lo scope `api` serve a
  leggere Olimanager e a trasferirvi dati.
- Token API: in alternativa alla sessione, un programma può autenticarsi con
  `Authorization: Bearer olf_…`, con i permessi dell'utente che ha creato il
  token; vedi [api-token.md](api-token.md).

## Log

Cosa viene registrato e come si conservano i log è descritto in
[deploy.md](deploy.md#log-applicativi-e-conservazione).
