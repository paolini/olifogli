# Documenti di gara

Gli amministratori di Olifogli caricano i PDF con i testi della gara; i
referenti di istituto (RI) li scaricano dalla pagina `/documents` («documenti»
nel menu utente). Issue #99.

## File e alternative

Il **file** è l'oggetto base (`document_files`, tipo `DocumentFile` in
`app/lib/models.ts`). Si carica e basta: olimpiade ed edizione Olimanager si
scelgono al caricamento e non si cambiano più; il titolo è il nome del file
senza `.pdf` (`titleFromFilename`).

Più file legati da un `groupId` sono **alternative** (per esempio un PDF per
ogni gruppo di varianti del compito): ogni scuola ne riceve una sola, sempre la
stessa. Le alternative nascono:

- al caricamento di più file insieme, spuntando «sono alternative»;
- dopo, selezionando più documenti nell'elenco e premendo «Rendi alternative»
  (`groupDocumentFiles`). Se uno dei file è già in un gruppo, gli altri entrano
  lì e ne prendono titolo, regole e date. Due gruppi che hanno già file
  assegnati non si possono unire. Le alternative devono essere della stessa
  edizione.

Titolo, edizione, regole e date sono uguali in tutto il gruppo: modificarli su
un'alternativa li modifica su tutte (`updateDocumentFile`). Il titolo di un
nuovo gruppo è l'inizio comune dei titoli dei file, senza numeri e separatori
finali («Testo gruppo 1», «Testo gruppo 2» → «Testo gruppo», `commonTitle`).
Un gruppo rimasto con un solo file e senza assegnazioni torna a essere un file
singolo.

I PDF sono salvati in `DOCUMENTS_DIR` (default `/app/documents`, volume
`./documents` in produzione, vedi [deploy.md](deploy.md#volumi)) con nome
`<id del file>.pdf`; nome originale, dimensione e `sha256` stanno nel database.
Il caricamento (`POST /api/documents`, `app/api/documents/route.ts`) accetta
più file insieme e rifiuta tutto se uno non inizia con `%PDF-`. In sviluppo
impostare `DOCUMENTS_DIR` nel `.env` su una directory scrivibile.

## Date

Ogni documento (file singolo o gruppo) ha una data di apertura e una di
chiusura, facoltative (`isDocumentOpen` in `app/lib/documents.ts`):

- senza data di apertura il documento non è disponibile. I file appena caricati
  non ne hanno: li vedono solo gli amministratori finché non viene impostata;
- senza data di chiusura non chiude;
- fuori dalla finestra nessun RI scarica e non si fanno nuove assegnazioni.

## Chi scarica

- Gli **amministratori di Olifogli** vedono e scaricano tutto, in ogni momento
  (`/documents/files/<id>`), e sono i soli a caricare e modificare.
- Le regole sono un elenco: basta soddisfarne una. Per ora c'è un solo tipo,
  `ri`: referente di un'iscrizione **valida** all'edizione del documento. Con
  l'elenco vuoto scaricano solo gli amministratori.
- Nessun altro vede niente: né OA né CD/RD, né supervisori di Olifogli.

I ruoli si leggono da Olimanager a ogni richiesta (`loadMyRoles`,
`app/lib/olimanagerRoles.ts`, da `schools.mySubscriptions`) con la sessione
OAuth dell'utente; la pagina richiede quindi lo scope `api`. Un RI di più scuole
scarica per ciascuna: `/documents/download/<gruppo o file>/<codice
meccanografico>` (`app/documents/download/[id]/[schoolCode]/route.ts`).

Le regole e le date si possono cambiare in qualsiasi momento; ogni modifica è
registrata nei log applicativi (`documents.file_updated`).

## Assegnazione

Per un gruppo di alternative, al **primo download** di una scuola si sceglie il
file assegnato a meno scuole, a parità a caso (`chooseAlternative`), e lo si
salva in `document_assignments`; da allora la scuola riceve sempre quel file.
L'assegnazione è per scuola (codice meccanografico), non per utente. L'indice
unico su (`groupId`, `schoolCode`) fa sì che due primi download contemporanei
concordino sullo stesso file (`assignDocumentFile` in
`app/lib/documentsServer.ts`). Un file singolo non ha assegnazioni.

Un file assegnato non si può cancellare né togliere dal gruppo: l'elenco delle
assegnazioni deve restare consultabile. Si possono aggiungere alternative anche
dopo l'apertura: entrano nella scelta per le scuole successive.

## Registro dei download

Ogni download, non solo il primo, è registrato in `document_downloads`: file,
gruppo, versione (`sha256`), utente (`userId`), scuola (assente per gli
amministratori), data e ora. Nella pagina del documento l'amministratore vede
le assegnazioni (scuola → file, con chi ha fatto il primo download) e il
registro completo, con nome ed email letti dalla collezione `users`.

Nei log applicativi vanno solo identificativi: `documents.files_uploaded`,
`documents.file_downloaded`, `documents.school_downloaded` (con il codice
meccanografico), `documents.file_updated`, `documents.files_grouped`,
`documents.file_ungrouped`, `documents.file_deleted`,
`documents.my_documents_viewed`.

## Possibili estensioni

- Regole per CD, RD e OA.
- Un'euristica sul nome dei file che proponga le regole.
- Una filigrana con il codice della scuola sui PDF scaricati.
