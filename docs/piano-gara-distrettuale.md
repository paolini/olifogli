# Gara distrettuale: convocazioni e fogli da Olimanager

Stato: **implementato** (novembre 2026), da provare sulla gara distrettuale
2027 prima di eliminare i metodi obsoleti. Questo documento spiega come
funzionano le convocazioni alla gara distrettuale, come sono realizzate in
Olimanager e come le gestisce Olifogli, in modo da non ripetere le ricerche.
L'uso delle funzioni è descritto in
[olimanager.md](olimanager.md#importazione-dei-partecipanti). I punti non
confermati sono indicati come **dubbi**.

## Il processo

1. **Archimede.** I Referenti di Istituto (RI) inseriscono in Olifogli
   anagrafiche e risposte dei Giochi di Archimede; a fine correzione i dati
   vengono trasferiti in Olimanager come partecipanti dei contest scolastici.
2. **Segnalazioni degli RI.** Entro una scadenza gli RI indicano in Olimanager
   gli studenti meritevoli della propria scuola.
3. **Gara delle prime.** Nello stesso periodo si svolge la gara delle prime (vedi
   [sotto](#gara-delle-prime)), i cui qualificati possono essere convocati alla
   gara distrettuale.
4. **Convocazioni dei CD.** Fino a una scadenza successiva i CD (vedi
   [Chi fa cosa](#chi-fa-cosa)) decidono i convocati del proprio distretto: confermano o
   modificano le segnalazioni degli RI, aggiungono qualificati della gara delle
   prime e possono aggiungere anche studenti che non hanno partecipato né ad
   Archimede né alla gara delle prime (neanche come assenti). I convocati devono
   essere registrati su Olimanager.
5. **Liste dei convocati.** Dopo la scadenza dei CD lo staff lancia uno script
   che crea in Olimanager i partecipanti della gara distrettuale, distretto per
   distretto. In teoria si lancia una volta sola, ma di solito seguono
   correzioni e dimenticanze, quindi va rilanciato. In linea di principio un
   convocato non viene più tolto (account cancellato, adesione ritirata,
   convocazione revocata); se succede, è un'eccezione.
6. **Fogli in Olifogli.** Si creano i fogli del distretto e vi si importano i
   convocati; l'importazione si ripete dopo ogni nuovo lancio dello script.
7. **Gara distrettuale.** I CD inseriscono in Olifogli risposte e valutazioni
   degli esercizi dimostrativi entro una scadenza; Olifogli calcola i punteggi e
   i dati vengono trasferiti in Olimanager.
8. **Finale.** I CD segnalano in Olimanager i candidati alla finale di
   Cesenatico, entro le quote; uno script dello staff crea l'elenco dei
   convocati alla finale. Una parte dei posti è riservata a livello nazionale
   (per esempio a chi è andato bene alla finale precedente) e viene assegnata
   dagli amministratori.

## Terminologia

Olimanager serve più olimpiadi e usa termini generici; le olimpiadi di
matematica ne usano altri. Le sigle CD, RD e RI non compaiono in Olimanager, e
«distretto» solo in qualche testo delle pagine di una sede.

| API di Olimanager | Interfaccia di Olimanager | Olimpiadi di matematica |
|---|---|---|
| `Zone` | zona | distretto |
| `ZoneAdmin` | responsabile per la zona | CD o RD |
| `ZoneAdmin` con `isPrimary` | responsabile «(principale)» | CD |
| `Venue` | sede (sede ufficiale, sede di gara) | la scuola nelle gare scolastiche; il distretto nelle gare distrettuali |
| `Venue` con `parentVenue` | sottosede | — |
| `VenueAdmin` | responsabile per la sede; «referenti di zona» nelle email di massa | — |
| referente della scuola | referente scolastico | RI (referente di istituto) |
| `ParticipantType.qualified` | selezionati per la prossima fase | segnalati, convocati |
| amministratore dell'olimpiade | amministratore | staff |

Attenzione a due ambiguità:

- nel linguaggio comune il CD non è considerato un RD («il CD e gli RD»),
  mentre in Olimanager è uno dei responsabili della zona, quello principale. In
  questo documento «RD» indica gli altri responsabili della zona;
- per la gara distrettuale lo stesso distretto corrisponde a due oggetti: la
  zona, che vale per tutta l'olimpiade e ha come responsabili CD e RD, e la
  sede della gara di quell'anno, che ha i propri responsabili e non
  necessariamente le stesse persone.

## Chi fa cosa

- **RI**: responsabile in Olimanager della sede della propria scuola; segnala
  gli studenti della scuola.
- **CD**: responsabile principale della zona (`isPrimary`; nel vecchio export
  dei distretti era la colonna `cd = 1`); decide i convocati del distretto.
- **RD**: gli altri responsabili della zona; aiutano il CD.
- **Staff e amministratori dell'olimpiade**: gestiscono scadenze, script e
  quote riservate.

Nei fogli distrettuali di Olifogli la regola è: il CD è responsabile del foglio
(`manager`), gli RD del distretto sono aiutanti (`editor`). Un aiutante può
inserire e modificare le righe, ma non cambiare nome, schema e permessi del
foglio né chiuderlo. In pratica ci sono eccezioni che devono restare possibili:

- in alcuni distretti un RD, o un altro collaboratore, sostituisce di fatto il
  CD ed è responsabile del foglio;
- a volte gli amministratori di Olifogli si aggiungono come responsabili di un
  foglio per aiutare un CD.

Olifogli applica questa regola usando la zona, non la sede: responsabile è il
responsabile principale della zona, aiutanti gli altri, indipendentemente da chi
è responsabile della sede della gara in Olimanager (nel 2026 le sedi di
febbraio avevano da 1 a 4 responsabili). Chi sostituisce il CD va aggiunto a
mano nell'anteprima. Le eccezioni sono salvaguardate: sui fogli esistenti le
modifiche ai permessi partono deselezionate e quelle non scelte vengono
conservate.

## Come è realizzato in Olimanager

Descrizione del comportamento osservabile dall'API GraphQL, che è accessibile a
qualunque utente registrato, verificato a dicembre 2026 anche sul codice di
Olimanager (ramo `main` del 23/12/2026). Il codice sorgente è privato: qui si
descrive solo il comportamento, con i nomi delle pagine e degli script dello
staff. I nomi dei campi sono quelli dello schema GraphQL (una copia è
`graphql_schema.graphql` nel repository `oliquery`).

- **Segnalazioni e convocazioni** passano tutte dal campo
  `ParticipantType.qualified` («qualificato per la gara successiva»), impostato
  con la mutation `participants.updateResult(participantId, qualified)`. Nella
  tabella dei risultati è l'interruttore «Selezionato/a» («N selezionati per la
  prossima fase»). C'è **un solo campo per partecipante**: segnalazione dell'RI
  e convocazione del CD sono lo stesso interruttore, e vale per qualunque gara
  successiva. Possono impostarlo:
  - gli amministratori dell'olimpiade non in sola lettura, sempre, tranne quando
    la gara è `FINALIZED`;
  - i responsabili della sede (per Archimede l'RI, responsabile della sede della
    scuola), solo se la gara è `PUBLIC` e ha `allowResultUpload`;
  - i responsabili di una sede di qualunque gara dell'edizione che contiene la
    scuola, se la gara è scolastica (`SCHOOL`), con le stesse condizioni. In
    pratica sono CD e RD, una volta che sono responsabili della sede
    distrettuale.

  Olimanager registra chi ha impostato il campo per ultimo (visibile solo
  nell'amministrazione interna), ma l'API non lo espone e non dice chi ha
  creato un partecipante.
- **Pagine per le segnalazioni**: l'RI usa la pagina dei risultati della scuola
  (`/edition/<edizione>/school/<scuola>/results`), modificabile dal referente
  della scuola se la gara è `SCHOOL`, `PUBLIC` e con `allowResultUpload`. Gli
  amministratori usano `/edition/<edizione>/admin/competitors/results`. **Per i
  CD non c'è una pagina con i risultati di Archimede del distretto.** Le pagine
  della zona (`/edition/<edizione>/zone/<zona>/…`) sono state tolte nel
  novembre 2025 e mostrano solo l'avviso «Questa pagina non è più in uso»; il
  codice non c'è più e la pagina dei risultati della zona mostrava comunque
  solo le gare distrettuali, non quelle scolastiche. Le hanno sostituite le
  pagine della venue distrettuale, per i suoi responsabili (verificate sullo
  staging):
  - `/edition/<edizione>/venue/<venue>/participants/results`: risultati dei
    partecipanti della gara distrettuale, con l'interruttore «Selezionato/a»
    per la fase successiva (la finale);
  - `/edition/<edizione>/venue/<venue>/participants`: elenco dei partecipanti,
    con «Abilita eliminazione» per toglierli;
  - `/edition/<edizione>/venue/<venue>/participants/new-participant`: si
    sceglie una scuola e si aggiungono i suoi concorrenti; la tabella mostra
    anagrafica e classe, non i punteggi né le segnalazioni di Archimede.

  Il permesso dei CD sulle segnalazioni di Archimede delle scuole del distretto
  oggi si usa quindi solo dall'API.
- **Aggiunte e rimozioni dei CD**: un responsabile della venue distrettuale
  (non in sola lettura), con la gara `PUBLIC`, può aggiungere direttamente un
  concorrente registrato all'edizione di una scuola della venue
  (`manualCreateParticipant`, pagina
  `/edition/<edizione>/venue/<venue>/participants/new-participant`) e
  togliere un partecipante dalla venue (`deleteParticipant`). È così che il CD
  aggiunge studenti senza fasi precedenti e toglie chi non convoca. Gli RI non
  possono né aggiungere né togliere partecipanti nella gara distrettuale. La
  rimozione è logica: secondo il codice, aggiungendo di nuovo lo stesso
  concorrente il partecipante torna (non provato).
- **Scadenze**: non sono date registrate; lo staff apre e chiude le modifiche.
  Gli strumenti disponibili sono lo stato del contest (`ContestType.state`:
  `DRAFT`, `SCHEDULED`, `PUBLIC`, `FROZEN`, `FINALIZED`),
  `ContestType.allowResultUpload` (se gli amministratori delle venue possono
  caricare risultati e segnalare) e `VenueAdminType.readOnly` (amministratore
  in sola lettura; il valore è visibile solo agli amministratori). Le
  segnalazioni di RI, CD e RD sono possibili solo con la gara `PUBLIC` e
  `allowResultUpload`; in ogni altro stato può modificare solo lo staff, e con
  `FINALIZED` nessuno. Lo stato vale per tutta la gara: per chiudere le
  modifiche agli RI lasciandole aperte ai CD non basta, e servirebbe per
  esempio mettere in sola lettura (`readOnly`) i responsabili delle sedi delle
  scuole. **Dubbio**: non è verificato se sia questo il modo previsto.
- **Quote**: ogni venue può avere un numero massimo di qualificati
  (`VenueType.quota`; le sottosedi usano quella della venue principale). Il
  limite vale per tutti tranne gli amministratori dell'olimpiade, che possono
  superarlo, ed è così che vengono assegnati i posti riservati. Nelle gare
  scolastiche la venue è la scuola, quindi la quota limita le segnalazioni di
  ogni RI. Il campo va usato e serve in particolare per le segnalazioni alla
  finale. Nel 2026 le venue dei contest 31, 32 e 33 non avevano quote;
  **dubbio**: non è stato verificato se le avesse la gara distrettuale
  (contest 27).
- **Passaggio alla gara successiva**: due script dello staff.
  - `make_venues_from_zones <gara>` crea le venue di una gara distrettuale, una
    per zona, e ne rende responsabili i responsabili della zona; il CD può
    caricare i risultati (`allowAwardsUpload`).
  - `advance_qualified_participants <gara> <gara precedente>` crea un
    partecipante nella gara nuova per ogni qualificato della precedente, nella
    venue che contiene la sua scuola. Non duplica i partecipanti esistenti, quindi
    si può rilanciare. Si può limitare a una venue (`--venue`) o a un elenco di
    email (`--participants-email`), ma **non all'anno di corso**. Il filtro per
    email non serve per i partecipanti creati da Olifogli, che non hanno un
    account.

  Prima degli script la gara distrettuale non ha partecipanti. **Attenzione**:
  con l'opzione `--prev-contest`, `make_venues_from_zones` sembra creare i
  partecipanti per **tutti** gli studenti della zona appena nella gara
  precedente c'è almeno un qualificato, perché il controllo non è fatto
  studente per studente. Per i convocati va usato
  `advance_qualified_participants`. Da segnalare agli sviluppatori di
  Olimanager.
- **Venue e distretti**: Olimanager non registra a quale distretto appartiene
  una venue. Le venue delle gare distrettuali hanno il nome della zone,
  eventualmente seguito da una parentesi («Distretto di Pisa (Gara delle
  Prime)»), e Olifogli le abbina così (`app/lib/olimanagerVenueNames.ts`).
- L'approvazione dei concorrenti all'iscrizione all'edizione (da parte del
  referente della scuola) è un'altra cosa e non riguarda le convocazioni.

## Come lo gestisce Olifogli

- **Fogli**: lo schema `distrettuale` è in `VENUE_SHEET_SCHEMAS`
  (`app/lib/olimanagerVenueSheetConfig.ts`) con `scope: 'ZONE'` e
  `source: 'venues'`: un foglio per venue, chiamato come il distretto, con i
  permessi descritti in [Chi fa cosa](#chi-fa-cosa). Risposte corrette e punti
  stanno nel raccoglitore.
- **Righe**: il lavoro del worker `import_participants`
  (`app/lib/olimanagerParticipantImport.ts`, vedi [worker.md](worker.md)) legge
  i partecipanti del contest e li assegna al foglio dello stesso schema e
  contest della loro venue.
  - L'anteprima è calcolata dal worker e salvata negli item del lavoro, che resta
    in `awaiting_confirmation`; dopo la conferma le righe vengono create senza
    rileggere Olimanager.
  - Si aggiunge una riga per ogni partecipante non ancora collegato
    (`olimanager.participantId` e `olimanager.contestId`); le righe esistenti
    non vengono mai modificate né cancellate. L'importazione si può quindi
    rilanciare dopo ogni lancio dello script dei convocati.
  - Vengono solo segnalati: i partecipanti senza foglio, quelli già collegati a
    una riga di un altro foglio dello stesso contest (cambio di distretto), le
    righe collegate a partecipanti non più presenti in Olimanager e le righe
    senza collegamento.
  - La lettura richiede un account staff o amministratore dell'olimpiade.
- Quando l'importazione avrà funzionato sulla gara 2027 si potranno eliminare
  `createSheets`, `Schema.row_to_sheet`, `ImportazionePartecipantiDistrettuale`,
  `Distretti` e `SheetsCreation.tsx`.

## Gara delle prime

Serve a far proseguire verso la fase nazionale gli studenti molto giovani (di
prima) anche con un punteggio più basso; i suoi qualificati possono essere
convocati alla gara distrettuale. Nel 2026 i 61 qualificati sono stati tutti
convocati.

Nel 2026 la gara delle prime **non ha usato Olimanager per le iscrizioni**: le
3.062 righe dei 52 fogli `gara_prime` sono state inserite a mano in Olifogli
dal 7 gennaio al 3 febbraio, e i 2.772 partecipanti del contest 33 sono stati
creati da Olifogli dopo la gara («Crea/abbina partecipanti»:
`participantCreatedOn` dal 31 gennaio al 5 febbraio). 237 righe hanno l'id di
un partecipante del contest 31, copiato dalla migrazione
`20260114000000-copy-participant-id-to-gara-prime`.

I fogli `gara_prime` si creano già da Olimanager (strategia `venues`). Se
iscrivere i partecipanti in Olimanager prima della gara è **ancora da
decidere**; in quel caso l'importazione potrebbe riempire anche questi fogli.

### Selezione dei partecipanti tramite Olimanager

Proposta per il 2027, **da decidere**: gli insegnanti scelgono i migliori
studenti di prima tra i risultati di Archimede e i CD scelgono tra questi i
partecipanti alla gara delle prime, che è distrettuale. Con Olimanager così
com'è (dicembre 2026):

- gli RI possono segnalare dalla pagina dei risultati della scuola, con la gara
  di Archimede `PUBLIC` e `allowResultUpload`; una quota per scuola ne limita il
  numero;
- `advance_qualified_participants <gara delle prime> <Archimede Biennio>`
  porterebbe i segnalati nelle venue distrettuali della gara delle prime, di cui
  i CD sono responsabili.

Ostacoli:

- **un solo `qualified` per due gare successive**: dopo Archimede vengono sia la
  gara delle prime sia la gara di febbraio, e lo script prende tutti i
  qualificati della gara precedente. Se l'interruttore di Archimede Biennio
  serve anche per le prime, gli stessi studenti finiscono in tutte e due le
  gare; lo script non filtra per anno di corso;
- **nessuna pagina per i CD** per vedere e scegliere i segnalati del distretto
  (vedi sopra); inoltre CD e RI modificherebbero lo stesso interruttore, senza
  distinguere «proposto» da «convocato»;
- il CD può togliere un partecipante dalla propria venue dopo lo script, e
  aggiungerne (verificato sullo staging, vedi sotto).

Soluzioni possibili, da concordare con lo staff di Olimanager:

- **senza modifiche**: gli RI segnalano su Archimede Biennio solo studenti di
  prima, lo staff lancia lo script per la gara delle prime e i CD tolgono dalla
  propria venue chi non convocano. L'interruttore di Archimede Biennio non si
  può allora usare anche per le segnalazioni a febbraio degli studenti di
  prima;
- **due turni di selezione sullo stesso interruttore**, senza modifiche:
  1. gli RI selezionano su Archimede Biennio gli studenti per la gara delle
     prime;
  2. lo staff lancia `advance_qualified_participants <gara delle prime>
     <Archimede Biennio>` (anche più volte, per i ritardatari);
  3. lo staff azzera la selezione su Archimede. Non c'è una mutation di
     massa, ma `qualify_previous_contests_participants <gara di febbraio>
     <Archimede Biennio> <Archimede Triennio>`, lanciato quando la gara di
     febbraio non ha ancora partecipanti, imposta `qualified` a falso per
     tutti (provare prima con `--dry-run`). Senza accesso al server lo staff
     può solo togliere la selezione uno per uno, dall'interfaccia o con
     `updateResult`: il pannello Django non ha un'azione di massa;
  4. gli RI selezionano di nuovo, per la gara di febbraio;
  5. lo staff lancia lo script per la gara di febbraio da Archimede Biennio,
     da Archimede Triennio e dalla gara delle prime.

  La selezione per le prime resta registrata come partecipanti della gara delle
  prime. Dopo il passo 3 lo script per la gara delle prime non va più
  rilanciato, altrimenti vi porterebbe i selezionati per febbraio. Le due
  selezioni degli RI devono essere in sequenza, con la prima chiusa prima che
  si svolga la gara delle prime;
- **con modifiche a Olimanager**: un filtro per anno di corso nello script, una
  pagina per i CD con i segnalati del distretto e, meglio, uno stato «proposto»
  distinto da «convocato».

## Prova sullo staging (30/12/2026)

Prova dei permessi su `staging.olimpiadi-scientifiche.it`, edizione
`olifogli-test-2026`, con gli account di prova (`ta@olimanager.it` RI del
Liceo Avogadro di Biella, `ri2@olimanager.it` RI di un'altra scuola della
stessa provincia, `admin@olimanager.it` staff). Per la prova è stata creata la
gara distrettuale 12 «Gara delle Prime — prova selezione» (`ZONE`, `PUBLIC`)
con la venue 6 «Distretto di prova (Gara delle Prime)», che contiene il Liceo
Avogadro e ha `ri2` come responsabile, nel ruolo del CD. Gli script dello staff
non sono stati provati (richiedono l'accesso al server); il loro effetto è stato
simulato creando i partecipanti come staff.

| Prova | Esito |
|---|---|
| RI seleziona uno studente della propria scuola (Archimede `PUBLIC`) | riuscita |
| RI di un'altra scuola seleziona lo stesso studente | rifiutata («You don't have permission to edit this participant.») |
| Quota 1 sulla venue della scuola, seconda selezione dell'RI | rifiutata («Venue quota is already full.») |
| Dopo aver tolto la prima selezione, nuova selezione | riuscita |
| CD seleziona uno studente di una scuola del distretto, con la quota piena | rifiutata: la quota vale anche per il CD |
| CD toglie una selezione e ne mette un'altra | riuscite |
| Staff crea il partecipante nella venue distrettuale (al posto dello script) | riuscita |
| CD aggiunge alla propria venue uno studente non selezionato | riuscita |
| RI aggiunge uno studente alla venue distrettuale | rifiutata |
| RI toglie un partecipante dalla venue distrettuale | rifiutata |
| CD toglie un partecipante dalla propria venue | riuscita |
| Staff toglie la selezione su Archimede; il partecipante della gara distrettuale resta | riuscita |
| RI seleziona di nuovo (secondo turno) | riuscita |

Alla fine la selezione su Archimede e la quota sono state riportate allo stato
iniziale. La gara 12 e la venue 6 sono rimaste sullo staging, con un
partecipante.

## Dati verificati (edizione `olimat27`, dicembre 2026)

Contest: 40 Test di ammissione Senior, 41 Stage Senior, 46 Archimede Biennio
(`SCHOOL`), 47 Archimede Triennio (`SCHOOL`), 53 Gara delle Prime (`ZONE`), 54
Gara di Febbraio (`ZONE`). Il 30/12/2026 i contest 46, 47, 53 e 54 sono `DRAFT`
con `allowResultUpload`, quindi gli RI non possono ancora segnalare. 46 e 47
hanno 16 esercizi da 0 a 5 punti; 53 e 54 non hanno ancora esercizi, e finché
mancano Olimanager rifiuta l'invio dei risultati («Il problema numero 1 non
esiste.»).

## Dati verificati (edizione `olimat26`)

Contest dell'edizione: 24 Test di ammissione Senior, 25 Stage Senior, 27 Gara
di Febbraio (`ZONE`), 31 Archimede Biennio (`SCHOOL`), 32 Archimede Triennio
(`SCHOOL`), 33 Gara delle Prime (`ZONE`), 39 Finale nazionale.

| Contest | Partecipanti | `qualified` | Qualificati presenti a febbraio |
|---|---|---|---|
| 31 Biennio | 65.365 | 3.699 | 3.531 |
| 32 Triennio | 61.342 | 5.020 | 4.813 |
| 33 Prime | 2.772 | 61 | 61 |
| 27 Febbraio | 11.127 (91 venue su 92) | 298 (per la finale) | — |

Dei 11.127 partecipanti di febbraio, 8.404 erano qualificati nei contest
precedenti, 2.521 vi avevano partecipato senza essere qualificati e 202 non
compaiono in nessuno dei tre. I 202 sono le aggiunte dei CD senza fasi
precedenti; i 2.521 sono convocazioni dei CD o modifiche successive alle
segnalazioni, e alcuni potrebbero essere partecipanti creati da Olifogli dopo la
gara. Per l'importazione conta l'elenco finale del contest.

Altre caratteristiche dei partecipanti del contest 27:

- sede ufficiale e sede di gara coincidono sempre; ogni concorrente ha un solo
  componente; la scuola è sempre presente;
- `birthDate` nel formato `AAAA-MM-GG`; `classYear` da 9 a 13 (convertito in
  1–5);
- campo aggiuntivo 73 «Taglia maglietta» con valori `S`, `M`, `L`, `XL` o vuoto
  (i campi 71 e 72 contengono i punteggi di Archimede);
- 92 venue, tutte abbinate a una delle 92 zone dell'olimpiade `olimat`, con da 1
  a 4 amministratori; nessuna sottosede. C'è anche la venue «Distretti Esteri».

## Il vecchio flusso di Olifogli

- Un foglio `distretti` (export degli RD: `distretto`, `id_distretto`, `cd`,
  `nome`, `cognome`, `email`, …) con `Distretti.row_to_sheet` creava i fogli
  `distrettuale`: il CD (`cd = 1`) responsabile, gli altri RD aiutanti; nei dati
  del foglio `_id_distretto` e `_referente`.
- Un foglio `importazione_partecipanti_distrettuale` (export CSV dei
  partecipanti, colonne come «Sede di partecipazione», «ID partecipante») con
  `ImportazionePartecipantiDistrettuale.row_to_sheet` creava le righe: nome del
  foglio = distretto senza «Distretto di »; dati `surname`, `name`,
  `birthDate`, `codice_meccanografico`, `nome_scuola`, `città_scuola`,
  `classYear`, `classSection`, `shirt_size`; `olimanager.participantId`;
  righe già presenti saltate per cognome, nome e data di nascita.
- Lo script `participants.py` di `oliquery` produce colonne diverse, quindi il
  CSV del 2025 veniva probabilmente dall'export dell'interfaccia di Olimanager.

## Interrogare Olimanager

Query verificate sull'API di produzione (`participants` accetta al massimo
`first: 100`):

```graphql
query($after: String) { participants { participants(contestId: 27, first: 100, after: $after) {
  totalCount pageInfo { hasNextPage endCursor }
  edges { node { pk qualified officialVenue { id name } competingVenue { id }
    competitor { pk school { externalId name location { city { name } } }
      members { name surname birthDate classYear section } }
    extraFieldEntries { field { id fieldName } value } } } } } }

query { venues { venues(filters: {contest: {id: 27}}) {
  id name quota parentVenue { id } admins { user { email } } } } }

query { zones { zones(filters: {olympiad: {id: {exact: "olimat"}}}) {
  id name provinces { id } extraSchools { pk } admins { user { email } isPrimary } } } }
```

Attenzione alla sintassi: il filtro delle venue è `contest: {id: 27}` (senza
`exact`); `ZoneAdminType` non ha `name` e `VenueAdminType` non ha `id`. Leggere
tutti i partecipanti del contest 27 richiede circa 112 richieste in sequenza.

Per verifiche manuali si possono usare gli script del repository `oliquery`
(classe `Api` di `api.py`, login con le credenziali del file `.env`). Usare solo
query: il login è l'unica mutation ammessa; non chiamare `updateResult` o altre
mutation sui dati di produzione.

## Riepilogo dei dubbi

- Come si realizzerà la fase in cui modificano solo i CD: lo stato della gara
  vale per tutti, quindi non basta (forse con i responsabili delle sedi delle
  scuole in sola lettura).
- Se la gara distrettuale ha le quote impostate per le segnalazioni alla finale.
- Se la gara delle prime iscriverà i partecipanti in Olimanager prima della
  gara, e con quale selezione (vedi
  [Selezione dei partecipanti](#selezione-dei-partecipanti-tramite-olimanager)).
