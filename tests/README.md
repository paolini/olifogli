# Test automatici

Eseguire dalla radice del repository, con le dipendenze di sviluppo installate:

```sh
npm test
```

Si usa il test runner integrato in Node.js (Node 24 LTS, come in CI e Docker).
TypeScript traspila i moduli per i test; jsdom 26, dipendenza di sviluppo,
fornisce il DOM per i test dei componenti React.
Non sono necessari `.env`, credenziali, MongoDB, Redis o porte di rete.

`graphql-http.test.cjs` usa Apollo Server e le integrazioni HTTP reali per Next.js
ed Express 5 con schema e identità sintetici. Verifica il passaggio del contesto,
il rifiuto anonimo, la risposta autorizzata, il blocco CSRF e dell'introspezione
e l'assenza di stack trace con i default di produzione. Non apre porte e non
sostituisce i test dei permessi applicativi o il collaudo OAuth del deploy.

I test JavaScript dello script di setup Archimede sono inclusi in `npm test` e
si possono eseguire separatamente con `npm run test:olimanager`.
Usano un'istanza simulata in memoria: verificano le
due gare, i 32 problemi con limiti 0–5, la ripetibilità, l'assegnazione degli
studenti a biennio/triennio, le anagrafiche ancora da creare e il manifest con
permutazioni e punteggi. Non contattano Olimanager.
Coprono anche la configurazione OAuth, il callback sulla porta 3000, il riutilizzo
dell'applicazione, il recupero dopo reset o risposta persa e la rigenerazione
esplicita del secret senza file di appoggio. Verificano inoltre la lettura di `.env`,
la precedenza delle variabili esportate, il confronto con l'hash Django e la
stampa delle sole assegnazioni da correggere (secret incluso soltanto quando
diverso), senza modifiche automatiche a `.env` o secret nel manifest JSON.

`olimanager-venue-sheets.test.cjs` verifica la creazione delle proposte Biennio
e Triennio dalle iscrizioni GraphQL, i permessi, le eccezioni territoriali,
l'esclusione delle iscrizioni invalidate, la creazione anche senza amministratori
o supervisori con avvisi per i dati mancanti, la paginazione
delle edizioni storiche e la validazione dei contest. Controlla l'accesso riservato
agli amministratori e il salvataggio di olimpiade, edizione e contest nei campi
del workbook senza sovrascrivere altre impostazioni o salvare dopo errori remoti.
`olimanager-venue-sheets-ui.test.cjs` monta il selettore in jsdom, verifica il
ripristino dei vecchi codici, l'anteprima e la creazione dei soli fogli mancanti.
Copre inoltre aggiunte, revoche e cambi di ruolo selezionabili singolarmente,
modifiche deselezionate per default, selezione totale e parziale del foglio,
conservazione degli aiutanti e dei ruoli non selezionati e blocco delle scritture
quando i permessi cambiano dopo l'anteprima. Il piano di confronto verifica
anche l'applicazione delle sole modifiche scelte, l'identificazione tramite
codice meccanografico e i duplicati ambigui.
Entrambi simulano Olimanager e non creano dati reali.

`olimanager-address-book.test.cjs` verifica la rubrica di CD, RD e RI: il
raggruppamento per distretto con eccezioni territoriali, l'esclusione delle
iscrizioni invalidate, gli avvisi per distretto, la paginazione, il rifiuto di
edizioni di un'altra olimpiade, i filtri, le email senza duplicati, le colonne
del CSV e l'associazione dei fogli dell'edizione a scuole e distretti. Simula
anche un RD: iscrizioni lette dai suoi distretti, distretti vuoti nascosti,
avviso per le edizioni precedenti. Controlla che olimpiadi e rubrica siano
aperte a tutti, con i fogli limitati ai permessi dell'utente.
`address-book-ui.test.cjs` monta in jsdom l'elenco dei distretti: righe con
conteggi e link al dettaglio, filtro sui soli nomi dei distretti, ricerca di
persone che ignora i nomi dei distretti e azioni di gruppo che seguono ricerca,
distretti elencati e ruoli. `address-book-page.test.cjs` monta le pagine
Olimanager con il vero provider delle breadcrumb: tabella delle olimpiadi della
home ed errori, edizioni dalla più recente, elenco dei distretti e distretto con
breadcrumb senza aggiornamenti a ciclo, ingresso diretto con un solo distretto,
olimpiade sconosciuta ed errori della rubrica. `login-scope.test.cjs` verifica
anche che la home passi alla sezione Olimanager lo stato del token.
`page-login.test.cjs` monta `Page` con una sessione simulata: senza sessione la
pagina non viene montata e il login riporta alla stessa pagina, anche con lo
scope `api`; le pagine Olimanager senza scope `api` o con il token scaduto
propongono di rientrare con lo scope, tornando alla stessa pagina.

