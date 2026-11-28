# Documenti di gara

Gli amministratori di Olifogli caricano i PDF con i testi della gara; i
referenti di istituto (RI) li scaricano dalla pagina `/documents` («documenti»
nel menu utente). Issue #99.

## Fascicoli, file e varianti

Un **fascicolo** (`document_folders`, tipo `DocumentFolder` in
`app/lib/models.ts`) ha un nome scelto dall'amministratore (per esempio «Gara
di Archimede»), un'edizione Olimanager, le regole di accesso e le date di
apertura e chiusura.

Ogni **file** (`document_files`) appartiene a un fascicolo e ha:

- `filename`: il nome con cui è stato caricato, mostrato solo agli
  amministratori;
- `downloadName`: il nome del file scaricato, all'inizio uguale a `filename`;
- `variant`: il nome della variante (per esempio «01»), scelto
  dall'amministratore; vuoto se il file va a tutte le scuole.

Le **varianti** di un fascicolo sono i valori distinti di `variant` dei suoi
file (`folderVariants` in `app/lib/documents.ts`): non hanno un documento
proprio nel database. Al caricamento si indica la variante dei file caricati
insieme (per esempio tutti i `01_*.pdf` con «01»); variante e nome scaricato si
possono poi cambiare file per file, e la variante anche su più file
selezionati. La pagina del fascicolo avvisa se le varianti non hanno tutte lo
stesso numero di file.

I PDF sono salvati in `DOCUMENTS_DIR` (default `/app/documents`, volume
`./documents` in produzione, vedi [deploy.md](deploy.md#volumi)) con nome
`<id del file>.pdf`; nomi, variante, dimensione e `sha256` stanno nel database.
Il caricamento (`POST /api/documents`, `app/api/documents/route.ts`) accetta
più file insieme e rifiuta tutto se uno non inizia con `%PDF-`. In sviluppo
impostare `DOCUMENTS_DIR` nel `.env` su una directory scrivibile.

## Date

Il fascicolo ha una data di apertura e una di chiusura, facoltative
(`isDocumentOpen`):

- senza data di apertura il fascicolo non è disponibile: fa da bozza mentre
  l'amministratore carica i file;
- senza data di chiusura non chiude;
- fuori dalla finestra nessun RI apre il fascicolo, scarica o riceve una
  variante.

Un fascicolo programmato per aprirsi più avanti compare già agli RI con il nome
e la data di apertura (ed eventualmente di chiusura), ma senza i collegamenti
alle scuole finché non si apre. Un fascicolo chiuso non compare più.

Chi ha fascicoli aperti o in arrivo li vede anche nella home page, nella sezione
«Documenti di gara» prima dei raccoglitori (`HomeDocuments` in
`app/components/Documents.tsx`): una tabella con fascicolo, scuola e
disponibilità. Senza fascicoli la sezione non compare. Serve
una sessione che legga olimpiadi-scientifiche: un login con lo scope `api`.

## Chi apre il fascicolo

- Gli **amministratori di Olifogli** vedono e scaricano tutto, in ogni momento
  (`/documents/files/<id>`), e sono i soli a creare fascicoli e caricare file.
- Le regole sono un elenco: basta soddisfarne una. Per ora c'è un solo tipo,
  `ri`: referente di un'iscrizione **valida** all'edizione del fascicolo. Con
  l'elenco vuoto vedono il fascicolo solo gli amministratori.
- Nessun altro vede niente: né OA né CD/RD, né supervisori di Olifogli.

I ruoli si leggono da olimpiadi-scientifiche a ogni richiesta (`loadMyRoles`,
`app/lib/olimanagerRoles.ts`, da `schools.mySubscriptions`) con la sessione
OAuth dell'utente; la pagina richiede quindi lo scope `api`. Un RI di più scuole
apre il fascicolo per ciascuna (`/documents?folder=<id>&school=<codice>`).

Le regole e le date si possono cambiare in qualsiasi momento; ogni modifica è
registrata nei log applicativi (`documents.folder_updated`).

## Assegnazione della variante

Quando un RI **apre il fascicolo** per una scuola (`openDocumentFolder`), se la
scuola non ha ancora una variante riceve quella assegnata a meno scuole, a
parità a caso (`chooseAlternative`), salvata in `document_assignments`; da
allora la scuola ha sempre quella variante. L'assegnazione è per scuola (codice
meccanografico) e fascicolo, non per utente. L'indice unico su (`folderId`,
`schoolCode`) fa sì che due aperture contemporanee concordino sulla stessa
variante (`assignFolderVariant` in `app/lib/documentsServer.ts`). La variante
non è segreta e può comparire nel nome dei file.

La scuola vede i file della sua variante e quelli senza variante
(`filesForVariant`) e li scarica da
`/documents/download/<file>/<codice meccanografico>`, che controlla di nuovo
ruoli, date e variante (e assegna la variante se la scuola non aveva ancora
aperto il fascicolo). Un fascicolo senza varianti non ha assegnazioni.

Quello che le scuole hanno ricevuto deve restare noto: un file già scaricato da
una scuola, o la cui variante è già assegnata a una scuola, non si può
cancellare né spostare in un'altra variante; il nome scaricato invece si può
sempre cambiare. Un fascicolo già aperto da una scuola non si può cancellare.
Si possono aggiungere file anche dopo l'apertura: le scuole della loro variante
li vedono subito.

## Registro dei download

Ogni download, non solo il primo, è registrato in `document_downloads`:
fascicolo, file, variante, versione (`sha256`), utente (`userId`), scuola
(assente per gli amministratori), data e ora.

Nella pagina del fascicolo l'amministratore vede le varianti (con il numero di
file e di scuole) e la tabella delle **scuole** (`documentSchools`): una riga
per ogni scuola che ha aperto il fascicolo o scaricato qualcosa, con variante,
prima apertura e chi l'ha fatta, numero di download e ultimo download, più una
riga «amministratori» per i loro download. Cliccando sulla scuola si apre la
pagina dei suoi download (`/documents?folder=<id>&downloads=<codice>`, `*` per
gli amministratori), con file, variante, utente e versione; nome ed email sono
letti dalla collezione `users`.

Queste tabelle hanno lo stile di quella dei fogli di un raccoglitore
(`DataTable` in `app/components/DataTable.tsx`, che condivide con `Sheets.tsx`
intestazioni e pulsanti): si ordinano e si filtrano per colonna e mostrano le
prime 20 righe, poi dieci volte tante con «Mostra più». Righe filtrate e
ordinate nel browser: con un migliaio di scuole va bene; i download si leggono
una scuola alla volta.

Nei log applicativi vanno solo identificativi: `documents.folder_created`,
`documents.folder_updated`, `documents.folder_deleted`,
`documents.folder_opened` (con codice meccanografico e variante),
`documents.files_uploaded`, `documents.file_updated`,
`documents.files_variant_set`, `documents.file_deleted`,
`documents.file_downloaded`, `documents.school_downloaded`,
`documents.my_folders_viewed`.

## Possibili estensioni

- Regole per CD, RD e OA.
- Una gestione semplificata dei fascicoli con un unico file.
- Segnaposto nel nome scaricato (per esempio il codice della scuola).
- Una filigrana con il codice della scuola sui PDF scaricati.
