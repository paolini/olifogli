# Documenti di gara

Gli amministratori di Olifogli caricano i PDF con i testi della gara; i
referenti di istituto (RI) li scaricano dalla pagina `/documents` («testi»
nel menu utente). Issue #99.

## Fascicoli, file e plichi

Un **fascicolo** (`document_folders`, tipo `DocumentFolder` in
`app/lib/models.ts`) ha un nome scelto dall'amministratore (per esempio «Gara
di Archimede»), un'edizione Olimanager, le regole di accesso e le date di
apertura e chiusura.

Ogni **file** (`document_files`) appartiene a un fascicolo e ha:

- `filename`: il nome con cui è stato caricato, mostrato solo agli
  amministratori;
- `downloadName`: il nome del file scaricato, all'inizio uguale a `filename`;
- `variant`: il nome del plico (per esempio «01»), scelto
  dall'amministratore; vuoto se il file va a tutte le scuole.

I **plichi** di un fascicolo sono i valori distinti di `variant` dei suoi file
(`folderVariants` in `app/lib/documents.ts`): non hanno un documento proprio nel
database. Nell'interfaccia e nei messaggi per gli amministratori si chiamano
«plichi»; nel codice e nel database restano `variant`. Al caricamento si indica
il plico dei file caricati insieme (per esempio tutti i `01_*.pdf` con «01»);
plico e nome scaricato si possono poi cambiare file per file, e il plico anche
su più file selezionati. La pagina del fascicolo avvisa se i plichi non hanno
tutti lo stesso numero di file.