`oauth-token.test.cjs` verifica che la risposta reale di NextAuth per la sessione
non contenga l'access token OAuth. Usa cookie cifrati sintetici per verificare
le chiamate GraphQL dal server, anche con cookie HTTPS suddivisi in chunk, e
il rifiuto di sessioni mancanti, alterate, scadute o prive di access token.
Le richieste verso Olimanager sono simulate; non richiede credenziali reali.

`workbook-navigation.test.cjs` monta il componente Workbook e la gestione reale
dei filtri URL in jsdom. Verifica selezione della linguetta, ripristino dopo reload,
conservazione della linguetta cambiando filtri e ordinamento, e aggiornamento
della pagina quando cambiano i parametri URL. Il montaggio dei filtri non deve
riscrivere l'URL né cancellare il parametro della linguetta.

`participant-distribution.test.cjs` verifica i conteggi per anno di corso,
inclusi dati mancanti e non validi, indipendentemente dalla data di nascita.
Controlla che le statistiche per età restino invariate, che i report rispettino
i fogli selezionati e restino separati per schema, e che la pagina presenti
entrambi i grafici con etichette e conteggi distinti.
Il totale studenti è comune ai due grafici; le età mancanti sono conteggiate
separatamente e non entrano nel calcolo di media e varianza.

`table-editing.test.cjs` monta i componenti reali `Table`, `TableBody`, `TableRow`
e `TableRowCell` con React DOM e jsdom. Verifica primo carattere e posizione del
cursore, apertura con F2/Invio/clic, cancellazione, navigazione, salvataggio al
cambio riga e con Esc, risposte a carattere singolo con avanzamento automatico,
scorciatoie, separatori delle date e svuotamento. Copre inoltre campi sincronizzati
e non modificabili, salvataggi asincroni, nuove righe e autosalvataggio senza
perdita della bozza o della posizione del cursore. Il DOM gestisce focus ed eventi;
gli intervalli di autosalvataggio sono eseguiti esplicitamente, senza attese reali.
Sono simulati rete, toolbar e intestazione. Gli avanzamenti e il posizionamento
del cursore nell'editor non richiedono timer.
I test fissano il comportamento corrente, compreso Esc che salva ed esce.
La #31 è coperta da casi di date impossibili, parziali o fuori intervallo,
anni bisestili e limiti di età riferiti all'anno della gara. I test verificano
messaggio accessibile, blocco di navigazione/clic/blur/autosalvataggio e ripresa
dopo la correzione o lo svuotamento. Per la #23 verifica che i caratteri non validi
nelle risposte, incluso `9`, conservino valore, selezione e focus sia in navigazione
sia in editing; `X` si inserisce solo con `X` o `x`.

Per la #30 monta anche uno schema di gara reale con 16 risposte e correzioni
sintetiche: verifica il ricalcolo al salvataggio senza attendere il timer,
la rimozione dei punteggi obsoleti, le modifiche durante richieste in corso,
il cambio di codice compito e il calcolo senza dati anagrafici. Risposte
incomplete o non valide e assenza svuotano il punteggio; lo zero rimane visibile.
Il test IME verifica che i keydown durante la composizione non attivino la
navigazione. Non è un collaudo in un browser reale: la composizione completa,
il layout e le azioni native di digitazione richiedono verifiche separate.

La suite verifica i callback reali del server WebSocket usando cookie cifrati
generati da NextAuth: sessioni valide (anche HTTPS e cookie suddivisi in chunk),
sessioni scadute o alterate, segreti errati e tentativi di impersonificazione.
Verifica inoltre il rifiuto di query e mutation, il controllo della sessione a
ogni nuova operazione e la ricezione di un evento da una subscription autorizzata.
Database, rete e resolver applicativi sono isolati: l'evento usa un resolver di
prova e non sostituisce un collaudo con MongoDB e Redis.

