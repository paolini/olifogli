# Token API

Un token API permette a un programma, per esempio un agente AI, di usare
Olifogli a nome di un utente, senza il login dal browser. Il programma ha gli
stessi permessi dell'utente: vede e modifica solo i fogli che l'utente vede e
modifica, e un amministratore dà al token i poteri di amministratore.

## Gestione

Solo amministratori e supervisori possono creare token, e i supervisori solo
in sola lettura: negli altri casi `createApiToken` risponde `FORBIDDEN`. Ognuno
gestisce i propri token dalla pagina **token API** (`/tokens`, voce del menu
utente, visibile ad amministratori e supervisori):

- **nome**: a cosa serve il token, per riconoscerlo nell'elenco;
- **durata**: 7, 30, 90 giorni o un anno (l'API accetta da 1 a 365 giorni);
- **sola lettura** (predefinito, obbligatorio per i supervisori): il token può
  eseguire solo query.

Il token è mostrato una sola volta, subito dopo la creazione: va copiato e
custodito come una password. Nell'elenco restano nome, inizio del token
(`olf_xxxx…`), permessi, scadenza e ultimo uso (aggiornato al più una volta al
minuto). **revoca** lo cancella subito. Ogni utente può avere al massimo 20
token attivi.

Elenco e revoca (`apiTokens`, `deleteApiToken`) restano disponibili a tutti:
un utente che non può più creare token, per esempio perché li ha creati prima
della restrizione o ha perso il ruolo, li vede su `/tokens` e può revocarli. I
suoi token restano validi fino alla scadenza o alla revoca.

I token si creano, si elencano e si revocano solo con la sessione del browser
(`apiTokens`, `createApiToken`, `deleteApiToken`): con un token queste
operazioni restituiscono `FORBIDDEN`, così un token non può crearne altri né
allungarsi la vita.

## Uso

Il token va nell'header `Authorization`:

```sh
curl -s https://<server>/graphql \
  -H 'Authorization: Bearer olf_…' \
  -H 'Content-Type: application/json' \
  -d '{"query":"{ me { email } workbooks { _id name } }"}'
```

- **GraphQL**: `POST /graphql` con corpo JSON. Le richieste GET senza header
  `apollo-require-preflight` sono bloccate dalla protezione CSRF di Apollo.
- **Schema**: in produzione l'introspezione è disabilitata; lo schema (SDL) si
  scarica con `GET /api/schema`, con lo stesso header (o con la sessione).
- **REST**: anche `/api/upload` (scansioni), `/api/documents` e
  `/api/worker-files` accettano il token; i caricamenti richiedono un token non
  in sola lettura.
- **Non disponibili**: le subscription WebSocket (solo cookie di sessione) e le
  operazioni che chiamano olimpiadi-scientifiche con l'OAuth dell'utente
  (rubrica, creazione dei fogli, verifiche e trasferimenti): rispondono con un
  errore. Il token OAuth di Olimanager non viene mai usato per conto di un
  token API.

Un header `Authorization` sostituisce il cookie di sessione: con un token non
valido, scaduto o revocato la richiesta è anonima (`UNAUTHENTICATED`). Con un
token in sola lettura mutation e subscription su HTTP sono rifiutate con
`FORBIDDEN` (HTTP 403) prima che qualunque resolver venga eseguito.

## Implementazione

- `app/lib/apiToken.ts`: formato (`olf_` + 32 byte casuali in base64url),
  hash SHA-256, lettura dell'header (`bearerToken`), verifica (`findApiToken`).
- Collezione `api_tokens` (`ApiToken` in `app/lib/models.ts`): si salva solo
  l'hash. Indici: `hash` univoco, `userId`, TTL su `expiresAt`, così MongoDB
  cancella i token scaduti; la scadenza è verificata anche a ogni richiesta.
- `get_context` (`app/graphql/types.ts`) autentica il token e mette nel
  contesto `apiToken` (`_id`, `readOnly`); le route REST usano lo stesso
  `get_context` e controllano `context.apiToken?.readOnly` prima di scrivere.
  Una nuova route REST che scrive deve fare lo stesso controllo.
- `apiTokenPlugin` (`app/graphql/api-token-plugin.ts`) blocca le operazioni
  diverse da `query` per i token in sola lettura.
- Log applicativi: `api_token.created` e `api_token.deleted` con `tokenId`;
  `graphql.request` riporta `apiTokenId` per le richieste fatte con un token.