I PDF sono salvati in `DOCUMENTS_DIR` (default `/app/documents`, volume
`./documents` in produzione, vedi [deploy.md](deploy.md#volumi)) con nome
`<id del file>.pdf`; nomi, plico, dimensione e `sha256` stanno nel database.
Il caricamento (`POST /api/documents`, `app/api/documents/route.ts`) accetta
più file insieme e rifiuta tutto se uno non inizia con `%PDF-`. In sviluppo
impostare `DOCUMENTS_DIR` nel `.env` su una directory scrivibile.

## Date

Il fascicolo ha una data di apertura e una di chiusura, facoltative
(`isDocumentOpen`):

- senza data di apertura il fascicolo non è disponibile: fa da bozza mentre
  l'amministratore carica i file;
- senza data di chiusura non chiude;
- fuori dalla finestra nessun RI apre il fascicolo, scarica o riceve un
  plico.

Un fascicolo programmato per aprirsi più avanti compare già agli RI con il nome
e la data di apertura (ed eventualmente di chiusura), ma senza i collegamenti
alle scuole finché non si apre. Un fascicolo chiuso non compare più.

Chi ha fascicoli aperti o in arrivo li vede anche nella home page, nella sezione
«Testo della gara» prima di «Partecipanti e correzione» (`HomeDocuments` in
`app/components/Documents.tsx`): una tabella con gara (il fascicolo), codice
meccanografico, scuola, città e disponibilità; nella prima colonna
«Apri» apre il fascicolo per quella scuola ed è disabilitato fuori dalle date di
apertura e chiusura, che la disponibilità mostra sempre. Senza
fascicoli la sezione non compare. Serve
una sessione che legga olimpiadi-scientifiche: un login con lo scope `api`.

## Chi apre il fascicolo

- Gli **amministratori di Olifogli** vedono e scaricano tutto, in ogni momento
  (`/documents/files/<id>`), e sono i soli a creare fascicoli e caricare file.
- Le regole sono un elenco: basta soddisfarne una. Per ora c'è un solo tipo,
  `ri`: referente di un'iscrizione **valida** all'edizione del fascicolo. Con
  l'elenco vuoto vedono il fascicolo solo gli amministratori.
- La scelta **Scuole** (`schoolMode`) restringe la regola con un elenco di
  codici meccanografici (`schoolCodes`): «tutte» (`all`, il default), «solo
  quelle elencate» (`only`: un elenco vuoto non ammette nessuno) o «tutte
  tranne quelle elencate» (`except`). Con «tutte» il modulo nasconde l'elenco e
  salvando lo cancella: un elenco che non conta e non si vede sarebbe
  fuorviante. Le scuole non ammesse non vedono il fascicolo, né nella
  pagina dei testi né nella home, e non scaricano i file
  (`documentSchoolCodes`); senza la regola `ri` la scelta non ha effetto.
  I codici si scrivono uno per riga (vanno bene anche spazi, virgole o punti e
  virgola); `parseSchoolCodes` li porta in maiuscolo e rifiuta i codici con
  caratteri diversi da lettere e cifre. Togliere l'accesso a una scuola che ha
  già aperto il fascicolo non toglie il plico assegnato né i download
  registrati: blocca solo gli accessi successivi.
- I **supervisori di Olifogli** (`isSupervisor`) vedono in sola lettura
  quello che vedono gli amministratori: elenco dei fascicoli, impostazioni,
  plichi, file, scuole e registro dei download; scaricano i file da
  `/documents/files/<id>` come gli amministratori (il download è registrato).
  Non creano né modificano fascicoli e non caricano, rinominano, spostano o
  eliminano file: le mutation e il caricamento (`/api/documents`) restano
  riservati agli amministratori.
- Nessun altro vede niente: né OA né CD/RD.

I ruoli si leggono da olimpiadi-scientifiche a ogni richiesta (`loadMyRoles`,
`app/lib/olimanagerRoles.ts`, da `schools.mySubscriptions`) con la sessione
OAuth dell'utente; la pagina richiede quindi lo scope `api`. Un RI di più scuole
apre il fascicolo per ciascuna (`/documents?folder=<id>&school=<codice>`).

Le regole, le scuole ammesse e le date si possono cambiare in qualsiasi
momento; ogni modifica è registrata nei log applicativi
(`documents.folder_updated`).

## Assegnazione del plico

Quando un RI **apre il fascicolo** per una scuola (`openDocumentFolder`), se la
scuola non ha ancora un plico riceve quello assegnato a meno scuole, a parità a
caso (`chooseAlternative`), salvato in `document_assignments`; da allora la
scuola ha sempre quel plico. L'assegnazione è per scuola (codice meccanografico)
e fascicolo, non per utente. L'indice unico su (`folderId`, `schoolCode`) fa sì
che due aperture contemporanee concordino sullo stesso plico
(`assignFolderVariant` in `app/lib/documentsServer.ts`). Il plico non è segreto
e può comparire nel nome dei file.

La scuola vede i file del suo plico e quelli senza plico (`filesForVariant`) e
li scarica da `/documents/download/<file>/<codice meccanografico>`, che
controlla di nuovo ruoli, date e plico (e assegna il plico se la scuola non
aveva ancora aperto il fascicolo). Un fascicolo senza plichi non ha
assegnazioni.

Quello che le scuole hanno ricevuto deve restare noto: un file già scaricato da
una scuola, o il cui plico è già assegnato a una scuola (`inUse`), non si può
spostare in un altro plico; il nome scaricato invece si può sempre cambiare.
Un file così si può eliminare solo dopo una conferma esplicita
(`deleteDocumentFile` con `force`): le scuole non lo vedono più, ma i loro
download restano nel registro, con il nome che il file aveva
(`deletedFilename`); i download degli amministratori vengono cancellati.
Un fascicolo già aperto da una scuola non si può eliminare. Si possono
aggiungere file anche dopo l'apertura: le scuole del loro plico li vedono
subito.

## Registro dei download

Ogni download, non solo il primo, è registrato in `document_downloads`:
fascicolo, file, plico, versione (`sha256`), utente (`userId`), scuola
(assente per amministratori e supervisori), data e ora.

Nella pagina del fascicolo l'amministratore vede i plichi (con il numero di
file e di scuole) e la tabella delle **scuole** (`documentSchools`): una riga
per ogni scuola che ha aperto il fascicolo o scaricato qualcosa, con plico,
prima apertura e chi l'ha fatta, numero di download e ultimo download, più una
riga «amministratori» per i download di amministratori e supervisori. Cliccando sulla scuola si apre la
pagina dei suoi download (`/documents?folder=<id>&downloads=<codice>`, `*` per
gli amministratori), con file, plico, utente e versione; nome ed email sono
letti dalla collezione `users`.

Nella tabella delle scuole e in cima alla pagina dei download di una scuola
compaiono anche il nome della scuola, il distretto, con il link alla sua pagina
della rubrica (`/olimanager/<olimpiade>/<edizione>/<distretto>`), e i link ai
fogli Olifogli della scuola. Questi dati vengono dalla rubrica dell'edizione
del fascicolo (`useEditionSchools`, stessa query `olimanagerAddressBook` della
pagina della rubrica, quindi una chiamata a olimpiadi-scientifiche). Se la
rubrica non si carica, le colonne restano vuote.

Queste tabelle hanno lo stile di quella dei fogli di un raccoglitore
(`DataTable` in `app/components/DataTable.tsx`, che condivide con `Sheets.tsx`
intestazioni e pulsanti): si ordinano e si filtrano per colonna e mostrano le
prime 20 righe, poi dieci volte tante con «Mostra più». Righe filtrate e
ordinate nel browser: con un migliaio di scuole va bene; i download si leggono
una scuola alla volta.

Nei log applicativi vanno solo identificativi: `documents.folder_created`,
`documents.folder_updated`, `documents.folder_deleted`,
`documents.folder_opened` (con codice meccanografico e plico),
`documents.files_uploaded`, `documents.file_updated`,
`documents.files_variant_set`, `documents.file_deleted`,
`documents.file_downloaded`, `documents.school_downloaded`,
`documents.my_folders_viewed`.

## Possibili estensioni

- Regole per CD, RD e OA.
- Una gestione semplificata dei fascicoli con un unico file.
- Segnaposto nel nome scaricato (per esempio il codice della scuola).
- Una filigrana con il codice della scuola sui PDF scaricati.