`scan-job-events.test.cjs` verifica gli eventi per scansioni, risultati acquisiti
e PDF generati, la chiusura dei change stream e la notifica delle eliminazioni
solo dopo il commit. `scan-pages.test.cjs` esegue i componenti delle due schede
con hook di rete isolati e verifica la rilettura di log, risultati e PDF anche
al segnale iniziale di riconnessione. `sheet-subscriptions.test.cjs` copre i
permessi, il segnale iniziale e la cancellazione delle subscription.

In ambienti isolati che non consentono al runner di gestire correttamente i
processi figli, con Node 22.8 o successivo si può usare:

```sh
node --test --experimental-test-isolation=none tests/*.test.cjs
```

`workbook-common-data.test.cjs` esegue query GraphQL sui resolver reali di
`workbook`, `workbooks`, `sheet` e `sheets`, con database e autenticazione isolati.
Verifica che `Workbook.commonData` esponga ai docenti soltanto i campi della
costante `TEACHER_READABLE_WORKBOOK_FIELDS` (`contest_year`), anche attraverso
alias e frammenti. Amministratori e
supervisori mantengono tutti i campi; `Sheet.commonData` rimane invariato.
Il test del contesto di visualizzazione verifica che Archimede possa essere
visualizzato senza chiavi di correzione, mantenendo rigorosa la validazione
server. Questa protezione riguarda la configurazione del workbook: le risposte
corrette già incluse nei risultati delle righe restano visibili come previsto.

`csv-export.test.cjs` verifica la serializzazione condivisa `unparseCsv`, usata
per gli export delle righe del foglio (anche selezionate o depermutate),
dell'elenco dei fogli e della classifica. I valori testuali e le intestazioni
che iniziano con `=`, `+`, `-`, `@`, tab o ritorni a capo ricevono un apostrofo
tramite `escapeFormulae`; il controllo copre anche formule su più righe.
Fanno eccezione i numeri (`-3`, `+2`, `-3,5`) e il segno da solo, come `-`
(risposta nulla): non sono formule e vengono esportati senza apostrofo, così i
punteggi negativi restano numeri nei fogli di calcolo.
I test rileggono il CSV con Papa Parse per verificare separatori, virgolette,
Unicode, celle vuote e numeri. L'apostrofo aggiunto ai testi sospetti è parte
del CSV e può essere visibile quando il file viene letto da altri programmi.
All'importazione `CsvImport` lo rimuove con `unescapeCsvValue`, così un CSV
esportato e reimportato conserva i valori originali; viene rimosso anche da
`'-`, prodotto dalle versioni precedenti per la risposta nulla.
I file scaricati (`csvBlob`) iniziano con il BOM UTF-8; il test verifica che
la lettura li riporti ai valori originali.
Non viene eseguito un collaudo automatico in Excel o LibreOffice.


`logging.test.cjs` verifica il plugin GraphQL, i log WebSocket e la diagnostica
con valori personali/segreti sintetici, nomi di operazione e alias ostili,
errori e codici non riconosciuti. Controlla il file applicativo giornaliero,
che sul log del server arrivi solo l'errore imprevisto, i campi comuni
(`level`, `source`), l'ID utente negli eventi applicativi, i campi riservati non
sovrascrivibili, la pubblicazione in tempo reale e il limite alle segnalazioni
quando Redis non risponde. Verifica inoltre che in `app/` non ci siano chiamate
dirette a `console` e che i nomi degli eventi siano sempre statici.
`apollo-subscription-errors.test.cjs` verifica che gli errori di trasporto delle
subscription abbiano il codice `WEBSOCKET_CONNECTION_ERROR`, preservando i
codici degli errori GraphQL del server, e che una riconnessione WebSocket
ricarichi le query attive. La diagnostica riconosce anche gli
errori incapsulati da Apollo e stampa solo un messaggio statico, senza dettagli
grezzi. `sheet-cursors.test.cjs` verifica che tutte le subscription del foglio
abbiano un callback di errore esplicito.
La pulizia viene provata esclusivamente in directory temporanee: limite dei
30 giorni UTC, vecchi formati, dry-run, esecuzioni ripetute, configurazioni
invalide, date non valide, file estranei, directory e link simbolici.

