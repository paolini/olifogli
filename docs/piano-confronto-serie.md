# Piano: confronto tra serie nei report del raccoglitore

Stato: **deciso, non ancora implementato** (2026-12-12). Questo documento
raccoglie le scelte; quando il lavoro sarà fatto, la descrizione del
comportamento va spostata in [architettura.md](architettura.md#report-del-raccoglitore).

## Obiettivo

Nei report del raccoglitore si possono definire più **serie**, cioè più
combinazioni di filtri, e vederle a confronto negli stessi grafici: ad esempio
un distretto contro il totale, una macroarea contro un'altra, LS contro TP, il
1° anno contro il 2°.

## Decisioni

1. **Lo schema diventa un filtro come gli altri** (primo passo, indipendente).
2. **Numero di serie libero** (N), con un pulsante «+ Aggiungi serie».
3. **Una nuova serie nasce come copia della prima**; poi si modificano i
   filtri.
4. **Filtri per serie**: distretto, stato, macroarea, indirizzo, anno di corso.
   **Filtri comuni** a tutte le serie: schema e prova (ordinarie/riserva). Lo
   schema perché schemi diversi hanno punteggi massimi e quesiti diversi; la
   prova perché ordinarie e riserva hanno domande diverse.
5. **Report con il confronto**: Distribuzione, Distribuzione Quesiti,
   Partecipanti. La Classifica resta con una sola serie (la prima). La
   Distribuzione Temporale per ora resta con una sola serie.

## 1. Filtro sullo schema

Oggi lo schema non si comporta come gli altri filtri:

- i report restituiscono già una sezione per schema, quindi lo schema fa sia da
  filtro sia da raggruppamento;
- `WorkbookRanking`, `WorkbookAgeDistribution` e `WorkbookTimeDistribution`
  passano `{ schema: 'archimede_biennio' }` a `useSheetsFilterWithQuerystring`,
  ma il valore finisce in `filterState.schema`, che nessuno legge;
- la Classifica richiede uno schema (`skip: !schemaFilter`, messaggio
  «Seleziona uno schema») e, se ce n'è uno solo, lo imposta riscrivendo l'URL
  in un `useEffect`.

Modifiche:

- `schemaFilter` vuoto vale «tutti gli schemi» ovunque; i report mostrano una
  sezione per schema, come oggi;
- si toglie il valore iniziale `schema` da `SheetsFilterState`,
  `useSheetsFilterState` e `useSheetsFilterWithQuerystring`;
- la Classifica mostra una tabella per schema e non riscrive più l'URL.

## 2. Modello e URL

- La prima serie usa i parametri attuali (`distrettoFilter`, `statoFilter`,
  `macroareaFilter`, `indirizzoFilter`, `classYearFilter`): i link esistenti
  restano validi.
- Le serie successive usano un prefisso: `s2_distrettoFilter`,
  `s3_classYearFilter`, …
- `series=N` dice quante serie ci sono: serve perché una serie con tutti i
  filtri vuoti («tutti») non ha altri parametri nell'URL. Assente vuol dire una
  serie sola.
- Rimuovendo una serie in mezzo, le successive vengono rinumerate.
- `useSheetsFilterWithQuerystring` restituisce, oltre a `filterState` (prima
  serie più filtri comuni, per i componenti che non gestiscono il confronto),
  `series: SheetsFilterState[]`, `addSeries()` e `removeSeries(i)`.

## 3. Interfaccia dei filtri

- Una riga con i filtri comuni (schema, prova).
- Una riga per serie: indicatore del colore della serie, i selettori della
  serie, il conteggio «N fogli con M righe» della serie e, dalla seconda serie,
  un pulsante × per toglierla.
- «+ Aggiungi serie» sotto l'ultima riga, solo nei report che supportano il
  confronto (`SheetsFilter` riceve una prop che lo abilita).
- Ogni serie ha un'etichetta automatica ricavata dai filtri attivi (ad esempio
  «Pisa · LS · 2° anno», oppure «Tutti»), usata nelle legende e nelle
  intestazioni.

## 4. Query

Il backend non cambia: per ogni serie si esegue la stessa query del report con
le variabili di quella serie (`reportFilterVariables` e
`reportRowFilterVariables` applicate alla serie). Un hook comune
(`useSeriesReports`) esegue le N query e le rifà tutte all'arrivo di un
aggiornamento del raccoglitore, rispettando il limite di un aggiornamento ogni
10 secondi.

## 5. Grafici

Con una sola serie i grafici restano come oggi. Con due o più serie:

- **Colori**: una tavolozza fissa, la prima serie mantiene il blu attuale
  (`#3b82f6`).
- **Valori in percentuale** sul totale della serie, perché le serie possono
  avere dimensioni molto diverse.
- Un grafico per schema; una serie senza dati per quello schema compare in
  legenda come «nessun dato».

Per report:

- **Distribuzione**: barre affiancate per serie sui punteggi (unione dei
  punteggi di tutte le serie; il raggruppamento a 5 vale per tutte), in % della
  serie. Le linee dei percentili, se attive, una per serie nel colore della
  serie. Nell'intestazione una tabella con serie, totale studenti, μ e σ.
- **Distribuzione Quesiti**: il grafico principale mostra, per ogni quesito,
  la % di risposte giuste con una barra per serie; il tooltip riporta giuste,
  sbagliate, vuote e nulle della serie. Nel dettaglio di ogni quesito, una riga
  di conteggi per serie e `AnswerDistributionChart` con barre affiancate per
  serie, in %.
- **Partecipanti**: la tabella scuole/alunni per indirizzo ha una coppia di
  colonne per serie; età e anno di corso con barre affiancate in %.

## Ordine di lavoro

1. Filtro sullo schema (commit separato).
2. Modello delle serie nell'URL e interfaccia dei filtri.
3. Distribuzione.
4. Distribuzione Quesiti.
5. Partecipanti.
6. Documentazione in `architettura.md` e rimozione di questo piano, o sua
   riduzione a cronaca delle scelte.