`create-sheets.test.cjs` esegue il resolver e i controlli di autorizzazione reali
con collezioni simulate: anonimi e utenti senza privilegi amministrativi globali
vengono bloccati prima di accedere ai dati di importazione, anche se il contesto
dichiara `isAdmin`. Verifica importazioni amministrative su fogli nuovi ed
esistenti, righe, permessi, dry-run e rifiuto dei permessi importati non validi.

`sheet-subscriptions.test.cjs` verifica i resolver delle sei subscription dei
fogli con i controlli di autorizzazione reali e MongoDB/Redis simulati. Copre
utenti anonimi e senza accesso, tutti i ruoli di lettura, isolamento tra fogli,
assenza di letture MongoDB per evento e chiusura dell'iteratore Redis.

Le subscription verificano utente e permessi del foglio solo all'iscrizione.
I test verificano che le subscription esistenti continuino a ricevere eventi
dopo una revoca, mentre le nuove iscrizioni siano respinte. Per applicare una
revoca alle subscription esistenti occorre riavviare tutte le istanze WebSocket,
come descritto nel README. I ruoli memorizzati nel contesto WebSocket non
sostituiscono il controllo nel database all'iscrizione.

`scan-image.test.cjs` esegue la route reale delle immagini con autorizzazione
reale, database simulato e file sintetici in directory temporanee. Verifica
immagini PNG/JPEG/WebP/GIF autorizzate, ID e nomi non validi, traversal anche
codificato, file mancanti, directory e link simbolici verso altri job o file
esterni. Controlla inoltre la sostituzione del file con un link prima
dell'apertura e la chiusura dei descrittori. Non richiede scansioni reali né
esegue un test del routing HTTP attraverso un server Next.js avviato.

`app-logs.test.cjs` verifica la lettura dei log applicativi su directory
temporanee: giorni in ordine, lettura dalla fine su più blocchi con limite e
indicazione degli eventi più vecchi, righe non valide, file senza a capo finale,
giorni non validi e link simbolici. Esegue query e subscription con database e
Redis simulati: accesso riservato agli amministratori, email dell'utente che ha
eseguito l'operazione, storia non disponibile senza `LOG_DIR`.
Controlla infine che la pagina segua gli eventi in tempo reale sul giorno più
recente, anche senza `LOG_DIR`, e non sui giorni passati.

`user-menu.test.cjs` monta il menu dell'utente nella barra superiore con React
DOM e jsdom: il menu si apre cliccando l'email; gli amministratori vedono utenti,
file, logs e logout, i supervisori utenti e logout, gli altri utenti solo
logout. Verifica la chiusura con Esc (con il focus che torna sull'email), con un
clic fuori dal menu e scegliendo una voce.

`worker-files.test.cjs` verifica la pagina dei file condivisi con i worker
archiomr su directory temporanee: elenco con lavoro e cartella di ogni file,
aree non configurate o mancanti, rifiuto di traversal e link simbolici,
cancellazione con rimozione delle sole cartelle dei lavori rimaste vuote. Esegue
la route di download (solo amministratori, apertura o download) e i resolver con
database simulato: unione con i lavori registrati e cancellazione di un gruppo
senza toccare gli altri file. Simula una cartella creata da un worker e non
scrivibile dall'applicazione: il file resta e viene segnalato con il motivo
`permission` (il test è saltato se eseguito come root).

`spool-file.test.cjs` verifica che i file per i worker di archiomr restino con
il suffisso `.part`, che i worker ignorano, finché non vengono pubblicati, e che
si possano scartare. Esegue la route reale di upload con database simulato e
directory temporanee: il PDF compare con l'ID del lavoro registrato, mentre una
transazione o una scrittura fallita non lasciano né file né lavori e non
cambiano il contatore `nScanJobs`.

`olimanager-transfers.test.cjs` esegue i tre resolver di trasferimento con dati
simulati e verifica l’uso della richiesta OAuth dell’amministratore, i controlli
di accesso locali e il rifiuto dei vecchi argomenti username/password. I test OAuth
verificano anche che sessioni diverse usino token distinti e che cookie e password
non vengano inoltrati a Olimanager. Non vengono eseguite scritture remote.

`olimanager-jobs.test.cjs` verifica autorizzazione, validazione e protezione dalla
riapertura. La suite opzionale con MongoDB reale prova unione dei target,
deduplicazione, errori per riga, esclusione tra worker, ripresa della preparazione
e dei blocchi, lease scadute e revoca dell'amministratore:

```sh
OLIMANAGER_WORKER_TEST_URI=mongodb://127.0.0.1:27017/ node --test tests/olimanager-jobs.test.cjs
```

Accetta solo un server locale. Crea database temporanei con nomi unici
`olifogli_worker_test_*` e li elimina alla fine; non usa il database applicativo
né contatta Olimanager. Il server deve supportare transazioni MongoDB.

`olimanager-remote-check.test.cjs` verifica con risposte GraphQL simulate il
confronto anagrafico, i permessi sulla gara, gli esiti non verificabili e la
scadenza OAuth. Verifica inoltre cifratura e vincolo della delega a job, utente ed
endpoint. Non contatta Olimanager. La suite MongoDB opzionale verifica anche
pausa per nuovo login, rinnovo della delega, ripresa delle sole righe pendenti e
rimozione delle credenziali alla conclusione.

`olimanager-job-events.test.cjs` verifica che la subscription dei lavori sia
riservata agli amministratori, ricontrolli i permessi sugli eventi e invii
soltanto un segnale di aggiornamento. Verifica il filtro dei Change Streams:
stato e conteggi producono notifiche, i rinnovi della lease sono esclusi.

`olimanager-participant-match.test.cjs` verifica il payload di
`matchOrCreateParticipant`, OAuth, creazione e abbinamento, assenti, righe non
valide, link esistenti, abbinamenti multipli ed errori senza esporre dati privati.
L’integrazione opzionale in `olimanager-jobs.test.cjs` verifica anche la persistenza
atomica del link e dell’esito, pausa/ripresa OAuth e perdita della lease dopo
un’operazione remota. Usa solo database locali temporanei, senza chiamate a staging.

`olimanager-results-transfer.test.cjs` verifica il payload dei punteggi assoluti,
il controllo preventivo del collegamento e del totale, righe assenti/non valide,
permessi, scadenza OAuth e rifiuti del provider. L’integrazione opzionale con
MongoDB verifica data di sincronizzazione, conteggio esatto anche al reinvio,
pausa/ripresa, perdita della lease e rollback di metadati/esiti/contatori.

I test dei risultati coprono inoltre uguaglianza senza mutation, prima
sincronizzazione, modifiche solo locali, modifiche remote o simultanee,
convergenza, binding dello storico a endpoint/gara/partecipante, totali manuali,
squalifiche, esercizi mancanti/in più e distinzione tra zero e null. L’integrazione
verifica che i conflitti conservino storico, timestamp e conteggi e che i valori
diversi siano disponibili negli item del lavoro.

`sheet-encryption.test.cjs` verifica la compatibilità della crittografia con
Decripta, le righe già cifrate o già in chiaro, password errate, payload alterati,
salt diversi e l'autenticazione delle buste temporanee contenenti chiavi o password. I test opzionali su MongoDB verificano accodamento senza chiavi
persistenti, cifratura dei fogli non finalizzati, perdita della chiave dopo un
blocco committato e nuova richiesta senza ricifrare le righe già completate.
Per Decripta verificano anche il ripristino atomico, gli errori per riga con
cifrato preservato e il rilancio dopo un blocco di righe già decriptate.
Il test Redis usa solo Pub/Sub, con chiavi sintetiche e senza scritture persistenti:

```sh
OLIMANAGER_WORKER_TEST_URI=mongodb://127.0.0.1:27017/ \
SHEET_ENCRYPTION_TEST_REDIS_URL=redis://127.0.0.1:6379 \
node --test tests/sheet-encryption.test.cjs
```


`worker-heartbeat.test.cjs` verifica il segnale di presenza anche senza job,
rinnovo, scadenza, più istanze e arresto con una scrittura ancora in corso.
Controlla inoltre accesso riservato agli amministratori e i quattro stati del
pannello (verifica, attivo, nessun worker, stato non verificabile), compreso un
errore di rete dopo un risultato attivo memorizzato nella cache. Con
`OLIMANAGER_WORKER_TEST_URI` impostato verifica anche presenza e indice TTL su
un database MongoDB temporaneo, usando le stesse restrizioni locali delle altre
suite del worker.

`migrations.test.cjs` verifica che `migrate-mongo-config.js` non imposti
`databaseName`, così le migrazioni usano il database dell'URL come l'app.
