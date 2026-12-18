import type { GraphQLResolveInfo, GraphQLScalarType, GraphQLScalarTypeConfig } from 'graphql';
import type { ObjectId } from 'bson';
import { gql } from '@apollo/client';
import * as Apollo from '@apollo/client';
export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = { [_ in K]?: never };
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
export type Omit<T, K extends keyof T> = Pick<T, Exclude<keyof T, K>>;
export type RequireFields<T, K extends keyof T> = Omit<T, K> & { [P in K]-?: NonNullable<T[P]> };
const defaultOptions = {} as const;
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  Data: { input: any; output: any; }
  JSON: { input: JSON; output: JSON; }
  ObjectId: { input: ObjectId; output: ObjectId; }
  Timestamp: { input: Date; output: Date; }
};

export type AgeDistributionItem = {
  __typename?: 'AgeDistributionItem';
  age: Scalars['Int']['output'];
  rows: Scalars['Int']['output'];
};

export type AgeDistributionReport = {
  __typename?: 'AgeDistributionReport';
  classYearItems: Array<ClassYearDistributionItem>;
  items: Array<AgeDistributionItem>;
  mean?: Maybe<Scalars['Float']['output']>;
  schema: Scalars['String']['output'];
  totalRows: Scalars['Int']['output'];
  unknownAgeRows: Scalars['Int']['output'];
  unknownClassYearRows: Scalars['Int']['output'];
  variance?: Maybe<Scalars['Float']['output']>;
};

export type AnomalyIndices = {
  __typename?: 'AnomalyIndices';
  /** Risposte in bianco per studente. */
  blanks: Scalars['Float']['output'];
  /** Spearman tra le quote di risposte giuste per quesito e quelle del riferimento. */
  coherence?: Maybe<Scalars['Float']['output']>;
  coherenceProbability?: Maybe<Scalars['Float']['output']>;
  district?: Maybe<Scalars['String']['output']>;
  expectedHighScores: Scalars['Float']['output'];
  highScores: Scalars['Int']['output'];
  highScoresProbability?: Maybe<Scalars['Float']['output']>;
  /** Id del foglio, o nome del distretto. */
  key: Scalars['String']['output'];
  label: Scalars['String']['output'];
  mean: Scalars['Float']['output'];
  /** Probabilità di una media almeno così alta per caso. */
  meanProbability?: Maybe<Scalars['Float']['output']>;
  /** χ² dei punteggi in fasce da 5 punti. */
  shape?: Maybe<Scalars['Float']['output']>;
  shapeProbability?: Maybe<Scalars['Float']['output']>;
  sheetId?: Maybe<Scalars['ObjectId']['output']>;
  sheets: Scalars['Int']['output'];
  students: Scalars['Int']['output'];
  /** Solo distretti: fogli con probabilità della coda alta ≤ 1/100. */
  suspectSheets?: Maybe<Scalars['Int']['output']>;
};

export type AnomalyReport = {
  __typename?: 'AnomalyReport';
  blanks: Scalars['Float']['output'];
  districts: Array<AnomalyIndices>;
  highScoreRate: Scalars['Float']['output'];
  highScoreThreshold: Scalars['Float']['output'];
  mean: Scalars['Float']['output'];
  schema: Scalars['String']['output'];
  sheets: Array<AnomalyIndices>;
  simulations: Scalars['Int']['output'];
  students: Scalars['Int']['output'];
};

/** Token API personale (docs/api-token.md). Il token in chiaro è restituito solo da createApiToken. */
export type ApiToken = {
  __typename?: 'ApiToken';
  _id: Scalars['ObjectId']['output'];
  createdAt: Scalars['Timestamp']['output'];
  expiresAt: Scalars['Timestamp']['output'];
  /** Inizio del token, per riconoscerlo (olf_xxxx). */
  hint: Scalars['String']['output'];
  lastUsedAt?: Maybe<Scalars['Timestamp']['output']>;
  name: Scalars['String']['output'];
  readOnly: Scalars['Boolean']['output'];
};

/** Evento del log applicativo (docs/deploy.md). */
export type AppLogEntry = {
  __typename?: 'AppLogEntry';
  /** Gli altri campi dell'evento */
  data: Scalars['JSON']['output'];
  event: Scalars['String']['output'];
  level: Scalars['String']['output'];
  source: Scalars['String']['output'];
  /** ISO 8601, UTC */
  timestamp: Scalars['String']['output'];
  /** Email dell'utente userId, se esiste ancora */
  userEmail?: Maybe<Scalars['String']['output']>;
  userId?: Maybe<Scalars['String']['output']>;
};

export type AppLogs = {
  __typename?: 'AppLogs';
  /** false se LOG_DIR non è configurata */
  available: Scalars['Boolean']['output'];
  day?: Maybe<Scalars['String']['output']>;
  /** Giorni con un file di log, dal più recente */
  days: Array<Scalars['String']['output']>;
  /** Dal più recente */
  entries: Array<AppLogEntry>;
  /** true se il giorno contiene eventi più vecchi di quelli restituiti */
  truncated: Scalars['Boolean']['output'];
};

export type ClassYearDistributionItem = {
  __typename?: 'ClassYearDistributionItem';
  classYear: Scalars['Int']['output'];
  rows: Scalars['Int']['output'];
};

export type Config = {
  __typename?: 'Config';
  OLIMANAGER_URL?: Maybe<Scalars['String']['output']>;
};

export type CreatedApiToken = {
  __typename?: 'CreatedApiToken';
  apiToken: ApiToken;
  /** Il token in chiaro: non sarà più mostrato. */
  token: Scalars['String']['output'];
};

export type DistributionReport = {
  __typename?: 'DistributionReport';
  mean?: Maybe<Scalars['Float']['output']>;
  schema: Scalars['String']['output'];
  scoreDistribution: Array<ScoreDistributionItem>;
  totalStudents: Scalars['Int']['output'];
  variance?: Maybe<Scalars['Float']['output']>;
};

export type DocumentDownload = {
  __typename?: 'DocumentDownload';
  _id: Scalars['ObjectId']['output'];
  at: Scalars['Timestamp']['output'];
  fileId: Scalars['ObjectId']['output'];
  /** Nome attuale del file o, se è stato eliminato, quello che aveva */
  filename: Scalars['String']['output'];
  /** Assente per i download degli amministratori */
  schoolCode?: Maybe<Scalars['String']['output']>;
  sha256: Scalars['String']['output'];
  userEmail?: Maybe<Scalars['String']['output']>;
  userName?: Maybe<Scalars['String']['output']>;
  variant: Scalars['String']['output'];
};

/** File di un fascicolo; solo amministratori. */
export type DocumentFile = {
  __typename?: 'DocumentFile';
  _id: Scalars['ObjectId']['output'];
  /** Nome del file scaricato */
  downloadName: Scalars['String']['output'];
  /** Nome con cui è stato caricato */
  filename: Scalars['String']['output'];
  /** Già scaricato da una scuola o nel plico di una scuola: si elimina solo con force */
  inUse: Scalars['Boolean']['output'];
  nDownloads: Scalars['Int']['output'];
  sha256: Scalars['String']['output'];
  size: Scalars['Int']['output'];
  uploadedBy: Scalars['String']['output'];
  uploadedOn: Scalars['Timestamp']['output'];
  /** Vuoto: per tutte le scuole */
  variant: Scalars['String']['output'];
};

/** Fascicolo di documenti di gara (docs/documenti.md); amministratori e supervisori (in sola lettura). */
export type DocumentFolder = {
  __typename?: 'DocumentFolder';
  _id: Scalars['ObjectId']['output'];
  /** Senza data di chiusura non chiude */
  closesAt?: Maybe<Scalars['Timestamp']['output']>;
  createdBy: Scalars['String']['output'];
  createdOn: Scalars['Timestamp']['output'];
  editionId: Scalars['String']['output'];
  files: Array<DocumentFile>;
  nDownloads: Scalars['Int']['output'];
  nSchools: Scalars['Int']['output'];
  olympiadId: Scalars['String']['output'];
  open: Scalars['Boolean']['output'];
  /** Senza data di apertura il fascicolo non è disponibile */
  opensAt?: Maybe<Scalars['Timestamp']['output']>;
  rules: Array<DocumentRule>;
  /** Codici meccanografici dell'elenco; vuoto con all (salvando all l'elenco si cancella) */
  schoolCodes: Array<Scalars['String']['output']>;
  /** Scuole ammesse dalla regola: all (tutte), only (solo quelle elencate), except (tutte tranne quelle elencate) */
  schoolMode: Scalars['String']['output'];
  title: Scalars['String']['output'];
  updatedOn: Scalars['Timestamp']['output'];
  variants: Array<DocumentVariant>;
};

/** Regola di accesso a un fascicolo; per ora solo kind "ri". */
export type DocumentRule = {
  __typename?: 'DocumentRule';
  kind: Scalars['String']['output'];
};

export type DocumentRuleInput = {
  kind: Scalars['String']['input'];
};

/** Una scuola che ha aperto il fascicolo o scaricato qualcosa; schoolCode null raccoglie i download di amministratori e supervisori. */
export type DocumentSchool = {
  __typename?: 'DocumentSchool';
  /** Prima apertura del fascicolo, se la scuola ha un plico */
  assignedOn?: Maybe<Scalars['Timestamp']['output']>;
  /** Email di chi ha aperto il fascicolo, se l'utente esiste ancora */
  assignedToEmail?: Maybe<Scalars['String']['output']>;
  lastDownloadAt?: Maybe<Scalars['Timestamp']['output']>;
  nDownloads: Scalars['Int']['output'];
  schoolCode?: Maybe<Scalars['String']['output']>;
  /** Plico; assente se il fascicolo non ha plichi */
  variant?: Maybe<Scalars['String']['output']>;
};

export type DocumentVariant = {
  __typename?: 'DocumentVariant';
  nFiles: Scalars['Int']['output'];
  /** Scuole a cui è assegnata */
  nSchools: Scalars['Int']['output'];
  name: Scalars['String']['output'];
};

export type ExerciseDistributionAnswers = {
  __typename?: 'ExerciseDistributionAnswers';
  answer: Scalars['String']['output'];
  count: Scalars['Int']['output'];
};

export type ExerciseDistributionItem = {
  __typename?: 'ExerciseDistributionItem';
  answers: Array<ExerciseDistributionAnswers>;
  correct: Scalars['Int']['output'];
  correct_answer: Scalars['String']['output'];
  empty: Scalars['Int']['output'];
  exercise: Scalars['String']['output'];
  invalid: Scalars['Int']['output'];
  wrong: Scalars['Int']['output'];
};

export type ExerciseReport = {
  __typename?: 'ExerciseReport';
  exerciseDistribution: Array<ExerciseDistributionItem>;
  schema: Scalars['String']['output'];
  totalStudents: Scalars['Int']['output'];
};

export type Mutation = {
  __typename?: 'Mutation';
  /** Solo amministratori: crea un fascicolo, senza regole e senza date. */
  addDocumentFolder: DocumentFolder;
  addRow?: Maybe<Row>;
  addRows?: Maybe<Scalars['Int']['output']>;
  addSheet?: Maybe<Scalars['ObjectId']['output']>;
  addSheets?: Maybe<Scalars['Boolean']['output']>;
  addWorkbook?: Maybe<Workbook>;
  /** Solo amministratori: annulla un'importazione in attesa di conferma o di login. */
  cancelOlimanagerImport: OlimanagerJob;
  closeSheet?: Maybe<Scalars['Boolean']['output']>;
  /** Solo amministratori: conferma l'anteprima e accoda la creazione delle righe. */
  confirmOlimanagerImport: OlimanagerJob;
  /** Crea un token API dell'utente, valido expiresInDays giorni (1–365); non disponibile con un token. */
  createApiToken: CreatedApiToken;
  createSheets: Scalars['String']['output'];
  cryptSheets?: Maybe<Scalars['Boolean']['output']>;
  decryptSheets?: Maybe<Scalars['Boolean']['output']>;
  deleteAllRows?: Maybe<Scalars['Int']['output']>;
  /** Revoca un token API dell'utente; non disponibile con un token. */
  deleteApiToken: Scalars['Boolean']['output'];
  /** Solo amministratori; un file in uso (inUse) si elimina solo con force: restano i download delle scuole. */
  deleteDocumentFile: Scalars['Boolean']['output'];
  /** Solo amministratori: solo se nessuna scuola ha ancora aperto il fascicolo. */
  deleteDocumentFolder: Scalars['Boolean']['output'];
  deleteRow?: Maybe<Scalars['ObjectId']['output']>;
  /** Elimina le righe indicate, conservandole nello storico. Restituisce gli id delle voci dello storico (per restoreRowHistory). */
  deleteRows: Array<Scalars['ObjectId']['output']>;
  deleteScan?: Maybe<Scalars['Boolean']['output']>;
  /** Responsabili del foglio: cancella una generazione di fogli risposte e i suoi file PDF. */
  deleteScanSheetJob?: Maybe<Scalars['Boolean']['output']>;
  deleteSheet?: Maybe<Scalars['Boolean']['output']>;
  deleteSheets?: Maybe<Scalars['Boolean']['output']>;
  /** Chi può modificare le righe del foglio: toglie l'ID studente dalle righe indicate (senza rowIds da tutte). Una sola transazione. Restituisce il numero di righe modificate. */
  deleteStudentIds: Scalars['Int']['output'];
  deleteWorkbook?: Maybe<Scalars['ObjectId']['output']>;
  /** Solo amministratori: cancella tutti i file di un gruppo; non modifica il database. */
  deleteWorkerFileGroup: WorkerFileDeletion;
  /** Solo amministratori: cancella i file indicati. */
  deleteWorkerFiles: WorkerFileDeletion;
  /** Chi può modificare le righe del foglio: assegna ID studente consecutivi (dopo il più grande del foglio) alle righe indicate che non lo hanno, nell'ordine dato; senza rowIds a tutte le righe. Una sola transazione. Restituisce il numero di righe modificate. */
  generateStudentIds: Scalars['Int']['output'];
  lockSheet?: Maybe<Scalars['Boolean']['output']>;
  moveCursor?: Maybe<Scalars['Boolean']['output']>;
  olimanagerBulkUpdateResults: Scalars['Boolean']['output'];
  olimanagerCreateParticipant: Array<OlimanagerCreateResult>;
  olimanagerUpdateExtraFields: Array<OlimanagerUpdateExtraFieldsResult>;
  /** RI: apre il fascicolo per una sua scuola; alla prima apertura assegna il plico. */
  openDocumentFolder: OpenedDocumentFolder;
  openSheet?: Maybe<Scalars['Boolean']['output']>;
  patchRow?: Maybe<Row>;
  prepareOlimanagerVenueSheets: OlimanagerVenueSheetsPreview;
  /** Ricalcola i contatori denormalizzati del foglio dalle righe (solo admin). */
  recountSheet?: Maybe<Scalars['Boolean']['output']>;
  requestOlimanagerCheck: OlimanagerJob;
  /** Solo amministratori: accoda la lettura dei partecipanti del contest per i fogli del raccoglitore con lo schema indicato. */
  requestOlimanagerImport: OlimanagerJob;
  requestOlimanagerMatch: OlimanagerJob;
  requestOlimanagerResults: OlimanagerJob;
  /** Accoda la generazione dei fogli-risposta (olisheet) per le righe indicate, nel loro ordine (senza selectedRowIds tutte le righe del foglio). Con order le righe sono ordinate e gli ID studente mancanti vengono assegnati in quell'ordine. */
  requestScanSheetGeneration?: Maybe<Scalars['Boolean']['output']>;
  /** Chi può modificare le righe del foglio: ripristina le voci dello storico indicate (righe cancellate o versioni precedenti). Restituisce il numero di voci ripristinate. */
  restoreRowHistory: Scalars['Int']['output'];
  resumeOlimanagerCheck: OlimanagerJob;
  /** Solo amministratori: imposta il plico dei file indicati (vuoto: per tutte le scuole). */
  setDocumentFilesVariant: Scalars['Boolean']['output'];
  unlockSheet?: Maybe<Scalars['Boolean']['output']>;
  /** Solo amministratori: cambia nome scaricato e plico di un file. */
  updateDocumentFile: DocumentFile;
  /** Solo amministratori: sostituisce titolo, regole, scuole ammesse e date (null: nessuna data). */
  updateDocumentFolder: DocumentFolder;
  updateSetting: Setting;
  updateSheet?: Maybe<Scalars['Boolean']['output']>;
  updateSheets?: Maybe<Scalars['Boolean']['output']>;
  updateUserRole?: Maybe<User>;
  updateWorkbook?: Maybe<Scalars['Boolean']['output']>;
  validateRows?: Maybe<Scalars['Int']['output']>;
};


export type MutationAddDocumentFolderArgs = {
  editionId: Scalars['String']['input'];
  olympiadId: Scalars['String']['input'];
  title: Scalars['String']['input'];
};


export type MutationAddRowArgs = {
  data: Scalars['Data']['input'];
  sheetId: Scalars['ObjectId']['input'];
  tabId?: InputMaybe<Scalars['String']['input']>;
};


export type MutationAddRowsArgs = {
  columns: Array<Scalars['String']['input']>;
  rows: Array<Array<Scalars['String']['input']>>;
  sheetId: Scalars['ObjectId']['input'];
};


export type MutationAddSheetArgs = {
  name: Scalars['String']['input'];
  permissions?: InputMaybe<Array<PermissionInput>>;
  schema: Scalars['String']['input'];
  workbookId: Scalars['ObjectId']['input'];
};


export type MutationAddSheetsArgs = {
  sheets: Array<SheetInput>;
};


export type MutationAddWorkbookArgs = {
  name: Scalars['String']['input'];
};


export type MutationCancelOlimanagerImportArgs = {
  jobId: Scalars['ObjectId']['input'];
};


export type MutationCloseSheetArgs = {
  _id: Scalars['ObjectId']['input'];
};


export type MutationConfirmOlimanagerImportArgs = {
  jobId: Scalars['ObjectId']['input'];
};


export type MutationCreateApiTokenArgs = {
  expiresInDays: Scalars['Int']['input'];
  name: Scalars['String']['input'];
  readOnly: Scalars['Boolean']['input'];
};


export type MutationCreateSheetsArgs = {
  dry?: InputMaybe<Scalars['Boolean']['input']>;
  rowIds?: InputMaybe<Array<Scalars['ObjectId']['input']>>;
  sheetId: Scalars['ObjectId']['input'];
};


export type MutationCryptSheetsArgs = {
  password: Scalars['String']['input'];
  sheetIds: Array<Scalars['ObjectId']['input']>;
};


export type MutationDecryptSheetsArgs = {
  password: Scalars['String']['input'];
  sheetIds: Array<Scalars['ObjectId']['input']>;
};


export type MutationDeleteAllRowsArgs = {
  sheetId: Scalars['ObjectId']['input'];
};


export type MutationDeleteApiTokenArgs = {
  _id: Scalars['ObjectId']['input'];
};


export type MutationDeleteDocumentFileArgs = {
  _id: Scalars['ObjectId']['input'];
  force?: InputMaybe<Scalars['Boolean']['input']>;
};


export type MutationDeleteDocumentFolderArgs = {
  _id: Scalars['ObjectId']['input'];
};


export type MutationDeleteRowArgs = {
  _id: Scalars['ObjectId']['input'];
};


export type MutationDeleteRowsArgs = {
  ids: Array<Scalars['ObjectId']['input']>;
};


export type MutationDeleteScanArgs = {
  jobId: Scalars['ObjectId']['input'];
};


export type MutationDeleteScanSheetJobArgs = {
  jobId: Scalars['ObjectId']['input'];
};


export type MutationDeleteSheetArgs = {
  _id: Scalars['ObjectId']['input'];
};


export type MutationDeleteSheetsArgs = {
  ids: Array<Scalars['ObjectId']['input']>;
};


export type MutationDeleteStudentIdsArgs = {
  rowIds?: InputMaybe<Array<Scalars['ObjectId']['input']>>;
  sheetId: Scalars['ObjectId']['input'];
};


export type MutationDeleteWorkbookArgs = {
  _id: Scalars['ObjectId']['input'];
};


export type MutationDeleteWorkerFileGroupArgs = {
  jobId?: InputMaybe<Scalars['ObjectId']['input']>;
  kind: Scalars['String']['input'];
};


export type MutationDeleteWorkerFilesArgs = {
  files: Array<WorkerFileInput>;
};


export type MutationGenerateStudentIdsArgs = {
  rowIds?: InputMaybe<Array<Scalars['ObjectId']['input']>>;
  sheetId: Scalars['ObjectId']['input'];
};


export type MutationLockSheetArgs = {
  _id: Scalars['ObjectId']['input'];
};


export type MutationMoveCursorArgs = {
  fieldName?: InputMaybe<Scalars['String']['input']>;
  lineKey?: InputMaybe<Scalars['String']['input']>;
  sheetId: Scalars['ObjectId']['input'];
  tabId: Scalars['String']['input'];
};


export type MutationOlimanagerBulkUpdateResultsArgs = {
  rowIds?: InputMaybe<Array<Scalars['ObjectId']['input']>>;
  sheetIds?: InputMaybe<Array<Scalars['ObjectId']['input']>>;
};


export type MutationOlimanagerCreateParticipantArgs = {
  rowIds?: InputMaybe<Array<Scalars['ObjectId']['input']>>;
  sheetIds?: InputMaybe<Array<Scalars['ObjectId']['input']>>;
};


export type MutationOlimanagerUpdateExtraFieldsArgs = {
  rowIds?: InputMaybe<Array<Scalars['ObjectId']['input']>>;
  sheetIds?: InputMaybe<Array<Scalars['ObjectId']['input']>>;
};


export type MutationOpenDocumentFolderArgs = {
  folderId: Scalars['ObjectId']['input'];
  schoolCode: Scalars['String']['input'];
};


export type MutationOpenSheetArgs = {
  _id: Scalars['ObjectId']['input'];
};


export type MutationPatchRowArgs = {
  _id: Scalars['ObjectId']['input'];
  data: Scalars['Data']['input'];
  tabId?: InputMaybe<Scalars['String']['input']>;
  updatedOn: Scalars['Timestamp']['input'];
};


export type MutationPrepareOlimanagerVenueSheetsArgs = {
  contestId: Scalars['Int']['input'];
  editionId: Scalars['String']['input'];
  olympiadId: Scalars['String']['input'];
  schema: Scalars['String']['input'];
  workbookId: Scalars['ObjectId']['input'];
};


export type MutationRecountSheetArgs = {
  _id: Scalars['ObjectId']['input'];
};


export type MutationRequestOlimanagerCheckArgs = {
  rowIds?: InputMaybe<Array<Scalars['ObjectId']['input']>>;
  sheetIds?: InputMaybe<Array<Scalars['ObjectId']['input']>>;
};


export type MutationRequestOlimanagerImportArgs = {
  contestId: Scalars['Int']['input'];
  schema: Scalars['String']['input'];
  workbookId: Scalars['ObjectId']['input'];
};


export type MutationRequestOlimanagerMatchArgs = {
  rowIds?: InputMaybe<Array<Scalars['ObjectId']['input']>>;
  sheetIds?: InputMaybe<Array<Scalars['ObjectId']['input']>>;
};


export type MutationRequestOlimanagerResultsArgs = {
  rowIds?: InputMaybe<Array<Scalars['ObjectId']['input']>>;
  sheetIds?: InputMaybe<Array<Scalars['ObjectId']['input']>>;
};


export type MutationRequestScanSheetGenerationArgs = {
  order?: InputMaybe<ScanSheetOrder>;
  selectedRowIds?: InputMaybe<Array<Scalars['ObjectId']['input']>>;
  sheetId: Scalars['ObjectId']['input'];
};


export type MutationRestoreRowHistoryArgs = {
  ids: Array<Scalars['ObjectId']['input']>;
  sheetId: Scalars['ObjectId']['input'];
};


export type MutationResumeOlimanagerCheckArgs = {
  jobId: Scalars['ObjectId']['input'];
};


export type MutationSetDocumentFilesVariantArgs = {
  fileIds: Array<Scalars['ObjectId']['input']>;
  variant: Scalars['String']['input'];
};


export type MutationUnlockSheetArgs = {
  _id: Scalars['ObjectId']['input'];
};


export type MutationUpdateDocumentFileArgs = {
  _id: Scalars['ObjectId']['input'];
  downloadName: Scalars['String']['input'];
  variant: Scalars['String']['input'];
};


export type MutationUpdateDocumentFolderArgs = {
  _id: Scalars['ObjectId']['input'];
  closesAt?: InputMaybe<Scalars['Timestamp']['input']>;
  opensAt?: InputMaybe<Scalars['Timestamp']['input']>;
  rules: Array<DocumentRuleInput>;
  schoolCodes: Array<Scalars['String']['input']>;
  schoolMode: Scalars['String']['input'];
  title: Scalars['String']['input'];
};


export type MutationUpdateSettingArgs = {
  key: Scalars['String']['input'];
  value: Scalars['String']['input'];
};


export type MutationUpdateSheetArgs = {
  _id: Scalars['ObjectId']['input'];
  commonData?: InputMaybe<Scalars['Data']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  permissions?: InputMaybe<Array<PermissionInput>>;
  schema?: InputMaybe<Scalars['String']['input']>;
};


export type MutationUpdateSheetsArgs = {
  sheets: Array<UpdateSheetInput>;
};


export type MutationUpdateUserRoleArgs = {
  isAdmin: Scalars['Boolean']['input'];
  isSupervisor: Scalars['Boolean']['input'];
  userId: Scalars['ID']['input'];
};


export type MutationUpdateWorkbookArgs = {
  _id: Scalars['ObjectId']['input'];
  commonData?: InputMaybe<Scalars['Data']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
};


export type MutationValidateRowsArgs = {
  sheetId: Scalars['ObjectId']['input'];
};

export type MyDocumentFile = {
  __typename?: 'MyDocumentFile';
  _id: Scalars['ObjectId']['output'];
  downloadName: Scalars['String']['output'];
};

/** Fascicolo aperto, o che aprirà, che l'utente può consultare come RI di una o più scuole. */
export type MyDocumentFolder = {
  __typename?: 'MyDocumentFolder';
  _id: Scalars['ObjectId']['output'];
  closesAt?: Maybe<Scalars['Timestamp']['output']>;
  editionId: Scalars['String']['output'];
  olympiadId: Scalars['String']['output'];
  /** false se aprirà più avanti (opensAt) */
  open: Scalars['Boolean']['output'];
  opensAt: Scalars['Timestamp']['output'];
  schools: Array<MyDocumentSchool>;
  title: Scalars['String']['output'];
};

export type MyDocumentSchool = {
  __typename?: 'MyDocumentSchool';
  city: Scalars['String']['output'];
  code: Scalars['String']['output'];
  name: Scalars['String']['output'];
  /** Plico assegnato, se la scuola ha già aperto il fascicolo */
  variant?: Maybe<Scalars['String']['output']>;
};

export type OlifogliWorkerStatus = {
  __typename?: 'OlifogliWorkerStatus';
  activeWorkers: Scalars['Int']['output'];
  lastSeenAt?: Maybe<Scalars['Timestamp']['output']>;
  running: Scalars['Boolean']['output'];
};

export type OlimanagerAddressBook = {
  __typename?: 'OlimanagerAddressBook';
  districts: Array<OlimanagerAddressBookDistrict>;
  /** Avvisi generali, non legati a un distretto. */
  warnings: Array<Scalars['String']['output']>;
};

export type OlimanagerAddressBookDistrict = {
  __typename?: 'OlimanagerAddressBookDistrict';
  /** Altri responsabili di distretto (RD). */
  admins: Array<OlimanagerContact>;
  /** Coordinatori distrettuali (CD): responsabili principali della zona. */
  coordinators: Array<OlimanagerContact>;
  /** Id della zona Olimanager; null per le scuole non riconducibili a un distretto. */
  id?: Maybe<Scalars['Int']['output']>;
  name: Scalars['String']['output'];
  /** Scuole con iscrizione valida all'edizione e relativo referente (RI). */
  schools: Array<OlimanagerAddressBookSchool>;
  /** Fogli dei contest distrettuali dell'edizione di questo distretto (solo quelli accessibili all'utente). */
  sheets: Array<OlimanagerAddressBookSheet>;
  /** Avvisi sul distretto e sulle sue scuole (CD mancante, referenti senza email, scuole non assegnate). */
  warnings: Array<Scalars['String']['output']>;
};

export type OlimanagerAddressBookSchool = {
  __typename?: 'OlimanagerAddressBookSchool';
  city: Scalars['String']['output'];
  /** Codice meccanografico, vuoto se assente in Olimanager. */
  code: Scalars['String']['output'];
  contact?: Maybe<OlimanagerContact>;
  name: Scalars['String']['output'];
  /** Sigla della provincia. */
  province: Scalars['String']['output'];
  /** Fogli dei contest scolastici dell'edizione con questo codice meccanografico (solo quelli accessibili all'utente). */
  sheets: Array<OlimanagerAddressBookSheet>;
};

/** Foglio Olifogli di un contest dell'edizione, collegato a una scuola o a un distretto. */
export type OlimanagerAddressBookSheet = {
  __typename?: 'OlimanagerAddressBookSheet';
  _id: Scalars['ObjectId']['output'];
  closed: Scalars['Boolean']['output'];
  /** Tipo di foglio (es. «Archimede Biennio») o, se sconosciuto, nome del contest. */
  label: Scalars['String']['output'];
  locked: Scalars['Boolean']['output'];
  /** Righe non vuote del foglio. */
  nRows: Scalars['Int']['output'];
  nValidRows: Scalars['Int']['output'];
  name: Scalars['String']['output'];
};

/** Persona della rubrica: CD e RD di un distretto o referente (RI) di una scuola. */
export type OlimanagerContact = {
  __typename?: 'OlimanagerContact';
  email?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  surname: Scalars['String']['output'];
};

export type OlimanagerCreateResult = {
  __typename?: 'OlimanagerCreateResult';
  converted?: Maybe<Scalars['Boolean']['output']>;
  error?: Maybe<Scalars['String']['output']>;
  participantId?: Maybe<Scalars['String']['output']>;
  skipped?: Maybe<Scalars['Boolean']['output']>;
  success: Scalars['Boolean']['output'];
};

export type OlimanagerImport = {
  __typename?: 'OlimanagerImport';
  /** Partecipanti già collegati a una riga dei fogli, non conteggiati in totalRows. */
  alreadyPresentRows: Scalars['Int']['output'];
  contestId: Scalars['Int']['output'];
  job: OlimanagerJob;
  schema: Scalars['String']['output'];
  sheets: Array<OlimanagerImportSheet>;
  warnings: Array<Scalars['String']['output']>;
};

export type OlimanagerImportSheet = {
  __typename?: 'OlimanagerImportSheet';
  existingRows: Scalars['Int']['output'];
  newRows: Scalars['Int']['output'];
  /** Partecipanti da aggiungere (cognome, nome, scuola), solo finché l'importazione non è conclusa. */
  participants: Array<Scalars['String']['output']>;
  sheetId: Scalars['ObjectId']['output'];
  sheetName: Scalars['String']['output'];
};

export type OlimanagerJob = {
  __typename?: 'OlimanagerJob';
  _id: Scalars['ObjectId']['output'];
  checkMode?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['Timestamp']['output'];
  createdBy: Scalars['ObjectId']['output'];
  endpoint: Scalars['String']['output'];
  error?: Maybe<Scalars['String']['output']>;
  failedRows: Scalars['Int']['output'];
  finishedAt?: Maybe<Scalars['Timestamp']['output']>;
  operation: Scalars['String']['output'];
  rowIds: Array<Scalars['ObjectId']['output']>;
  sheetIds: Array<Scalars['ObjectId']['output']>;
  skippedRows?: Maybe<Scalars['Int']['output']>;
  startedAt?: Maybe<Scalars['Timestamp']['output']>;
  status: Scalars['String']['output'];
  succeededRows: Scalars['Int']['output'];
  totalRows: Scalars['Int']['output'];
};

export type OlimanagerJobItem = {
  __typename?: 'OlimanagerJobItem';
  _id: Scalars['ObjectId']['output'];
  attempts: Scalars['Int']['output'];
  checkResult?: Maybe<Scalars['String']['output']>;
  competitorCreated?: Maybe<Scalars['Boolean']['output']>;
  competitorId?: Maybe<Scalars['String']['output']>;
  differences?: Maybe<Array<Scalars['String']['output']>>;
  error?: Maybe<Scalars['String']['output']>;
  finishedAt?: Maybe<Scalars['Timestamp']['output']>;
  jobId: Scalars['ObjectId']['output'];
  multipleCompetitorsMatched?: Maybe<Scalars['Boolean']['output']>;
  participantCreated?: Maybe<Scalars['Boolean']['output']>;
  participantId?: Maybe<Scalars['String']['output']>;
  resultDifferences?: Maybe<Array<OlimanagerResultDifference>>;
  rowId: Scalars['ObjectId']['output'];
  rowSurname?: Maybe<Scalars['String']['output']>;
  sheetId?: Maybe<Scalars['ObjectId']['output']>;
  sheetName?: Maybe<Scalars['String']['output']>;
  status: Scalars['String']['output'];
};

export type OlimanagerMyDistrict = {
  __typename?: 'OlimanagerMyDistrict';
  id: Scalars['Int']['output'];
  name: Scalars['String']['output'];
  primary: Scalars['Boolean']['output'];
};

/** Ruoli dell'utente in un'olimpiade secondo Olimanager. */
export type OlimanagerMyRoles = {
  __typename?: 'OlimanagerMyRoles';
  /** Distretti di cui l'utente è CD (primary) o RD; valgono per l'olimpiade, non per un'edizione. */
  districts: Array<OlimanagerMyDistrict>;
  /** Amministratore dell'olimpiade (OA). */
  olympiadAdmin: Scalars['Boolean']['output'];
  olympiadAdminReadOnly: Scalars['Boolean']['output'];
  /** Scuole di cui l'utente è referente (RI), per edizione. */
  schools: Array<OlimanagerMySchool>;
};

export type OlimanagerMySchool = {
  __typename?: 'OlimanagerMySchool';
  city: Scalars['String']['output'];
  code: Scalars['String']['output'];
  editionId: Scalars['String']['output'];
  name: Scalars['String']['output'];
  valid: Scalars['Boolean']['output'];
};

export type OlimanagerResultDifference = {
  __typename?: 'OlimanagerResultDifference';
  field: Scalars['String']['output'];
  localValue: Scalars['String']['output'];
  remoteValue: Scalars['String']['output'];
};

export type OlimanagerRowData = {
  __typename?: 'OlimanagerRowData';
  contestId?: Maybe<Scalars['String']['output']>;
  error?: Maybe<Scalars['String']['output']>;
  participantCreatedOn?: Maybe<Scalars['Timestamp']['output']>;
  participantId?: Maybe<Scalars['String']['output']>;
  result?: Maybe<Scalars['JSON']['output']>;
  resultsUpdatedOn?: Maybe<Scalars['Timestamp']['output']>;
};

export type OlimanagerSheetContest = {
  __typename?: 'OlimanagerSheetContest';
  id: Scalars['Int']['output'];
  name: Scalars['String']['output'];
  scope: Scalars['String']['output'];
};

export type OlimanagerSheetEdition = {
  __typename?: 'OlimanagerSheetEdition';
  contests: Array<OlimanagerSheetContest>;
  id: Scalars['String']['output'];
  name: Scalars['String']['output'];
  year?: Maybe<Scalars['Int']['output']>;
};

export type OlimanagerSheetOlympiad = {
  __typename?: 'OlimanagerSheetOlympiad';
  editions: Array<OlimanagerSheetEdition>;
  id: Scalars['String']['output'];
  name: Scalars['String']['output'];
};

export type OlimanagerUpdateExtraFieldsResult = {
  __typename?: 'OlimanagerUpdateExtraFieldsResult';
  error?: Maybe<Scalars['String']['output']>;
  participantId?: Maybe<Scalars['String']['output']>;
  skipped?: Maybe<Scalars['Boolean']['output']>;
  success: Scalars['Boolean']['output'];
};

export type OlimanagerVenueSheet = {
  __typename?: 'OlimanagerVenueSheet';
  commonData: Scalars['Data']['output'];
  name: Scalars['String']['output'];
  permissions: Array<Permission>;
  schema: Scalars['String']['output'];
};

export type OlimanagerVenueSheetsPreview = {
  __typename?: 'OlimanagerVenueSheetsPreview';
  sheets: Array<OlimanagerVenueSheet>;
  warnings: Array<Scalars['String']['output']>;
};

/** Istanza attiva di un worker archiomr (collezione omr_workers). */
export type OmrWorkerInstance = {
  __typename?: 'OmrWorkerInstance';
  busySince?: Maybe<Scalars['Timestamp']['output']>;
  jobId?: Maybe<Scalars['ObjectId']['output']>;
  lastSeenAt: Scalars['Timestamp']['output'];
  startedAt?: Maybe<Scalars['Timestamp']['output']>;
  /** idle oppure busy. */
  state: Scalars['String']['output'];
  /** Occupato da più di 30 minuti: il processo è vivo ma potrebbe essere bloccato. */
  stuck: Scalars['Boolean']['output'];
  version: Scalars['String']['output'];
};

export type OmrWorkerStatus = {
  __typename?: 'OmrWorkerStatus';
  activeWorkers: Scalars['Int']['output'];
  instances: Array<OmrWorkerInstance>;
  lastSeenAt?: Maybe<Scalars['Timestamp']['output']>;
  running: Scalars['Boolean']['output'];
  /** oliscan oppure olisheet. */
  type: Scalars['String']['output'];
};

/** Il fascicolo aperto da un RI per una scuola: il plico assegnato e i file da scaricare. */
export type OpenedDocumentFolder = {
  __typename?: 'OpenedDocumentFolder';
  _id: Scalars['ObjectId']['output'];
  closesAt?: Maybe<Scalars['Timestamp']['output']>;
  files: Array<MyDocumentFile>;
  schoolCode: Scalars['String']['output'];
  schoolName: Scalars['String']['output'];
  title: Scalars['String']['output'];
  /** Plico; null se il fascicolo non ha plichi */
  variant?: Maybe<Scalars['String']['output']>;
};

export type Permission = {
  __typename?: 'Permission';
  email: Scalars['String']['output'];
  role: Scalars['String']['output'];
};

export type PermissionInput = {
  email: Scalars['String']['input'];
  role: Scalars['String']['input'];
};

export type Query = {
  __typename?: 'Query';
  /** I token API dell'utente; non disponibile con un token. */
  apiTokens: Array<ApiToken>;
  /** Solo amministratori: eventi del log applicativo di un giorno (default: il più recente). */
  appLogs: AppLogs;
  config?: Maybe<Config>;
  cursors: Array<UserCursor>;
  /** Amministratori e supervisori: download di una scuola (schoolCode null: di amministratori e supervisori), dal più recente. */
  documentDownloads: Array<DocumentDownload>;
  /** Amministratori e supervisori. */
  documentFolder?: Maybe<DocumentFolder>;
  /** Amministratori e supervisori: fascicoli di documenti di gara, dal più recente. */
  documentFolders: Array<DocumentFolder>;
  /** Amministratori e supervisori: le scuole che hanno aperto il fascicolo o scaricato, con plico e numero di download. */
  documentSchools: Array<DocumentSchool>;
  getSetting?: Maybe<Setting>;
  hello?: Maybe<Scalars['String']['output']>;
  me?: Maybe<User>;
  /** Fascicoli aperti o che apriranno che l'utente può consultare come RI, letti da olimpiadi-scientifiche. */
  myDocumentFolders: Array<MyDocumentFolder>;
  olifogliWorkerStatus: OlifogliWorkerStatus;
  /** Numero di lavori Olimanager in attesa, in preparazione o in corso. */
  olimanagerActiveJobs: Scalars['Int']['output'];
  /** Rubrica di CD, RD e RI di un'edizione, letta da Olimanager con i permessi dell'utente. */
  olimanagerAddressBook: OlimanagerAddressBook;
  /** Solo amministratori: ultima importazione dei partecipanti nel raccoglitore, con l'anteprima. */
  olimanagerImport?: Maybe<OlimanagerImport>;
  olimanagerJobItems: Array<OlimanagerJobItem>;
  olimanagerJobs: Array<OlimanagerJob>;
  /** Ruoli OA, CD, RD e RI dell'utente in un'olimpiade, letti da Olimanager. */
  olimanagerMyRoles: OlimanagerMyRoles;
  /** Olimpiadi ed edizioni di Olimanager, per ogni utente autenticato con lo scope api. */
  olimanagerOlympiads: Array<OlimanagerSheetOlympiad>;
  olimanagerVenueSheetChoices: Array<OlimanagerSheetOlympiad>;
  /** Stato dei worker archiomr, uno per tipo (oliscan, olisheet). */
  omrWorkerStatus: Array<OmrWorkerStatus>;
  /** Responsabili, aiutanti e amministratori: righe cancellate non ancora ripristinate e versioni precedenti delle righe modificate del foglio, dalla più recente. */
  rowHistory: Array<RowHistoryEntry>;
  rows: Array<Row>;
  scanJobs: Array<ScanJob>;
  scanResults: Array<ScanResults>;
  scanSheetJobs: Array<ScanSheetJob>;
  sheet?: Maybe<Sheet>;
  /** Con email: i fogli su cui quell'utente ha un permesso (amministratori e supervisori, o l'utente stesso). */
  sheets: Array<Sheet>;
  users?: Maybe<Array<Maybe<User>>>;
  workbook?: Maybe<Workbook>;
  workbookAgeDistributionReport: Array<AgeDistributionReport>;
  /** Solo amministratori: indici di anomalia dei punteggi per distretto e per foglio (docs/architettura.md). */
  workbookAnomalyReport: Array<AnomalyReport>;
  workbookDistributionReport: Array<DistributionReport>;
  workbookExerciseReport: Array<ExerciseReport>;
  workbookRankingReport: Array<RankingReport>;
  workbookTimeDistributionReport: Array<TimeDistributionReport>;
  workbooks: Array<Workbook>;
  /** Solo amministratori: file di un gruppo restituito da workerFiles. */
  workerFileGroupFiles: Array<WorkerFile>;
  /** Solo amministratori: file condivisi con i worker archiomr, raggruppati per lavoro. */
  workerFiles: WorkerFiles;
};


export type QueryAppLogsArgs = {
  day?: InputMaybe<Scalars['String']['input']>;
  limit?: InputMaybe<Scalars['Int']['input']>;
};


export type QueryCursorsArgs = {
  sheetId: Scalars['ObjectId']['input'];
};


export type QueryDocumentDownloadsArgs = {
  folderId: Scalars['ObjectId']['input'];
  schoolCode?: InputMaybe<Scalars['String']['input']>;
};


export type QueryDocumentFolderArgs = {
  _id: Scalars['ObjectId']['input'];
};


export type QueryDocumentSchoolsArgs = {
  folderId: Scalars['ObjectId']['input'];
};


export type QueryGetSettingArgs = {
  key: Scalars['String']['input'];
};


export type QueryOlimanagerAddressBookArgs = {
  editionId: Scalars['String']['input'];
  olympiadId: Scalars['String']['input'];
};


export type QueryOlimanagerImportArgs = {
  workbookId: Scalars['ObjectId']['input'];
};


export type QueryOlimanagerJobItemsArgs = {
  after?: InputMaybe<Scalars['ObjectId']['input']>;
  failedOnly?: InputMaybe<Scalars['Boolean']['input']>;
  jobId: Scalars['ObjectId']['input'];
  limit?: InputMaybe<Scalars['Int']['input']>;
};


export type QueryOlimanagerJobsArgs = {
  sheetIds?: InputMaybe<Array<Scalars['ObjectId']['input']>>;
};


export type QueryOlimanagerMyRolesArgs = {
  olympiadId: Scalars['String']['input'];
};


export type QueryRowHistoryArgs = {
  sheetId: Scalars['ObjectId']['input'];
};


export type QueryRowsArgs = {
  sheetId: Scalars['ObjectId']['input'];
};


export type QueryScanJobsArgs = {
  sheetId: Scalars['ObjectId']['input'];
};


export type QueryScanResultsArgs = {
  jobId: Scalars['ObjectId']['input'];
};


export type QueryScanSheetJobsArgs = {
  sheetId: Scalars['ObjectId']['input'];
};


export type QuerySheetArgs = {
  sheetId: Scalars['ObjectId']['input'];
};


export type QuerySheetsArgs = {
  email?: InputMaybe<Scalars['String']['input']>;
  workbookId?: InputMaybe<Scalars['ObjectId']['input']>;
};


export type QueryWorkbookArgs = {
  workbookId: Scalars['ObjectId']['input'];
};


export type QueryWorkbookAgeDistributionReportArgs = {
  commonData?: InputMaybe<Scalars['Data']['input']>;
  indirizzo?: InputMaybe<Scalars['String']['input']>;
  macroarea?: InputMaybe<Scalars['String']['input']>;
  schema?: InputMaybe<Scalars['String']['input']>;
  state?: InputMaybe<SheetState>;
  workbookId: Scalars['ObjectId']['input'];
};


export type QueryWorkbookAnomalyReportArgs = {
  classYear?: InputMaybe<Scalars['String']['input']>;
  commonData?: InputMaybe<Scalars['Data']['input']>;
  indirizzo?: InputMaybe<Scalars['String']['input']>;
  macroarea?: InputMaybe<Scalars['String']['input']>;
  reserve?: InputMaybe<Scalars['Boolean']['input']>;
  schema?: InputMaybe<Scalars['String']['input']>;
  state?: InputMaybe<SheetState>;
  workbookId: Scalars['ObjectId']['input'];
};


export type QueryWorkbookDistributionReportArgs = {
  classYear?: InputMaybe<Scalars['String']['input']>;
  commonData?: InputMaybe<Scalars['Data']['input']>;
  indirizzo?: InputMaybe<Scalars['String']['input']>;
  macroarea?: InputMaybe<Scalars['String']['input']>;
  reserve?: InputMaybe<Scalars['Boolean']['input']>;
  schema?: InputMaybe<Scalars['String']['input']>;
  state?: InputMaybe<SheetState>;
  workbookId: Scalars['ObjectId']['input'];
};


export type QueryWorkbookExerciseReportArgs = {
  classYear?: InputMaybe<Scalars['String']['input']>;
  commonData?: InputMaybe<Scalars['Data']['input']>;
  indirizzo?: InputMaybe<Scalars['String']['input']>;
  macroarea?: InputMaybe<Scalars['String']['input']>;
  reserve?: InputMaybe<Scalars['Boolean']['input']>;
  schema?: InputMaybe<Scalars['String']['input']>;
  state?: InputMaybe<SheetState>;
  workbookId: Scalars['ObjectId']['input'];
};


export type QueryWorkbookRankingReportArgs = {
  commonData?: InputMaybe<Scalars['Data']['input']>;
  indirizzo?: InputMaybe<Scalars['String']['input']>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  macroarea?: InputMaybe<Scalars['String']['input']>;
  orderBy?: InputMaybe<Scalars['String']['input']>;
  orderDirection?: InputMaybe<Scalars['Int']['input']>;
  schema?: InputMaybe<Scalars['String']['input']>;
  state?: InputMaybe<SheetState>;
  workbookId: Scalars['ObjectId']['input'];
};


export type QueryWorkbookTimeDistributionReportArgs = {
  commonData?: InputMaybe<Scalars['Data']['input']>;
  indirizzo?: InputMaybe<Scalars['String']['input']>;
  macroarea?: InputMaybe<Scalars['String']['input']>;
  schema?: InputMaybe<Scalars['String']['input']>;
  state?: InputMaybe<SheetState>;
  workbookId: Scalars['ObjectId']['input'];
};


export type QueryWorkerFileGroupFilesArgs = {
  jobId?: InputMaybe<Scalars['ObjectId']['input']>;
  kind: Scalars['String']['input'];
};

export type RankingReport = {
  __typename?: 'RankingReport';
  ranking: Array<ReportEntry>;
  schema: Scalars['String']['output'];
  totalStudents: Scalars['Int']['output'];
};

export type ReportEntry = {
  __typename?: 'ReportEntry';
  city?: Maybe<Scalars['String']['output']>;
  classSection?: Maybe<Scalars['String']['output']>;
  classYear?: Maybe<Scalars['String']['output']>;
  district?: Maybe<Scalars['String']['output']>;
  participantId?: Maybe<Scalars['String']['output']>;
  rank: Scalars['Int']['output'];
  /** Prova di riserva (Archimede: codice compito 4xy o 5xy). */
  reserve?: Maybe<Scalars['Boolean']['output']>;
  rowId: Scalars['ObjectId']['output'];
  school?: Maybe<Scalars['String']['output']>;
  score: Scalars['Float']['output'];
  sheet: ReportEntrySheet;
  sheetId: Scalars['ObjectId']['output'];
  sheetName: Scalars['String']['output'];
  studentBirthDate?: Maybe<Scalars['String']['output']>;
  studentName: Scalars['String']['output'];
  studentSurname: Scalars['String']['output'];
};

export type ReportEntrySheet = {
  __typename?: 'ReportEntrySheet';
  commonData: Scalars['Data']['output'];
};

export type Row = {
  __typename?: 'Row';
  _id: Scalars['ObjectId']['output'];
  anomalies: Scalars['Int']['output'];
  createdBy?: Maybe<Scalars['String']['output']>;
  createdOn?: Maybe<Scalars['Timestamp']['output']>;
  data: Scalars['Data']['output'];
  error?: Maybe<Scalars['String']['output']>;
  olimanager?: Maybe<OlimanagerRowData>;
  sourceTabId?: Maybe<Scalars['String']['output']>;
  updatedBy: Scalars['String']['output'];
  updatedOn: Scalars['Timestamp']['output'];
};

/** Voce dello storico delle righe (`row_history`): una riga cancellata o la versione precedente di una riga modificata. */
export type RowHistoryEntry = {
  __typename?: 'RowHistoryEntry';
  /** Id della voce, da passare a restoreRowHistory. */
  _id: Scalars['ObjectId']['output'];
  /** Quando la riga è stata cancellata o modificata. */
  at: Scalars['Timestamp']['output'];
  by: Scalars['String']['output'];
  data: Scalars['Data']['output'];
  /** La riga è cifrata: i campi sensibili sono troncati. */
  encrypted: Scalars['Boolean']['output'];
  error?: Maybe<Scalars['String']['output']>;
  /** deleted oppure modified. */
  reason: Scalars['String']['output'];
  restoredBy?: Maybe<Scalars['String']['output']>;
  /** Versione già ripristinata (le cancellazioni ripristinate non sono elencate). */
  restoredOn?: Maybe<Scalars['Timestamp']['output']>;
  rowId: Scalars['ObjectId']['output'];
};

export type ScanJob = {
  __typename?: 'ScanJob';
  _id: Scalars['ObjectId']['output'];
  createdBy?: Maybe<Scalars['String']['output']>;
  messages: Array<ScanMessage>;
  sheetId: Scalars['ObjectId']['output'];
  timestamp: Scalars['Timestamp']['output'];
};

export type ScanMessage = {
  __typename?: 'ScanMessage';
  message: Scalars['String']['output'];
  status: Scalars['String']['output'];
  timestamp: Scalars['Timestamp']['output'];
};

export type ScanResults = {
  __typename?: 'ScanResults';
  _id: Scalars['ObjectId']['output'];
  image: Scalars['String']['output'];
  jobId: Scalars['ObjectId']['output'];
  rawData: Scalars['Data']['output'];
};

export type ScanSheetJob = {
  __typename?: 'ScanSheetJob';
  _id: Scalars['ObjectId']['output'];
  createdBy: Scalars['String']['output'];
  filename?: Maybe<Scalars['String']['output']>;
  message: Scalars['String']['output'];
  /** Pagine bianche (senza dati personali) in fondo al PDF (per ora sempre 1) */
  nBlankSheets?: Maybe<Scalars['Int']['output']>;
  /** Pagine con i dati degli studenti (null per i lavori creati prima che venisse registrato) */
  nRows?: Maybe<Scalars['Int']['output']>;
  sheetId: Scalars['ObjectId']['output'];
  status: Scalars['String']['output'];
  timestamp: Scalars['Timestamp']['output'];
};

/** Ordine dei fogli-risposta nel PDF (app/lib/scanSheetOrder.ts). */
export type ScanSheetOrder = {
  /** name: cognome e nome; class: anno, sezione, cognome e nome */
  by: Scalars['String']['input'];
  /** Prima le righe che hanno già l'ID studente, in ordine di ID */
  idFirst: Scalars['Boolean']['input'];
};

export type ScoreDistributionItem = {
  __typename?: 'ScoreDistributionItem';
  count: Scalars['Int']['output'];
  score: Scalars['Float']['output'];
};

export type Setting = {
  __typename?: 'Setting';
  _id: Scalars['ObjectId']['output'];
  key: Scalars['String']['output'];
  updatedBy: Scalars['String']['output'];
  updatedOn: Scalars['Timestamp']['output'];
  value: Scalars['String']['output'];
};

export type Sheet = {
  __typename?: 'Sheet';
  _id: Scalars['ObjectId']['output'];
  anomalies: Scalars['Int']['output'];
  closed?: Maybe<Scalars['Boolean']['output']>;
  closedBy?: Maybe<Scalars['String']['output']>;
  closedOn?: Maybe<Scalars['Timestamp']['output']>;
  commonData: Scalars['Data']['output'];
  createdBy?: Maybe<Scalars['String']['output']>;
  locked?: Maybe<Scalars['Boolean']['output']>;
  lockedBy?: Maybe<Scalars['String']['output']>;
  lockedOn?: Maybe<Scalars['Timestamp']['output']>;
  /** Righe con tutti i campi vuoti (mai valide). */
  nEmptyRows: Scalars['Int']['output'];
  /** Tutte le righe, comprese quelle vuote. */
  nRows: Scalars['Int']['output'];
  nScanJobs: Scalars['Int']['output'];
  nScanSheetJobs: Scalars['Int']['output'];
  nSyncedRows: Scalars['Int']['output'];
  /** Righe valide e non vuote. */
  nValidRows: Scalars['Int']['output'];
  name: Scalars['String']['output'];
  permissions: Array<Permission>;
  schema: Scalars['String']['output'];
  updatedAt?: Maybe<Scalars['Timestamp']['output']>;
  workbook: Workbook;
};

export type SheetInput = {
  commonData?: InputMaybe<Scalars['Data']['input']>;
  name: Scalars['String']['input'];
  permissions?: InputMaybe<Array<PermissionInput>>;
  schema: Scalars['String']['input'];
  workbookId: Scalars['ObjectId']['input'];
};

export enum SheetState {
  ClosedNotLocked = 'closed_not_locked',
  ClosedOrLocked = 'closed_or_locked',
  Locked = 'locked',
  Open = 'open'
}

export type Subscription = {
  __typename?: 'Subscription';
  /** Solo amministratori: nuovi eventi del log applicativo, da tutti i processi. */
  appLogAdded: AppLogEntry;
  cursorChanged: UserCursor;
  olimanagerJobsUpdated: Scalars['Boolean']['output'];
  rowChanged: Row;
  rowsDeleted: Array<Scalars['ObjectId']['output']>;
  scanJobUpdated: Scalars['Boolean']['output'];
  scanSheetJobUpdated: Scalars['Boolean']['output'];
  sheetUpdated: Sheet;
  workbookUpdated: Scalars['Boolean']['output'];
};


export type SubscriptionCursorChangedArgs = {
  sheetId: Scalars['ObjectId']['input'];
};


export type SubscriptionRowChangedArgs = {
  sheetId: Scalars['ObjectId']['input'];
};


export type SubscriptionRowsDeletedArgs = {
  sheetId: Scalars['ObjectId']['input'];
};


export type SubscriptionScanJobUpdatedArgs = {
  sheetId: Scalars['ObjectId']['input'];
};


export type SubscriptionScanSheetJobUpdatedArgs = {
  sheetId: Scalars['ObjectId']['input'];
};


export type SubscriptionSheetUpdatedArgs = {
  sheetId: Scalars['ObjectId']['input'];
};


export type SubscriptionWorkbookUpdatedArgs = {
  workbookId: Scalars['ObjectId']['input'];
};

export type TimeDistributionItem = {
  __typename?: 'TimeDistributionItem';
  closedSheets: Scalars['Int']['output'];
  cumulativeClosedSheets: Scalars['Int']['output'];
  cumulativeRows: Scalars['Int']['output'];
  cumulativeValidRows: Scalars['Int']['output'];
  hour: Scalars['String']['output'];
  rows: Scalars['Int']['output'];
  validRows: Scalars['Int']['output'];
};

export type TimeDistributionReport = {
  __typename?: 'TimeDistributionReport';
  schema: Scalars['String']['output'];
  timeDistribution: Array<TimeDistributionItem>;
};

export type UpdateSheetInput = {
  _id: Scalars['ObjectId']['input'];
  commonData?: InputMaybe<Scalars['Data']['input']>;
  locked?: InputMaybe<Scalars['Boolean']['input']>;
  permissions?: InputMaybe<Array<PermissionInput>>;
};

export type User = {
  __typename?: 'User';
  _id: Scalars['ObjectId']['output'];
  /** Primo login */
  createdAt?: Maybe<Scalars['Timestamp']['output']>;
  email: Scalars['String']['output'];
  isAdmin?: Maybe<Scalars['Boolean']['output']>;
  isSupervisor?: Maybe<Scalars['Boolean']['output']>;
  /** Ultimo login; per gli utenti che non sono più entrati dopo l'introduzione di questo aggiornamento coincide con createdAt */
  lastLogin?: Maybe<Scalars['Timestamp']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  uid?: Maybe<Scalars['Int']['output']>;
};

export type UserCursor = {
  __typename?: 'UserCursor';
  email: Scalars['String']['output'];
  fieldName?: Maybe<Scalars['String']['output']>;
  lineKey?: Maybe<Scalars['String']['output']>;
  tabId: Scalars['String']['output'];
};

export type Workbook = {
  __typename?: 'Workbook';
  _id?: Maybe<Scalars['ObjectId']['output']>;
  commonData?: Maybe<Scalars['Data']['output']>;
  createdBy?: Maybe<Scalars['String']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  sheetsCount?: Maybe<Scalars['Int']['output']>;
};

/** File in una directory condivisa con i worker archiomr. */
export type WorkerFile = {
  __typename?: 'WorkerFile';
  area: Scalars['String']['output'];
  /** queued, staging, processing, completed, aborted, tmp, data oppure other */
  folder: Scalars['String']['output'];
  modifiedAt: Scalars['Timestamp']['output'];
  path: Scalars['String']['output'];
  size: Scalars['Float']['output'];
};

/** Directory condivisa con i worker archiomr (docs/omr.md). */
export type WorkerFileArea = {
  __typename?: 'WorkerFileArea';
  area: Scalars['String']['output'];
  available: Scalars['Boolean']['output'];
  kind: Scalars['String']['output'];
  label: Scalars['String']['output'];
};

export type WorkerFileDeletion = {
  __typename?: 'WorkerFileDeletion';
  deleted: Scalars['Int']['output'];
  failed: Array<WorkerFileFailure>;
};

/** File che non è stato possibile cancellare. */
export type WorkerFileFailure = {
  __typename?: 'WorkerFileFailure';
  area: Scalars['String']['output'];
  path: Scalars['String']['output'];
  /** permission (cartella non scrivibile dall'applicazione), not_found oppure error */
  reason: Scalars['String']['output'];
};

/** File di un lavoro di scansione (kind=scan) o di generazione fogli (kind=sheet). */
export type WorkerFileGroup = {
  __typename?: 'WorkerFileGroup';
  fileCount: Scalars['Int']['output'];
  folders: Array<Scalars['String']['output']>;
  jobExists: Scalars['Boolean']['output'];
  /** null per i file che non appartengono a un lavoro */
  jobId?: Maybe<Scalars['ObjectId']['output']>;
  kind: Scalars['String']['output'];
  lastModified: Scalars['Timestamp']['output'];
  sheetId?: Maybe<Scalars['ObjectId']['output']>;
  sheetName?: Maybe<Scalars['String']['output']>;
  status?: Maybe<Scalars['String']['output']>;
  timestamp?: Maybe<Scalars['Timestamp']['output']>;
  totalSize: Scalars['Float']['output'];
  /** Raccoglitore del foglio (null se il foglio non esiste più) */
  workbookId?: Maybe<Scalars['ObjectId']['output']>;
  workbookName?: Maybe<Scalars['String']['output']>;
};

export type WorkerFileInput = {
  area: Scalars['String']['input'];
  path: Scalars['String']['input'];
};

export type WorkerFiles = {
  __typename?: 'WorkerFiles';
  areas: Array<WorkerFileArea>;
  groups: Array<WorkerFileGroup>;
};

export type ApiTokensQueryVariables = Exact<{ [key: string]: never; }>;


export type ApiTokensQuery = { __typename?: 'Query', apiTokens: Array<{ __typename?: 'ApiToken', _id: ObjectId, name: string, hint: string, readOnly: boolean, createdAt: Date, expiresAt: Date, lastUsedAt?: Date | null }> };

export type CreateApiTokenMutationVariables = Exact<{
  name: Scalars['String']['input'];
  readOnly: Scalars['Boolean']['input'];
  expiresInDays: Scalars['Int']['input'];
}>;


export type CreateApiTokenMutation = { __typename?: 'Mutation', createApiToken: { __typename?: 'CreatedApiToken', token: string, apiToken: { __typename?: 'ApiToken', _id: ObjectId } } };

export type DeleteApiTokenMutationVariables = Exact<{
  _id: Scalars['ObjectId']['input'];
}>;


export type DeleteApiTokenMutation = { __typename?: 'Mutation', deleteApiToken: boolean };

export type OlimanagerJobsUpdatedSubscriptionVariables = Exact<{ [key: string]: never; }>;


export type OlimanagerJobsUpdatedSubscription = { __typename?: 'Subscription', olimanagerJobsUpdated: boolean };

export type BackgroundJobsStatusQueryVariables = Exact<{ [key: string]: never; }>;


export type BackgroundJobsStatusQuery = { __typename?: 'Query', olimanagerActiveJobs: number };

export type AddRowsMutationVariables = Exact<{
  sheetId: Scalars['ObjectId']['input'];
  columns: Array<Scalars['String']['input']> | Scalars['String']['input'];
  rows: Array<Array<Scalars['String']['input']> | Scalars['String']['input']> | Array<Scalars['String']['input']> | Scalars['String']['input'];
}>;


export type AddRowsMutation = { __typename?: 'Mutation', addRows?: number | null };

export type MyDocumentFoldersQueryVariables = Exact<{ [key: string]: never; }>;


export type MyDocumentFoldersQuery = { __typename?: 'Query', myDocumentFolders: Array<{ __typename?: 'MyDocumentFolder', _id: ObjectId, title: string, olympiadId: string, editionId: string, open: boolean, opensAt: Date, closesAt?: Date | null, schools: Array<{ __typename?: 'MyDocumentSchool', code: string, name: string, city: string }> }> };

export type OpenDocumentFolderMutationVariables = Exact<{
  folderId: Scalars['ObjectId']['input'];
  schoolCode: Scalars['String']['input'];
}>;


export type OpenDocumentFolderMutation = { __typename?: 'Mutation', openDocumentFolder: { __typename?: 'OpenedDocumentFolder', _id: ObjectId, title: string, closesAt?: Date | null, schoolCode: string, schoolName: string, variant?: string | null, files: Array<{ __typename?: 'MyDocumentFile', _id: ObjectId, downloadName: string }> } };

export type DocumentFolderFieldsFragment = { __typename?: 'DocumentFolder', _id: ObjectId, title: string, olympiadId: string, editionId: string, schoolMode: string, schoolCodes: Array<string>, opensAt?: Date | null, closesAt?: Date | null, open: boolean, createdBy: string, createdOn: Date, updatedOn: Date, nSchools: number, nDownloads: number, rules: Array<{ __typename?: 'DocumentRule', kind: string }>, files: Array<{ __typename?: 'DocumentFile', _id: ObjectId, filename: string, downloadName: string, variant: string, size: number, sha256: string, uploadedBy: string, uploadedOn: Date, nDownloads: number, inUse: boolean }>, variants: Array<{ __typename?: 'DocumentVariant', name: string, nFiles: number, nSchools: number }> };

export type DocumentFoldersQueryVariables = Exact<{ [key: string]: never; }>;


export type DocumentFoldersQuery = { __typename?: 'Query', documentFolders: Array<{ __typename?: 'DocumentFolder', _id: ObjectId, title: string, olympiadId: string, editionId: string, schoolMode: string, schoolCodes: Array<string>, opensAt?: Date | null, closesAt?: Date | null, open: boolean, createdBy: string, createdOn: Date, updatedOn: Date, nSchools: number, nDownloads: number, rules: Array<{ __typename?: 'DocumentRule', kind: string }>, files: Array<{ __typename?: 'DocumentFile', _id: ObjectId, filename: string, downloadName: string, variant: string, size: number, sha256: string, uploadedBy: string, uploadedOn: Date, nDownloads: number, inUse: boolean }>, variants: Array<{ __typename?: 'DocumentVariant', name: string, nFiles: number, nSchools: number }> }> };

export type DocumentFolderQueryVariables = Exact<{
  _id: Scalars['ObjectId']['input'];
}>;


export type DocumentFolderQuery = { __typename?: 'Query', documentFolder?: { __typename?: 'DocumentFolder', _id: ObjectId, title: string, olympiadId: string, editionId: string, schoolMode: string, schoolCodes: Array<string>, opensAt?: Date | null, closesAt?: Date | null, open: boolean, createdBy: string, createdOn: Date, updatedOn: Date, nSchools: number, nDownloads: number, rules: Array<{ __typename?: 'DocumentRule', kind: string }>, files: Array<{ __typename?: 'DocumentFile', _id: ObjectId, filename: string, downloadName: string, variant: string, size: number, sha256: string, uploadedBy: string, uploadedOn: Date, nDownloads: number, inUse: boolean }>, variants: Array<{ __typename?: 'DocumentVariant', name: string, nFiles: number, nSchools: number }> } | null };

export type DocumentSchoolsQueryVariables = Exact<{
  folderId: Scalars['ObjectId']['input'];
}>;


export type DocumentSchoolsQuery = { __typename?: 'Query', documentSchools: Array<{ __typename?: 'DocumentSchool', schoolCode?: string | null, variant?: string | null, assignedOn?: Date | null, assignedToEmail?: string | null, nDownloads: number, lastDownloadAt?: Date | null }> };

export type DocumentDownloadsQueryVariables = Exact<{
  folderId: Scalars['ObjectId']['input'];
  schoolCode?: InputMaybe<Scalars['String']['input']>;
}>;


export type DocumentDownloadsQuery = { __typename?: 'Query', documentDownloads: Array<{ __typename?: 'DocumentDownload', _id: ObjectId, fileId: ObjectId, filename: string, variant: string, sha256: string, schoolCode?: string | null, userEmail?: string | null, userName?: string | null, at: Date }> };

export type AddDocumentFolderMutationVariables = Exact<{
  title: Scalars['String']['input'];
  olympiadId: Scalars['String']['input'];
  editionId: Scalars['String']['input'];
}>;


export type AddDocumentFolderMutation = { __typename?: 'Mutation', addDocumentFolder: { __typename?: 'DocumentFolder', _id: ObjectId } };

export type UpdateDocumentFolderMutationVariables = Exact<{
  _id: Scalars['ObjectId']['input'];
  title: Scalars['String']['input'];
  rules: Array<DocumentRuleInput> | DocumentRuleInput;
  schoolMode: Scalars['String']['input'];
  schoolCodes: Array<Scalars['String']['input']> | Scalars['String']['input'];
  opensAt?: InputMaybe<Scalars['Timestamp']['input']>;
  closesAt?: InputMaybe<Scalars['Timestamp']['input']>;
}>;


export type UpdateDocumentFolderMutation = { __typename?: 'Mutation', updateDocumentFolder: { __typename?: 'DocumentFolder', _id: ObjectId, title: string, olympiadId: string, editionId: string, schoolMode: string, schoolCodes: Array<string>, opensAt?: Date | null, closesAt?: Date | null, open: boolean, createdBy: string, createdOn: Date, updatedOn: Date, nSchools: number, nDownloads: number, rules: Array<{ __typename?: 'DocumentRule', kind: string }>, files: Array<{ __typename?: 'DocumentFile', _id: ObjectId, filename: string, downloadName: string, variant: string, size: number, sha256: string, uploadedBy: string, uploadedOn: Date, nDownloads: number, inUse: boolean }>, variants: Array<{ __typename?: 'DocumentVariant', name: string, nFiles: number, nSchools: number }> } };

export type DeleteDocumentFolderMutationVariables = Exact<{
  _id: Scalars['ObjectId']['input'];
}>;


export type DeleteDocumentFolderMutation = { __typename?: 'Mutation', deleteDocumentFolder: boolean };

export type UpdateDocumentFileMutationVariables = Exact<{
  _id: Scalars['ObjectId']['input'];
  downloadName: Scalars['String']['input'];
  variant: Scalars['String']['input'];
}>;


export type UpdateDocumentFileMutation = { __typename?: 'Mutation', updateDocumentFile: { __typename?: 'DocumentFile', _id: ObjectId, downloadName: string, variant: string } };

export type SetDocumentFilesVariantMutationVariables = Exact<{
  fileIds: Array<Scalars['ObjectId']['input']> | Scalars['ObjectId']['input'];
  variant: Scalars['String']['input'];
}>;


export type SetDocumentFilesVariantMutation = { __typename?: 'Mutation', setDocumentFilesVariant: boolean };

export type DeleteDocumentFileMutationVariables = Exact<{
  _id: Scalars['ObjectId']['input'];
  force?: InputMaybe<Scalars['Boolean']['input']>;
}>;


export type DeleteDocumentFileMutation = { __typename?: 'Mutation', deleteDocumentFile: boolean };

export type GetSettingQueryVariables = Exact<{
  key: Scalars['String']['input'];
}>;


export type GetSettingQuery = { __typename?: 'Query', getSetting?: { __typename?: 'Setting', _id: ObjectId, key: string, value: string, updatedBy: string, updatedOn: Date } | null };

export type UpdateSettingMutationVariables = Exact<{
  key: Scalars['String']['input'];
  value: Scalars['String']['input'];
}>;


export type UpdateSettingMutation = { __typename?: 'Mutation', updateSetting: { __typename?: 'Setting', _id: ObjectId, key: string, value: string, updatedBy: string, updatedOn: Date } };

export type OlimanagerAddressBookQueryVariables = Exact<{
  olympiadId: Scalars['String']['input'];
  editionId: Scalars['String']['input'];
}>;


export type OlimanagerAddressBookQuery = { __typename?: 'Query', olimanagerAddressBook: { __typename?: 'OlimanagerAddressBook', warnings: Array<string>, districts: Array<{ __typename?: 'OlimanagerAddressBookDistrict', id?: number | null, name: string, warnings: Array<string>, coordinators: Array<{ __typename?: 'OlimanagerContact', name: string, surname: string, email?: string | null }>, admins: Array<{ __typename?: 'OlimanagerContact', name: string, surname: string, email?: string | null }>, sheets: Array<{ __typename?: 'OlimanagerAddressBookSheet', _id: ObjectId, name: string, label: string, nRows: number, nValidRows: number, closed: boolean, locked: boolean }>, schools: Array<{ __typename?: 'OlimanagerAddressBookSchool', code: string, name: string, city: string, province: string, contact?: { __typename?: 'OlimanagerContact', name: string, surname: string, email?: string | null } | null, sheets: Array<{ __typename?: 'OlimanagerAddressBookSheet', _id: ObjectId, name: string, label: string, nRows: number, nValidRows: number, closed: boolean, locked: boolean }> }> }> } };

export type OlimanagerJobsQueryVariables = Exact<{
  sheetIds?: InputMaybe<Array<Scalars['ObjectId']['input']> | Scalars['ObjectId']['input']>;
}>;


export type OlimanagerJobsQuery = { __typename?: 'Query', olimanagerJobs: Array<{ __typename?: 'OlimanagerJob', _id: ObjectId, operation: string, checkMode?: string | null, status: string, totalRows: number, succeededRows: number, failedRows: number, skippedRows?: number | null, createdAt: Date, error?: string | null }> };

export type OlifogliWorkerStatusQueryVariables = Exact<{ [key: string]: never; }>;


export type OlifogliWorkerStatusQuery = { __typename?: 'Query', olifogliWorkerStatus: { __typename?: 'OlifogliWorkerStatus', running: boolean, activeWorkers: number, lastSeenAt?: Date | null } };

export type OlimanagerJobItemsQueryVariables = Exact<{
  jobId: Scalars['ObjectId']['input'];
  after?: InputMaybe<Scalars['ObjectId']['input']>;
  limit?: InputMaybe<Scalars['Int']['input']>;
}>;


export type OlimanagerJobItemsQuery = { __typename?: 'Query', olimanagerJobItems: Array<{ __typename?: 'OlimanagerJobItem', _id: ObjectId, rowId: ObjectId, rowSurname?: string | null, sheetId?: ObjectId | null, sheetName?: string | null, status: string, attempts: number, error?: string | null, checkResult?: string | null, differences?: Array<string> | null, participantId?: string | null, competitorId?: string | null, competitorCreated?: boolean | null, participantCreated?: boolean | null, multipleCompetitorsMatched?: boolean | null, resultDifferences?: Array<{ __typename?: 'OlimanagerResultDifference', field: string, localValue: string, remoteValue: string }> | null }> };

export type ResumeOlimanagerCheckMutationVariables = Exact<{
  jobId: Scalars['ObjectId']['input'];
}>;


export type ResumeOlimanagerCheckMutation = { __typename?: 'Mutation', resumeOlimanagerCheck: { __typename?: 'OlimanagerJob', _id: ObjectId, status: string } };

export type OlimanagerOlympiadsQueryVariables = Exact<{ [key: string]: never; }>;


export type OlimanagerOlympiadsQuery = { __typename?: 'Query', olimanagerOlympiads: Array<{ __typename?: 'OlimanagerSheetOlympiad', id: string, name: string, editions: Array<{ __typename?: 'OlimanagerSheetEdition', id: string, name: string, year?: number | null }> }> };

export type OlimanagerMyRolesQueryVariables = Exact<{
  olympiadId: Scalars['String']['input'];
}>;


export type OlimanagerMyRolesQuery = { __typename?: 'Query', olimanagerMyRoles: { __typename?: 'OlimanagerMyRoles', olympiadAdmin: boolean, olympiadAdminReadOnly: boolean, districts: Array<{ __typename?: 'OlimanagerMyDistrict', id: number, name: string, primary: boolean }>, schools: Array<{ __typename?: 'OlimanagerMySchool', editionId: string, code: string, name: string, city: string, valid: boolean }> } };

export type OlimanagerImportQueryVariables = Exact<{
  workbookId: Scalars['ObjectId']['input'];
}>;


export type OlimanagerImportQuery = { __typename?: 'Query', olimanagerImport?: { __typename?: 'OlimanagerImport', schema: string, contestId: number, warnings: Array<string>, alreadyPresentRows: number, job: { __typename?: 'OlimanagerJob', _id: ObjectId, status: string, totalRows: number, succeededRows: number, failedRows: number, skippedRows?: number | null, createdAt: Date, finishedAt?: Date | null, error?: string | null }, sheets: Array<{ __typename?: 'OlimanagerImportSheet', sheetId: ObjectId, sheetName: string, existingRows: number, newRows: number, participants: Array<string> }> } | null };

export type RequestOlimanagerImportMutationVariables = Exact<{
  workbookId: Scalars['ObjectId']['input'];
  schema: Scalars['String']['input'];
  contestId: Scalars['Int']['input'];
}>;


export type RequestOlimanagerImportMutation = { __typename?: 'Mutation', requestOlimanagerImport: { __typename?: 'OlimanagerJob', _id: ObjectId, status: string } };

export type ConfirmOlimanagerImportMutationVariables = Exact<{
  jobId: Scalars['ObjectId']['input'];
}>;


export type ConfirmOlimanagerImportMutation = { __typename?: 'Mutation', confirmOlimanagerImport: { __typename?: 'OlimanagerJob', _id: ObjectId, status: string } };

export type CancelOlimanagerImportMutationVariables = Exact<{
  jobId: Scalars['ObjectId']['input'];
}>;


export type CancelOlimanagerImportMutation = { __typename?: 'Mutation', cancelOlimanagerImport: { __typename?: 'OlimanagerJob', _id: ObjectId, status: string } };

export type ResumeOlimanagerImportMutationVariables = Exact<{
  jobId: Scalars['ObjectId']['input'];
}>;


export type ResumeOlimanagerImportMutation = { __typename?: 'Mutation', resumeOlimanagerCheck: { __typename?: 'OlimanagerJob', _id: ObjectId, status: string } };

export type OlimanagerVenueSheetChoicesQueryVariables = Exact<{ [key: string]: never; }>;


export type OlimanagerVenueSheetChoicesQuery = { __typename?: 'Query', olimanagerVenueSheetChoices: Array<{ __typename?: 'OlimanagerSheetOlympiad', id: string, name: string, editions: Array<{ __typename?: 'OlimanagerSheetEdition', id: string, name: string, year?: number | null, contests: Array<{ __typename?: 'OlimanagerSheetContest', id: number, name: string, scope: string }> }> }> };

export type PrepareOlimanagerVenueSheetsMutationVariables = Exact<{
  workbookId: Scalars['ObjectId']['input'];
  olympiadId: Scalars['String']['input'];
  editionId: Scalars['String']['input'];
  schema: Scalars['String']['input'];
  contestId: Scalars['Int']['input'];
}>;


export type PrepareOlimanagerVenueSheetsMutation = { __typename?: 'Mutation', prepareOlimanagerVenueSheets: { __typename?: 'OlimanagerVenueSheetsPreview', warnings: Array<string>, sheets: Array<{ __typename?: 'OlimanagerVenueSheet', name: string, schema: string, commonData: any, permissions: Array<{ __typename?: 'Permission', email: string, role: string }> }> } };

export type OmrWorkerStatusQueryVariables = Exact<{ [key: string]: never; }>;


export type OmrWorkerStatusQuery = { __typename?: 'Query', omrWorkerStatus: Array<{ __typename?: 'OmrWorkerStatus', type: string, running: boolean, activeWorkers: number, lastSeenAt?: Date | null, instances: Array<{ __typename?: 'OmrWorkerInstance', version: string, state: string, jobId?: ObjectId | null, busySince?: Date | null, stuck: boolean }> }> };

export type RowHistoryQueryVariables = Exact<{
  sheetId: Scalars['ObjectId']['input'];
}>;


export type RowHistoryQuery = { __typename?: 'Query', rowHistory: Array<{ __typename?: 'RowHistoryEntry', _id: ObjectId, rowId: ObjectId, reason: string, at: Date, by: string, error?: string | null, data: any, encrypted: boolean, restoredOn?: Date | null, restoredBy?: string | null }> };

export type RestoreRowHistoryMutationVariables = Exact<{
  sheetId: Scalars['ObjectId']['input'];
  ids: Array<Scalars['ObjectId']['input']> | Scalars['ObjectId']['input'];
}>;


export type RestoreRowHistoryMutation = { __typename?: 'Mutation', restoreRowHistory: number };

export type ScanJobsQueryVariables = Exact<{
  sheetId: Scalars['ObjectId']['input'];
}>;


export type ScanJobsQuery = { __typename?: 'Query', scanJobs: Array<{ __typename?: 'ScanJob', _id: ObjectId, timestamp: Date, sheetId: ObjectId, createdBy?: string | null, messages: Array<{ __typename?: 'ScanMessage', status: string, message: string, timestamp: Date }> }> };

export type OnScanJobUpdatedSubscriptionVariables = Exact<{
  sheetId: Scalars['ObjectId']['input'];
}>;


export type OnScanJobUpdatedSubscription = { __typename?: 'Subscription', scanJobUpdated: boolean };

export type DeleteScanMutationVariables = Exact<{
  jobId: Scalars['ObjectId']['input'];
}>;


export type DeleteScanMutation = { __typename?: 'Mutation', deleteScan?: boolean | null };

export type ScanResultsQueryVariables = Exact<{
  jobId: Scalars['ObjectId']['input'];
}>;


export type ScanResultsQuery = { __typename?: 'Query', scanResults: Array<{ __typename?: 'ScanResults', _id: ObjectId, jobId: ObjectId, image: string, rawData: any }> };

export type ScanSheetJobsQueryVariables = Exact<{
  sheetId: Scalars['ObjectId']['input'];
}>;


export type ScanSheetJobsQuery = { __typename?: 'Query', scanSheetJobs: Array<{ __typename?: 'ScanSheetJob', _id: ObjectId, sheetId: ObjectId, createdBy: string, timestamp: Date, status: string, message: string, nRows?: number | null, nBlankSheets?: number | null }> };

export type DeleteScanSheetJobMutationVariables = Exact<{
  jobId: Scalars['ObjectId']['input'];
}>;


export type DeleteScanSheetJobMutation = { __typename?: 'Mutation', deleteScanSheetJob?: boolean | null };

export type OnScanSheetJobUpdatedSubscriptionVariables = Exact<{
  sheetId: Scalars['ObjectId']['input'];
}>;


export type OnScanSheetJobUpdatedSubscription = { __typename?: 'Subscription', scanSheetJobUpdated: boolean };

export type GetSheetQueryVariables = Exact<{
  sheetId: Scalars['ObjectId']['input'];
}>;


export type GetSheetQuery = { __typename?: 'Query', sheet?: { __typename?: 'Sheet', _id: ObjectId, name: string, schema: string, commonData: any, nRows: number, nValidRows: number, nEmptyRows: number, anomalies: number, nSyncedRows: number, nScanJobs: number, nScanSheetJobs: number, closed?: boolean | null, closedBy?: string | null, closedOn?: Date | null, locked?: boolean | null, lockedBy?: string | null, lockedOn?: Date | null, permissions: Array<{ __typename?: 'Permission', email: string, role: string }>, workbook: { __typename?: 'Workbook', _id?: ObjectId | null, name?: string | null, commonData?: any | null } } | null };

export type GetRowsQueryVariables = Exact<{
  sheetId: Scalars['ObjectId']['input'];
}>;


export type GetRowsQuery = { __typename?: 'Query', rows: Array<{ __typename?: 'Row', _id: ObjectId, error?: string | null, anomalies: number, data: any, createdOn?: Date | null, createdBy?: string | null, updatedOn: Date, updatedBy: string, olimanager?: { __typename?: 'OlimanagerRowData', participantId?: string | null, contestId?: string | null, resultsUpdatedOn?: Date | null, error?: string | null } | null }> };

export type OnRowChangedSubscriptionVariables = Exact<{
  sheetId: Scalars['ObjectId']['input'];
}>;


export type OnRowChangedSubscription = { __typename?: 'Subscription', rowChanged: { __typename?: 'Row', _id: ObjectId, error?: string | null, anomalies: number, data: any, createdOn?: Date | null, createdBy?: string | null, updatedOn: Date, updatedBy: string, sourceTabId?: string | null, olimanager?: { __typename?: 'OlimanagerRowData', participantId?: string | null, contestId?: string | null, resultsUpdatedOn?: Date | null, error?: string | null } | null } };

export type OnSheetUpdatedSubscriptionVariables = Exact<{
  sheetId: Scalars['ObjectId']['input'];
}>;


export type OnSheetUpdatedSubscription = { __typename?: 'Subscription', sheetUpdated: { __typename?: 'Sheet', _id: ObjectId } };

export type OnRowsDeletedSubscriptionVariables = Exact<{
  sheetId: Scalars['ObjectId']['input'];
}>;


export type OnRowsDeletedSubscription = { __typename?: 'Subscription', rowsDeleted: Array<ObjectId> };

export type OnCursorChangedSubscriptionVariables = Exact<{
  sheetId: Scalars['ObjectId']['input'];
}>;


export type OnCursorChangedSubscription = { __typename?: 'Subscription', cursorChanged: { __typename?: 'UserCursor', email: string, lineKey?: string | null, fieldName?: string | null, tabId: string } };

export type GetActiveCursorsQueryVariables = Exact<{
  sheetId: Scalars['ObjectId']['input'];
}>;


export type GetActiveCursorsQuery = { __typename?: 'Query', cursors: Array<{ __typename?: 'UserCursor', email: string, lineKey?: string | null, fieldName?: string | null, tabId: string }> };

export type AddSheetMutationVariables = Exact<{
  name: Scalars['String']['input'];
  schema: Scalars['String']['input'];
  workbookId: Scalars['ObjectId']['input'];
  permissions?: InputMaybe<Array<PermissionInput> | PermissionInput>;
}>;


export type AddSheetMutation = { __typename?: 'Mutation', addSheet?: ObjectId | null };

export type DeleteSheetMutationVariables = Exact<{
  _id: Scalars['ObjectId']['input'];
}>;


export type DeleteSheetMutation = { __typename?: 'Mutation', deleteSheet?: boolean | null };

export type UpdateSheetMutationVariables = Exact<{
  _id: Scalars['ObjectId']['input'];
  permissions?: InputMaybe<Array<PermissionInput> | PermissionInput>;
  commonData?: InputMaybe<Scalars['Data']['input']>;
}>;


export type UpdateSheetMutation = { __typename?: 'Mutation', updateSheet?: boolean | null };

export type RenameSheetMutationVariables = Exact<{
  _id: Scalars['ObjectId']['input'];
  name: Scalars['String']['input'];
}>;


export type RenameSheetMutation = { __typename?: 'Mutation', updateSheet?: boolean | null };

export type RecountSheetMutationVariables = Exact<{
  _id: Scalars['ObjectId']['input'];
}>;


export type RecountSheetMutation = { __typename?: 'Mutation', recountSheet?: boolean | null };

export type DeleteAllRowsMutationVariables = Exact<{
  sheetId: Scalars['ObjectId']['input'];
}>;


export type DeleteAllRowsMutation = { __typename?: 'Mutation', deleteAllRows?: number | null };

export type CloseSheetMutationVariables = Exact<{
  _id: Scalars['ObjectId']['input'];
}>;


export type CloseSheetMutation = { __typename?: 'Mutation', closeSheet?: boolean | null };

export type OpenSheetMutationVariables = Exact<{
  _id: Scalars['ObjectId']['input'];
}>;


export type OpenSheetMutation = { __typename?: 'Mutation', openSheet?: boolean | null };

export type LockSheetMutationVariables = Exact<{
  _id: Scalars['ObjectId']['input'];
}>;


export type LockSheetMutation = { __typename?: 'Mutation', lockSheet?: boolean | null };

export type UnlockSheetMutationVariables = Exact<{
  _id: Scalars['ObjectId']['input'];
}>;


export type UnlockSheetMutation = { __typename?: 'Mutation', unlockSheet?: boolean | null };

export type DeleteWorkbookMutationVariables = Exact<{
  _id: Scalars['ObjectId']['input'];
}>;


export type DeleteWorkbookMutation = { __typename?: 'Mutation', deleteWorkbook?: ObjectId | null };

export type ValidateRowsMutationVariables = Exact<{
  sheetId: Scalars['ObjectId']['input'];
}>;


export type ValidateRowsMutation = { __typename?: 'Mutation', validateRows?: number | null };

export type UpdateSheetsMutationVariables = Exact<{
  sheets: Array<UpdateSheetInput> | UpdateSheetInput;
}>;


export type UpdateSheetsMutation = { __typename?: 'Mutation', updateSheets?: boolean | null };

export type UpdateSheetPermissionsMutationVariables = Exact<{
  _id: Scalars['ObjectId']['input'];
  permissions?: InputMaybe<Array<PermissionInput> | PermissionInput>;
}>;


export type UpdateSheetPermissionsMutation = { __typename?: 'Mutation', updateSheet?: boolean | null };

export type CryptSheetsMutationVariables = Exact<{
  sheetIds: Array<Scalars['ObjectId']['input']> | Scalars['ObjectId']['input'];
  password: Scalars['String']['input'];
}>;


export type CryptSheetsMutation = { __typename?: 'Mutation', cryptSheets?: boolean | null };

export type DecryptSheetsMutationVariables = Exact<{
  sheetIds: Array<Scalars['ObjectId']['input']> | Scalars['ObjectId']['input'];
  password: Scalars['String']['input'];
}>;


export type DecryptSheetsMutation = { __typename?: 'Mutation', decryptSheets?: boolean | null };

export type AddSheetsMutationVariables = Exact<{
  sheets: Array<SheetInput> | SheetInput;
}>;


export type AddSheetsMutation = { __typename?: 'Mutation', addSheets?: boolean | null };

export type MoveCursorMutationVariables = Exact<{
  sheetId: Scalars['ObjectId']['input'];
  lineKey?: InputMaybe<Scalars['String']['input']>;
  fieldName?: InputMaybe<Scalars['String']['input']>;
  tabId: Scalars['String']['input'];
}>;


export type MoveCursorMutation = { __typename?: 'Mutation', moveCursor?: boolean | null };

export type AddRowMutationVariables = Exact<{
  sheetId: Scalars['ObjectId']['input'];
  data: Scalars['Data']['input'];
  tabId?: InputMaybe<Scalars['String']['input']>;
}>;


export type AddRowMutation = { __typename?: 'Mutation', addRow?: { __typename?: 'Row', _id: ObjectId, error?: string | null, anomalies: number, data: any, createdOn?: Date | null, createdBy?: string | null, updatedOn: Date, updatedBy: string, olimanager?: { __typename?: 'OlimanagerRowData', participantId?: string | null, contestId?: string | null, resultsUpdatedOn?: Date | null, error?: string | null } | null } | null };

export type PatchRowMutationVariables = Exact<{
  _id: Scalars['ObjectId']['input'];
  updatedOn: Scalars['Timestamp']['input'];
  data: Scalars['Data']['input'];
  tabId?: InputMaybe<Scalars['String']['input']>;
}>;


export type PatchRowMutation = { __typename?: 'Mutation', patchRow?: { __typename: 'Row', _id: ObjectId, createdOn?: Date | null, createdBy?: string | null, updatedOn: Date, updatedBy: string, error?: string | null, anomalies: number, data: any } | null };

export type DeleteRowMutationVariables = Exact<{
  _id: Scalars['ObjectId']['input'];
}>;


export type DeleteRowMutation = { __typename?: 'Mutation', deleteRow?: ObjectId | null };

export type DeleteRowsMutationVariables = Exact<{
  ids: Array<Scalars['ObjectId']['input']> | Scalars['ObjectId']['input'];
}>;


export type DeleteRowsMutation = { __typename?: 'Mutation', deleteRows: Array<ObjectId> };

export type GenerateStudentIdsMutationVariables = Exact<{
  sheetId: Scalars['ObjectId']['input'];
  rowIds?: InputMaybe<Array<Scalars['ObjectId']['input']> | Scalars['ObjectId']['input']>;
}>;


export type GenerateStudentIdsMutation = { __typename?: 'Mutation', generateStudentIds: number };

export type DeleteStudentIdsMutationVariables = Exact<{
  sheetId: Scalars['ObjectId']['input'];
  rowIds?: InputMaybe<Array<Scalars['ObjectId']['input']> | Scalars['ObjectId']['input']>;
}>;


export type DeleteStudentIdsMutation = { __typename?: 'Mutation', deleteStudentIds: number };

export type RequestOlimanagerMatchMutationVariables = Exact<{
  rowIds?: InputMaybe<Array<Scalars['ObjectId']['input']> | Scalars['ObjectId']['input']>;
  sheetIds?: InputMaybe<Array<Scalars['ObjectId']['input']> | Scalars['ObjectId']['input']>;
}>;


export type RequestOlimanagerMatchMutation = { __typename?: 'Mutation', requestOlimanagerMatch: { __typename?: 'OlimanagerJob', _id: ObjectId, operation: string, status: string } };

export type RequestOlimanagerResultsMutationVariables = Exact<{
  rowIds?: InputMaybe<Array<Scalars['ObjectId']['input']> | Scalars['ObjectId']['input']>;
  sheetIds?: InputMaybe<Array<Scalars['ObjectId']['input']> | Scalars['ObjectId']['input']>;
}>;


export type RequestOlimanagerResultsMutation = { __typename?: 'Mutation', requestOlimanagerResults: { __typename?: 'OlimanagerJob', _id: ObjectId, operation: string, status: string } };

export type UserSheetsQueryVariables = Exact<{
  email: Scalars['String']['input'];
}>;


export type UserSheetsQuery = { __typename?: 'Query', sheets: Array<{ __typename?: 'Sheet', _id: ObjectId, name: string, permissions: Array<{ __typename?: 'Permission', email: string, role: string }>, workbook: { __typename?: 'Workbook', _id?: ObjectId | null, name?: string | null } }> };

export type GetUsersQueryVariables = Exact<{ [key: string]: never; }>;


export type GetUsersQuery = { __typename?: 'Query', users?: Array<{ __typename?: 'User', _id: ObjectId, email: string, isAdmin?: boolean | null, isSupervisor?: boolean | null, name?: string | null, createdAt?: Date | null, lastLogin?: Date | null } | null> | null };

export type MeQueryVariables = Exact<{ [key: string]: never; }>;


export type MeQuery = { __typename?: 'Query', me?: { __typename?: 'User', _id: ObjectId, email: string, isAdmin?: boolean | null } | null };

export type UpdateUserRoleMutationVariables = Exact<{
  userId: Scalars['ID']['input'];
  isAdmin: Scalars['Boolean']['input'];
  isSupervisor: Scalars['Boolean']['input'];
}>;


export type UpdateUserRoleMutation = { __typename?: 'Mutation', updateUserRole?: { __typename?: 'User', _id: ObjectId, isAdmin?: boolean | null, isSupervisor?: boolean | null } | null };

export type GetWorkbookQueryVariables = Exact<{
  workbookId: Scalars['ObjectId']['input'];
}>;


export type GetWorkbookQuery = { __typename?: 'Query', workbook?: { __typename?: 'Workbook', _id?: ObjectId | null, name?: string | null, commonData?: any | null, sheetsCount?: number | null } | null, sheets: Array<{ __typename?: 'Sheet', _id: ObjectId }>, me?: { __typename?: 'User', _id: ObjectId, email: string, name?: string | null, isAdmin?: boolean | null } | null };

export type GetWorkbookAgeDistributionReportQueryVariables = Exact<{
  workbookId: Scalars['ObjectId']['input'];
  schema?: InputMaybe<Scalars['String']['input']>;
  commonData?: InputMaybe<Scalars['Data']['input']>;
  state?: InputMaybe<SheetState>;
  macroarea?: InputMaybe<Scalars['String']['input']>;
  indirizzo?: InputMaybe<Scalars['String']['input']>;
}>;


export type GetWorkbookAgeDistributionReportQuery = { __typename?: 'Query', workbookAgeDistributionReport: Array<{ __typename?: 'AgeDistributionReport', schema: string, totalRows: number, mean?: number | null, variance?: number | null, unknownClassYearRows: number, unknownAgeRows: number, items: Array<{ __typename?: 'AgeDistributionItem', age: number, rows: number }>, classYearItems: Array<{ __typename?: 'ClassYearDistributionItem', classYear: number, rows: number }> }> };

export type AnomalyIndicesFieldsFragment = { __typename?: 'AnomalyIndices', key: string, label: string, sheetId?: ObjectId | null, district?: string | null, sheets: number, students: number, mean: number, meanProbability?: number | null, highScores: number, expectedHighScores: number, highScoresProbability?: number | null, shape?: number | null, shapeProbability?: number | null, coherence?: number | null, coherenceProbability?: number | null, blanks: number, suspectSheets?: number | null };

export type GetWorkbookAnomalyReportQueryVariables = Exact<{
  workbookId: Scalars['ObjectId']['input'];
  schema?: InputMaybe<Scalars['String']['input']>;
  commonData?: InputMaybe<Scalars['Data']['input']>;
  state?: InputMaybe<SheetState>;
  macroarea?: InputMaybe<Scalars['String']['input']>;
  indirizzo?: InputMaybe<Scalars['String']['input']>;
  classYear?: InputMaybe<Scalars['String']['input']>;
  reserve?: InputMaybe<Scalars['Boolean']['input']>;
}>;


export type GetWorkbookAnomalyReportQuery = { __typename?: 'Query', workbookAnomalyReport: Array<{ __typename?: 'AnomalyReport', schema: string, students: number, mean: number, blanks: number, highScoreThreshold: number, highScoreRate: number, simulations: number, districts: Array<{ __typename?: 'AnomalyIndices', key: string, label: string, sheetId?: ObjectId | null, district?: string | null, sheets: number, students: number, mean: number, meanProbability?: number | null, highScores: number, expectedHighScores: number, highScoresProbability?: number | null, shape?: number | null, shapeProbability?: number | null, coherence?: number | null, coherenceProbability?: number | null, blanks: number, suspectSheets?: number | null }>, sheets: Array<{ __typename?: 'AnomalyIndices', key: string, label: string, sheetId?: ObjectId | null, district?: string | null, sheets: number, students: number, mean: number, meanProbability?: number | null, highScores: number, expectedHighScores: number, highScoresProbability?: number | null, shape?: number | null, shapeProbability?: number | null, coherence?: number | null, coherenceProbability?: number | null, blanks: number, suspectSheets?: number | null }> }> };

export type UpdateWorkbookMutationVariables = Exact<{
  _id: Scalars['ObjectId']['input'];
  commonData?: InputMaybe<Scalars['Data']['input']>;
}>;


export type UpdateWorkbookMutation = { __typename?: 'Mutation', updateWorkbook?: boolean | null };

export type RenameWorkbookMutationVariables = Exact<{
  _id: Scalars['ObjectId']['input'];
  name: Scalars['String']['input'];
}>;


export type RenameWorkbookMutation = { __typename?: 'Mutation', updateWorkbook?: boolean | null };

export type GetWorkbookDistributionReportQueryVariables = Exact<{
  workbookId: Scalars['ObjectId']['input'];
  schema?: InputMaybe<Scalars['String']['input']>;
  commonData?: InputMaybe<Scalars['Data']['input']>;
  state?: InputMaybe<SheetState>;
  macroarea?: InputMaybe<Scalars['String']['input']>;
  indirizzo?: InputMaybe<Scalars['String']['input']>;
  classYear?: InputMaybe<Scalars['String']['input']>;
  reserve?: InputMaybe<Scalars['Boolean']['input']>;
}>;


export type GetWorkbookDistributionReportQuery = { __typename?: 'Query', workbookDistributionReport: Array<{ __typename?: 'DistributionReport', schema: string, totalStudents: number, mean?: number | null, variance?: number | null, scoreDistribution: Array<{ __typename?: 'ScoreDistributionItem', score: number, count: number }> }> };

export type GetWorkbookExerciseReportQueryVariables = Exact<{
  workbookId: Scalars['ObjectId']['input'];
  schema?: InputMaybe<Scalars['String']['input']>;
  commonData?: InputMaybe<Scalars['Data']['input']>;
  state?: InputMaybe<SheetState>;
  macroarea?: InputMaybe<Scalars['String']['input']>;
  indirizzo?: InputMaybe<Scalars['String']['input']>;
  classYear?: InputMaybe<Scalars['String']['input']>;
  reserve?: InputMaybe<Scalars['Boolean']['input']>;
}>;


export type GetWorkbookExerciseReportQuery = { __typename?: 'Query', workbookExerciseReport: Array<{ __typename?: 'ExerciseReport', schema: string, totalStudents: number, exerciseDistribution: Array<{ __typename?: 'ExerciseDistributionItem', exercise: string, correct: number, wrong: number, empty: number, invalid: number, correct_answer: string, answers: Array<{ __typename?: 'ExerciseDistributionAnswers', answer: string, count: number }> }> }> };

export type GetWorkbookRankingReportQueryVariables = Exact<{
  workbookId: Scalars['ObjectId']['input'];
  schema?: InputMaybe<Scalars['String']['input']>;
  commonData?: InputMaybe<Scalars['Data']['input']>;
  state?: InputMaybe<SheetState>;
  macroarea?: InputMaybe<Scalars['String']['input']>;
  indirizzo?: InputMaybe<Scalars['String']['input']>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  orderBy?: InputMaybe<Scalars['String']['input']>;
  orderDirection?: InputMaybe<Scalars['Int']['input']>;
}>;


export type GetWorkbookRankingReportQuery = { __typename?: 'Query', workbookRankingReport: Array<{ __typename?: 'RankingReport', schema: string, totalStudents: number, ranking: Array<{ __typename?: 'ReportEntry', sheetId: ObjectId, sheetName: string, studentName: string, studentSurname: string, school?: string | null, city?: string | null, district?: string | null, classYear?: string | null, classSection?: string | null, score: number, rank: number, rowId: ObjectId, reserve?: boolean | null, sheet: { __typename?: 'ReportEntrySheet', commonData: any } }> }> };

export type GetSheetsQueryVariables = Exact<{
  workbookId?: InputMaybe<Scalars['ObjectId']['input']>;
}>;


export type GetSheetsQuery = { __typename?: 'Query', sheets: Array<{ __typename?: 'Sheet', _id: ObjectId, name: string, schema: string, commonData: any, updatedAt?: Date | null, nRows: number, nValidRows: number, nEmptyRows: number, nSyncedRows: number, anomalies: number, nScanJobs: number, nScanSheetJobs: number, closed?: boolean | null, locked?: boolean | null, permissions: Array<{ __typename?: 'Permission', email: string, role: string }> }> };

export type GetWorkbookTimeDistributionReportQueryVariables = Exact<{
  workbookId: Scalars['ObjectId']['input'];
  schema?: InputMaybe<Scalars['String']['input']>;
  commonData?: InputMaybe<Scalars['Data']['input']>;
  state?: InputMaybe<SheetState>;
  macroarea?: InputMaybe<Scalars['String']['input']>;
  indirizzo?: InputMaybe<Scalars['String']['input']>;
}>;


export type GetWorkbookTimeDistributionReportQuery = { __typename?: 'Query', workbookTimeDistributionReport: Array<{ __typename?: 'TimeDistributionReport', schema: string, timeDistribution: Array<{ __typename?: 'TimeDistributionItem', hour: string, rows: number, validRows: number, cumulativeRows: number, cumulativeValidRows: number, closedSheets: number, cumulativeClosedSheets: number }> }> };

export type GetWorkbooksQueryVariables = Exact<{ [key: string]: never; }>;


export type GetWorkbooksQuery = { __typename?: 'Query', workbooks: Array<{ __typename?: 'Workbook', _id?: ObjectId | null, name?: string | null, sheetsCount?: number | null }> };

export type AddWorkbookMutationVariables = Exact<{
  name: Scalars['String']['input'];
}>;


export type AddWorkbookMutation = { __typename?: 'Mutation', addWorkbook?: { __typename?: 'Workbook', _id?: ObjectId | null, name?: string | null } | null };

export type WorkerFilesQueryVariables = Exact<{ [key: string]: never; }>;


export type WorkerFilesQuery = { __typename?: 'Query', workerFiles: { __typename?: 'WorkerFiles', areas: Array<{ __typename?: 'WorkerFileArea', area: string, label: string, kind: string, available: boolean }>, groups: Array<{ __typename?: 'WorkerFileGroup', kind: string, jobId?: ObjectId | null, jobExists: boolean, sheetId?: ObjectId | null, sheetName?: string | null, workbookId?: ObjectId | null, workbookName?: string | null, status?: string | null, timestamp?: Date | null, fileCount: number, totalSize: number, folders: Array<string>, lastModified: Date }> } };

export type WorkerFileGroupFilesQueryVariables = Exact<{
  kind: Scalars['String']['input'];
  jobId?: InputMaybe<Scalars['ObjectId']['input']>;
}>;


export type WorkerFileGroupFilesQuery = { __typename?: 'Query', workerFileGroupFiles: Array<{ __typename?: 'WorkerFile', area: string, path: string, folder: string, size: number, modifiedAt: Date }> };

export type DeleteWorkerFilesMutationVariables = Exact<{
  files: Array<WorkerFileInput> | WorkerFileInput;
}>;


export type DeleteWorkerFilesMutation = { __typename?: 'Mutation', deleteWorkerFiles: { __typename?: 'WorkerFileDeletion', deleted: number, failed: Array<{ __typename?: 'WorkerFileFailure', area: string, path: string, reason: string }> } };

export type DeleteWorkerFileGroupMutationVariables = Exact<{
  kind: Scalars['String']['input'];
  jobId?: InputMaybe<Scalars['ObjectId']['input']>;
}>;


export type DeleteWorkerFileGroupMutation = { __typename?: 'Mutation', deleteWorkerFileGroup: { __typename?: 'WorkerFileDeletion', deleted: number, failed: Array<{ __typename?: 'WorkerFileFailure', area: string, path: string, reason: string }> } };

export type WorkbookUpdatedSubscriptionVariables = Exact<{
  workbookId: Scalars['ObjectId']['input'];
}>;


export type WorkbookUpdatedSubscription = { __typename?: 'Subscription', workbookUpdated: boolean };

export type OlimanagerBulkUpdateResultsMutationVariables = Exact<{
  rowIds?: InputMaybe<Array<Scalars['ObjectId']['input']> | Scalars['ObjectId']['input']>;
  sheetIds?: InputMaybe<Array<Scalars['ObjectId']['input']> | Scalars['ObjectId']['input']>;
}>;


export type OlimanagerBulkUpdateResultsMutation = { __typename?: 'Mutation', olimanagerBulkUpdateResults: boolean };

export type OlimanagerCreateParticipantMutationVariables = Exact<{
  rowIds?: InputMaybe<Array<Scalars['ObjectId']['input']> | Scalars['ObjectId']['input']>;
  sheetIds?: InputMaybe<Array<Scalars['ObjectId']['input']> | Scalars['ObjectId']['input']>;
}>;


export type OlimanagerCreateParticipantMutation = { __typename?: 'Mutation', olimanagerCreateParticipant: Array<{ __typename?: 'OlimanagerCreateResult', success: boolean, error?: string | null, participantId?: string | null }> };

export type OlimanagerUpdateExtraFieldsMutationVariables = Exact<{
  rowIds?: InputMaybe<Array<Scalars['ObjectId']['input']> | Scalars['ObjectId']['input']>;
  sheetIds?: InputMaybe<Array<Scalars['ObjectId']['input']> | Scalars['ObjectId']['input']>;
}>;


export type OlimanagerUpdateExtraFieldsMutation = { __typename?: 'Mutation', olimanagerUpdateExtraFields: Array<{ __typename?: 'OlimanagerUpdateExtraFieldsResult', success: boolean, skipped?: boolean | null, participantId?: string | null, error?: string | null }> };

export type RequestScanSheetGenerationMutationVariables = Exact<{
  sheetId: Scalars['ObjectId']['input'];
  selectedRowIds?: InputMaybe<Array<Scalars['ObjectId']['input']> | Scalars['ObjectId']['input']>;
  order?: InputMaybe<ScanSheetOrder>;
}>;


export type RequestScanSheetGenerationMutation = { __typename?: 'Mutation', requestScanSheetGeneration?: boolean | null };

export type CreateSheetsMutationVariables = Exact<{
  sheetId: Scalars['ObjectId']['input'];
  rowIds?: InputMaybe<Array<Scalars['ObjectId']['input']> | Scalars['ObjectId']['input']>;
}>;


export type CreateSheetsMutation = { __typename?: 'Mutation', createSheets: string };

export type DeleteSheetsMutationVariables = Exact<{
  ids: Array<Scalars['ObjectId']['input']> | Scalars['ObjectId']['input'];
}>;


export type DeleteSheetsMutation = { __typename?: 'Mutation', deleteSheets?: boolean | null };

export type RequestOlimanagerCheckMutationVariables = Exact<{
  rowIds?: InputMaybe<Array<Scalars['ObjectId']['input']> | Scalars['ObjectId']['input']>;
  sheetIds?: InputMaybe<Array<Scalars['ObjectId']['input']> | Scalars['ObjectId']['input']>;
}>;


export type RequestOlimanagerCheckMutation = { __typename?: 'Mutation', requestOlimanagerCheck: { __typename?: 'OlimanagerJob', _id: ObjectId, operation: string, status: string, totalRows: number, succeededRows: number, failedRows: number } };

export type GetProfileQueryVariables = Exact<{ [key: string]: never; }>;


export type GetProfileQuery = { __typename?: 'Query', me?: { __typename?: 'User', _id: ObjectId, isAdmin?: boolean | null, isSupervisor?: boolean | null, email: string, name?: string | null } | null };

export const DocumentFolderFieldsFragmentDoc = gql`
    fragment DocumentFolderFields on DocumentFolder {
  _id
  title
  olympiadId
  editionId
  rules {
    kind
  }
  schoolMode
  schoolCodes
  opensAt
  closesAt
  open
  createdBy
  createdOn
  updatedOn
  files {
    _id
    filename
    downloadName
    variant
    size
    sha256
    uploadedBy
    uploadedOn
    nDownloads
    inUse
  }
  variants {
    name
    nFiles
    nSchools
  }
  nSchools
  nDownloads
}
    `;
export const AnomalyIndicesFieldsFragmentDoc = gql`
    fragment AnomalyIndicesFields on AnomalyIndices {
  key
  label
  sheetId
  district
  sheets
  students
  mean
  meanProbability
  highScores
  expectedHighScores
  highScoresProbability
  shape
  shapeProbability
  coherence
  coherenceProbability
  blanks
  suspectSheets
}
    `;
export const ApiTokensDocument = gql`
    query ApiTokens {
  apiTokens {
    _id
    name
    hint
    readOnly
    createdAt
    expiresAt
    lastUsedAt
  }
}
    `;

/**
 * __useApiTokensQuery__
 *
 * To run a query within a React component, call `useApiTokensQuery` and pass it any options that fit your needs.
 * When your component renders, `useApiTokensQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useApiTokensQuery({
 *   variables: {
 *   },
 * });
 */
export function useApiTokensQuery(baseOptions?: Apollo.QueryHookOptions<ApiTokensQuery, ApiTokensQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<ApiTokensQuery, ApiTokensQueryVariables>(ApiTokensDocument, options);
      }
export function useApiTokensLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<ApiTokensQuery, ApiTokensQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<ApiTokensQuery, ApiTokensQueryVariables>(ApiTokensDocument, options);
        }
export function useApiTokensSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<ApiTokensQuery, ApiTokensQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<ApiTokensQuery, ApiTokensQueryVariables>(ApiTokensDocument, options);
        }
export type ApiTokensQueryHookResult = ReturnType<typeof useApiTokensQuery>;
export type ApiTokensLazyQueryHookResult = ReturnType<typeof useApiTokensLazyQuery>;
export type ApiTokensSuspenseQueryHookResult = ReturnType<typeof useApiTokensSuspenseQuery>;
export type ApiTokensQueryResult = Apollo.QueryResult<ApiTokensQuery, ApiTokensQueryVariables>;
export const CreateApiTokenDocument = gql`
    mutation CreateApiToken($name: String!, $readOnly: Boolean!, $expiresInDays: Int!) {
  createApiToken(name: $name, readOnly: $readOnly, expiresInDays: $expiresInDays) {
    token
    apiToken {
      _id
    }
  }
}
    `;
export type CreateApiTokenMutationFn = Apollo.MutationFunction<CreateApiTokenMutation, CreateApiTokenMutationVariables>;

/**
 * __useCreateApiTokenMutation__
 *
 * To run a mutation, you first call `useCreateApiTokenMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateApiTokenMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createApiTokenMutation, { data, loading, error }] = useCreateApiTokenMutation({
 *   variables: {
 *      name: // value for 'name'
 *      readOnly: // value for 'readOnly'
 *      expiresInDays: // value for 'expiresInDays'
 *   },
 * });
 */
export function useCreateApiTokenMutation(baseOptions?: Apollo.MutationHookOptions<CreateApiTokenMutation, CreateApiTokenMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<CreateApiTokenMutation, CreateApiTokenMutationVariables>(CreateApiTokenDocument, options);
      }
export type CreateApiTokenMutationHookResult = ReturnType<typeof useCreateApiTokenMutation>;
export type CreateApiTokenMutationResult = Apollo.MutationResult<CreateApiTokenMutation>;
export type CreateApiTokenMutationOptions = Apollo.BaseMutationOptions<CreateApiTokenMutation, CreateApiTokenMutationVariables>;
export const DeleteApiTokenDocument = gql`
    mutation DeleteApiToken($_id: ObjectId!) {
  deleteApiToken(_id: $_id)
}
    `;
export type DeleteApiTokenMutationFn = Apollo.MutationFunction<DeleteApiTokenMutation, DeleteApiTokenMutationVariables>;

/**
 * __useDeleteApiTokenMutation__
 *
 * To run a mutation, you first call `useDeleteApiTokenMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteApiTokenMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteApiTokenMutation, { data, loading, error }] = useDeleteApiTokenMutation({
 *   variables: {
 *      _id: // value for '_id'
 *   },
 * });
 */
export function useDeleteApiTokenMutation(baseOptions?: Apollo.MutationHookOptions<DeleteApiTokenMutation, DeleteApiTokenMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<DeleteApiTokenMutation, DeleteApiTokenMutationVariables>(DeleteApiTokenDocument, options);
      }
export type DeleteApiTokenMutationHookResult = ReturnType<typeof useDeleteApiTokenMutation>;
export type DeleteApiTokenMutationResult = Apollo.MutationResult<DeleteApiTokenMutation>;
export type DeleteApiTokenMutationOptions = Apollo.BaseMutationOptions<DeleteApiTokenMutation, DeleteApiTokenMutationVariables>;
export const OlimanagerJobsUpdatedDocument = gql`
    subscription OlimanagerJobsUpdated {
  olimanagerJobsUpdated
}
    `;

/**
 * __useOlimanagerJobsUpdatedSubscription__
 *
 * To run a query within a React component, call `useOlimanagerJobsUpdatedSubscription` and pass it any options that fit your needs.
 * When your component renders, `useOlimanagerJobsUpdatedSubscription` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the subscription, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useOlimanagerJobsUpdatedSubscription({
 *   variables: {
 *   },
 * });
 */
export function useOlimanagerJobsUpdatedSubscription(baseOptions?: Apollo.SubscriptionHookOptions<OlimanagerJobsUpdatedSubscription, OlimanagerJobsUpdatedSubscriptionVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useSubscription<OlimanagerJobsUpdatedSubscription, OlimanagerJobsUpdatedSubscriptionVariables>(OlimanagerJobsUpdatedDocument, options);
      }
export type OlimanagerJobsUpdatedSubscriptionHookResult = ReturnType<typeof useOlimanagerJobsUpdatedSubscription>;
export type OlimanagerJobsUpdatedSubscriptionResult = Apollo.SubscriptionResult<OlimanagerJobsUpdatedSubscription>;
export const BackgroundJobsStatusDocument = gql`
    query BackgroundJobsStatus {
  olimanagerActiveJobs
}
    `;

/**
 * __useBackgroundJobsStatusQuery__
 *
 * To run a query within a React component, call `useBackgroundJobsStatusQuery` and pass it any options that fit your needs.
 * When your component renders, `useBackgroundJobsStatusQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useBackgroundJobsStatusQuery({
 *   variables: {
 *   },
 * });
 */
export function useBackgroundJobsStatusQuery(baseOptions?: Apollo.QueryHookOptions<BackgroundJobsStatusQuery, BackgroundJobsStatusQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<BackgroundJobsStatusQuery, BackgroundJobsStatusQueryVariables>(BackgroundJobsStatusDocument, options);
      }
export function useBackgroundJobsStatusLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<BackgroundJobsStatusQuery, BackgroundJobsStatusQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<BackgroundJobsStatusQuery, BackgroundJobsStatusQueryVariables>(BackgroundJobsStatusDocument, options);
        }
export function useBackgroundJobsStatusSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<BackgroundJobsStatusQuery, BackgroundJobsStatusQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<BackgroundJobsStatusQuery, BackgroundJobsStatusQueryVariables>(BackgroundJobsStatusDocument, options);
        }
export type BackgroundJobsStatusQueryHookResult = ReturnType<typeof useBackgroundJobsStatusQuery>;
export type BackgroundJobsStatusLazyQueryHookResult = ReturnType<typeof useBackgroundJobsStatusLazyQuery>;
export type BackgroundJobsStatusSuspenseQueryHookResult = ReturnType<typeof useBackgroundJobsStatusSuspenseQuery>;
export type BackgroundJobsStatusQueryResult = Apollo.QueryResult<BackgroundJobsStatusQuery, BackgroundJobsStatusQueryVariables>;
export const AddRowsDocument = gql`
    mutation addRows($sheetId: ObjectId!, $columns: [String!]!, $rows: [[String!]!]!) {
  addRows(sheetId: $sheetId, columns: $columns, rows: $rows)
}
    `;
export type AddRowsMutationFn = Apollo.MutationFunction<AddRowsMutation, AddRowsMutationVariables>;

/**
 * __useAddRowsMutation__
 *
 * To run a mutation, you first call `useAddRowsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useAddRowsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [addRowsMutation, { data, loading, error }] = useAddRowsMutation({
 *   variables: {
 *      sheetId: // value for 'sheetId'
 *      columns: // value for 'columns'
 *      rows: // value for 'rows'
 *   },
 * });
 */
export function useAddRowsMutation(baseOptions?: Apollo.MutationHookOptions<AddRowsMutation, AddRowsMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<AddRowsMutation, AddRowsMutationVariables>(AddRowsDocument, options);
      }
export type AddRowsMutationHookResult = ReturnType<typeof useAddRowsMutation>;
export type AddRowsMutationResult = Apollo.MutationResult<AddRowsMutation>;
export type AddRowsMutationOptions = Apollo.BaseMutationOptions<AddRowsMutation, AddRowsMutationVariables>;
export const MyDocumentFoldersDocument = gql`
    query MyDocumentFolders {
  myDocumentFolders {
    _id
    title
    olympiadId
    editionId
    open
    opensAt
    closesAt
    schools {
      code
      name
      city
    }
  }
}
    `;

/**
 * __useMyDocumentFoldersQuery__
 *
 * To run a query within a React component, call `useMyDocumentFoldersQuery` and pass it any options that fit your needs.
 * When your component renders, `useMyDocumentFoldersQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useMyDocumentFoldersQuery({
 *   variables: {
 *   },
 * });
 */
export function useMyDocumentFoldersQuery(baseOptions?: Apollo.QueryHookOptions<MyDocumentFoldersQuery, MyDocumentFoldersQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<MyDocumentFoldersQuery, MyDocumentFoldersQueryVariables>(MyDocumentFoldersDocument, options);
      }
export function useMyDocumentFoldersLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<MyDocumentFoldersQuery, MyDocumentFoldersQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<MyDocumentFoldersQuery, MyDocumentFoldersQueryVariables>(MyDocumentFoldersDocument, options);
        }
export function useMyDocumentFoldersSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<MyDocumentFoldersQuery, MyDocumentFoldersQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<MyDocumentFoldersQuery, MyDocumentFoldersQueryVariables>(MyDocumentFoldersDocument, options);
        }
export type MyDocumentFoldersQueryHookResult = ReturnType<typeof useMyDocumentFoldersQuery>;
export type MyDocumentFoldersLazyQueryHookResult = ReturnType<typeof useMyDocumentFoldersLazyQuery>;
export type MyDocumentFoldersSuspenseQueryHookResult = ReturnType<typeof useMyDocumentFoldersSuspenseQuery>;
export type MyDocumentFoldersQueryResult = Apollo.QueryResult<MyDocumentFoldersQuery, MyDocumentFoldersQueryVariables>;
export const OpenDocumentFolderDocument = gql`
    mutation OpenDocumentFolder($folderId: ObjectId!, $schoolCode: String!) {
  openDocumentFolder(folderId: $folderId, schoolCode: $schoolCode) {
    _id
    title
    closesAt
    schoolCode
    schoolName
    variant
    files {
      _id
      downloadName
    }
  }
}
    `;
export type OpenDocumentFolderMutationFn = Apollo.MutationFunction<OpenDocumentFolderMutation, OpenDocumentFolderMutationVariables>;

/**
 * __useOpenDocumentFolderMutation__
 *
 * To run a mutation, you first call `useOpenDocumentFolderMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useOpenDocumentFolderMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [openDocumentFolderMutation, { data, loading, error }] = useOpenDocumentFolderMutation({
 *   variables: {
 *      folderId: // value for 'folderId'
 *      schoolCode: // value for 'schoolCode'
 *   },
 * });
 */
export function useOpenDocumentFolderMutation(baseOptions?: Apollo.MutationHookOptions<OpenDocumentFolderMutation, OpenDocumentFolderMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<OpenDocumentFolderMutation, OpenDocumentFolderMutationVariables>(OpenDocumentFolderDocument, options);
      }
export type OpenDocumentFolderMutationHookResult = ReturnType<typeof useOpenDocumentFolderMutation>;
export type OpenDocumentFolderMutationResult = Apollo.MutationResult<OpenDocumentFolderMutation>;
export type OpenDocumentFolderMutationOptions = Apollo.BaseMutationOptions<OpenDocumentFolderMutation, OpenDocumentFolderMutationVariables>;
export const DocumentFoldersDocument = gql`
    query DocumentFolders {
  documentFolders {
    ...DocumentFolderFields
  }
}
    ${DocumentFolderFieldsFragmentDoc}`;

/**
 * __useDocumentFoldersQuery__
 *
 * To run a query within a React component, call `useDocumentFoldersQuery` and pass it any options that fit your needs.
 * When your component renders, `useDocumentFoldersQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useDocumentFoldersQuery({
 *   variables: {
 *   },
 * });
 */
export function useDocumentFoldersQuery(baseOptions?: Apollo.QueryHookOptions<DocumentFoldersQuery, DocumentFoldersQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<DocumentFoldersQuery, DocumentFoldersQueryVariables>(DocumentFoldersDocument, options);
      }
export function useDocumentFoldersLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<DocumentFoldersQuery, DocumentFoldersQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<DocumentFoldersQuery, DocumentFoldersQueryVariables>(DocumentFoldersDocument, options);
        }
export function useDocumentFoldersSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<DocumentFoldersQuery, DocumentFoldersQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<DocumentFoldersQuery, DocumentFoldersQueryVariables>(DocumentFoldersDocument, options);
        }
export type DocumentFoldersQueryHookResult = ReturnType<typeof useDocumentFoldersQuery>;
export type DocumentFoldersLazyQueryHookResult = ReturnType<typeof useDocumentFoldersLazyQuery>;
export type DocumentFoldersSuspenseQueryHookResult = ReturnType<typeof useDocumentFoldersSuspenseQuery>;
export type DocumentFoldersQueryResult = Apollo.QueryResult<DocumentFoldersQuery, DocumentFoldersQueryVariables>;
export const DocumentFolderDocument = gql`
    query DocumentFolder($_id: ObjectId!) {
  documentFolder(_id: $_id) {
    ...DocumentFolderFields
  }
}
    ${DocumentFolderFieldsFragmentDoc}`;

/**
 * __useDocumentFolderQuery__
 *
 * To run a query within a React component, call `useDocumentFolderQuery` and pass it any options that fit your needs.
 * When your component renders, `useDocumentFolderQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useDocumentFolderQuery({
 *   variables: {
 *      _id: // value for '_id'
 *   },
 * });
 */
export function useDocumentFolderQuery(baseOptions: Apollo.QueryHookOptions<DocumentFolderQuery, DocumentFolderQueryVariables> & ({ variables: DocumentFolderQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<DocumentFolderQuery, DocumentFolderQueryVariables>(DocumentFolderDocument, options);
      }
export function useDocumentFolderLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<DocumentFolderQuery, DocumentFolderQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<DocumentFolderQuery, DocumentFolderQueryVariables>(DocumentFolderDocument, options);
        }
export function useDocumentFolderSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<DocumentFolderQuery, DocumentFolderQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<DocumentFolderQuery, DocumentFolderQueryVariables>(DocumentFolderDocument, options);
        }
export type DocumentFolderQueryHookResult = ReturnType<typeof useDocumentFolderQuery>;
export type DocumentFolderLazyQueryHookResult = ReturnType<typeof useDocumentFolderLazyQuery>;
export type DocumentFolderSuspenseQueryHookResult = ReturnType<typeof useDocumentFolderSuspenseQuery>;
export type DocumentFolderQueryResult = Apollo.QueryResult<DocumentFolderQuery, DocumentFolderQueryVariables>;
export const DocumentSchoolsDocument = gql`
    query DocumentSchools($folderId: ObjectId!) {
  documentSchools(folderId: $folderId) {
    schoolCode
    variant
    assignedOn
    assignedToEmail
    nDownloads
    lastDownloadAt
  }
}
    `;

/**
 * __useDocumentSchoolsQuery__
 *
 * To run a query within a React component, call `useDocumentSchoolsQuery` and pass it any options that fit your needs.
 * When your component renders, `useDocumentSchoolsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useDocumentSchoolsQuery({
 *   variables: {
 *      folderId: // value for 'folderId'
 *   },
 * });
 */
export function useDocumentSchoolsQuery(baseOptions: Apollo.QueryHookOptions<DocumentSchoolsQuery, DocumentSchoolsQueryVariables> & ({ variables: DocumentSchoolsQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<DocumentSchoolsQuery, DocumentSchoolsQueryVariables>(DocumentSchoolsDocument, options);
      }
export function useDocumentSchoolsLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<DocumentSchoolsQuery, DocumentSchoolsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<DocumentSchoolsQuery, DocumentSchoolsQueryVariables>(DocumentSchoolsDocument, options);
        }
export function useDocumentSchoolsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<DocumentSchoolsQuery, DocumentSchoolsQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<DocumentSchoolsQuery, DocumentSchoolsQueryVariables>(DocumentSchoolsDocument, options);
        }
export type DocumentSchoolsQueryHookResult = ReturnType<typeof useDocumentSchoolsQuery>;
export type DocumentSchoolsLazyQueryHookResult = ReturnType<typeof useDocumentSchoolsLazyQuery>;
export type DocumentSchoolsSuspenseQueryHookResult = ReturnType<typeof useDocumentSchoolsSuspenseQuery>;
export type DocumentSchoolsQueryResult = Apollo.QueryResult<DocumentSchoolsQuery, DocumentSchoolsQueryVariables>;
export const DocumentDownloadsDocument = gql`
    query DocumentDownloads($folderId: ObjectId!, $schoolCode: String) {
  documentDownloads(folderId: $folderId, schoolCode: $schoolCode) {
    _id
    fileId
    filename
    variant
    sha256
    schoolCode
    userEmail
    userName
    at
  }
}
    `;

/**
 * __useDocumentDownloadsQuery__
 *
 * To run a query within a React component, call `useDocumentDownloadsQuery` and pass it any options that fit your needs.
 * When your component renders, `useDocumentDownloadsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useDocumentDownloadsQuery({
 *   variables: {
 *      folderId: // value for 'folderId'
 *      schoolCode: // value for 'schoolCode'
 *   },
 * });
 */
export function useDocumentDownloadsQuery(baseOptions: Apollo.QueryHookOptions<DocumentDownloadsQuery, DocumentDownloadsQueryVariables> & ({ variables: DocumentDownloadsQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<DocumentDownloadsQuery, DocumentDownloadsQueryVariables>(DocumentDownloadsDocument, options);
      }
export function useDocumentDownloadsLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<DocumentDownloadsQuery, DocumentDownloadsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<DocumentDownloadsQuery, DocumentDownloadsQueryVariables>(DocumentDownloadsDocument, options);
        }
export function useDocumentDownloadsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<DocumentDownloadsQuery, DocumentDownloadsQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<DocumentDownloadsQuery, DocumentDownloadsQueryVariables>(DocumentDownloadsDocument, options);
        }
export type DocumentDownloadsQueryHookResult = ReturnType<typeof useDocumentDownloadsQuery>;
export type DocumentDownloadsLazyQueryHookResult = ReturnType<typeof useDocumentDownloadsLazyQuery>;
export type DocumentDownloadsSuspenseQueryHookResult = ReturnType<typeof useDocumentDownloadsSuspenseQuery>;
export type DocumentDownloadsQueryResult = Apollo.QueryResult<DocumentDownloadsQuery, DocumentDownloadsQueryVariables>;
export const AddDocumentFolderDocument = gql`
    mutation AddDocumentFolder($title: String!, $olympiadId: String!, $editionId: String!) {
  addDocumentFolder(title: $title, olympiadId: $olympiadId, editionId: $editionId) {
    _id
  }
}
    `;
export type AddDocumentFolderMutationFn = Apollo.MutationFunction<AddDocumentFolderMutation, AddDocumentFolderMutationVariables>;

/**
 * __useAddDocumentFolderMutation__
 *
 * To run a mutation, you first call `useAddDocumentFolderMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useAddDocumentFolderMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [addDocumentFolderMutation, { data, loading, error }] = useAddDocumentFolderMutation({
 *   variables: {
 *      title: // value for 'title'
 *      olympiadId: // value for 'olympiadId'
 *      editionId: // value for 'editionId'
 *   },
 * });
 */
export function useAddDocumentFolderMutation(baseOptions?: Apollo.MutationHookOptions<AddDocumentFolderMutation, AddDocumentFolderMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<AddDocumentFolderMutation, AddDocumentFolderMutationVariables>(AddDocumentFolderDocument, options);
      }
export type AddDocumentFolderMutationHookResult = ReturnType<typeof useAddDocumentFolderMutation>;
export type AddDocumentFolderMutationResult = Apollo.MutationResult<AddDocumentFolderMutation>;
export type AddDocumentFolderMutationOptions = Apollo.BaseMutationOptions<AddDocumentFolderMutation, AddDocumentFolderMutationVariables>;
export const UpdateDocumentFolderDocument = gql`
    mutation UpdateDocumentFolder($_id: ObjectId!, $title: String!, $rules: [DocumentRuleInput!]!, $schoolMode: String!, $schoolCodes: [String!]!, $opensAt: Timestamp, $closesAt: Timestamp) {
  updateDocumentFolder(
    _id: $_id
    title: $title
    rules: $rules
    schoolMode: $schoolMode
    schoolCodes: $schoolCodes
    opensAt: $opensAt
    closesAt: $closesAt
  ) {
    ...DocumentFolderFields
  }
}
    ${DocumentFolderFieldsFragmentDoc}`;
export type UpdateDocumentFolderMutationFn = Apollo.MutationFunction<UpdateDocumentFolderMutation, UpdateDocumentFolderMutationVariables>;

/**
 * __useUpdateDocumentFolderMutation__
 *
 * To run a mutation, you first call `useUpdateDocumentFolderMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateDocumentFolderMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateDocumentFolderMutation, { data, loading, error }] = useUpdateDocumentFolderMutation({
 *   variables: {
 *      _id: // value for '_id'
 *      title: // value for 'title'
 *      rules: // value for 'rules'
 *      schoolMode: // value for 'schoolMode'
 *      schoolCodes: // value for 'schoolCodes'
 *      opensAt: // value for 'opensAt'
 *      closesAt: // value for 'closesAt'
 *   },
 * });
 */
export function useUpdateDocumentFolderMutation(baseOptions?: Apollo.MutationHookOptions<UpdateDocumentFolderMutation, UpdateDocumentFolderMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<UpdateDocumentFolderMutation, UpdateDocumentFolderMutationVariables>(UpdateDocumentFolderDocument, options);
      }
export type UpdateDocumentFolderMutationHookResult = ReturnType<typeof useUpdateDocumentFolderMutation>;
export type UpdateDocumentFolderMutationResult = Apollo.MutationResult<UpdateDocumentFolderMutation>;
export type UpdateDocumentFolderMutationOptions = Apollo.BaseMutationOptions<UpdateDocumentFolderMutation, UpdateDocumentFolderMutationVariables>;
export const DeleteDocumentFolderDocument = gql`
    mutation DeleteDocumentFolder($_id: ObjectId!) {
  deleteDocumentFolder(_id: $_id)
}
    `;
export type DeleteDocumentFolderMutationFn = Apollo.MutationFunction<DeleteDocumentFolderMutation, DeleteDocumentFolderMutationVariables>;

/**
 * __useDeleteDocumentFolderMutation__
 *
 * To run a mutation, you first call `useDeleteDocumentFolderMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteDocumentFolderMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteDocumentFolderMutation, { data, loading, error }] = useDeleteDocumentFolderMutation({
 *   variables: {
 *      _id: // value for '_id'
 *   },
 * });
 */
export function useDeleteDocumentFolderMutation(baseOptions?: Apollo.MutationHookOptions<DeleteDocumentFolderMutation, DeleteDocumentFolderMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<DeleteDocumentFolderMutation, DeleteDocumentFolderMutationVariables>(DeleteDocumentFolderDocument, options);
      }
export type DeleteDocumentFolderMutationHookResult = ReturnType<typeof useDeleteDocumentFolderMutation>;
export type DeleteDocumentFolderMutationResult = Apollo.MutationResult<DeleteDocumentFolderMutation>;
export type DeleteDocumentFolderMutationOptions = Apollo.BaseMutationOptions<DeleteDocumentFolderMutation, DeleteDocumentFolderMutationVariables>;
export const UpdateDocumentFileDocument = gql`
    mutation UpdateDocumentFile($_id: ObjectId!, $downloadName: String!, $variant: String!) {
  updateDocumentFile(_id: $_id, downloadName: $downloadName, variant: $variant) {
    _id
    downloadName
    variant
  }
}
    `;
export type UpdateDocumentFileMutationFn = Apollo.MutationFunction<UpdateDocumentFileMutation, UpdateDocumentFileMutationVariables>;

/**
 * __useUpdateDocumentFileMutation__
 *
 * To run a mutation, you first call `useUpdateDocumentFileMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateDocumentFileMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateDocumentFileMutation, { data, loading, error }] = useUpdateDocumentFileMutation({
 *   variables: {
 *      _id: // value for '_id'
 *      downloadName: // value for 'downloadName'
 *      variant: // value for 'variant'
 *   },
 * });
 */
export function useUpdateDocumentFileMutation(baseOptions?: Apollo.MutationHookOptions<UpdateDocumentFileMutation, UpdateDocumentFileMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<UpdateDocumentFileMutation, UpdateDocumentFileMutationVariables>(UpdateDocumentFileDocument, options);
      }
export type UpdateDocumentFileMutationHookResult = ReturnType<typeof useUpdateDocumentFileMutation>;
export type UpdateDocumentFileMutationResult = Apollo.MutationResult<UpdateDocumentFileMutation>;
export type UpdateDocumentFileMutationOptions = Apollo.BaseMutationOptions<UpdateDocumentFileMutation, UpdateDocumentFileMutationVariables>;
export const SetDocumentFilesVariantDocument = gql`
    mutation SetDocumentFilesVariant($fileIds: [ObjectId!]!, $variant: String!) {
  setDocumentFilesVariant(fileIds: $fileIds, variant: $variant)
}
    `;
export type SetDocumentFilesVariantMutationFn = Apollo.MutationFunction<SetDocumentFilesVariantMutation, SetDocumentFilesVariantMutationVariables>;

/**
 * __useSetDocumentFilesVariantMutation__
 *
 * To run a mutation, you first call `useSetDocumentFilesVariantMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useSetDocumentFilesVariantMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [setDocumentFilesVariantMutation, { data, loading, error }] = useSetDocumentFilesVariantMutation({
 *   variables: {
 *      fileIds: // value for 'fileIds'
 *      variant: // value for 'variant'
 *   },
 * });
 */
export function useSetDocumentFilesVariantMutation(baseOptions?: Apollo.MutationHookOptions<SetDocumentFilesVariantMutation, SetDocumentFilesVariantMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<SetDocumentFilesVariantMutation, SetDocumentFilesVariantMutationVariables>(SetDocumentFilesVariantDocument, options);
      }
export type SetDocumentFilesVariantMutationHookResult = ReturnType<typeof useSetDocumentFilesVariantMutation>;
export type SetDocumentFilesVariantMutationResult = Apollo.MutationResult<SetDocumentFilesVariantMutation>;
export type SetDocumentFilesVariantMutationOptions = Apollo.BaseMutationOptions<SetDocumentFilesVariantMutation, SetDocumentFilesVariantMutationVariables>;
export const DeleteDocumentFileDocument = gql`
    mutation DeleteDocumentFile($_id: ObjectId!, $force: Boolean) {
  deleteDocumentFile(_id: $_id, force: $force)
}
    `;
export type DeleteDocumentFileMutationFn = Apollo.MutationFunction<DeleteDocumentFileMutation, DeleteDocumentFileMutationVariables>;

/**
 * __useDeleteDocumentFileMutation__
 *
 * To run a mutation, you first call `useDeleteDocumentFileMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteDocumentFileMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteDocumentFileMutation, { data, loading, error }] = useDeleteDocumentFileMutation({
 *   variables: {
 *      _id: // value for '_id'
 *      force: // value for 'force'
 *   },
 * });
 */
export function useDeleteDocumentFileMutation(baseOptions?: Apollo.MutationHookOptions<DeleteDocumentFileMutation, DeleteDocumentFileMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<DeleteDocumentFileMutation, DeleteDocumentFileMutationVariables>(DeleteDocumentFileDocument, options);
      }
export type DeleteDocumentFileMutationHookResult = ReturnType<typeof useDeleteDocumentFileMutation>;
export type DeleteDocumentFileMutationResult = Apollo.MutationResult<DeleteDocumentFileMutation>;
export type DeleteDocumentFileMutationOptions = Apollo.BaseMutationOptions<DeleteDocumentFileMutation, DeleteDocumentFileMutationVariables>;
export const GetSettingDocument = gql`
    query GetSetting($key: String!) {
  getSetting(key: $key) {
    _id
    key
    value
    updatedBy
    updatedOn
  }
}
    `;

/**
 * __useGetSettingQuery__
 *
 * To run a query within a React component, call `useGetSettingQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetSettingQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetSettingQuery({
 *   variables: {
 *      key: // value for 'key'
 *   },
 * });
 */
export function useGetSettingQuery(baseOptions: Apollo.QueryHookOptions<GetSettingQuery, GetSettingQueryVariables> & ({ variables: GetSettingQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetSettingQuery, GetSettingQueryVariables>(GetSettingDocument, options);
      }
export function useGetSettingLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetSettingQuery, GetSettingQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetSettingQuery, GetSettingQueryVariables>(GetSettingDocument, options);
        }
export function useGetSettingSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetSettingQuery, GetSettingQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetSettingQuery, GetSettingQueryVariables>(GetSettingDocument, options);
        }
export type GetSettingQueryHookResult = ReturnType<typeof useGetSettingQuery>;
export type GetSettingLazyQueryHookResult = ReturnType<typeof useGetSettingLazyQuery>;
export type GetSettingSuspenseQueryHookResult = ReturnType<typeof useGetSettingSuspenseQuery>;
export type GetSettingQueryResult = Apollo.QueryResult<GetSettingQuery, GetSettingQueryVariables>;
export const UpdateSettingDocument = gql`
    mutation UpdateSetting($key: String!, $value: String!) {
  updateSetting(key: $key, value: $value) {
    _id
    key
    value
    updatedBy
    updatedOn
  }
}
    `;
export type UpdateSettingMutationFn = Apollo.MutationFunction<UpdateSettingMutation, UpdateSettingMutationVariables>;

/**
 * __useUpdateSettingMutation__
 *
 * To run a mutation, you first call `useUpdateSettingMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateSettingMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateSettingMutation, { data, loading, error }] = useUpdateSettingMutation({
 *   variables: {
 *      key: // value for 'key'
 *      value: // value for 'value'
 *   },
 * });
 */
export function useUpdateSettingMutation(baseOptions?: Apollo.MutationHookOptions<UpdateSettingMutation, UpdateSettingMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<UpdateSettingMutation, UpdateSettingMutationVariables>(UpdateSettingDocument, options);
      }
export type UpdateSettingMutationHookResult = ReturnType<typeof useUpdateSettingMutation>;
export type UpdateSettingMutationResult = Apollo.MutationResult<UpdateSettingMutation>;
export type UpdateSettingMutationOptions = Apollo.BaseMutationOptions<UpdateSettingMutation, UpdateSettingMutationVariables>;
export const OlimanagerAddressBookDocument = gql`
    query OlimanagerAddressBook($olympiadId: String!, $editionId: String!) {
  olimanagerAddressBook(olympiadId: $olympiadId, editionId: $editionId) {
    districts {
      id
      name
      coordinators {
        name
        surname
        email
      }
      admins {
        name
        surname
        email
      }
      sheets {
        _id
        name
        label
        nRows
        nValidRows
        closed
        locked
      }
      warnings
      schools {
        code
        name
        city
        province
        contact {
          name
          surname
          email
        }
        sheets {
          _id
          name
          label
          nRows
          nValidRows
          closed
          locked
        }
      }
    }
    warnings
  }
}
    `;

/**
 * __useOlimanagerAddressBookQuery__
 *
 * To run a query within a React component, call `useOlimanagerAddressBookQuery` and pass it any options that fit your needs.
 * When your component renders, `useOlimanagerAddressBookQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useOlimanagerAddressBookQuery({
 *   variables: {
 *      olympiadId: // value for 'olympiadId'
 *      editionId: // value for 'editionId'
 *   },
 * });
 */
export function useOlimanagerAddressBookQuery(baseOptions: Apollo.QueryHookOptions<OlimanagerAddressBookQuery, OlimanagerAddressBookQueryVariables> & ({ variables: OlimanagerAddressBookQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<OlimanagerAddressBookQuery, OlimanagerAddressBookQueryVariables>(OlimanagerAddressBookDocument, options);
      }
export function useOlimanagerAddressBookLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<OlimanagerAddressBookQuery, OlimanagerAddressBookQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<OlimanagerAddressBookQuery, OlimanagerAddressBookQueryVariables>(OlimanagerAddressBookDocument, options);
        }
export function useOlimanagerAddressBookSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<OlimanagerAddressBookQuery, OlimanagerAddressBookQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<OlimanagerAddressBookQuery, OlimanagerAddressBookQueryVariables>(OlimanagerAddressBookDocument, options);
        }
export type OlimanagerAddressBookQueryHookResult = ReturnType<typeof useOlimanagerAddressBookQuery>;
export type OlimanagerAddressBookLazyQueryHookResult = ReturnType<typeof useOlimanagerAddressBookLazyQuery>;
export type OlimanagerAddressBookSuspenseQueryHookResult = ReturnType<typeof useOlimanagerAddressBookSuspenseQuery>;
export type OlimanagerAddressBookQueryResult = Apollo.QueryResult<OlimanagerAddressBookQuery, OlimanagerAddressBookQueryVariables>;
export const OlimanagerJobsDocument = gql`
    query OlimanagerJobs($sheetIds: [ObjectId!]) {
  olimanagerJobs(sheetIds: $sheetIds) {
    _id
    operation
    checkMode
    status
    totalRows
    succeededRows
    failedRows
    skippedRows
    createdAt
    error
  }
}
    `;

/**
 * __useOlimanagerJobsQuery__
 *
 * To run a query within a React component, call `useOlimanagerJobsQuery` and pass it any options that fit your needs.
 * When your component renders, `useOlimanagerJobsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useOlimanagerJobsQuery({
 *   variables: {
 *      sheetIds: // value for 'sheetIds'
 *   },
 * });
 */
export function useOlimanagerJobsQuery(baseOptions?: Apollo.QueryHookOptions<OlimanagerJobsQuery, OlimanagerJobsQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<OlimanagerJobsQuery, OlimanagerJobsQueryVariables>(OlimanagerJobsDocument, options);
      }
export function useOlimanagerJobsLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<OlimanagerJobsQuery, OlimanagerJobsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<OlimanagerJobsQuery, OlimanagerJobsQueryVariables>(OlimanagerJobsDocument, options);
        }
export function useOlimanagerJobsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<OlimanagerJobsQuery, OlimanagerJobsQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<OlimanagerJobsQuery, OlimanagerJobsQueryVariables>(OlimanagerJobsDocument, options);
        }
export type OlimanagerJobsQueryHookResult = ReturnType<typeof useOlimanagerJobsQuery>;
export type OlimanagerJobsLazyQueryHookResult = ReturnType<typeof useOlimanagerJobsLazyQuery>;
export type OlimanagerJobsSuspenseQueryHookResult = ReturnType<typeof useOlimanagerJobsSuspenseQuery>;
export type OlimanagerJobsQueryResult = Apollo.QueryResult<OlimanagerJobsQuery, OlimanagerJobsQueryVariables>;
export const OlifogliWorkerStatusDocument = gql`
    query OlifogliWorkerStatus {
  olifogliWorkerStatus {
    running
    activeWorkers
    lastSeenAt
  }
}
    `;

/**
 * __useOlifogliWorkerStatusQuery__
 *
 * To run a query within a React component, call `useOlifogliWorkerStatusQuery` and pass it any options that fit your needs.
 * When your component renders, `useOlifogliWorkerStatusQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useOlifogliWorkerStatusQuery({
 *   variables: {
 *   },
 * });
 */
export function useOlifogliWorkerStatusQuery(baseOptions?: Apollo.QueryHookOptions<OlifogliWorkerStatusQuery, OlifogliWorkerStatusQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<OlifogliWorkerStatusQuery, OlifogliWorkerStatusQueryVariables>(OlifogliWorkerStatusDocument, options);
      }
export function useOlifogliWorkerStatusLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<OlifogliWorkerStatusQuery, OlifogliWorkerStatusQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<OlifogliWorkerStatusQuery, OlifogliWorkerStatusQueryVariables>(OlifogliWorkerStatusDocument, options);
        }
export function useOlifogliWorkerStatusSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<OlifogliWorkerStatusQuery, OlifogliWorkerStatusQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<OlifogliWorkerStatusQuery, OlifogliWorkerStatusQueryVariables>(OlifogliWorkerStatusDocument, options);
        }
export type OlifogliWorkerStatusQueryHookResult = ReturnType<typeof useOlifogliWorkerStatusQuery>;
export type OlifogliWorkerStatusLazyQueryHookResult = ReturnType<typeof useOlifogliWorkerStatusLazyQuery>;
export type OlifogliWorkerStatusSuspenseQueryHookResult = ReturnType<typeof useOlifogliWorkerStatusSuspenseQuery>;
export type OlifogliWorkerStatusQueryResult = Apollo.QueryResult<OlifogliWorkerStatusQuery, OlifogliWorkerStatusQueryVariables>;
export const OlimanagerJobItemsDocument = gql`
    query OlimanagerJobItems($jobId: ObjectId!, $after: ObjectId, $limit: Int) {
  olimanagerJobItems(jobId: $jobId, after: $after, limit: $limit) {
    _id
    rowId
    rowSurname
    sheetId
    sheetName
    status
    attempts
    error
    checkResult
    differences
    participantId
    competitorId
    competitorCreated
    participantCreated
    multipleCompetitorsMatched
    resultDifferences {
      field
      localValue
      remoteValue
    }
  }
}
    `;

/**
 * __useOlimanagerJobItemsQuery__
 *
 * To run a query within a React component, call `useOlimanagerJobItemsQuery` and pass it any options that fit your needs.
 * When your component renders, `useOlimanagerJobItemsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useOlimanagerJobItemsQuery({
 *   variables: {
 *      jobId: // value for 'jobId'
 *      after: // value for 'after'
 *      limit: // value for 'limit'
 *   },
 * });
 */
export function useOlimanagerJobItemsQuery(baseOptions: Apollo.QueryHookOptions<OlimanagerJobItemsQuery, OlimanagerJobItemsQueryVariables> & ({ variables: OlimanagerJobItemsQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<OlimanagerJobItemsQuery, OlimanagerJobItemsQueryVariables>(OlimanagerJobItemsDocument, options);
      }
export function useOlimanagerJobItemsLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<OlimanagerJobItemsQuery, OlimanagerJobItemsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<OlimanagerJobItemsQuery, OlimanagerJobItemsQueryVariables>(OlimanagerJobItemsDocument, options);
        }
export function useOlimanagerJobItemsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<OlimanagerJobItemsQuery, OlimanagerJobItemsQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<OlimanagerJobItemsQuery, OlimanagerJobItemsQueryVariables>(OlimanagerJobItemsDocument, options);
        }
export type OlimanagerJobItemsQueryHookResult = ReturnType<typeof useOlimanagerJobItemsQuery>;
export type OlimanagerJobItemsLazyQueryHookResult = ReturnType<typeof useOlimanagerJobItemsLazyQuery>;
export type OlimanagerJobItemsSuspenseQueryHookResult = ReturnType<typeof useOlimanagerJobItemsSuspenseQuery>;
export type OlimanagerJobItemsQueryResult = Apollo.QueryResult<OlimanagerJobItemsQuery, OlimanagerJobItemsQueryVariables>;
export const ResumeOlimanagerCheckDocument = gql`
    mutation ResumeOlimanagerCheck($jobId: ObjectId!) {
  resumeOlimanagerCheck(jobId: $jobId) {
    _id
    status
  }
}
    `;
export type ResumeOlimanagerCheckMutationFn = Apollo.MutationFunction<ResumeOlimanagerCheckMutation, ResumeOlimanagerCheckMutationVariables>;

/**
 * __useResumeOlimanagerCheckMutation__
 *
 * To run a mutation, you first call `useResumeOlimanagerCheckMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useResumeOlimanagerCheckMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [resumeOlimanagerCheckMutation, { data, loading, error }] = useResumeOlimanagerCheckMutation({
 *   variables: {
 *      jobId: // value for 'jobId'
 *   },
 * });
 */
export function useResumeOlimanagerCheckMutation(baseOptions?: Apollo.MutationHookOptions<ResumeOlimanagerCheckMutation, ResumeOlimanagerCheckMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<ResumeOlimanagerCheckMutation, ResumeOlimanagerCheckMutationVariables>(ResumeOlimanagerCheckDocument, options);
      }
export type ResumeOlimanagerCheckMutationHookResult = ReturnType<typeof useResumeOlimanagerCheckMutation>;
export type ResumeOlimanagerCheckMutationResult = Apollo.MutationResult<ResumeOlimanagerCheckMutation>;
export type ResumeOlimanagerCheckMutationOptions = Apollo.BaseMutationOptions<ResumeOlimanagerCheckMutation, ResumeOlimanagerCheckMutationVariables>;
export const OlimanagerOlympiadsDocument = gql`
    query OlimanagerOlympiads {
  olimanagerOlympiads {
    id
    name
    editions {
      id
      name
      year
    }
  }
}
    `;

/**
 * __useOlimanagerOlympiadsQuery__
 *
 * To run a query within a React component, call `useOlimanagerOlympiadsQuery` and pass it any options that fit your needs.
 * When your component renders, `useOlimanagerOlympiadsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useOlimanagerOlympiadsQuery({
 *   variables: {
 *   },
 * });
 */
export function useOlimanagerOlympiadsQuery(baseOptions?: Apollo.QueryHookOptions<OlimanagerOlympiadsQuery, OlimanagerOlympiadsQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<OlimanagerOlympiadsQuery, OlimanagerOlympiadsQueryVariables>(OlimanagerOlympiadsDocument, options);
      }
export function useOlimanagerOlympiadsLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<OlimanagerOlympiadsQuery, OlimanagerOlympiadsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<OlimanagerOlympiadsQuery, OlimanagerOlympiadsQueryVariables>(OlimanagerOlympiadsDocument, options);
        }
export function useOlimanagerOlympiadsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<OlimanagerOlympiadsQuery, OlimanagerOlympiadsQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<OlimanagerOlympiadsQuery, OlimanagerOlympiadsQueryVariables>(OlimanagerOlympiadsDocument, options);
        }
export type OlimanagerOlympiadsQueryHookResult = ReturnType<typeof useOlimanagerOlympiadsQuery>;
export type OlimanagerOlympiadsLazyQueryHookResult = ReturnType<typeof useOlimanagerOlympiadsLazyQuery>;
export type OlimanagerOlympiadsSuspenseQueryHookResult = ReturnType<typeof useOlimanagerOlympiadsSuspenseQuery>;
export type OlimanagerOlympiadsQueryResult = Apollo.QueryResult<OlimanagerOlympiadsQuery, OlimanagerOlympiadsQueryVariables>;
export const OlimanagerMyRolesDocument = gql`
    query OlimanagerMyRoles($olympiadId: String!) {
  olimanagerMyRoles(olympiadId: $olympiadId) {
    olympiadAdmin
    olympiadAdminReadOnly
    districts {
      id
      name
      primary
    }
    schools {
      editionId
      code
      name
      city
      valid
    }
  }
}
    `;

/**
 * __useOlimanagerMyRolesQuery__
 *
 * To run a query within a React component, call `useOlimanagerMyRolesQuery` and pass it any options that fit your needs.
 * When your component renders, `useOlimanagerMyRolesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useOlimanagerMyRolesQuery({
 *   variables: {
 *      olympiadId: // value for 'olympiadId'
 *   },
 * });
 */
export function useOlimanagerMyRolesQuery(baseOptions: Apollo.QueryHookOptions<OlimanagerMyRolesQuery, OlimanagerMyRolesQueryVariables> & ({ variables: OlimanagerMyRolesQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<OlimanagerMyRolesQuery, OlimanagerMyRolesQueryVariables>(OlimanagerMyRolesDocument, options);
      }
export function useOlimanagerMyRolesLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<OlimanagerMyRolesQuery, OlimanagerMyRolesQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<OlimanagerMyRolesQuery, OlimanagerMyRolesQueryVariables>(OlimanagerMyRolesDocument, options);
        }
export function useOlimanagerMyRolesSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<OlimanagerMyRolesQuery, OlimanagerMyRolesQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<OlimanagerMyRolesQuery, OlimanagerMyRolesQueryVariables>(OlimanagerMyRolesDocument, options);
        }
export type OlimanagerMyRolesQueryHookResult = ReturnType<typeof useOlimanagerMyRolesQuery>;
export type OlimanagerMyRolesLazyQueryHookResult = ReturnType<typeof useOlimanagerMyRolesLazyQuery>;
export type OlimanagerMyRolesSuspenseQueryHookResult = ReturnType<typeof useOlimanagerMyRolesSuspenseQuery>;
export type OlimanagerMyRolesQueryResult = Apollo.QueryResult<OlimanagerMyRolesQuery, OlimanagerMyRolesQueryVariables>;
export const OlimanagerImportDocument = gql`
    query OlimanagerImport($workbookId: ObjectId!) {
  olimanagerImport(workbookId: $workbookId) {
    schema
    contestId
    warnings
    alreadyPresentRows
    job {
      _id
      status
      totalRows
      succeededRows
      failedRows
      skippedRows
      createdAt
      finishedAt
      error
    }
    sheets {
      sheetId
      sheetName
      existingRows
      newRows
      participants
    }
  }
}
    `;

/**
 * __useOlimanagerImportQuery__
 *
 * To run a query within a React component, call `useOlimanagerImportQuery` and pass it any options that fit your needs.
 * When your component renders, `useOlimanagerImportQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useOlimanagerImportQuery({
 *   variables: {
 *      workbookId: // value for 'workbookId'
 *   },
 * });
 */
export function useOlimanagerImportQuery(baseOptions: Apollo.QueryHookOptions<OlimanagerImportQuery, OlimanagerImportQueryVariables> & ({ variables: OlimanagerImportQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<OlimanagerImportQuery, OlimanagerImportQueryVariables>(OlimanagerImportDocument, options);
      }
export function useOlimanagerImportLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<OlimanagerImportQuery, OlimanagerImportQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<OlimanagerImportQuery, OlimanagerImportQueryVariables>(OlimanagerImportDocument, options);
        }
export function useOlimanagerImportSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<OlimanagerImportQuery, OlimanagerImportQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<OlimanagerImportQuery, OlimanagerImportQueryVariables>(OlimanagerImportDocument, options);
        }
export type OlimanagerImportQueryHookResult = ReturnType<typeof useOlimanagerImportQuery>;
export type OlimanagerImportLazyQueryHookResult = ReturnType<typeof useOlimanagerImportLazyQuery>;
export type OlimanagerImportSuspenseQueryHookResult = ReturnType<typeof useOlimanagerImportSuspenseQuery>;
export type OlimanagerImportQueryResult = Apollo.QueryResult<OlimanagerImportQuery, OlimanagerImportQueryVariables>;
export const RequestOlimanagerImportDocument = gql`
    mutation RequestOlimanagerImport($workbookId: ObjectId!, $schema: String!, $contestId: Int!) {
  requestOlimanagerImport(
    workbookId: $workbookId
    schema: $schema
    contestId: $contestId
  ) {
    _id
    status
  }
}
    `;
export type RequestOlimanagerImportMutationFn = Apollo.MutationFunction<RequestOlimanagerImportMutation, RequestOlimanagerImportMutationVariables>;

/**
 * __useRequestOlimanagerImportMutation__
 *
 * To run a mutation, you first call `useRequestOlimanagerImportMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRequestOlimanagerImportMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [requestOlimanagerImportMutation, { data, loading, error }] = useRequestOlimanagerImportMutation({
 *   variables: {
 *      workbookId: // value for 'workbookId'
 *      schema: // value for 'schema'
 *      contestId: // value for 'contestId'
 *   },
 * });
 */
export function useRequestOlimanagerImportMutation(baseOptions?: Apollo.MutationHookOptions<RequestOlimanagerImportMutation, RequestOlimanagerImportMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<RequestOlimanagerImportMutation, RequestOlimanagerImportMutationVariables>(RequestOlimanagerImportDocument, options);
      }
export type RequestOlimanagerImportMutationHookResult = ReturnType<typeof useRequestOlimanagerImportMutation>;
export type RequestOlimanagerImportMutationResult = Apollo.MutationResult<RequestOlimanagerImportMutation>;
export type RequestOlimanagerImportMutationOptions = Apollo.BaseMutationOptions<RequestOlimanagerImportMutation, RequestOlimanagerImportMutationVariables>;
export const ConfirmOlimanagerImportDocument = gql`
    mutation ConfirmOlimanagerImport($jobId: ObjectId!) {
  confirmOlimanagerImport(jobId: $jobId) {
    _id
    status
  }
}
    `;
export type ConfirmOlimanagerImportMutationFn = Apollo.MutationFunction<ConfirmOlimanagerImportMutation, ConfirmOlimanagerImportMutationVariables>;

/**
 * __useConfirmOlimanagerImportMutation__
 *
 * To run a mutation, you first call `useConfirmOlimanagerImportMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useConfirmOlimanagerImportMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [confirmOlimanagerImportMutation, { data, loading, error }] = useConfirmOlimanagerImportMutation({
 *   variables: {
 *      jobId: // value for 'jobId'
 *   },
 * });
 */
export function useConfirmOlimanagerImportMutation(baseOptions?: Apollo.MutationHookOptions<ConfirmOlimanagerImportMutation, ConfirmOlimanagerImportMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<ConfirmOlimanagerImportMutation, ConfirmOlimanagerImportMutationVariables>(ConfirmOlimanagerImportDocument, options);
      }
export type ConfirmOlimanagerImportMutationHookResult = ReturnType<typeof useConfirmOlimanagerImportMutation>;
export type ConfirmOlimanagerImportMutationResult = Apollo.MutationResult<ConfirmOlimanagerImportMutation>;
export type ConfirmOlimanagerImportMutationOptions = Apollo.BaseMutationOptions<ConfirmOlimanagerImportMutation, ConfirmOlimanagerImportMutationVariables>;
export const CancelOlimanagerImportDocument = gql`
    mutation CancelOlimanagerImport($jobId: ObjectId!) {
  cancelOlimanagerImport(jobId: $jobId) {
    _id
    status
  }
}
    `;
export type CancelOlimanagerImportMutationFn = Apollo.MutationFunction<CancelOlimanagerImportMutation, CancelOlimanagerImportMutationVariables>;

/**
 * __useCancelOlimanagerImportMutation__
 *
 * To run a mutation, you first call `useCancelOlimanagerImportMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCancelOlimanagerImportMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [cancelOlimanagerImportMutation, { data, loading, error }] = useCancelOlimanagerImportMutation({
 *   variables: {
 *      jobId: // value for 'jobId'
 *   },
 * });
 */
export function useCancelOlimanagerImportMutation(baseOptions?: Apollo.MutationHookOptions<CancelOlimanagerImportMutation, CancelOlimanagerImportMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<CancelOlimanagerImportMutation, CancelOlimanagerImportMutationVariables>(CancelOlimanagerImportDocument, options);
      }
export type CancelOlimanagerImportMutationHookResult = ReturnType<typeof useCancelOlimanagerImportMutation>;
export type CancelOlimanagerImportMutationResult = Apollo.MutationResult<CancelOlimanagerImportMutation>;
export type CancelOlimanagerImportMutationOptions = Apollo.BaseMutationOptions<CancelOlimanagerImportMutation, CancelOlimanagerImportMutationVariables>;
export const ResumeOlimanagerImportDocument = gql`
    mutation ResumeOlimanagerImport($jobId: ObjectId!) {
  resumeOlimanagerCheck(jobId: $jobId) {
    _id
    status
  }
}
    `;
export type ResumeOlimanagerImportMutationFn = Apollo.MutationFunction<ResumeOlimanagerImportMutation, ResumeOlimanagerImportMutationVariables>;

/**
 * __useResumeOlimanagerImportMutation__
 *
 * To run a mutation, you first call `useResumeOlimanagerImportMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useResumeOlimanagerImportMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [resumeOlimanagerImportMutation, { data, loading, error }] = useResumeOlimanagerImportMutation({
 *   variables: {
 *      jobId: // value for 'jobId'
 *   },
 * });
 */
export function useResumeOlimanagerImportMutation(baseOptions?: Apollo.MutationHookOptions<ResumeOlimanagerImportMutation, ResumeOlimanagerImportMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<ResumeOlimanagerImportMutation, ResumeOlimanagerImportMutationVariables>(ResumeOlimanagerImportDocument, options);
      }
export type ResumeOlimanagerImportMutationHookResult = ReturnType<typeof useResumeOlimanagerImportMutation>;
export type ResumeOlimanagerImportMutationResult = Apollo.MutationResult<ResumeOlimanagerImportMutation>;
export type ResumeOlimanagerImportMutationOptions = Apollo.BaseMutationOptions<ResumeOlimanagerImportMutation, ResumeOlimanagerImportMutationVariables>;
export const OlimanagerVenueSheetChoicesDocument = gql`
    query OlimanagerVenueSheetChoices {
  olimanagerVenueSheetChoices {
    id
    name
    editions {
      id
      name
      year
      contests {
        id
        name
        scope
      }
    }
  }
}
    `;

/**
 * __useOlimanagerVenueSheetChoicesQuery__
 *
 * To run a query within a React component, call `useOlimanagerVenueSheetChoicesQuery` and pass it any options that fit your needs.
 * When your component renders, `useOlimanagerVenueSheetChoicesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useOlimanagerVenueSheetChoicesQuery({
 *   variables: {
 *   },
 * });
 */
export function useOlimanagerVenueSheetChoicesQuery(baseOptions?: Apollo.QueryHookOptions<OlimanagerVenueSheetChoicesQuery, OlimanagerVenueSheetChoicesQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<OlimanagerVenueSheetChoicesQuery, OlimanagerVenueSheetChoicesQueryVariables>(OlimanagerVenueSheetChoicesDocument, options);
      }
export function useOlimanagerVenueSheetChoicesLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<OlimanagerVenueSheetChoicesQuery, OlimanagerVenueSheetChoicesQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<OlimanagerVenueSheetChoicesQuery, OlimanagerVenueSheetChoicesQueryVariables>(OlimanagerVenueSheetChoicesDocument, options);
        }
export function useOlimanagerVenueSheetChoicesSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<OlimanagerVenueSheetChoicesQuery, OlimanagerVenueSheetChoicesQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<OlimanagerVenueSheetChoicesQuery, OlimanagerVenueSheetChoicesQueryVariables>(OlimanagerVenueSheetChoicesDocument, options);
        }
export type OlimanagerVenueSheetChoicesQueryHookResult = ReturnType<typeof useOlimanagerVenueSheetChoicesQuery>;
export type OlimanagerVenueSheetChoicesLazyQueryHookResult = ReturnType<typeof useOlimanagerVenueSheetChoicesLazyQuery>;
export type OlimanagerVenueSheetChoicesSuspenseQueryHookResult = ReturnType<typeof useOlimanagerVenueSheetChoicesSuspenseQuery>;
export type OlimanagerVenueSheetChoicesQueryResult = Apollo.QueryResult<OlimanagerVenueSheetChoicesQuery, OlimanagerVenueSheetChoicesQueryVariables>;
export const PrepareOlimanagerVenueSheetsDocument = gql`
    mutation PrepareOlimanagerVenueSheets($workbookId: ObjectId!, $olympiadId: String!, $editionId: String!, $schema: String!, $contestId: Int!) {
  prepareOlimanagerVenueSheets(
    workbookId: $workbookId
    olympiadId: $olympiadId
    editionId: $editionId
    schema: $schema
    contestId: $contestId
  ) {
    sheets {
      name
      schema
      commonData
      permissions {
        email
        role
      }
    }
    warnings
  }
}
    `;
export type PrepareOlimanagerVenueSheetsMutationFn = Apollo.MutationFunction<PrepareOlimanagerVenueSheetsMutation, PrepareOlimanagerVenueSheetsMutationVariables>;

/**
 * __usePrepareOlimanagerVenueSheetsMutation__
 *
 * To run a mutation, you first call `usePrepareOlimanagerVenueSheetsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `usePrepareOlimanagerVenueSheetsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [prepareOlimanagerVenueSheetsMutation, { data, loading, error }] = usePrepareOlimanagerVenueSheetsMutation({
 *   variables: {
 *      workbookId: // value for 'workbookId'
 *      olympiadId: // value for 'olympiadId'
 *      editionId: // value for 'editionId'
 *      schema: // value for 'schema'
 *      contestId: // value for 'contestId'
 *   },
 * });
 */
export function usePrepareOlimanagerVenueSheetsMutation(baseOptions?: Apollo.MutationHookOptions<PrepareOlimanagerVenueSheetsMutation, PrepareOlimanagerVenueSheetsMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<PrepareOlimanagerVenueSheetsMutation, PrepareOlimanagerVenueSheetsMutationVariables>(PrepareOlimanagerVenueSheetsDocument, options);
      }
export type PrepareOlimanagerVenueSheetsMutationHookResult = ReturnType<typeof usePrepareOlimanagerVenueSheetsMutation>;
export type PrepareOlimanagerVenueSheetsMutationResult = Apollo.MutationResult<PrepareOlimanagerVenueSheetsMutation>;
export type PrepareOlimanagerVenueSheetsMutationOptions = Apollo.BaseMutationOptions<PrepareOlimanagerVenueSheetsMutation, PrepareOlimanagerVenueSheetsMutationVariables>;
export const OmrWorkerStatusDocument = gql`
    query OmrWorkerStatus {
  omrWorkerStatus {
    type
    running
    activeWorkers
    lastSeenAt
    instances {
      version
      state
      jobId
      busySince
      stuck
    }
  }
}
    `;

/**
 * __useOmrWorkerStatusQuery__
 *
 * To run a query within a React component, call `useOmrWorkerStatusQuery` and pass it any options that fit your needs.
 * When your component renders, `useOmrWorkerStatusQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useOmrWorkerStatusQuery({
 *   variables: {
 *   },
 * });
 */
export function useOmrWorkerStatusQuery(baseOptions?: Apollo.QueryHookOptions<OmrWorkerStatusQuery, OmrWorkerStatusQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<OmrWorkerStatusQuery, OmrWorkerStatusQueryVariables>(OmrWorkerStatusDocument, options);
      }
export function useOmrWorkerStatusLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<OmrWorkerStatusQuery, OmrWorkerStatusQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<OmrWorkerStatusQuery, OmrWorkerStatusQueryVariables>(OmrWorkerStatusDocument, options);
        }
export function useOmrWorkerStatusSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<OmrWorkerStatusQuery, OmrWorkerStatusQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<OmrWorkerStatusQuery, OmrWorkerStatusQueryVariables>(OmrWorkerStatusDocument, options);
        }
export type OmrWorkerStatusQueryHookResult = ReturnType<typeof useOmrWorkerStatusQuery>;
export type OmrWorkerStatusLazyQueryHookResult = ReturnType<typeof useOmrWorkerStatusLazyQuery>;
export type OmrWorkerStatusSuspenseQueryHookResult = ReturnType<typeof useOmrWorkerStatusSuspenseQuery>;
export type OmrWorkerStatusQueryResult = Apollo.QueryResult<OmrWorkerStatusQuery, OmrWorkerStatusQueryVariables>;
export const RowHistoryDocument = gql`
    query RowHistory($sheetId: ObjectId!) {
  rowHistory(sheetId: $sheetId) {
    _id
    rowId
    reason
    at
    by
    error
    data
    encrypted
    restoredOn
    restoredBy
  }
}
    `;

/**
 * __useRowHistoryQuery__
 *
 * To run a query within a React component, call `useRowHistoryQuery` and pass it any options that fit your needs.
 * When your component renders, `useRowHistoryQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useRowHistoryQuery({
 *   variables: {
 *      sheetId: // value for 'sheetId'
 *   },
 * });
 */
export function useRowHistoryQuery(baseOptions: Apollo.QueryHookOptions<RowHistoryQuery, RowHistoryQueryVariables> & ({ variables: RowHistoryQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<RowHistoryQuery, RowHistoryQueryVariables>(RowHistoryDocument, options);
      }
export function useRowHistoryLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<RowHistoryQuery, RowHistoryQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<RowHistoryQuery, RowHistoryQueryVariables>(RowHistoryDocument, options);
        }
export function useRowHistorySuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<RowHistoryQuery, RowHistoryQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<RowHistoryQuery, RowHistoryQueryVariables>(RowHistoryDocument, options);
        }
export type RowHistoryQueryHookResult = ReturnType<typeof useRowHistoryQuery>;
export type RowHistoryLazyQueryHookResult = ReturnType<typeof useRowHistoryLazyQuery>;
export type RowHistorySuspenseQueryHookResult = ReturnType<typeof useRowHistorySuspenseQuery>;
export type RowHistoryQueryResult = Apollo.QueryResult<RowHistoryQuery, RowHistoryQueryVariables>;
export const RestoreRowHistoryDocument = gql`
    mutation RestoreRowHistory($sheetId: ObjectId!, $ids: [ObjectId!]!) {
  restoreRowHistory(sheetId: $sheetId, ids: $ids)
}
    `;
export type RestoreRowHistoryMutationFn = Apollo.MutationFunction<RestoreRowHistoryMutation, RestoreRowHistoryMutationVariables>;

/**
 * __useRestoreRowHistoryMutation__
 *
 * To run a mutation, you first call `useRestoreRowHistoryMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRestoreRowHistoryMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [restoreRowHistoryMutation, { data, loading, error }] = useRestoreRowHistoryMutation({
 *   variables: {
 *      sheetId: // value for 'sheetId'
 *      ids: // value for 'ids'
 *   },
 * });
 */
export function useRestoreRowHistoryMutation(baseOptions?: Apollo.MutationHookOptions<RestoreRowHistoryMutation, RestoreRowHistoryMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<RestoreRowHistoryMutation, RestoreRowHistoryMutationVariables>(RestoreRowHistoryDocument, options);
      }
export type RestoreRowHistoryMutationHookResult = ReturnType<typeof useRestoreRowHistoryMutation>;
export type RestoreRowHistoryMutationResult = Apollo.MutationResult<RestoreRowHistoryMutation>;
export type RestoreRowHistoryMutationOptions = Apollo.BaseMutationOptions<RestoreRowHistoryMutation, RestoreRowHistoryMutationVariables>;
export const ScanJobsDocument = gql`
    query ScanJobs($sheetId: ObjectId!) {
  scanJobs(sheetId: $sheetId) {
    _id
    timestamp
    sheetId
    createdBy
    messages {
      status
      message
      timestamp
    }
  }
}
    `;

/**
 * __useScanJobsQuery__
 *
 * To run a query within a React component, call `useScanJobsQuery` and pass it any options that fit your needs.
 * When your component renders, `useScanJobsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useScanJobsQuery({
 *   variables: {
 *      sheetId: // value for 'sheetId'
 *   },
 * });
 */
export function useScanJobsQuery(baseOptions: Apollo.QueryHookOptions<ScanJobsQuery, ScanJobsQueryVariables> & ({ variables: ScanJobsQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<ScanJobsQuery, ScanJobsQueryVariables>(ScanJobsDocument, options);
      }
export function useScanJobsLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<ScanJobsQuery, ScanJobsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<ScanJobsQuery, ScanJobsQueryVariables>(ScanJobsDocument, options);
        }
export function useScanJobsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<ScanJobsQuery, ScanJobsQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<ScanJobsQuery, ScanJobsQueryVariables>(ScanJobsDocument, options);
        }
export type ScanJobsQueryHookResult = ReturnType<typeof useScanJobsQuery>;
export type ScanJobsLazyQueryHookResult = ReturnType<typeof useScanJobsLazyQuery>;
export type ScanJobsSuspenseQueryHookResult = ReturnType<typeof useScanJobsSuspenseQuery>;
export type ScanJobsQueryResult = Apollo.QueryResult<ScanJobsQuery, ScanJobsQueryVariables>;
export const OnScanJobUpdatedDocument = gql`
    subscription OnScanJobUpdated($sheetId: ObjectId!) {
  scanJobUpdated(sheetId: $sheetId)
}
    `;

/**
 * __useOnScanJobUpdatedSubscription__
 *
 * To run a query within a React component, call `useOnScanJobUpdatedSubscription` and pass it any options that fit your needs.
 * When your component renders, `useOnScanJobUpdatedSubscription` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the subscription, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useOnScanJobUpdatedSubscription({
 *   variables: {
 *      sheetId: // value for 'sheetId'
 *   },
 * });
 */
export function useOnScanJobUpdatedSubscription(baseOptions: Apollo.SubscriptionHookOptions<OnScanJobUpdatedSubscription, OnScanJobUpdatedSubscriptionVariables> & ({ variables: OnScanJobUpdatedSubscriptionVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useSubscription<OnScanJobUpdatedSubscription, OnScanJobUpdatedSubscriptionVariables>(OnScanJobUpdatedDocument, options);
      }
export type OnScanJobUpdatedSubscriptionHookResult = ReturnType<typeof useOnScanJobUpdatedSubscription>;
export type OnScanJobUpdatedSubscriptionResult = Apollo.SubscriptionResult<OnScanJobUpdatedSubscription>;
export const DeleteScanDocument = gql`
    mutation DeleteScan($jobId: ObjectId!) {
  deleteScan(jobId: $jobId)
}
    `;
export type DeleteScanMutationFn = Apollo.MutationFunction<DeleteScanMutation, DeleteScanMutationVariables>;

/**
 * __useDeleteScanMutation__
 *
 * To run a mutation, you first call `useDeleteScanMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteScanMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteScanMutation, { data, loading, error }] = useDeleteScanMutation({
 *   variables: {
 *      jobId: // value for 'jobId'
 *   },
 * });
 */
export function useDeleteScanMutation(baseOptions?: Apollo.MutationHookOptions<DeleteScanMutation, DeleteScanMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<DeleteScanMutation, DeleteScanMutationVariables>(DeleteScanDocument, options);
      }
export type DeleteScanMutationHookResult = ReturnType<typeof useDeleteScanMutation>;
export type DeleteScanMutationResult = Apollo.MutationResult<DeleteScanMutation>;
export type DeleteScanMutationOptions = Apollo.BaseMutationOptions<DeleteScanMutation, DeleteScanMutationVariables>;
export const ScanResultsDocument = gql`
    query ScanResults($jobId: ObjectId!) {
  scanResults(jobId: $jobId) {
    _id
    jobId
    image
    rawData
  }
}
    `;

/**
 * __useScanResultsQuery__
 *
 * To run a query within a React component, call `useScanResultsQuery` and pass it any options that fit your needs.
 * When your component renders, `useScanResultsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useScanResultsQuery({
 *   variables: {
 *      jobId: // value for 'jobId'
 *   },
 * });
 */
export function useScanResultsQuery(baseOptions: Apollo.QueryHookOptions<ScanResultsQuery, ScanResultsQueryVariables> & ({ variables: ScanResultsQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<ScanResultsQuery, ScanResultsQueryVariables>(ScanResultsDocument, options);
      }
export function useScanResultsLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<ScanResultsQuery, ScanResultsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<ScanResultsQuery, ScanResultsQueryVariables>(ScanResultsDocument, options);
        }
export function useScanResultsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<ScanResultsQuery, ScanResultsQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<ScanResultsQuery, ScanResultsQueryVariables>(ScanResultsDocument, options);
        }
export type ScanResultsQueryHookResult = ReturnType<typeof useScanResultsQuery>;
export type ScanResultsLazyQueryHookResult = ReturnType<typeof useScanResultsLazyQuery>;
export type ScanResultsSuspenseQueryHookResult = ReturnType<typeof useScanResultsSuspenseQuery>;
export type ScanResultsQueryResult = Apollo.QueryResult<ScanResultsQuery, ScanResultsQueryVariables>;
export const ScanSheetJobsDocument = gql`
    query scanSheetJobs($sheetId: ObjectId!) {
  scanSheetJobs(sheetId: $sheetId) {
    _id
    sheetId
    createdBy
    timestamp
    status
    message
    nRows
    nBlankSheets
  }
}
    `;

/**
 * __useScanSheetJobsQuery__
 *
 * To run a query within a React component, call `useScanSheetJobsQuery` and pass it any options that fit your needs.
 * When your component renders, `useScanSheetJobsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useScanSheetJobsQuery({
 *   variables: {
 *      sheetId: // value for 'sheetId'
 *   },
 * });
 */
export function useScanSheetJobsQuery(baseOptions: Apollo.QueryHookOptions<ScanSheetJobsQuery, ScanSheetJobsQueryVariables> & ({ variables: ScanSheetJobsQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<ScanSheetJobsQuery, ScanSheetJobsQueryVariables>(ScanSheetJobsDocument, options);
      }
export function useScanSheetJobsLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<ScanSheetJobsQuery, ScanSheetJobsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<ScanSheetJobsQuery, ScanSheetJobsQueryVariables>(ScanSheetJobsDocument, options);
        }
export function useScanSheetJobsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<ScanSheetJobsQuery, ScanSheetJobsQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<ScanSheetJobsQuery, ScanSheetJobsQueryVariables>(ScanSheetJobsDocument, options);
        }
export type ScanSheetJobsQueryHookResult = ReturnType<typeof useScanSheetJobsQuery>;
export type ScanSheetJobsLazyQueryHookResult = ReturnType<typeof useScanSheetJobsLazyQuery>;
export type ScanSheetJobsSuspenseQueryHookResult = ReturnType<typeof useScanSheetJobsSuspenseQuery>;
export type ScanSheetJobsQueryResult = Apollo.QueryResult<ScanSheetJobsQuery, ScanSheetJobsQueryVariables>;
export const DeleteScanSheetJobDocument = gql`
    mutation deleteScanSheetJob($jobId: ObjectId!) {
  deleteScanSheetJob(jobId: $jobId)
}
    `;
export type DeleteScanSheetJobMutationFn = Apollo.MutationFunction<DeleteScanSheetJobMutation, DeleteScanSheetJobMutationVariables>;

/**
 * __useDeleteScanSheetJobMutation__
 *
 * To run a mutation, you first call `useDeleteScanSheetJobMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteScanSheetJobMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteScanSheetJobMutation, { data, loading, error }] = useDeleteScanSheetJobMutation({
 *   variables: {
 *      jobId: // value for 'jobId'
 *   },
 * });
 */
export function useDeleteScanSheetJobMutation(baseOptions?: Apollo.MutationHookOptions<DeleteScanSheetJobMutation, DeleteScanSheetJobMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<DeleteScanSheetJobMutation, DeleteScanSheetJobMutationVariables>(DeleteScanSheetJobDocument, options);
      }
export type DeleteScanSheetJobMutationHookResult = ReturnType<typeof useDeleteScanSheetJobMutation>;
export type DeleteScanSheetJobMutationResult = Apollo.MutationResult<DeleteScanSheetJobMutation>;
export type DeleteScanSheetJobMutationOptions = Apollo.BaseMutationOptions<DeleteScanSheetJobMutation, DeleteScanSheetJobMutationVariables>;
export const OnScanSheetJobUpdatedDocument = gql`
    subscription OnScanSheetJobUpdated($sheetId: ObjectId!) {
  scanSheetJobUpdated(sheetId: $sheetId)
}
    `;

/**
 * __useOnScanSheetJobUpdatedSubscription__
 *
 * To run a query within a React component, call `useOnScanSheetJobUpdatedSubscription` and pass it any options that fit your needs.
 * When your component renders, `useOnScanSheetJobUpdatedSubscription` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the subscription, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useOnScanSheetJobUpdatedSubscription({
 *   variables: {
 *      sheetId: // value for 'sheetId'
 *   },
 * });
 */
export function useOnScanSheetJobUpdatedSubscription(baseOptions: Apollo.SubscriptionHookOptions<OnScanSheetJobUpdatedSubscription, OnScanSheetJobUpdatedSubscriptionVariables> & ({ variables: OnScanSheetJobUpdatedSubscriptionVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useSubscription<OnScanSheetJobUpdatedSubscription, OnScanSheetJobUpdatedSubscriptionVariables>(OnScanSheetJobUpdatedDocument, options);
      }
export type OnScanSheetJobUpdatedSubscriptionHookResult = ReturnType<typeof useOnScanSheetJobUpdatedSubscription>;
export type OnScanSheetJobUpdatedSubscriptionResult = Apollo.SubscriptionResult<OnScanSheetJobUpdatedSubscription>;
export const GetSheetDocument = gql`
    query getSheet($sheetId: ObjectId!) {
  sheet(sheetId: $sheetId) {
    _id
    name
    schema
    permissions {
      email
      role
    }
    workbook {
      _id
      name
      commonData
    }
    commonData
    nRows
    nValidRows
    nEmptyRows
    anomalies
    nSyncedRows
    nScanJobs
    nScanSheetJobs
    closed
    closedBy
    closedOn
    locked
    lockedBy
    lockedOn
  }
}
    `;

/**
 * __useGetSheetQuery__
 *
 * To run a query within a React component, call `useGetSheetQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetSheetQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetSheetQuery({
 *   variables: {
 *      sheetId: // value for 'sheetId'
 *   },
 * });
 */
export function useGetSheetQuery(baseOptions: Apollo.QueryHookOptions<GetSheetQuery, GetSheetQueryVariables> & ({ variables: GetSheetQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetSheetQuery, GetSheetQueryVariables>(GetSheetDocument, options);
      }
export function useGetSheetLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetSheetQuery, GetSheetQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetSheetQuery, GetSheetQueryVariables>(GetSheetDocument, options);
        }
export function useGetSheetSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetSheetQuery, GetSheetQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetSheetQuery, GetSheetQueryVariables>(GetSheetDocument, options);
        }
export type GetSheetQueryHookResult = ReturnType<typeof useGetSheetQuery>;
export type GetSheetLazyQueryHookResult = ReturnType<typeof useGetSheetLazyQuery>;
export type GetSheetSuspenseQueryHookResult = ReturnType<typeof useGetSheetSuspenseQuery>;
export type GetSheetQueryResult = Apollo.QueryResult<GetSheetQuery, GetSheetQueryVariables>;
export const GetRowsDocument = gql`
    query GetRows($sheetId: ObjectId!) {
  rows(sheetId: $sheetId) {
    _id
    error
    anomalies
    data
    createdOn
    createdBy
    updatedOn
    updatedBy
    olimanager {
      participantId
      contestId
      resultsUpdatedOn
      error
    }
  }
}
    `;

/**
 * __useGetRowsQuery__
 *
 * To run a query within a React component, call `useGetRowsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetRowsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetRowsQuery({
 *   variables: {
 *      sheetId: // value for 'sheetId'
 *   },
 * });
 */
export function useGetRowsQuery(baseOptions: Apollo.QueryHookOptions<GetRowsQuery, GetRowsQueryVariables> & ({ variables: GetRowsQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetRowsQuery, GetRowsQueryVariables>(GetRowsDocument, options);
      }
export function useGetRowsLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetRowsQuery, GetRowsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetRowsQuery, GetRowsQueryVariables>(GetRowsDocument, options);
        }
export function useGetRowsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetRowsQuery, GetRowsQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetRowsQuery, GetRowsQueryVariables>(GetRowsDocument, options);
        }
export type GetRowsQueryHookResult = ReturnType<typeof useGetRowsQuery>;
export type GetRowsLazyQueryHookResult = ReturnType<typeof useGetRowsLazyQuery>;
export type GetRowsSuspenseQueryHookResult = ReturnType<typeof useGetRowsSuspenseQuery>;
export type GetRowsQueryResult = Apollo.QueryResult<GetRowsQuery, GetRowsQueryVariables>;
export const OnRowChangedDocument = gql`
    subscription OnRowChanged($sheetId: ObjectId!) {
  rowChanged(sheetId: $sheetId) {
    _id
    error
    anomalies
    data
    createdOn
    createdBy
    updatedOn
    updatedBy
    olimanager {
      participantId
      contestId
      resultsUpdatedOn
      error
    }
    sourceTabId
  }
}
    `;

/**
 * __useOnRowChangedSubscription__
 *
 * To run a query within a React component, call `useOnRowChangedSubscription` and pass it any options that fit your needs.
 * When your component renders, `useOnRowChangedSubscription` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the subscription, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useOnRowChangedSubscription({
 *   variables: {
 *      sheetId: // value for 'sheetId'
 *   },
 * });
 */
export function useOnRowChangedSubscription(baseOptions: Apollo.SubscriptionHookOptions<OnRowChangedSubscription, OnRowChangedSubscriptionVariables> & ({ variables: OnRowChangedSubscriptionVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useSubscription<OnRowChangedSubscription, OnRowChangedSubscriptionVariables>(OnRowChangedDocument, options);
      }
export type OnRowChangedSubscriptionHookResult = ReturnType<typeof useOnRowChangedSubscription>;
export type OnRowChangedSubscriptionResult = Apollo.SubscriptionResult<OnRowChangedSubscription>;
export const OnSheetUpdatedDocument = gql`
    subscription OnSheetUpdated($sheetId: ObjectId!) {
  sheetUpdated(sheetId: $sheetId) {
    _id
  }
}
    `;

/**
 * __useOnSheetUpdatedSubscription__
 *
 * To run a query within a React component, call `useOnSheetUpdatedSubscription` and pass it any options that fit your needs.
 * When your component renders, `useOnSheetUpdatedSubscription` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the subscription, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useOnSheetUpdatedSubscription({
 *   variables: {
 *      sheetId: // value for 'sheetId'
 *   },
 * });
 */
export function useOnSheetUpdatedSubscription(baseOptions: Apollo.SubscriptionHookOptions<OnSheetUpdatedSubscription, OnSheetUpdatedSubscriptionVariables> & ({ variables: OnSheetUpdatedSubscriptionVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useSubscription<OnSheetUpdatedSubscription, OnSheetUpdatedSubscriptionVariables>(OnSheetUpdatedDocument, options);
      }
export type OnSheetUpdatedSubscriptionHookResult = ReturnType<typeof useOnSheetUpdatedSubscription>;
export type OnSheetUpdatedSubscriptionResult = Apollo.SubscriptionResult<OnSheetUpdatedSubscription>;
export const OnRowsDeletedDocument = gql`
    subscription OnRowsDeleted($sheetId: ObjectId!) {
  rowsDeleted(sheetId: $sheetId)
}
    `;

/**
 * __useOnRowsDeletedSubscription__
 *
 * To run a query within a React component, call `useOnRowsDeletedSubscription` and pass it any options that fit your needs.
 * When your component renders, `useOnRowsDeletedSubscription` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the subscription, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useOnRowsDeletedSubscription({
 *   variables: {
 *      sheetId: // value for 'sheetId'
 *   },
 * });
 */
export function useOnRowsDeletedSubscription(baseOptions: Apollo.SubscriptionHookOptions<OnRowsDeletedSubscription, OnRowsDeletedSubscriptionVariables> & ({ variables: OnRowsDeletedSubscriptionVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useSubscription<OnRowsDeletedSubscription, OnRowsDeletedSubscriptionVariables>(OnRowsDeletedDocument, options);
      }
export type OnRowsDeletedSubscriptionHookResult = ReturnType<typeof useOnRowsDeletedSubscription>;
export type OnRowsDeletedSubscriptionResult = Apollo.SubscriptionResult<OnRowsDeletedSubscription>;
export const OnCursorChangedDocument = gql`
    subscription OnCursorChanged($sheetId: ObjectId!) {
  cursorChanged(sheetId: $sheetId) {
    email
    lineKey
    fieldName
    tabId
  }
}
    `;

/**
 * __useOnCursorChangedSubscription__
 *
 * To run a query within a React component, call `useOnCursorChangedSubscription` and pass it any options that fit your needs.
 * When your component renders, `useOnCursorChangedSubscription` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the subscription, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useOnCursorChangedSubscription({
 *   variables: {
 *      sheetId: // value for 'sheetId'
 *   },
 * });
 */
export function useOnCursorChangedSubscription(baseOptions: Apollo.SubscriptionHookOptions<OnCursorChangedSubscription, OnCursorChangedSubscriptionVariables> & ({ variables: OnCursorChangedSubscriptionVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useSubscription<OnCursorChangedSubscription, OnCursorChangedSubscriptionVariables>(OnCursorChangedDocument, options);
      }
export type OnCursorChangedSubscriptionHookResult = ReturnType<typeof useOnCursorChangedSubscription>;
export type OnCursorChangedSubscriptionResult = Apollo.SubscriptionResult<OnCursorChangedSubscription>;
export const GetActiveCursorsDocument = gql`
    query GetActiveCursors($sheetId: ObjectId!) {
  cursors(sheetId: $sheetId) {
    email
    lineKey
    fieldName
    tabId
  }
}
    `;

/**
 * __useGetActiveCursorsQuery__
 *
 * To run a query within a React component, call `useGetActiveCursorsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetActiveCursorsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetActiveCursorsQuery({
 *   variables: {
 *      sheetId: // value for 'sheetId'
 *   },
 * });
 */
export function useGetActiveCursorsQuery(baseOptions: Apollo.QueryHookOptions<GetActiveCursorsQuery, GetActiveCursorsQueryVariables> & ({ variables: GetActiveCursorsQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetActiveCursorsQuery, GetActiveCursorsQueryVariables>(GetActiveCursorsDocument, options);
      }
export function useGetActiveCursorsLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetActiveCursorsQuery, GetActiveCursorsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetActiveCursorsQuery, GetActiveCursorsQueryVariables>(GetActiveCursorsDocument, options);
        }
export function useGetActiveCursorsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetActiveCursorsQuery, GetActiveCursorsQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetActiveCursorsQuery, GetActiveCursorsQueryVariables>(GetActiveCursorsDocument, options);
        }
export type GetActiveCursorsQueryHookResult = ReturnType<typeof useGetActiveCursorsQuery>;
export type GetActiveCursorsLazyQueryHookResult = ReturnType<typeof useGetActiveCursorsLazyQuery>;
export type GetActiveCursorsSuspenseQueryHookResult = ReturnType<typeof useGetActiveCursorsSuspenseQuery>;
export type GetActiveCursorsQueryResult = Apollo.QueryResult<GetActiveCursorsQuery, GetActiveCursorsQueryVariables>;
export const AddSheetDocument = gql`
    mutation AddSheet($name: String!, $schema: String!, $workbookId: ObjectId!, $permissions: [PermissionInput!]) {
  addSheet(
    name: $name
    schema: $schema
    workbookId: $workbookId
    permissions: $permissions
  )
}
    `;
export type AddSheetMutationFn = Apollo.MutationFunction<AddSheetMutation, AddSheetMutationVariables>;

/**
 * __useAddSheetMutation__
 *
 * To run a mutation, you first call `useAddSheetMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useAddSheetMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [addSheetMutation, { data, loading, error }] = useAddSheetMutation({
 *   variables: {
 *      name: // value for 'name'
 *      schema: // value for 'schema'
 *      workbookId: // value for 'workbookId'
 *      permissions: // value for 'permissions'
 *   },
 * });
 */
export function useAddSheetMutation(baseOptions?: Apollo.MutationHookOptions<AddSheetMutation, AddSheetMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<AddSheetMutation, AddSheetMutationVariables>(AddSheetDocument, options);
      }
export type AddSheetMutationHookResult = ReturnType<typeof useAddSheetMutation>;
export type AddSheetMutationResult = Apollo.MutationResult<AddSheetMutation>;
export type AddSheetMutationOptions = Apollo.BaseMutationOptions<AddSheetMutation, AddSheetMutationVariables>;
export const DeleteSheetDocument = gql`
    mutation DeleteSheet($_id: ObjectId!) {
  deleteSheet(_id: $_id)
}
    `;
export type DeleteSheetMutationFn = Apollo.MutationFunction<DeleteSheetMutation, DeleteSheetMutationVariables>;

/**
 * __useDeleteSheetMutation__
 *
 * To run a mutation, you first call `useDeleteSheetMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteSheetMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteSheetMutation, { data, loading, error }] = useDeleteSheetMutation({
 *   variables: {
 *      _id: // value for '_id'
 *   },
 * });
 */
export function useDeleteSheetMutation(baseOptions?: Apollo.MutationHookOptions<DeleteSheetMutation, DeleteSheetMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<DeleteSheetMutation, DeleteSheetMutationVariables>(DeleteSheetDocument, options);
      }
export type DeleteSheetMutationHookResult = ReturnType<typeof useDeleteSheetMutation>;
export type DeleteSheetMutationResult = Apollo.MutationResult<DeleteSheetMutation>;
export type DeleteSheetMutationOptions = Apollo.BaseMutationOptions<DeleteSheetMutation, DeleteSheetMutationVariables>;
export const UpdateSheetDocument = gql`
    mutation UpdateSheet($_id: ObjectId!, $permissions: [PermissionInput!], $commonData: Data) {
  updateSheet(_id: $_id, permissions: $permissions, commonData: $commonData)
}
    `;
export type UpdateSheetMutationFn = Apollo.MutationFunction<UpdateSheetMutation, UpdateSheetMutationVariables>;

/**
 * __useUpdateSheetMutation__
 *
 * To run a mutation, you first call `useUpdateSheetMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateSheetMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateSheetMutation, { data, loading, error }] = useUpdateSheetMutation({
 *   variables: {
 *      _id: // value for '_id'
 *      permissions: // value for 'permissions'
 *      commonData: // value for 'commonData'
 *   },
 * });
 */
export function useUpdateSheetMutation(baseOptions?: Apollo.MutationHookOptions<UpdateSheetMutation, UpdateSheetMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<UpdateSheetMutation, UpdateSheetMutationVariables>(UpdateSheetDocument, options);
      }
export type UpdateSheetMutationHookResult = ReturnType<typeof useUpdateSheetMutation>;
export type UpdateSheetMutationResult = Apollo.MutationResult<UpdateSheetMutation>;
export type UpdateSheetMutationOptions = Apollo.BaseMutationOptions<UpdateSheetMutation, UpdateSheetMutationVariables>;
export const RenameSheetDocument = gql`
    mutation RenameSheet($_id: ObjectId!, $name: String!) {
  updateSheet(_id: $_id, name: $name)
}
    `;
export type RenameSheetMutationFn = Apollo.MutationFunction<RenameSheetMutation, RenameSheetMutationVariables>;

/**
 * __useRenameSheetMutation__
 *
 * To run a mutation, you first call `useRenameSheetMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRenameSheetMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [renameSheetMutation, { data, loading, error }] = useRenameSheetMutation({
 *   variables: {
 *      _id: // value for '_id'
 *      name: // value for 'name'
 *   },
 * });
 */
export function useRenameSheetMutation(baseOptions?: Apollo.MutationHookOptions<RenameSheetMutation, RenameSheetMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<RenameSheetMutation, RenameSheetMutationVariables>(RenameSheetDocument, options);
      }
export type RenameSheetMutationHookResult = ReturnType<typeof useRenameSheetMutation>;
export type RenameSheetMutationResult = Apollo.MutationResult<RenameSheetMutation>;
export type RenameSheetMutationOptions = Apollo.BaseMutationOptions<RenameSheetMutation, RenameSheetMutationVariables>;
export const RecountSheetDocument = gql`
    mutation RecountSheet($_id: ObjectId!) {
  recountSheet(_id: $_id)
}
    `;
export type RecountSheetMutationFn = Apollo.MutationFunction<RecountSheetMutation, RecountSheetMutationVariables>;

/**
 * __useRecountSheetMutation__
 *
 * To run a mutation, you first call `useRecountSheetMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRecountSheetMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [recountSheetMutation, { data, loading, error }] = useRecountSheetMutation({
 *   variables: {
 *      _id: // value for '_id'
 *   },
 * });
 */
export function useRecountSheetMutation(baseOptions?: Apollo.MutationHookOptions<RecountSheetMutation, RecountSheetMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<RecountSheetMutation, RecountSheetMutationVariables>(RecountSheetDocument, options);
      }
export type RecountSheetMutationHookResult = ReturnType<typeof useRecountSheetMutation>;
export type RecountSheetMutationResult = Apollo.MutationResult<RecountSheetMutation>;
export type RecountSheetMutationOptions = Apollo.BaseMutationOptions<RecountSheetMutation, RecountSheetMutationVariables>;
export const DeleteAllRowsDocument = gql`
    mutation DeleteAllRows($sheetId: ObjectId!) {
  deleteAllRows(sheetId: $sheetId)
}
    `;
export type DeleteAllRowsMutationFn = Apollo.MutationFunction<DeleteAllRowsMutation, DeleteAllRowsMutationVariables>;

/**
 * __useDeleteAllRowsMutation__
 *
 * To run a mutation, you first call `useDeleteAllRowsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteAllRowsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteAllRowsMutation, { data, loading, error }] = useDeleteAllRowsMutation({
 *   variables: {
 *      sheetId: // value for 'sheetId'
 *   },
 * });
 */
export function useDeleteAllRowsMutation(baseOptions?: Apollo.MutationHookOptions<DeleteAllRowsMutation, DeleteAllRowsMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<DeleteAllRowsMutation, DeleteAllRowsMutationVariables>(DeleteAllRowsDocument, options);
      }
export type DeleteAllRowsMutationHookResult = ReturnType<typeof useDeleteAllRowsMutation>;
export type DeleteAllRowsMutationResult = Apollo.MutationResult<DeleteAllRowsMutation>;
export type DeleteAllRowsMutationOptions = Apollo.BaseMutationOptions<DeleteAllRowsMutation, DeleteAllRowsMutationVariables>;
export const CloseSheetDocument = gql`
    mutation CloseSheet($_id: ObjectId!) {
  closeSheet(_id: $_id)
}
    `;
export type CloseSheetMutationFn = Apollo.MutationFunction<CloseSheetMutation, CloseSheetMutationVariables>;

/**
 * __useCloseSheetMutation__
 *
 * To run a mutation, you first call `useCloseSheetMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCloseSheetMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [closeSheetMutation, { data, loading, error }] = useCloseSheetMutation({
 *   variables: {
 *      _id: // value for '_id'
 *   },
 * });
 */
export function useCloseSheetMutation(baseOptions?: Apollo.MutationHookOptions<CloseSheetMutation, CloseSheetMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<CloseSheetMutation, CloseSheetMutationVariables>(CloseSheetDocument, options);
      }
export type CloseSheetMutationHookResult = ReturnType<typeof useCloseSheetMutation>;
export type CloseSheetMutationResult = Apollo.MutationResult<CloseSheetMutation>;
export type CloseSheetMutationOptions = Apollo.BaseMutationOptions<CloseSheetMutation, CloseSheetMutationVariables>;
export const OpenSheetDocument = gql`
    mutation OpenSheet($_id: ObjectId!) {
  openSheet(_id: $_id)
}
    `;
export type OpenSheetMutationFn = Apollo.MutationFunction<OpenSheetMutation, OpenSheetMutationVariables>;

/**
 * __useOpenSheetMutation__
 *
 * To run a mutation, you first call `useOpenSheetMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useOpenSheetMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [openSheetMutation, { data, loading, error }] = useOpenSheetMutation({
 *   variables: {
 *      _id: // value for '_id'
 *   },
 * });
 */
export function useOpenSheetMutation(baseOptions?: Apollo.MutationHookOptions<OpenSheetMutation, OpenSheetMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<OpenSheetMutation, OpenSheetMutationVariables>(OpenSheetDocument, options);
      }
export type OpenSheetMutationHookResult = ReturnType<typeof useOpenSheetMutation>;
export type OpenSheetMutationResult = Apollo.MutationResult<OpenSheetMutation>;
export type OpenSheetMutationOptions = Apollo.BaseMutationOptions<OpenSheetMutation, OpenSheetMutationVariables>;
export const LockSheetDocument = gql`
    mutation LockSheet($_id: ObjectId!) {
  lockSheet(_id: $_id)
}
    `;
export type LockSheetMutationFn = Apollo.MutationFunction<LockSheetMutation, LockSheetMutationVariables>;

/**
 * __useLockSheetMutation__
 *
 * To run a mutation, you first call `useLockSheetMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useLockSheetMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [lockSheetMutation, { data, loading, error }] = useLockSheetMutation({
 *   variables: {
 *      _id: // value for '_id'
 *   },
 * });
 */
export function useLockSheetMutation(baseOptions?: Apollo.MutationHookOptions<LockSheetMutation, LockSheetMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<LockSheetMutation, LockSheetMutationVariables>(LockSheetDocument, options);
      }
export type LockSheetMutationHookResult = ReturnType<typeof useLockSheetMutation>;
export type LockSheetMutationResult = Apollo.MutationResult<LockSheetMutation>;
export type LockSheetMutationOptions = Apollo.BaseMutationOptions<LockSheetMutation, LockSheetMutationVariables>;
export const UnlockSheetDocument = gql`
    mutation UnlockSheet($_id: ObjectId!) {
  unlockSheet(_id: $_id)
}
    `;
export type UnlockSheetMutationFn = Apollo.MutationFunction<UnlockSheetMutation, UnlockSheetMutationVariables>;

/**
 * __useUnlockSheetMutation__
 *
 * To run a mutation, you first call `useUnlockSheetMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUnlockSheetMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [unlockSheetMutation, { data, loading, error }] = useUnlockSheetMutation({
 *   variables: {
 *      _id: // value for '_id'
 *   },
 * });
 */
export function useUnlockSheetMutation(baseOptions?: Apollo.MutationHookOptions<UnlockSheetMutation, UnlockSheetMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<UnlockSheetMutation, UnlockSheetMutationVariables>(UnlockSheetDocument, options);
      }
export type UnlockSheetMutationHookResult = ReturnType<typeof useUnlockSheetMutation>;
export type UnlockSheetMutationResult = Apollo.MutationResult<UnlockSheetMutation>;
export type UnlockSheetMutationOptions = Apollo.BaseMutationOptions<UnlockSheetMutation, UnlockSheetMutationVariables>;
export const DeleteWorkbookDocument = gql`
    mutation DeleteWorkbook($_id: ObjectId!) {
  deleteWorkbook(_id: $_id)
}
    `;
export type DeleteWorkbookMutationFn = Apollo.MutationFunction<DeleteWorkbookMutation, DeleteWorkbookMutationVariables>;

/**
 * __useDeleteWorkbookMutation__
 *
 * To run a mutation, you first call `useDeleteWorkbookMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteWorkbookMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteWorkbookMutation, { data, loading, error }] = useDeleteWorkbookMutation({
 *   variables: {
 *      _id: // value for '_id'
 *   },
 * });
 */
export function useDeleteWorkbookMutation(baseOptions?: Apollo.MutationHookOptions<DeleteWorkbookMutation, DeleteWorkbookMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<DeleteWorkbookMutation, DeleteWorkbookMutationVariables>(DeleteWorkbookDocument, options);
      }
export type DeleteWorkbookMutationHookResult = ReturnType<typeof useDeleteWorkbookMutation>;
export type DeleteWorkbookMutationResult = Apollo.MutationResult<DeleteWorkbookMutation>;
export type DeleteWorkbookMutationOptions = Apollo.BaseMutationOptions<DeleteWorkbookMutation, DeleteWorkbookMutationVariables>;
export const ValidateRowsDocument = gql`
    mutation ValidateRows($sheetId: ObjectId!) {
  validateRows(sheetId: $sheetId)
}
    `;
export type ValidateRowsMutationFn = Apollo.MutationFunction<ValidateRowsMutation, ValidateRowsMutationVariables>;

/**
 * __useValidateRowsMutation__
 *
 * To run a mutation, you first call `useValidateRowsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useValidateRowsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [validateRowsMutation, { data, loading, error }] = useValidateRowsMutation({
 *   variables: {
 *      sheetId: // value for 'sheetId'
 *   },
 * });
 */
export function useValidateRowsMutation(baseOptions?: Apollo.MutationHookOptions<ValidateRowsMutation, ValidateRowsMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<ValidateRowsMutation, ValidateRowsMutationVariables>(ValidateRowsDocument, options);
      }
export type ValidateRowsMutationHookResult = ReturnType<typeof useValidateRowsMutation>;
export type ValidateRowsMutationResult = Apollo.MutationResult<ValidateRowsMutation>;
export type ValidateRowsMutationOptions = Apollo.BaseMutationOptions<ValidateRowsMutation, ValidateRowsMutationVariables>;
export const UpdateSheetsDocument = gql`
    mutation UpdateSheets($sheets: [UpdateSheetInput!]!) {
  updateSheets(sheets: $sheets)
}
    `;
export type UpdateSheetsMutationFn = Apollo.MutationFunction<UpdateSheetsMutation, UpdateSheetsMutationVariables>;

/**
 * __useUpdateSheetsMutation__
 *
 * To run a mutation, you first call `useUpdateSheetsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateSheetsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateSheetsMutation, { data, loading, error }] = useUpdateSheetsMutation({
 *   variables: {
 *      sheets: // value for 'sheets'
 *   },
 * });
 */
export function useUpdateSheetsMutation(baseOptions?: Apollo.MutationHookOptions<UpdateSheetsMutation, UpdateSheetsMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<UpdateSheetsMutation, UpdateSheetsMutationVariables>(UpdateSheetsDocument, options);
      }
export type UpdateSheetsMutationHookResult = ReturnType<typeof useUpdateSheetsMutation>;
export type UpdateSheetsMutationResult = Apollo.MutationResult<UpdateSheetsMutation>;
export type UpdateSheetsMutationOptions = Apollo.BaseMutationOptions<UpdateSheetsMutation, UpdateSheetsMutationVariables>;
export const UpdateSheetPermissionsDocument = gql`
    mutation UpdateSheetPermissions($_id: ObjectId!, $permissions: [PermissionInput!]) {
  updateSheet(_id: $_id, permissions: $permissions)
}
    `;
export type UpdateSheetPermissionsMutationFn = Apollo.MutationFunction<UpdateSheetPermissionsMutation, UpdateSheetPermissionsMutationVariables>;

/**
 * __useUpdateSheetPermissionsMutation__
 *
 * To run a mutation, you first call `useUpdateSheetPermissionsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateSheetPermissionsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateSheetPermissionsMutation, { data, loading, error }] = useUpdateSheetPermissionsMutation({
 *   variables: {
 *      _id: // value for '_id'
 *      permissions: // value for 'permissions'
 *   },
 * });
 */
export function useUpdateSheetPermissionsMutation(baseOptions?: Apollo.MutationHookOptions<UpdateSheetPermissionsMutation, UpdateSheetPermissionsMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<UpdateSheetPermissionsMutation, UpdateSheetPermissionsMutationVariables>(UpdateSheetPermissionsDocument, options);
      }
export type UpdateSheetPermissionsMutationHookResult = ReturnType<typeof useUpdateSheetPermissionsMutation>;
export type UpdateSheetPermissionsMutationResult = Apollo.MutationResult<UpdateSheetPermissionsMutation>;
export type UpdateSheetPermissionsMutationOptions = Apollo.BaseMutationOptions<UpdateSheetPermissionsMutation, UpdateSheetPermissionsMutationVariables>;
export const CryptSheetsDocument = gql`
    mutation CryptSheets($sheetIds: [ObjectId!]!, $password: String!) {
  cryptSheets(sheetIds: $sheetIds, password: $password)
}
    `;
export type CryptSheetsMutationFn = Apollo.MutationFunction<CryptSheetsMutation, CryptSheetsMutationVariables>;

/**
 * __useCryptSheetsMutation__
 *
 * To run a mutation, you first call `useCryptSheetsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCryptSheetsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [cryptSheetsMutation, { data, loading, error }] = useCryptSheetsMutation({
 *   variables: {
 *      sheetIds: // value for 'sheetIds'
 *      password: // value for 'password'
 *   },
 * });
 */
export function useCryptSheetsMutation(baseOptions?: Apollo.MutationHookOptions<CryptSheetsMutation, CryptSheetsMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<CryptSheetsMutation, CryptSheetsMutationVariables>(CryptSheetsDocument, options);
      }
export type CryptSheetsMutationHookResult = ReturnType<typeof useCryptSheetsMutation>;
export type CryptSheetsMutationResult = Apollo.MutationResult<CryptSheetsMutation>;
export type CryptSheetsMutationOptions = Apollo.BaseMutationOptions<CryptSheetsMutation, CryptSheetsMutationVariables>;
export const DecryptSheetsDocument = gql`
    mutation DecryptSheets($sheetIds: [ObjectId!]!, $password: String!) {
  decryptSheets(sheetIds: $sheetIds, password: $password)
}
    `;
export type DecryptSheetsMutationFn = Apollo.MutationFunction<DecryptSheetsMutation, DecryptSheetsMutationVariables>;

/**
 * __useDecryptSheetsMutation__
 *
 * To run a mutation, you first call `useDecryptSheetsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDecryptSheetsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [decryptSheetsMutation, { data, loading, error }] = useDecryptSheetsMutation({
 *   variables: {
 *      sheetIds: // value for 'sheetIds'
 *      password: // value for 'password'
 *   },
 * });
 */
export function useDecryptSheetsMutation(baseOptions?: Apollo.MutationHookOptions<DecryptSheetsMutation, DecryptSheetsMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<DecryptSheetsMutation, DecryptSheetsMutationVariables>(DecryptSheetsDocument, options);
      }
export type DecryptSheetsMutationHookResult = ReturnType<typeof useDecryptSheetsMutation>;
export type DecryptSheetsMutationResult = Apollo.MutationResult<DecryptSheetsMutation>;
export type DecryptSheetsMutationOptions = Apollo.BaseMutationOptions<DecryptSheetsMutation, DecryptSheetsMutationVariables>;
export const AddSheetsDocument = gql`
    mutation AddSheets($sheets: [SheetInput!]!) {
  addSheets(sheets: $sheets)
}
    `;
export type AddSheetsMutationFn = Apollo.MutationFunction<AddSheetsMutation, AddSheetsMutationVariables>;

/**
 * __useAddSheetsMutation__
 *
 * To run a mutation, you first call `useAddSheetsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useAddSheetsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [addSheetsMutation, { data, loading, error }] = useAddSheetsMutation({
 *   variables: {
 *      sheets: // value for 'sheets'
 *   },
 * });
 */
export function useAddSheetsMutation(baseOptions?: Apollo.MutationHookOptions<AddSheetsMutation, AddSheetsMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<AddSheetsMutation, AddSheetsMutationVariables>(AddSheetsDocument, options);
      }
export type AddSheetsMutationHookResult = ReturnType<typeof useAddSheetsMutation>;
export type AddSheetsMutationResult = Apollo.MutationResult<AddSheetsMutation>;
export type AddSheetsMutationOptions = Apollo.BaseMutationOptions<AddSheetsMutation, AddSheetsMutationVariables>;
export const MoveCursorDocument = gql`
    mutation MoveCursor($sheetId: ObjectId!, $lineKey: String, $fieldName: String, $tabId: String!) {
  moveCursor(
    sheetId: $sheetId
    lineKey: $lineKey
    fieldName: $fieldName
    tabId: $tabId
  )
}
    `;
export type MoveCursorMutationFn = Apollo.MutationFunction<MoveCursorMutation, MoveCursorMutationVariables>;

/**
 * __useMoveCursorMutation__
 *
 * To run a mutation, you first call `useMoveCursorMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useMoveCursorMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [moveCursorMutation, { data, loading, error }] = useMoveCursorMutation({
 *   variables: {
 *      sheetId: // value for 'sheetId'
 *      lineKey: // value for 'lineKey'
 *      fieldName: // value for 'fieldName'
 *      tabId: // value for 'tabId'
 *   },
 * });
 */
export function useMoveCursorMutation(baseOptions?: Apollo.MutationHookOptions<MoveCursorMutation, MoveCursorMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<MoveCursorMutation, MoveCursorMutationVariables>(MoveCursorDocument, options);
      }
export type MoveCursorMutationHookResult = ReturnType<typeof useMoveCursorMutation>;
export type MoveCursorMutationResult = Apollo.MutationResult<MoveCursorMutation>;
export type MoveCursorMutationOptions = Apollo.BaseMutationOptions<MoveCursorMutation, MoveCursorMutationVariables>;
export const AddRowDocument = gql`
    mutation addRow($sheetId: ObjectId!, $data: Data!, $tabId: String) {
  addRow(sheetId: $sheetId, data: $data, tabId: $tabId) {
    _id
    error
    anomalies
    data
    createdOn
    createdBy
    updatedOn
    updatedBy
    olimanager {
      participantId
      contestId
      resultsUpdatedOn
      error
    }
  }
}
    `;
export type AddRowMutationFn = Apollo.MutationFunction<AddRowMutation, AddRowMutationVariables>;

/**
 * __useAddRowMutation__
 *
 * To run a mutation, you first call `useAddRowMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useAddRowMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [addRowMutation, { data, loading, error }] = useAddRowMutation({
 *   variables: {
 *      sheetId: // value for 'sheetId'
 *      data: // value for 'data'
 *      tabId: // value for 'tabId'
 *   },
 * });
 */
export function useAddRowMutation(baseOptions?: Apollo.MutationHookOptions<AddRowMutation, AddRowMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<AddRowMutation, AddRowMutationVariables>(AddRowDocument, options);
      }
export type AddRowMutationHookResult = ReturnType<typeof useAddRowMutation>;
export type AddRowMutationResult = Apollo.MutationResult<AddRowMutation>;
export type AddRowMutationOptions = Apollo.BaseMutationOptions<AddRowMutation, AddRowMutationVariables>;
export const PatchRowDocument = gql`
    mutation PatchRow($_id: ObjectId!, $updatedOn: Timestamp!, $data: Data!, $tabId: String) {
  patchRow(_id: $_id, updatedOn: $updatedOn, data: $data, tabId: $tabId) {
    _id
    __typename
    createdOn
    createdBy
    updatedOn
    updatedBy
    error
    anomalies
    data
  }
}
    `;
export type PatchRowMutationFn = Apollo.MutationFunction<PatchRowMutation, PatchRowMutationVariables>;

/**
 * __usePatchRowMutation__
 *
 * To run a mutation, you first call `usePatchRowMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `usePatchRowMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [patchRowMutation, { data, loading, error }] = usePatchRowMutation({
 *   variables: {
 *      _id: // value for '_id'
 *      updatedOn: // value for 'updatedOn'
 *      data: // value for 'data'
 *      tabId: // value for 'tabId'
 *   },
 * });
 */
export function usePatchRowMutation(baseOptions?: Apollo.MutationHookOptions<PatchRowMutation, PatchRowMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<PatchRowMutation, PatchRowMutationVariables>(PatchRowDocument, options);
      }
export type PatchRowMutationHookResult = ReturnType<typeof usePatchRowMutation>;
export type PatchRowMutationResult = Apollo.MutationResult<PatchRowMutation>;
export type PatchRowMutationOptions = Apollo.BaseMutationOptions<PatchRowMutation, PatchRowMutationVariables>;
export const DeleteRowDocument = gql`
    mutation DeleteRow($_id: ObjectId!) {
  deleteRow(_id: $_id)
}
    `;
export type DeleteRowMutationFn = Apollo.MutationFunction<DeleteRowMutation, DeleteRowMutationVariables>;

/**
 * __useDeleteRowMutation__
 *
 * To run a mutation, you first call `useDeleteRowMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteRowMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteRowMutation, { data, loading, error }] = useDeleteRowMutation({
 *   variables: {
 *      _id: // value for '_id'
 *   },
 * });
 */
export function useDeleteRowMutation(baseOptions?: Apollo.MutationHookOptions<DeleteRowMutation, DeleteRowMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<DeleteRowMutation, DeleteRowMutationVariables>(DeleteRowDocument, options);
      }
export type DeleteRowMutationHookResult = ReturnType<typeof useDeleteRowMutation>;
export type DeleteRowMutationResult = Apollo.MutationResult<DeleteRowMutation>;
export type DeleteRowMutationOptions = Apollo.BaseMutationOptions<DeleteRowMutation, DeleteRowMutationVariables>;
export const DeleteRowsDocument = gql`
    mutation DeleteRows($ids: [ObjectId!]!) {
  deleteRows(ids: $ids)
}
    `;
export type DeleteRowsMutationFn = Apollo.MutationFunction<DeleteRowsMutation, DeleteRowsMutationVariables>;

/**
 * __useDeleteRowsMutation__
 *
 * To run a mutation, you first call `useDeleteRowsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteRowsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteRowsMutation, { data, loading, error }] = useDeleteRowsMutation({
 *   variables: {
 *      ids: // value for 'ids'
 *   },
 * });
 */
export function useDeleteRowsMutation(baseOptions?: Apollo.MutationHookOptions<DeleteRowsMutation, DeleteRowsMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<DeleteRowsMutation, DeleteRowsMutationVariables>(DeleteRowsDocument, options);
      }
export type DeleteRowsMutationHookResult = ReturnType<typeof useDeleteRowsMutation>;
export type DeleteRowsMutationResult = Apollo.MutationResult<DeleteRowsMutation>;
export type DeleteRowsMutationOptions = Apollo.BaseMutationOptions<DeleteRowsMutation, DeleteRowsMutationVariables>;
export const GenerateStudentIdsDocument = gql`
    mutation GenerateStudentIds($sheetId: ObjectId!, $rowIds: [ObjectId!]) {
  generateStudentIds(sheetId: $sheetId, rowIds: $rowIds)
}
    `;
export type GenerateStudentIdsMutationFn = Apollo.MutationFunction<GenerateStudentIdsMutation, GenerateStudentIdsMutationVariables>;

/**
 * __useGenerateStudentIdsMutation__
 *
 * To run a mutation, you first call `useGenerateStudentIdsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useGenerateStudentIdsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [generateStudentIdsMutation, { data, loading, error }] = useGenerateStudentIdsMutation({
 *   variables: {
 *      sheetId: // value for 'sheetId'
 *      rowIds: // value for 'rowIds'
 *   },
 * });
 */
export function useGenerateStudentIdsMutation(baseOptions?: Apollo.MutationHookOptions<GenerateStudentIdsMutation, GenerateStudentIdsMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<GenerateStudentIdsMutation, GenerateStudentIdsMutationVariables>(GenerateStudentIdsDocument, options);
      }
export type GenerateStudentIdsMutationHookResult = ReturnType<typeof useGenerateStudentIdsMutation>;
export type GenerateStudentIdsMutationResult = Apollo.MutationResult<GenerateStudentIdsMutation>;
export type GenerateStudentIdsMutationOptions = Apollo.BaseMutationOptions<GenerateStudentIdsMutation, GenerateStudentIdsMutationVariables>;
export const DeleteStudentIdsDocument = gql`
    mutation DeleteStudentIds($sheetId: ObjectId!, $rowIds: [ObjectId!]) {
  deleteStudentIds(sheetId: $sheetId, rowIds: $rowIds)
}
    `;
export type DeleteStudentIdsMutationFn = Apollo.MutationFunction<DeleteStudentIdsMutation, DeleteStudentIdsMutationVariables>;

/**
 * __useDeleteStudentIdsMutation__
 *
 * To run a mutation, you first call `useDeleteStudentIdsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteStudentIdsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteStudentIdsMutation, { data, loading, error }] = useDeleteStudentIdsMutation({
 *   variables: {
 *      sheetId: // value for 'sheetId'
 *      rowIds: // value for 'rowIds'
 *   },
 * });
 */
export function useDeleteStudentIdsMutation(baseOptions?: Apollo.MutationHookOptions<DeleteStudentIdsMutation, DeleteStudentIdsMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<DeleteStudentIdsMutation, DeleteStudentIdsMutationVariables>(DeleteStudentIdsDocument, options);
      }
export type DeleteStudentIdsMutationHookResult = ReturnType<typeof useDeleteStudentIdsMutation>;
export type DeleteStudentIdsMutationResult = Apollo.MutationResult<DeleteStudentIdsMutation>;
export type DeleteStudentIdsMutationOptions = Apollo.BaseMutationOptions<DeleteStudentIdsMutation, DeleteStudentIdsMutationVariables>;
export const RequestOlimanagerMatchDocument = gql`
    mutation RequestOlimanagerMatch($rowIds: [ObjectId!], $sheetIds: [ObjectId!]) {
  requestOlimanagerMatch(rowIds: $rowIds, sheetIds: $sheetIds) {
    _id
    operation
    status
  }
}
    `;
export type RequestOlimanagerMatchMutationFn = Apollo.MutationFunction<RequestOlimanagerMatchMutation, RequestOlimanagerMatchMutationVariables>;

/**
 * __useRequestOlimanagerMatchMutation__
 *
 * To run a mutation, you first call `useRequestOlimanagerMatchMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRequestOlimanagerMatchMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [requestOlimanagerMatchMutation, { data, loading, error }] = useRequestOlimanagerMatchMutation({
 *   variables: {
 *      rowIds: // value for 'rowIds'
 *      sheetIds: // value for 'sheetIds'
 *   },
 * });
 */
export function useRequestOlimanagerMatchMutation(baseOptions?: Apollo.MutationHookOptions<RequestOlimanagerMatchMutation, RequestOlimanagerMatchMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<RequestOlimanagerMatchMutation, RequestOlimanagerMatchMutationVariables>(RequestOlimanagerMatchDocument, options);
      }
export type RequestOlimanagerMatchMutationHookResult = ReturnType<typeof useRequestOlimanagerMatchMutation>;
export type RequestOlimanagerMatchMutationResult = Apollo.MutationResult<RequestOlimanagerMatchMutation>;
export type RequestOlimanagerMatchMutationOptions = Apollo.BaseMutationOptions<RequestOlimanagerMatchMutation, RequestOlimanagerMatchMutationVariables>;
export const RequestOlimanagerResultsDocument = gql`
    mutation RequestOlimanagerResults($rowIds: [ObjectId!], $sheetIds: [ObjectId!]) {
  requestOlimanagerResults(rowIds: $rowIds, sheetIds: $sheetIds) {
    _id
    operation
    status
  }
}
    `;
export type RequestOlimanagerResultsMutationFn = Apollo.MutationFunction<RequestOlimanagerResultsMutation, RequestOlimanagerResultsMutationVariables>;

/**
 * __useRequestOlimanagerResultsMutation__
 *
 * To run a mutation, you first call `useRequestOlimanagerResultsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRequestOlimanagerResultsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [requestOlimanagerResultsMutation, { data, loading, error }] = useRequestOlimanagerResultsMutation({
 *   variables: {
 *      rowIds: // value for 'rowIds'
 *      sheetIds: // value for 'sheetIds'
 *   },
 * });
 */
export function useRequestOlimanagerResultsMutation(baseOptions?: Apollo.MutationHookOptions<RequestOlimanagerResultsMutation, RequestOlimanagerResultsMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<RequestOlimanagerResultsMutation, RequestOlimanagerResultsMutationVariables>(RequestOlimanagerResultsDocument, options);
      }
export type RequestOlimanagerResultsMutationHookResult = ReturnType<typeof useRequestOlimanagerResultsMutation>;
export type RequestOlimanagerResultsMutationResult = Apollo.MutationResult<RequestOlimanagerResultsMutation>;
export type RequestOlimanagerResultsMutationOptions = Apollo.BaseMutationOptions<RequestOlimanagerResultsMutation, RequestOlimanagerResultsMutationVariables>;
export const UserSheetsDocument = gql`
    query UserSheets($email: String!) {
  sheets(email: $email) {
    _id
    name
    permissions {
      email
      role
    }
    workbook {
      _id
      name
    }
  }
}
    `;

/**
 * __useUserSheetsQuery__
 *
 * To run a query within a React component, call `useUserSheetsQuery` and pass it any options that fit your needs.
 * When your component renders, `useUserSheetsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useUserSheetsQuery({
 *   variables: {
 *      email: // value for 'email'
 *   },
 * });
 */
export function useUserSheetsQuery(baseOptions: Apollo.QueryHookOptions<UserSheetsQuery, UserSheetsQueryVariables> & ({ variables: UserSheetsQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<UserSheetsQuery, UserSheetsQueryVariables>(UserSheetsDocument, options);
      }
export function useUserSheetsLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<UserSheetsQuery, UserSheetsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<UserSheetsQuery, UserSheetsQueryVariables>(UserSheetsDocument, options);
        }
export function useUserSheetsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<UserSheetsQuery, UserSheetsQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<UserSheetsQuery, UserSheetsQueryVariables>(UserSheetsDocument, options);
        }
export type UserSheetsQueryHookResult = ReturnType<typeof useUserSheetsQuery>;
export type UserSheetsLazyQueryHookResult = ReturnType<typeof useUserSheetsLazyQuery>;
export type UserSheetsSuspenseQueryHookResult = ReturnType<typeof useUserSheetsSuspenseQuery>;
export type UserSheetsQueryResult = Apollo.QueryResult<UserSheetsQuery, UserSheetsQueryVariables>;
export const GetUsersDocument = gql`
    query GetUsers {
  users {
    _id
    email
    isAdmin
    isSupervisor
    name
    createdAt
    lastLogin
  }
}
    `;

/**
 * __useGetUsersQuery__
 *
 * To run a query within a React component, call `useGetUsersQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetUsersQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetUsersQuery({
 *   variables: {
 *   },
 * });
 */
export function useGetUsersQuery(baseOptions?: Apollo.QueryHookOptions<GetUsersQuery, GetUsersQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetUsersQuery, GetUsersQueryVariables>(GetUsersDocument, options);
      }
export function useGetUsersLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetUsersQuery, GetUsersQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetUsersQuery, GetUsersQueryVariables>(GetUsersDocument, options);
        }
export function useGetUsersSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetUsersQuery, GetUsersQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetUsersQuery, GetUsersQueryVariables>(GetUsersDocument, options);
        }
export type GetUsersQueryHookResult = ReturnType<typeof useGetUsersQuery>;
export type GetUsersLazyQueryHookResult = ReturnType<typeof useGetUsersLazyQuery>;
export type GetUsersSuspenseQueryHookResult = ReturnType<typeof useGetUsersSuspenseQuery>;
export type GetUsersQueryResult = Apollo.QueryResult<GetUsersQuery, GetUsersQueryVariables>;
export const MeDocument = gql`
    query Me {
  me {
    _id
    email
    isAdmin
  }
}
    `;

/**
 * __useMeQuery__
 *
 * To run a query within a React component, call `useMeQuery` and pass it any options that fit your needs.
 * When your component renders, `useMeQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useMeQuery({
 *   variables: {
 *   },
 * });
 */
export function useMeQuery(baseOptions?: Apollo.QueryHookOptions<MeQuery, MeQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<MeQuery, MeQueryVariables>(MeDocument, options);
      }
export function useMeLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<MeQuery, MeQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<MeQuery, MeQueryVariables>(MeDocument, options);
        }
export function useMeSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<MeQuery, MeQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<MeQuery, MeQueryVariables>(MeDocument, options);
        }
export type MeQueryHookResult = ReturnType<typeof useMeQuery>;
export type MeLazyQueryHookResult = ReturnType<typeof useMeLazyQuery>;
export type MeSuspenseQueryHookResult = ReturnType<typeof useMeSuspenseQuery>;
export type MeQueryResult = Apollo.QueryResult<MeQuery, MeQueryVariables>;
export const UpdateUserRoleDocument = gql`
    mutation UpdateUserRole($userId: ID!, $isAdmin: Boolean!, $isSupervisor: Boolean!) {
  updateUserRole(userId: $userId, isAdmin: $isAdmin, isSupervisor: $isSupervisor) {
    _id
    isAdmin
    isSupervisor
  }
}
    `;
export type UpdateUserRoleMutationFn = Apollo.MutationFunction<UpdateUserRoleMutation, UpdateUserRoleMutationVariables>;

/**
 * __useUpdateUserRoleMutation__
 *
 * To run a mutation, you first call `useUpdateUserRoleMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateUserRoleMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateUserRoleMutation, { data, loading, error }] = useUpdateUserRoleMutation({
 *   variables: {
 *      userId: // value for 'userId'
 *      isAdmin: // value for 'isAdmin'
 *      isSupervisor: // value for 'isSupervisor'
 *   },
 * });
 */
export function useUpdateUserRoleMutation(baseOptions?: Apollo.MutationHookOptions<UpdateUserRoleMutation, UpdateUserRoleMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<UpdateUserRoleMutation, UpdateUserRoleMutationVariables>(UpdateUserRoleDocument, options);
      }
export type UpdateUserRoleMutationHookResult = ReturnType<typeof useUpdateUserRoleMutation>;
export type UpdateUserRoleMutationResult = Apollo.MutationResult<UpdateUserRoleMutation>;
export type UpdateUserRoleMutationOptions = Apollo.BaseMutationOptions<UpdateUserRoleMutation, UpdateUserRoleMutationVariables>;
export const GetWorkbookDocument = gql`
    query GetWorkbook($workbookId: ObjectId!) {
  workbook(workbookId: $workbookId) {
    _id
    name
    commonData
    sheetsCount
  }
  sheets(workbookId: $workbookId) {
    _id
  }
  me {
    _id
    email
    name
    isAdmin
  }
}
    `;

/**
 * __useGetWorkbookQuery__
 *
 * To run a query within a React component, call `useGetWorkbookQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetWorkbookQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetWorkbookQuery({
 *   variables: {
 *      workbookId: // value for 'workbookId'
 *   },
 * });
 */
export function useGetWorkbookQuery(baseOptions: Apollo.QueryHookOptions<GetWorkbookQuery, GetWorkbookQueryVariables> & ({ variables: GetWorkbookQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetWorkbookQuery, GetWorkbookQueryVariables>(GetWorkbookDocument, options);
      }
export function useGetWorkbookLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetWorkbookQuery, GetWorkbookQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetWorkbookQuery, GetWorkbookQueryVariables>(GetWorkbookDocument, options);
        }
export function useGetWorkbookSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetWorkbookQuery, GetWorkbookQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetWorkbookQuery, GetWorkbookQueryVariables>(GetWorkbookDocument, options);
        }
export type GetWorkbookQueryHookResult = ReturnType<typeof useGetWorkbookQuery>;
export type GetWorkbookLazyQueryHookResult = ReturnType<typeof useGetWorkbookLazyQuery>;
export type GetWorkbookSuspenseQueryHookResult = ReturnType<typeof useGetWorkbookSuspenseQuery>;
export type GetWorkbookQueryResult = Apollo.QueryResult<GetWorkbookQuery, GetWorkbookQueryVariables>;
export const GetWorkbookAgeDistributionReportDocument = gql`
    query GetWorkbookAgeDistributionReport($workbookId: ObjectId!, $schema: String, $commonData: Data, $state: SheetState, $macroarea: String, $indirizzo: String) {
  workbookAgeDistributionReport(
    workbookId: $workbookId
    schema: $schema
    commonData: $commonData
    state: $state
    macroarea: $macroarea
    indirizzo: $indirizzo
  ) {
    schema
    items {
      age
      rows
    }
    totalRows
    mean
    variance
    classYearItems {
      classYear
      rows
    }
    unknownClassYearRows
    unknownAgeRows
  }
}
    `;

/**
 * __useGetWorkbookAgeDistributionReportQuery__
 *
 * To run a query within a React component, call `useGetWorkbookAgeDistributionReportQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetWorkbookAgeDistributionReportQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetWorkbookAgeDistributionReportQuery({
 *   variables: {
 *      workbookId: // value for 'workbookId'
 *      schema: // value for 'schema'
 *      commonData: // value for 'commonData'
 *      state: // value for 'state'
 *      macroarea: // value for 'macroarea'
 *      indirizzo: // value for 'indirizzo'
 *   },
 * });
 */
export function useGetWorkbookAgeDistributionReportQuery(baseOptions: Apollo.QueryHookOptions<GetWorkbookAgeDistributionReportQuery, GetWorkbookAgeDistributionReportQueryVariables> & ({ variables: GetWorkbookAgeDistributionReportQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetWorkbookAgeDistributionReportQuery, GetWorkbookAgeDistributionReportQueryVariables>(GetWorkbookAgeDistributionReportDocument, options);
      }
export function useGetWorkbookAgeDistributionReportLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetWorkbookAgeDistributionReportQuery, GetWorkbookAgeDistributionReportQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetWorkbookAgeDistributionReportQuery, GetWorkbookAgeDistributionReportQueryVariables>(GetWorkbookAgeDistributionReportDocument, options);
        }
export function useGetWorkbookAgeDistributionReportSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetWorkbookAgeDistributionReportQuery, GetWorkbookAgeDistributionReportQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetWorkbookAgeDistributionReportQuery, GetWorkbookAgeDistributionReportQueryVariables>(GetWorkbookAgeDistributionReportDocument, options);
        }
export type GetWorkbookAgeDistributionReportQueryHookResult = ReturnType<typeof useGetWorkbookAgeDistributionReportQuery>;
export type GetWorkbookAgeDistributionReportLazyQueryHookResult = ReturnType<typeof useGetWorkbookAgeDistributionReportLazyQuery>;
export type GetWorkbookAgeDistributionReportSuspenseQueryHookResult = ReturnType<typeof useGetWorkbookAgeDistributionReportSuspenseQuery>;
export type GetWorkbookAgeDistributionReportQueryResult = Apollo.QueryResult<GetWorkbookAgeDistributionReportQuery, GetWorkbookAgeDistributionReportQueryVariables>;
export const GetWorkbookAnomalyReportDocument = gql`
    query GetWorkbookAnomalyReport($workbookId: ObjectId!, $schema: String, $commonData: Data, $state: SheetState, $macroarea: String, $indirizzo: String, $classYear: String, $reserve: Boolean) {
  workbookAnomalyReport(
    workbookId: $workbookId
    schema: $schema
    commonData: $commonData
    state: $state
    macroarea: $macroarea
    indirizzo: $indirizzo
    classYear: $classYear
    reserve: $reserve
  ) {
    schema
    students
    mean
    blanks
    highScoreThreshold
    highScoreRate
    simulations
    districts {
      ...AnomalyIndicesFields
    }
    sheets {
      ...AnomalyIndicesFields
    }
  }
}
    ${AnomalyIndicesFieldsFragmentDoc}`;

/**
 * __useGetWorkbookAnomalyReportQuery__
 *
 * To run a query within a React component, call `useGetWorkbookAnomalyReportQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetWorkbookAnomalyReportQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetWorkbookAnomalyReportQuery({
 *   variables: {
 *      workbookId: // value for 'workbookId'
 *      schema: // value for 'schema'
 *      commonData: // value for 'commonData'
 *      state: // value for 'state'
 *      macroarea: // value for 'macroarea'
 *      indirizzo: // value for 'indirizzo'
 *      classYear: // value for 'classYear'
 *      reserve: // value for 'reserve'
 *   },
 * });
 */
export function useGetWorkbookAnomalyReportQuery(baseOptions: Apollo.QueryHookOptions<GetWorkbookAnomalyReportQuery, GetWorkbookAnomalyReportQueryVariables> & ({ variables: GetWorkbookAnomalyReportQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetWorkbookAnomalyReportQuery, GetWorkbookAnomalyReportQueryVariables>(GetWorkbookAnomalyReportDocument, options);
      }
export function useGetWorkbookAnomalyReportLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetWorkbookAnomalyReportQuery, GetWorkbookAnomalyReportQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetWorkbookAnomalyReportQuery, GetWorkbookAnomalyReportQueryVariables>(GetWorkbookAnomalyReportDocument, options);
        }
export function useGetWorkbookAnomalyReportSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetWorkbookAnomalyReportQuery, GetWorkbookAnomalyReportQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetWorkbookAnomalyReportQuery, GetWorkbookAnomalyReportQueryVariables>(GetWorkbookAnomalyReportDocument, options);
        }
export type GetWorkbookAnomalyReportQueryHookResult = ReturnType<typeof useGetWorkbookAnomalyReportQuery>;
export type GetWorkbookAnomalyReportLazyQueryHookResult = ReturnType<typeof useGetWorkbookAnomalyReportLazyQuery>;
export type GetWorkbookAnomalyReportSuspenseQueryHookResult = ReturnType<typeof useGetWorkbookAnomalyReportSuspenseQuery>;
export type GetWorkbookAnomalyReportQueryResult = Apollo.QueryResult<GetWorkbookAnomalyReportQuery, GetWorkbookAnomalyReportQueryVariables>;
export const UpdateWorkbookDocument = gql`
    mutation UpdateWorkbook($_id: ObjectId!, $commonData: Data) {
  updateWorkbook(_id: $_id, commonData: $commonData)
}
    `;
export type UpdateWorkbookMutationFn = Apollo.MutationFunction<UpdateWorkbookMutation, UpdateWorkbookMutationVariables>;

/**
 * __useUpdateWorkbookMutation__
 *
 * To run a mutation, you first call `useUpdateWorkbookMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useUpdateWorkbookMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [updateWorkbookMutation, { data, loading, error }] = useUpdateWorkbookMutation({
 *   variables: {
 *      _id: // value for '_id'
 *      commonData: // value for 'commonData'
 *   },
 * });
 */
export function useUpdateWorkbookMutation(baseOptions?: Apollo.MutationHookOptions<UpdateWorkbookMutation, UpdateWorkbookMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<UpdateWorkbookMutation, UpdateWorkbookMutationVariables>(UpdateWorkbookDocument, options);
      }
export type UpdateWorkbookMutationHookResult = ReturnType<typeof useUpdateWorkbookMutation>;
export type UpdateWorkbookMutationResult = Apollo.MutationResult<UpdateWorkbookMutation>;
export type UpdateWorkbookMutationOptions = Apollo.BaseMutationOptions<UpdateWorkbookMutation, UpdateWorkbookMutationVariables>;
export const RenameWorkbookDocument = gql`
    mutation RenameWorkbook($_id: ObjectId!, $name: String!) {
  updateWorkbook(_id: $_id, name: $name)
}
    `;
export type RenameWorkbookMutationFn = Apollo.MutationFunction<RenameWorkbookMutation, RenameWorkbookMutationVariables>;

/**
 * __useRenameWorkbookMutation__
 *
 * To run a mutation, you first call `useRenameWorkbookMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRenameWorkbookMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [renameWorkbookMutation, { data, loading, error }] = useRenameWorkbookMutation({
 *   variables: {
 *      _id: // value for '_id'
 *      name: // value for 'name'
 *   },
 * });
 */
export function useRenameWorkbookMutation(baseOptions?: Apollo.MutationHookOptions<RenameWorkbookMutation, RenameWorkbookMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<RenameWorkbookMutation, RenameWorkbookMutationVariables>(RenameWorkbookDocument, options);
      }
export type RenameWorkbookMutationHookResult = ReturnType<typeof useRenameWorkbookMutation>;
export type RenameWorkbookMutationResult = Apollo.MutationResult<RenameWorkbookMutation>;
export type RenameWorkbookMutationOptions = Apollo.BaseMutationOptions<RenameWorkbookMutation, RenameWorkbookMutationVariables>;
export const GetWorkbookDistributionReportDocument = gql`
    query GetWorkbookDistributionReport($workbookId: ObjectId!, $schema: String, $commonData: Data, $state: SheetState, $macroarea: String, $indirizzo: String, $classYear: String, $reserve: Boolean) {
  workbookDistributionReport(
    workbookId: $workbookId
    schema: $schema
    commonData: $commonData
    state: $state
    macroarea: $macroarea
    indirizzo: $indirizzo
    classYear: $classYear
    reserve: $reserve
  ) {
    schema
    totalStudents
    scoreDistribution {
      score
      count
    }
    mean
    variance
  }
}
    `;

/**
 * __useGetWorkbookDistributionReportQuery__
 *
 * To run a query within a React component, call `useGetWorkbookDistributionReportQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetWorkbookDistributionReportQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetWorkbookDistributionReportQuery({
 *   variables: {
 *      workbookId: // value for 'workbookId'
 *      schema: // value for 'schema'
 *      commonData: // value for 'commonData'
 *      state: // value for 'state'
 *      macroarea: // value for 'macroarea'
 *      indirizzo: // value for 'indirizzo'
 *      classYear: // value for 'classYear'
 *      reserve: // value for 'reserve'
 *   },
 * });
 */
export function useGetWorkbookDistributionReportQuery(baseOptions: Apollo.QueryHookOptions<GetWorkbookDistributionReportQuery, GetWorkbookDistributionReportQueryVariables> & ({ variables: GetWorkbookDistributionReportQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetWorkbookDistributionReportQuery, GetWorkbookDistributionReportQueryVariables>(GetWorkbookDistributionReportDocument, options);
      }
export function useGetWorkbookDistributionReportLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetWorkbookDistributionReportQuery, GetWorkbookDistributionReportQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetWorkbookDistributionReportQuery, GetWorkbookDistributionReportQueryVariables>(GetWorkbookDistributionReportDocument, options);
        }
export function useGetWorkbookDistributionReportSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetWorkbookDistributionReportQuery, GetWorkbookDistributionReportQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetWorkbookDistributionReportQuery, GetWorkbookDistributionReportQueryVariables>(GetWorkbookDistributionReportDocument, options);
        }
export type GetWorkbookDistributionReportQueryHookResult = ReturnType<typeof useGetWorkbookDistributionReportQuery>;
export type GetWorkbookDistributionReportLazyQueryHookResult = ReturnType<typeof useGetWorkbookDistributionReportLazyQuery>;
export type GetWorkbookDistributionReportSuspenseQueryHookResult = ReturnType<typeof useGetWorkbookDistributionReportSuspenseQuery>;
export type GetWorkbookDistributionReportQueryResult = Apollo.QueryResult<GetWorkbookDistributionReportQuery, GetWorkbookDistributionReportQueryVariables>;
export const GetWorkbookExerciseReportDocument = gql`
    query GetWorkbookExerciseReport($workbookId: ObjectId!, $schema: String, $commonData: Data, $state: SheetState, $macroarea: String, $indirizzo: String, $classYear: String, $reserve: Boolean) {
  workbookExerciseReport(
    workbookId: $workbookId
    schema: $schema
    commonData: $commonData
    state: $state
    macroarea: $macroarea
    indirizzo: $indirizzo
    classYear: $classYear
    reserve: $reserve
  ) {
    schema
    totalStudents
    exerciseDistribution {
      exercise
      correct
      wrong
      empty
      invalid
      correct_answer
      answers {
        answer
        count
      }
    }
  }
}
    `;

/**
 * __useGetWorkbookExerciseReportQuery__
 *
 * To run a query within a React component, call `useGetWorkbookExerciseReportQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetWorkbookExerciseReportQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetWorkbookExerciseReportQuery({
 *   variables: {
 *      workbookId: // value for 'workbookId'
 *      schema: // value for 'schema'
 *      commonData: // value for 'commonData'
 *      state: // value for 'state'
 *      macroarea: // value for 'macroarea'
 *      indirizzo: // value for 'indirizzo'
 *      classYear: // value for 'classYear'
 *      reserve: // value for 'reserve'
 *   },
 * });
 */
export function useGetWorkbookExerciseReportQuery(baseOptions: Apollo.QueryHookOptions<GetWorkbookExerciseReportQuery, GetWorkbookExerciseReportQueryVariables> & ({ variables: GetWorkbookExerciseReportQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetWorkbookExerciseReportQuery, GetWorkbookExerciseReportQueryVariables>(GetWorkbookExerciseReportDocument, options);
      }
export function useGetWorkbookExerciseReportLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetWorkbookExerciseReportQuery, GetWorkbookExerciseReportQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetWorkbookExerciseReportQuery, GetWorkbookExerciseReportQueryVariables>(GetWorkbookExerciseReportDocument, options);
        }
export function useGetWorkbookExerciseReportSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetWorkbookExerciseReportQuery, GetWorkbookExerciseReportQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetWorkbookExerciseReportQuery, GetWorkbookExerciseReportQueryVariables>(GetWorkbookExerciseReportDocument, options);
        }
export type GetWorkbookExerciseReportQueryHookResult = ReturnType<typeof useGetWorkbookExerciseReportQuery>;
export type GetWorkbookExerciseReportLazyQueryHookResult = ReturnType<typeof useGetWorkbookExerciseReportLazyQuery>;
export type GetWorkbookExerciseReportSuspenseQueryHookResult = ReturnType<typeof useGetWorkbookExerciseReportSuspenseQuery>;
export type GetWorkbookExerciseReportQueryResult = Apollo.QueryResult<GetWorkbookExerciseReportQuery, GetWorkbookExerciseReportQueryVariables>;
export const GetWorkbookRankingReportDocument = gql`
    query GetWorkbookRankingReport($workbookId: ObjectId!, $schema: String, $commonData: Data, $state: SheetState, $macroarea: String, $indirizzo: String, $limit: Int, $orderBy: String, $orderDirection: Int) {
  workbookRankingReport(
    workbookId: $workbookId
    schema: $schema
    commonData: $commonData
    state: $state
    macroarea: $macroarea
    indirizzo: $indirizzo
    limit: $limit
    orderBy: $orderBy
    orderDirection: $orderDirection
  ) {
    schema
    totalStudents
    ranking {
      sheetId
      sheetName
      studentName
      studentSurname
      school
      city
      district
      classYear
      classSection
      score
      rank
      rowId
      reserve
      sheet {
        commonData
      }
    }
  }
}
    `;

/**
 * __useGetWorkbookRankingReportQuery__
 *
 * To run a query within a React component, call `useGetWorkbookRankingReportQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetWorkbookRankingReportQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetWorkbookRankingReportQuery({
 *   variables: {
 *      workbookId: // value for 'workbookId'
 *      schema: // value for 'schema'
 *      commonData: // value for 'commonData'
 *      state: // value for 'state'
 *      macroarea: // value for 'macroarea'
 *      indirizzo: // value for 'indirizzo'
 *      limit: // value for 'limit'
 *      orderBy: // value for 'orderBy'
 *      orderDirection: // value for 'orderDirection'
 *   },
 * });
 */
export function useGetWorkbookRankingReportQuery(baseOptions: Apollo.QueryHookOptions<GetWorkbookRankingReportQuery, GetWorkbookRankingReportQueryVariables> & ({ variables: GetWorkbookRankingReportQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetWorkbookRankingReportQuery, GetWorkbookRankingReportQueryVariables>(GetWorkbookRankingReportDocument, options);
      }
export function useGetWorkbookRankingReportLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetWorkbookRankingReportQuery, GetWorkbookRankingReportQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetWorkbookRankingReportQuery, GetWorkbookRankingReportQueryVariables>(GetWorkbookRankingReportDocument, options);
        }
export function useGetWorkbookRankingReportSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetWorkbookRankingReportQuery, GetWorkbookRankingReportQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetWorkbookRankingReportQuery, GetWorkbookRankingReportQueryVariables>(GetWorkbookRankingReportDocument, options);
        }
export type GetWorkbookRankingReportQueryHookResult = ReturnType<typeof useGetWorkbookRankingReportQuery>;
export type GetWorkbookRankingReportLazyQueryHookResult = ReturnType<typeof useGetWorkbookRankingReportLazyQuery>;
export type GetWorkbookRankingReportSuspenseQueryHookResult = ReturnType<typeof useGetWorkbookRankingReportSuspenseQuery>;
export type GetWorkbookRankingReportQueryResult = Apollo.QueryResult<GetWorkbookRankingReportQuery, GetWorkbookRankingReportQueryVariables>;
export const GetSheetsDocument = gql`
    query GetSheets($workbookId: ObjectId) {
  sheets(workbookId: $workbookId) {
    _id
    name
    schema
    commonData
    permissions {
      email
      role
    }
    updatedAt
    nRows
    nValidRows
    nEmptyRows
    nSyncedRows
    anomalies
    nScanJobs
    nScanSheetJobs
    closed
    locked
  }
}
    `;

/**
 * __useGetSheetsQuery__
 *
 * To run a query within a React component, call `useGetSheetsQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetSheetsQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetSheetsQuery({
 *   variables: {
 *      workbookId: // value for 'workbookId'
 *   },
 * });
 */
export function useGetSheetsQuery(baseOptions?: Apollo.QueryHookOptions<GetSheetsQuery, GetSheetsQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetSheetsQuery, GetSheetsQueryVariables>(GetSheetsDocument, options);
      }
export function useGetSheetsLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetSheetsQuery, GetSheetsQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetSheetsQuery, GetSheetsQueryVariables>(GetSheetsDocument, options);
        }
export function useGetSheetsSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetSheetsQuery, GetSheetsQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetSheetsQuery, GetSheetsQueryVariables>(GetSheetsDocument, options);
        }
export type GetSheetsQueryHookResult = ReturnType<typeof useGetSheetsQuery>;
export type GetSheetsLazyQueryHookResult = ReturnType<typeof useGetSheetsLazyQuery>;
export type GetSheetsSuspenseQueryHookResult = ReturnType<typeof useGetSheetsSuspenseQuery>;
export type GetSheetsQueryResult = Apollo.QueryResult<GetSheetsQuery, GetSheetsQueryVariables>;
export const GetWorkbookTimeDistributionReportDocument = gql`
    query GetWorkbookTimeDistributionReport($workbookId: ObjectId!, $schema: String, $commonData: Data, $state: SheetState, $macroarea: String, $indirizzo: String) {
  workbookTimeDistributionReport(
    workbookId: $workbookId
    schema: $schema
    commonData: $commonData
    state: $state
    macroarea: $macroarea
    indirizzo: $indirizzo
  ) {
    schema
    timeDistribution {
      hour
      rows
      validRows
      cumulativeRows
      cumulativeValidRows
      closedSheets
      cumulativeClosedSheets
    }
  }
}
    `;

/**
 * __useGetWorkbookTimeDistributionReportQuery__
 *
 * To run a query within a React component, call `useGetWorkbookTimeDistributionReportQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetWorkbookTimeDistributionReportQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetWorkbookTimeDistributionReportQuery({
 *   variables: {
 *      workbookId: // value for 'workbookId'
 *      schema: // value for 'schema'
 *      commonData: // value for 'commonData'
 *      state: // value for 'state'
 *      macroarea: // value for 'macroarea'
 *      indirizzo: // value for 'indirizzo'
 *   },
 * });
 */
export function useGetWorkbookTimeDistributionReportQuery(baseOptions: Apollo.QueryHookOptions<GetWorkbookTimeDistributionReportQuery, GetWorkbookTimeDistributionReportQueryVariables> & ({ variables: GetWorkbookTimeDistributionReportQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetWorkbookTimeDistributionReportQuery, GetWorkbookTimeDistributionReportQueryVariables>(GetWorkbookTimeDistributionReportDocument, options);
      }
export function useGetWorkbookTimeDistributionReportLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetWorkbookTimeDistributionReportQuery, GetWorkbookTimeDistributionReportQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetWorkbookTimeDistributionReportQuery, GetWorkbookTimeDistributionReportQueryVariables>(GetWorkbookTimeDistributionReportDocument, options);
        }
export function useGetWorkbookTimeDistributionReportSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetWorkbookTimeDistributionReportQuery, GetWorkbookTimeDistributionReportQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetWorkbookTimeDistributionReportQuery, GetWorkbookTimeDistributionReportQueryVariables>(GetWorkbookTimeDistributionReportDocument, options);
        }
export type GetWorkbookTimeDistributionReportQueryHookResult = ReturnType<typeof useGetWorkbookTimeDistributionReportQuery>;
export type GetWorkbookTimeDistributionReportLazyQueryHookResult = ReturnType<typeof useGetWorkbookTimeDistributionReportLazyQuery>;
export type GetWorkbookTimeDistributionReportSuspenseQueryHookResult = ReturnType<typeof useGetWorkbookTimeDistributionReportSuspenseQuery>;
export type GetWorkbookTimeDistributionReportQueryResult = Apollo.QueryResult<GetWorkbookTimeDistributionReportQuery, GetWorkbookTimeDistributionReportQueryVariables>;
export const GetWorkbooksDocument = gql`
    query GetWorkbooks {
  workbooks {
    _id
    name
    sheetsCount
  }
}
    `;

/**
 * __useGetWorkbooksQuery__
 *
 * To run a query within a React component, call `useGetWorkbooksQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetWorkbooksQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetWorkbooksQuery({
 *   variables: {
 *   },
 * });
 */
export function useGetWorkbooksQuery(baseOptions?: Apollo.QueryHookOptions<GetWorkbooksQuery, GetWorkbooksQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetWorkbooksQuery, GetWorkbooksQueryVariables>(GetWorkbooksDocument, options);
      }
export function useGetWorkbooksLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetWorkbooksQuery, GetWorkbooksQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetWorkbooksQuery, GetWorkbooksQueryVariables>(GetWorkbooksDocument, options);
        }
export function useGetWorkbooksSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetWorkbooksQuery, GetWorkbooksQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetWorkbooksQuery, GetWorkbooksQueryVariables>(GetWorkbooksDocument, options);
        }
export type GetWorkbooksQueryHookResult = ReturnType<typeof useGetWorkbooksQuery>;
export type GetWorkbooksLazyQueryHookResult = ReturnType<typeof useGetWorkbooksLazyQuery>;
export type GetWorkbooksSuspenseQueryHookResult = ReturnType<typeof useGetWorkbooksSuspenseQuery>;
export type GetWorkbooksQueryResult = Apollo.QueryResult<GetWorkbooksQuery, GetWorkbooksQueryVariables>;
export const AddWorkbookDocument = gql`
    mutation AddWorkbook($name: String!) {
  addWorkbook(name: $name) {
    _id
    name
  }
}
    `;
export type AddWorkbookMutationFn = Apollo.MutationFunction<AddWorkbookMutation, AddWorkbookMutationVariables>;

/**
 * __useAddWorkbookMutation__
 *
 * To run a mutation, you first call `useAddWorkbookMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useAddWorkbookMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [addWorkbookMutation, { data, loading, error }] = useAddWorkbookMutation({
 *   variables: {
 *      name: // value for 'name'
 *   },
 * });
 */
export function useAddWorkbookMutation(baseOptions?: Apollo.MutationHookOptions<AddWorkbookMutation, AddWorkbookMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<AddWorkbookMutation, AddWorkbookMutationVariables>(AddWorkbookDocument, options);
      }
export type AddWorkbookMutationHookResult = ReturnType<typeof useAddWorkbookMutation>;
export type AddWorkbookMutationResult = Apollo.MutationResult<AddWorkbookMutation>;
export type AddWorkbookMutationOptions = Apollo.BaseMutationOptions<AddWorkbookMutation, AddWorkbookMutationVariables>;
export const WorkerFilesDocument = gql`
    query WorkerFiles {
  workerFiles {
    areas {
      area
      label
      kind
      available
    }
    groups {
      kind
      jobId
      jobExists
      sheetId
      sheetName
      workbookId
      workbookName
      status
      timestamp
      fileCount
      totalSize
      folders
      lastModified
    }
  }
}
    `;

/**
 * __useWorkerFilesQuery__
 *
 * To run a query within a React component, call `useWorkerFilesQuery` and pass it any options that fit your needs.
 * When your component renders, `useWorkerFilesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useWorkerFilesQuery({
 *   variables: {
 *   },
 * });
 */
export function useWorkerFilesQuery(baseOptions?: Apollo.QueryHookOptions<WorkerFilesQuery, WorkerFilesQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<WorkerFilesQuery, WorkerFilesQueryVariables>(WorkerFilesDocument, options);
      }
export function useWorkerFilesLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<WorkerFilesQuery, WorkerFilesQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<WorkerFilesQuery, WorkerFilesQueryVariables>(WorkerFilesDocument, options);
        }
export function useWorkerFilesSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<WorkerFilesQuery, WorkerFilesQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<WorkerFilesQuery, WorkerFilesQueryVariables>(WorkerFilesDocument, options);
        }
export type WorkerFilesQueryHookResult = ReturnType<typeof useWorkerFilesQuery>;
export type WorkerFilesLazyQueryHookResult = ReturnType<typeof useWorkerFilesLazyQuery>;
export type WorkerFilesSuspenseQueryHookResult = ReturnType<typeof useWorkerFilesSuspenseQuery>;
export type WorkerFilesQueryResult = Apollo.QueryResult<WorkerFilesQuery, WorkerFilesQueryVariables>;
export const WorkerFileGroupFilesDocument = gql`
    query WorkerFileGroupFiles($kind: String!, $jobId: ObjectId) {
  workerFileGroupFiles(kind: $kind, jobId: $jobId) {
    area
    path
    folder
    size
    modifiedAt
  }
}
    `;

/**
 * __useWorkerFileGroupFilesQuery__
 *
 * To run a query within a React component, call `useWorkerFileGroupFilesQuery` and pass it any options that fit your needs.
 * When your component renders, `useWorkerFileGroupFilesQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useWorkerFileGroupFilesQuery({
 *   variables: {
 *      kind: // value for 'kind'
 *      jobId: // value for 'jobId'
 *   },
 * });
 */
export function useWorkerFileGroupFilesQuery(baseOptions: Apollo.QueryHookOptions<WorkerFileGroupFilesQuery, WorkerFileGroupFilesQueryVariables> & ({ variables: WorkerFileGroupFilesQueryVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<WorkerFileGroupFilesQuery, WorkerFileGroupFilesQueryVariables>(WorkerFileGroupFilesDocument, options);
      }
export function useWorkerFileGroupFilesLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<WorkerFileGroupFilesQuery, WorkerFileGroupFilesQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<WorkerFileGroupFilesQuery, WorkerFileGroupFilesQueryVariables>(WorkerFileGroupFilesDocument, options);
        }
export function useWorkerFileGroupFilesSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<WorkerFileGroupFilesQuery, WorkerFileGroupFilesQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<WorkerFileGroupFilesQuery, WorkerFileGroupFilesQueryVariables>(WorkerFileGroupFilesDocument, options);
        }
export type WorkerFileGroupFilesQueryHookResult = ReturnType<typeof useWorkerFileGroupFilesQuery>;
export type WorkerFileGroupFilesLazyQueryHookResult = ReturnType<typeof useWorkerFileGroupFilesLazyQuery>;
export type WorkerFileGroupFilesSuspenseQueryHookResult = ReturnType<typeof useWorkerFileGroupFilesSuspenseQuery>;
export type WorkerFileGroupFilesQueryResult = Apollo.QueryResult<WorkerFileGroupFilesQuery, WorkerFileGroupFilesQueryVariables>;
export const DeleteWorkerFilesDocument = gql`
    mutation DeleteWorkerFiles($files: [WorkerFileInput!]!) {
  deleteWorkerFiles(files: $files) {
    deleted
    failed {
      area
      path
      reason
    }
  }
}
    `;
export type DeleteWorkerFilesMutationFn = Apollo.MutationFunction<DeleteWorkerFilesMutation, DeleteWorkerFilesMutationVariables>;

/**
 * __useDeleteWorkerFilesMutation__
 *
 * To run a mutation, you first call `useDeleteWorkerFilesMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteWorkerFilesMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteWorkerFilesMutation, { data, loading, error }] = useDeleteWorkerFilesMutation({
 *   variables: {
 *      files: // value for 'files'
 *   },
 * });
 */
export function useDeleteWorkerFilesMutation(baseOptions?: Apollo.MutationHookOptions<DeleteWorkerFilesMutation, DeleteWorkerFilesMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<DeleteWorkerFilesMutation, DeleteWorkerFilesMutationVariables>(DeleteWorkerFilesDocument, options);
      }
export type DeleteWorkerFilesMutationHookResult = ReturnType<typeof useDeleteWorkerFilesMutation>;
export type DeleteWorkerFilesMutationResult = Apollo.MutationResult<DeleteWorkerFilesMutation>;
export type DeleteWorkerFilesMutationOptions = Apollo.BaseMutationOptions<DeleteWorkerFilesMutation, DeleteWorkerFilesMutationVariables>;
export const DeleteWorkerFileGroupDocument = gql`
    mutation DeleteWorkerFileGroup($kind: String!, $jobId: ObjectId) {
  deleteWorkerFileGroup(kind: $kind, jobId: $jobId) {
    deleted
    failed {
      area
      path
      reason
    }
  }
}
    `;
export type DeleteWorkerFileGroupMutationFn = Apollo.MutationFunction<DeleteWorkerFileGroupMutation, DeleteWorkerFileGroupMutationVariables>;

/**
 * __useDeleteWorkerFileGroupMutation__
 *
 * To run a mutation, you first call `useDeleteWorkerFileGroupMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteWorkerFileGroupMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteWorkerFileGroupMutation, { data, loading, error }] = useDeleteWorkerFileGroupMutation({
 *   variables: {
 *      kind: // value for 'kind'
 *      jobId: // value for 'jobId'
 *   },
 * });
 */
export function useDeleteWorkerFileGroupMutation(baseOptions?: Apollo.MutationHookOptions<DeleteWorkerFileGroupMutation, DeleteWorkerFileGroupMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<DeleteWorkerFileGroupMutation, DeleteWorkerFileGroupMutationVariables>(DeleteWorkerFileGroupDocument, options);
      }
export type DeleteWorkerFileGroupMutationHookResult = ReturnType<typeof useDeleteWorkerFileGroupMutation>;
export type DeleteWorkerFileGroupMutationResult = Apollo.MutationResult<DeleteWorkerFileGroupMutation>;
export type DeleteWorkerFileGroupMutationOptions = Apollo.BaseMutationOptions<DeleteWorkerFileGroupMutation, DeleteWorkerFileGroupMutationVariables>;
export const WorkbookUpdatedDocument = gql`
    subscription WorkbookUpdated($workbookId: ObjectId!) {
  workbookUpdated(workbookId: $workbookId)
}
    `;

/**
 * __useWorkbookUpdatedSubscription__
 *
 * To run a query within a React component, call `useWorkbookUpdatedSubscription` and pass it any options that fit your needs.
 * When your component renders, `useWorkbookUpdatedSubscription` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the subscription, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useWorkbookUpdatedSubscription({
 *   variables: {
 *      workbookId: // value for 'workbookId'
 *   },
 * });
 */
export function useWorkbookUpdatedSubscription(baseOptions: Apollo.SubscriptionHookOptions<WorkbookUpdatedSubscription, WorkbookUpdatedSubscriptionVariables> & ({ variables: WorkbookUpdatedSubscriptionVariables; skip?: boolean; } | { skip: boolean; }) ) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useSubscription<WorkbookUpdatedSubscription, WorkbookUpdatedSubscriptionVariables>(WorkbookUpdatedDocument, options);
      }
export type WorkbookUpdatedSubscriptionHookResult = ReturnType<typeof useWorkbookUpdatedSubscription>;
export type WorkbookUpdatedSubscriptionResult = Apollo.SubscriptionResult<WorkbookUpdatedSubscription>;
export const OlimanagerBulkUpdateResultsDocument = gql`
    mutation OlimanagerBulkUpdateResults($rowIds: [ObjectId!], $sheetIds: [ObjectId!]) {
  olimanagerBulkUpdateResults(rowIds: $rowIds, sheetIds: $sheetIds)
}
    `;
export type OlimanagerBulkUpdateResultsMutationFn = Apollo.MutationFunction<OlimanagerBulkUpdateResultsMutation, OlimanagerBulkUpdateResultsMutationVariables>;

/**
 * __useOlimanagerBulkUpdateResultsMutation__
 *
 * To run a mutation, you first call `useOlimanagerBulkUpdateResultsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useOlimanagerBulkUpdateResultsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [olimanagerBulkUpdateResultsMutation, { data, loading, error }] = useOlimanagerBulkUpdateResultsMutation({
 *   variables: {
 *      rowIds: // value for 'rowIds'
 *      sheetIds: // value for 'sheetIds'
 *   },
 * });
 */
export function useOlimanagerBulkUpdateResultsMutation(baseOptions?: Apollo.MutationHookOptions<OlimanagerBulkUpdateResultsMutation, OlimanagerBulkUpdateResultsMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<OlimanagerBulkUpdateResultsMutation, OlimanagerBulkUpdateResultsMutationVariables>(OlimanagerBulkUpdateResultsDocument, options);
      }
export type OlimanagerBulkUpdateResultsMutationHookResult = ReturnType<typeof useOlimanagerBulkUpdateResultsMutation>;
export type OlimanagerBulkUpdateResultsMutationResult = Apollo.MutationResult<OlimanagerBulkUpdateResultsMutation>;
export type OlimanagerBulkUpdateResultsMutationOptions = Apollo.BaseMutationOptions<OlimanagerBulkUpdateResultsMutation, OlimanagerBulkUpdateResultsMutationVariables>;
export const OlimanagerCreateParticipantDocument = gql`
    mutation OlimanagerCreateParticipant($rowIds: [ObjectId!], $sheetIds: [ObjectId!]) {
  olimanagerCreateParticipant(rowIds: $rowIds, sheetIds: $sheetIds) {
    success
    error
    participantId
  }
}
    `;
export type OlimanagerCreateParticipantMutationFn = Apollo.MutationFunction<OlimanagerCreateParticipantMutation, OlimanagerCreateParticipantMutationVariables>;

/**
 * __useOlimanagerCreateParticipantMutation__
 *
 * To run a mutation, you first call `useOlimanagerCreateParticipantMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useOlimanagerCreateParticipantMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [olimanagerCreateParticipantMutation, { data, loading, error }] = useOlimanagerCreateParticipantMutation({
 *   variables: {
 *      rowIds: // value for 'rowIds'
 *      sheetIds: // value for 'sheetIds'
 *   },
 * });
 */
export function useOlimanagerCreateParticipantMutation(baseOptions?: Apollo.MutationHookOptions<OlimanagerCreateParticipantMutation, OlimanagerCreateParticipantMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<OlimanagerCreateParticipantMutation, OlimanagerCreateParticipantMutationVariables>(OlimanagerCreateParticipantDocument, options);
      }
export type OlimanagerCreateParticipantMutationHookResult = ReturnType<typeof useOlimanagerCreateParticipantMutation>;
export type OlimanagerCreateParticipantMutationResult = Apollo.MutationResult<OlimanagerCreateParticipantMutation>;
export type OlimanagerCreateParticipantMutationOptions = Apollo.BaseMutationOptions<OlimanagerCreateParticipantMutation, OlimanagerCreateParticipantMutationVariables>;
export const OlimanagerUpdateExtraFieldsDocument = gql`
    mutation OlimanagerUpdateExtraFields($rowIds: [ObjectId!], $sheetIds: [ObjectId!]) {
  olimanagerUpdateExtraFields(rowIds: $rowIds, sheetIds: $sheetIds) {
    success
    skipped
    participantId
    error
  }
}
    `;
export type OlimanagerUpdateExtraFieldsMutationFn = Apollo.MutationFunction<OlimanagerUpdateExtraFieldsMutation, OlimanagerUpdateExtraFieldsMutationVariables>;

/**
 * __useOlimanagerUpdateExtraFieldsMutation__
 *
 * To run a mutation, you first call `useOlimanagerUpdateExtraFieldsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useOlimanagerUpdateExtraFieldsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [olimanagerUpdateExtraFieldsMutation, { data, loading, error }] = useOlimanagerUpdateExtraFieldsMutation({
 *   variables: {
 *      rowIds: // value for 'rowIds'
 *      sheetIds: // value for 'sheetIds'
 *   },
 * });
 */
export function useOlimanagerUpdateExtraFieldsMutation(baseOptions?: Apollo.MutationHookOptions<OlimanagerUpdateExtraFieldsMutation, OlimanagerUpdateExtraFieldsMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<OlimanagerUpdateExtraFieldsMutation, OlimanagerUpdateExtraFieldsMutationVariables>(OlimanagerUpdateExtraFieldsDocument, options);
      }
export type OlimanagerUpdateExtraFieldsMutationHookResult = ReturnType<typeof useOlimanagerUpdateExtraFieldsMutation>;
export type OlimanagerUpdateExtraFieldsMutationResult = Apollo.MutationResult<OlimanagerUpdateExtraFieldsMutation>;
export type OlimanagerUpdateExtraFieldsMutationOptions = Apollo.BaseMutationOptions<OlimanagerUpdateExtraFieldsMutation, OlimanagerUpdateExtraFieldsMutationVariables>;
export const RequestScanSheetGenerationDocument = gql`
    mutation RequestScanSheetGeneration($sheetId: ObjectId!, $selectedRowIds: [ObjectId!], $order: ScanSheetOrder) {
  requestScanSheetGeneration(
    sheetId: $sheetId
    selectedRowIds: $selectedRowIds
    order: $order
  )
}
    `;
export type RequestScanSheetGenerationMutationFn = Apollo.MutationFunction<RequestScanSheetGenerationMutation, RequestScanSheetGenerationMutationVariables>;

/**
 * __useRequestScanSheetGenerationMutation__
 *
 * To run a mutation, you first call `useRequestScanSheetGenerationMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRequestScanSheetGenerationMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [requestScanSheetGenerationMutation, { data, loading, error }] = useRequestScanSheetGenerationMutation({
 *   variables: {
 *      sheetId: // value for 'sheetId'
 *      selectedRowIds: // value for 'selectedRowIds'
 *      order: // value for 'order'
 *   },
 * });
 */
export function useRequestScanSheetGenerationMutation(baseOptions?: Apollo.MutationHookOptions<RequestScanSheetGenerationMutation, RequestScanSheetGenerationMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<RequestScanSheetGenerationMutation, RequestScanSheetGenerationMutationVariables>(RequestScanSheetGenerationDocument, options);
      }
export type RequestScanSheetGenerationMutationHookResult = ReturnType<typeof useRequestScanSheetGenerationMutation>;
export type RequestScanSheetGenerationMutationResult = Apollo.MutationResult<RequestScanSheetGenerationMutation>;
export type RequestScanSheetGenerationMutationOptions = Apollo.BaseMutationOptions<RequestScanSheetGenerationMutation, RequestScanSheetGenerationMutationVariables>;
export const CreateSheetsDocument = gql`
    mutation CreateSheets($sheetId: ObjectId!, $rowIds: [ObjectId!]) {
  createSheets(sheetId: $sheetId, rowIds: $rowIds)
}
    `;
export type CreateSheetsMutationFn = Apollo.MutationFunction<CreateSheetsMutation, CreateSheetsMutationVariables>;

/**
 * __useCreateSheetsMutation__
 *
 * To run a mutation, you first call `useCreateSheetsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useCreateSheetsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [createSheetsMutation, { data, loading, error }] = useCreateSheetsMutation({
 *   variables: {
 *      sheetId: // value for 'sheetId'
 *      rowIds: // value for 'rowIds'
 *   },
 * });
 */
export function useCreateSheetsMutation(baseOptions?: Apollo.MutationHookOptions<CreateSheetsMutation, CreateSheetsMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<CreateSheetsMutation, CreateSheetsMutationVariables>(CreateSheetsDocument, options);
      }
export type CreateSheetsMutationHookResult = ReturnType<typeof useCreateSheetsMutation>;
export type CreateSheetsMutationResult = Apollo.MutationResult<CreateSheetsMutation>;
export type CreateSheetsMutationOptions = Apollo.BaseMutationOptions<CreateSheetsMutation, CreateSheetsMutationVariables>;
export const DeleteSheetsDocument = gql`
    mutation DeleteSheets($ids: [ObjectId!]!) {
  deleteSheets(ids: $ids)
}
    `;
export type DeleteSheetsMutationFn = Apollo.MutationFunction<DeleteSheetsMutation, DeleteSheetsMutationVariables>;

/**
 * __useDeleteSheetsMutation__
 *
 * To run a mutation, you first call `useDeleteSheetsMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useDeleteSheetsMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [deleteSheetsMutation, { data, loading, error }] = useDeleteSheetsMutation({
 *   variables: {
 *      ids: // value for 'ids'
 *   },
 * });
 */
export function useDeleteSheetsMutation(baseOptions?: Apollo.MutationHookOptions<DeleteSheetsMutation, DeleteSheetsMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<DeleteSheetsMutation, DeleteSheetsMutationVariables>(DeleteSheetsDocument, options);
      }
export type DeleteSheetsMutationHookResult = ReturnType<typeof useDeleteSheetsMutation>;
export type DeleteSheetsMutationResult = Apollo.MutationResult<DeleteSheetsMutation>;
export type DeleteSheetsMutationOptions = Apollo.BaseMutationOptions<DeleteSheetsMutation, DeleteSheetsMutationVariables>;
export const RequestOlimanagerCheckDocument = gql`
    mutation RequestOlimanagerCheck($rowIds: [ObjectId!], $sheetIds: [ObjectId!]) {
  requestOlimanagerCheck(rowIds: $rowIds, sheetIds: $sheetIds) {
    _id
    operation
    status
    totalRows
    succeededRows
    failedRows
  }
}
    `;
export type RequestOlimanagerCheckMutationFn = Apollo.MutationFunction<RequestOlimanagerCheckMutation, RequestOlimanagerCheckMutationVariables>;

/**
 * __useRequestOlimanagerCheckMutation__
 *
 * To run a mutation, you first call `useRequestOlimanagerCheckMutation` within a React component and pass it any options that fit your needs.
 * When your component renders, `useRequestOlimanagerCheckMutation` returns a tuple that includes:
 * - A mutate function that you can call at any time to execute the mutation
 * - An object with fields that represent the current status of the mutation's execution
 *
 * @param baseOptions options that will be passed into the mutation, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options-2;
 *
 * @example
 * const [requestOlimanagerCheckMutation, { data, loading, error }] = useRequestOlimanagerCheckMutation({
 *   variables: {
 *      rowIds: // value for 'rowIds'
 *      sheetIds: // value for 'sheetIds'
 *   },
 * });
 */
export function useRequestOlimanagerCheckMutation(baseOptions?: Apollo.MutationHookOptions<RequestOlimanagerCheckMutation, RequestOlimanagerCheckMutationVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useMutation<RequestOlimanagerCheckMutation, RequestOlimanagerCheckMutationVariables>(RequestOlimanagerCheckDocument, options);
      }
export type RequestOlimanagerCheckMutationHookResult = ReturnType<typeof useRequestOlimanagerCheckMutation>;
export type RequestOlimanagerCheckMutationResult = Apollo.MutationResult<RequestOlimanagerCheckMutation>;
export type RequestOlimanagerCheckMutationOptions = Apollo.BaseMutationOptions<RequestOlimanagerCheckMutation, RequestOlimanagerCheckMutationVariables>;
export const GetProfileDocument = gql`
    query GetProfile {
  me {
    _id
    isAdmin
    isSupervisor
    email
    name
  }
}
    `;

/**
 * __useGetProfileQuery__
 *
 * To run a query within a React component, call `useGetProfileQuery` and pass it any options that fit your needs.
 * When your component renders, `useGetProfileQuery` returns an object from Apollo Client that contains loading, error, and data properties
 * you can use to render your UI.
 *
 * @param baseOptions options that will be passed into the query, supported options are listed on: https://www.apollographql.com/docs/react/api/react-hooks/#options;
 *
 * @example
 * const { data, loading, error } = useGetProfileQuery({
 *   variables: {
 *   },
 * });
 */
export function useGetProfileQuery(baseOptions?: Apollo.QueryHookOptions<GetProfileQuery, GetProfileQueryVariables>) {
        const options = {...defaultOptions, ...baseOptions}
        return Apollo.useQuery<GetProfileQuery, GetProfileQueryVariables>(GetProfileDocument, options);
      }
export function useGetProfileLazyQuery(baseOptions?: Apollo.LazyQueryHookOptions<GetProfileQuery, GetProfileQueryVariables>) {
          const options = {...defaultOptions, ...baseOptions}
          return Apollo.useLazyQuery<GetProfileQuery, GetProfileQueryVariables>(GetProfileDocument, options);
        }
export function useGetProfileSuspenseQuery(baseOptions?: Apollo.SkipToken | Apollo.SuspenseQueryHookOptions<GetProfileQuery, GetProfileQueryVariables>) {
          const options = baseOptions === Apollo.skipToken ? baseOptions : {...defaultOptions, ...baseOptions}
          return Apollo.useSuspenseQuery<GetProfileQuery, GetProfileQueryVariables>(GetProfileDocument, options);
        }
export type GetProfileQueryHookResult = ReturnType<typeof useGetProfileQuery>;
export type GetProfileLazyQueryHookResult = ReturnType<typeof useGetProfileLazyQuery>;
export type GetProfileSuspenseQueryHookResult = ReturnType<typeof useGetProfileSuspenseQuery>;
export type GetProfileQueryResult = Apollo.QueryResult<GetProfileQuery, GetProfileQueryVariables>;


export type ResolverTypeWrapper<T> = Promise<T> | T;


export type ResolverWithResolve<TResult, TParent, TContext, TArgs> = {
  resolve: ResolverFn<TResult, TParent, TContext, TArgs>;
};
export type Resolver<TResult, TParent = {}, TContext = {}, TArgs = {}> = ResolverFn<TResult, TParent, TContext, TArgs> | ResolverWithResolve<TResult, TParent, TContext, TArgs>;

export type ResolverFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => Promise<TResult> | TResult;

export type SubscriptionSubscribeFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => AsyncIterable<TResult> | Promise<AsyncIterable<TResult>>;

export type SubscriptionResolveFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => TResult | Promise<TResult>;

export interface SubscriptionSubscriberObject<TResult, TKey extends string, TParent, TContext, TArgs> {
  subscribe: SubscriptionSubscribeFn<{ [key in TKey]: TResult }, TParent, TContext, TArgs>;
  resolve?: SubscriptionResolveFn<TResult, { [key in TKey]: TResult }, TContext, TArgs>;
}

export interface SubscriptionResolverObject<TResult, TParent, TContext, TArgs> {
  subscribe: SubscriptionSubscribeFn<any, TParent, TContext, TArgs>;
  resolve: SubscriptionResolveFn<TResult, any, TContext, TArgs>;
}

export type SubscriptionObject<TResult, TKey extends string, TParent, TContext, TArgs> =
  | SubscriptionSubscriberObject<TResult, TKey, TParent, TContext, TArgs>
  | SubscriptionResolverObject<TResult, TParent, TContext, TArgs>;

export type SubscriptionResolver<TResult, TKey extends string, TParent = {}, TContext = {}, TArgs = {}> =
  | ((...args: any[]) => SubscriptionObject<TResult, TKey, TParent, TContext, TArgs>)
  | SubscriptionObject<TResult, TKey, TParent, TContext, TArgs>;

export type TypeResolveFn<TTypes, TParent = {}, TContext = {}> = (
  parent: TParent,
  context: TContext,
  info: GraphQLResolveInfo
) => Maybe<TTypes> | Promise<Maybe<TTypes>>;

export type IsTypeOfResolverFn<T = {}, TContext = {}> = (obj: T, context: TContext, info: GraphQLResolveInfo) => boolean | Promise<boolean>;

export type NextResolverFn<T> = () => Promise<T>;

export type DirectiveResolverFn<TResult = {}, TParent = {}, TContext = {}, TArgs = {}> = (
  next: NextResolverFn<TResult>,
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => TResult | Promise<TResult>;



/** Mapping between all available schema types and the resolvers types */
export type ResolversTypes = {
  AgeDistributionItem: ResolverTypeWrapper<AgeDistributionItem>;
  AgeDistributionReport: ResolverTypeWrapper<AgeDistributionReport>;
  AnomalyIndices: ResolverTypeWrapper<Omit<AnomalyIndices, 'sheetId'> & { sheetId?: Maybe<ResolversTypes['ObjectId']> }>;
  AnomalyReport: ResolverTypeWrapper<AnomalyReport>;
  ApiToken: ResolverTypeWrapper<Omit<ApiToken, '_id'> & { _id: ResolversTypes['ObjectId'] }>;
  AppLogEntry: ResolverTypeWrapper<AppLogEntry>;
  AppLogs: ResolverTypeWrapper<AppLogs>;
  Boolean: ResolverTypeWrapper<Scalars['Boolean']['output']>;
  ClassYearDistributionItem: ResolverTypeWrapper<ClassYearDistributionItem>;
  Config: ResolverTypeWrapper<Config>;
  CreatedApiToken: ResolverTypeWrapper<CreatedApiToken>;
  Data: ResolverTypeWrapper<Scalars['Data']['output']>;
  DistributionReport: ResolverTypeWrapper<DistributionReport>;
  DocumentDownload: ResolverTypeWrapper<Omit<DocumentDownload, '_id' | 'fileId'> & { _id: ResolversTypes['ObjectId'], fileId: ResolversTypes['ObjectId'] }>;
  DocumentFile: ResolverTypeWrapper<Omit<DocumentFile, '_id'> & { _id: ResolversTypes['ObjectId'] }>;
  DocumentFolder: ResolverTypeWrapper<Omit<DocumentFolder, '_id'> & { _id: ResolversTypes['ObjectId'] }>;
  DocumentRule: ResolverTypeWrapper<DocumentRule>;
  DocumentRuleInput: DocumentRuleInput;
  DocumentSchool: ResolverTypeWrapper<DocumentSchool>;
  DocumentVariant: ResolverTypeWrapper<DocumentVariant>;
  ExerciseDistributionAnswers: ResolverTypeWrapper<ExerciseDistributionAnswers>;
  ExerciseDistributionItem: ResolverTypeWrapper<ExerciseDistributionItem>;
  ExerciseReport: ResolverTypeWrapper<ExerciseReport>;
  Float: ResolverTypeWrapper<Scalars['Float']['output']>;
  ID: ResolverTypeWrapper<Scalars['ID']['output']>;
  Int: ResolverTypeWrapper<Scalars['Int']['output']>;
  JSON: ResolverTypeWrapper<Scalars['JSON']['output']>;
  Mutation: ResolverTypeWrapper<{}>;
  MyDocumentFile: ResolverTypeWrapper<Omit<MyDocumentFile, '_id'> & { _id: ResolversTypes['ObjectId'] }>;
  MyDocumentFolder: ResolverTypeWrapper<Omit<MyDocumentFolder, '_id'> & { _id: ResolversTypes['ObjectId'] }>;
  MyDocumentSchool: ResolverTypeWrapper<MyDocumentSchool>;
  ObjectId: ResolverTypeWrapper<ObjectId>;
  OlifogliWorkerStatus: ResolverTypeWrapper<OlifogliWorkerStatus>;
  OlimanagerAddressBook: ResolverTypeWrapper<OlimanagerAddressBook>;
  OlimanagerAddressBookDistrict: ResolverTypeWrapper<OlimanagerAddressBookDistrict>;
  OlimanagerAddressBookSchool: ResolverTypeWrapper<OlimanagerAddressBookSchool>;
  OlimanagerAddressBookSheet: ResolverTypeWrapper<Omit<OlimanagerAddressBookSheet, '_id'> & { _id: ResolversTypes['ObjectId'] }>;
  OlimanagerContact: ResolverTypeWrapper<OlimanagerContact>;
  OlimanagerCreateResult: ResolverTypeWrapper<OlimanagerCreateResult>;
  OlimanagerImport: ResolverTypeWrapper<OlimanagerImport>;
  OlimanagerImportSheet: ResolverTypeWrapper<Omit<OlimanagerImportSheet, 'sheetId'> & { sheetId: ResolversTypes['ObjectId'] }>;
  OlimanagerJob: ResolverTypeWrapper<Omit<OlimanagerJob, '_id' | 'createdBy' | 'rowIds' | 'sheetIds'> & { _id: ResolversTypes['ObjectId'], createdBy: ResolversTypes['ObjectId'], rowIds: Array<ResolversTypes['ObjectId']>, sheetIds: Array<ResolversTypes['ObjectId']> }>;
  OlimanagerJobItem: ResolverTypeWrapper<Omit<OlimanagerJobItem, '_id' | 'jobId' | 'rowId' | 'sheetId'> & { _id: ResolversTypes['ObjectId'], jobId: ResolversTypes['ObjectId'], rowId: ResolversTypes['ObjectId'], sheetId?: Maybe<ResolversTypes['ObjectId']> }>;
  OlimanagerMyDistrict: ResolverTypeWrapper<OlimanagerMyDistrict>;
  OlimanagerMyRoles: ResolverTypeWrapper<OlimanagerMyRoles>;
  OlimanagerMySchool: ResolverTypeWrapper<OlimanagerMySchool>;
  OlimanagerResultDifference: ResolverTypeWrapper<OlimanagerResultDifference>;
  OlimanagerRowData: ResolverTypeWrapper<OlimanagerRowData>;
  OlimanagerSheetContest: ResolverTypeWrapper<OlimanagerSheetContest>;
  OlimanagerSheetEdition: ResolverTypeWrapper<OlimanagerSheetEdition>;
  OlimanagerSheetOlympiad: ResolverTypeWrapper<OlimanagerSheetOlympiad>;
  OlimanagerUpdateExtraFieldsResult: ResolverTypeWrapper<OlimanagerUpdateExtraFieldsResult>;
  OlimanagerVenueSheet: ResolverTypeWrapper<OlimanagerVenueSheet>;
  OlimanagerVenueSheetsPreview: ResolverTypeWrapper<OlimanagerVenueSheetsPreview>;
  OmrWorkerInstance: ResolverTypeWrapper<Omit<OmrWorkerInstance, 'jobId'> & { jobId?: Maybe<ResolversTypes['ObjectId']> }>;
  OmrWorkerStatus: ResolverTypeWrapper<OmrWorkerStatus>;
  OpenedDocumentFolder: ResolverTypeWrapper<Omit<OpenedDocumentFolder, '_id'> & { _id: ResolversTypes['ObjectId'] }>;
  Permission: ResolverTypeWrapper<Permission>;
  PermissionInput: PermissionInput;
  Query: ResolverTypeWrapper<{}>;
  RankingReport: ResolverTypeWrapper<RankingReport>;
  ReportEntry: ResolverTypeWrapper<Omit<ReportEntry, 'rowId' | 'sheetId'> & { rowId: ResolversTypes['ObjectId'], sheetId: ResolversTypes['ObjectId'] }>;
  ReportEntrySheet: ResolverTypeWrapper<ReportEntrySheet>;
  Row: ResolverTypeWrapper<Omit<Row, '_id'> & { _id: ResolversTypes['ObjectId'] }>;
  RowHistoryEntry: ResolverTypeWrapper<Omit<RowHistoryEntry, '_id' | 'rowId'> & { _id: ResolversTypes['ObjectId'], rowId: ResolversTypes['ObjectId'] }>;
  ScanJob: ResolverTypeWrapper<Omit<ScanJob, '_id' | 'sheetId'> & { _id: ResolversTypes['ObjectId'], sheetId: ResolversTypes['ObjectId'] }>;
  ScanMessage: ResolverTypeWrapper<ScanMessage>;
  ScanResults: ResolverTypeWrapper<Omit<ScanResults, '_id' | 'jobId'> & { _id: ResolversTypes['ObjectId'], jobId: ResolversTypes['ObjectId'] }>;
  ScanSheetJob: ResolverTypeWrapper<Omit<ScanSheetJob, '_id' | 'sheetId'> & { _id: ResolversTypes['ObjectId'], sheetId: ResolversTypes['ObjectId'] }>;
  ScanSheetOrder: ScanSheetOrder;
  ScoreDistributionItem: ResolverTypeWrapper<ScoreDistributionItem>;
  Setting: ResolverTypeWrapper<Omit<Setting, '_id'> & { _id: ResolversTypes['ObjectId'] }>;
  Sheet: ResolverTypeWrapper<Omit<Sheet, '_id'> & { _id: ResolversTypes['ObjectId'] }>;
  SheetInput: SheetInput;
  SheetState: SheetState;
  String: ResolverTypeWrapper<Scalars['String']['output']>;
  Subscription: ResolverTypeWrapper<{}>;
  TimeDistributionItem: ResolverTypeWrapper<TimeDistributionItem>;
  TimeDistributionReport: ResolverTypeWrapper<TimeDistributionReport>;
  Timestamp: ResolverTypeWrapper<Scalars['Timestamp']['output']>;
  UpdateSheetInput: UpdateSheetInput;
  User: ResolverTypeWrapper<Omit<User, '_id'> & { _id: ResolversTypes['ObjectId'] }>;
  UserCursor: ResolverTypeWrapper<UserCursor>;
  Workbook: ResolverTypeWrapper<Omit<Workbook, '_id'> & { _id?: Maybe<ResolversTypes['ObjectId']> }>;
  WorkerFile: ResolverTypeWrapper<WorkerFile>;
  WorkerFileArea: ResolverTypeWrapper<WorkerFileArea>;
  WorkerFileDeletion: ResolverTypeWrapper<WorkerFileDeletion>;
  WorkerFileFailure: ResolverTypeWrapper<WorkerFileFailure>;
  WorkerFileGroup: ResolverTypeWrapper<Omit<WorkerFileGroup, 'jobId' | 'sheetId' | 'workbookId'> & { jobId?: Maybe<ResolversTypes['ObjectId']>, sheetId?: Maybe<ResolversTypes['ObjectId']>, workbookId?: Maybe<ResolversTypes['ObjectId']> }>;
  WorkerFileInput: WorkerFileInput;
  WorkerFiles: ResolverTypeWrapper<WorkerFiles>;
};

/** Mapping between all available schema types and the resolvers parents */
export type ResolversParentTypes = {
  AgeDistributionItem: AgeDistributionItem;
  AgeDistributionReport: AgeDistributionReport;
  AnomalyIndices: Omit<AnomalyIndices, 'sheetId'> & { sheetId?: Maybe<ResolversParentTypes['ObjectId']> };
  AnomalyReport: AnomalyReport;
  ApiToken: Omit<ApiToken, '_id'> & { _id: ResolversParentTypes['ObjectId'] };
  AppLogEntry: AppLogEntry;
  AppLogs: AppLogs;
  Boolean: Scalars['Boolean']['output'];
  ClassYearDistributionItem: ClassYearDistributionItem;
  Config: Config;
  CreatedApiToken: CreatedApiToken;
  Data: Scalars['Data']['output'];
  DistributionReport: DistributionReport;
  DocumentDownload: Omit<DocumentDownload, '_id' | 'fileId'> & { _id: ResolversParentTypes['ObjectId'], fileId: ResolversParentTypes['ObjectId'] };
  DocumentFile: Omit<DocumentFile, '_id'> & { _id: ResolversParentTypes['ObjectId'] };
  DocumentFolder: Omit<DocumentFolder, '_id'> & { _id: ResolversParentTypes['ObjectId'] };
  DocumentRule: DocumentRule;
  DocumentRuleInput: DocumentRuleInput;
  DocumentSchool: DocumentSchool;
  DocumentVariant: DocumentVariant;
  ExerciseDistributionAnswers: ExerciseDistributionAnswers;
  ExerciseDistributionItem: ExerciseDistributionItem;
  ExerciseReport: ExerciseReport;
  Float: Scalars['Float']['output'];
  ID: Scalars['ID']['output'];
  Int: Scalars['Int']['output'];
  JSON: Scalars['JSON']['output'];
  Mutation: {};
  MyDocumentFile: Omit<MyDocumentFile, '_id'> & { _id: ResolversParentTypes['ObjectId'] };
  MyDocumentFolder: Omit<MyDocumentFolder, '_id'> & { _id: ResolversParentTypes['ObjectId'] };
  MyDocumentSchool: MyDocumentSchool;
  ObjectId: ObjectId;
  OlifogliWorkerStatus: OlifogliWorkerStatus;
  OlimanagerAddressBook: OlimanagerAddressBook;
  OlimanagerAddressBookDistrict: OlimanagerAddressBookDistrict;
  OlimanagerAddressBookSchool: OlimanagerAddressBookSchool;
  OlimanagerAddressBookSheet: Omit<OlimanagerAddressBookSheet, '_id'> & { _id: ResolversParentTypes['ObjectId'] };
  OlimanagerContact: OlimanagerContact;
  OlimanagerCreateResult: OlimanagerCreateResult;
  OlimanagerImport: OlimanagerImport;
  OlimanagerImportSheet: Omit<OlimanagerImportSheet, 'sheetId'> & { sheetId: ResolversParentTypes['ObjectId'] };
  OlimanagerJob: Omit<OlimanagerJob, '_id' | 'createdBy' | 'rowIds' | 'sheetIds'> & { _id: ResolversParentTypes['ObjectId'], createdBy: ResolversParentTypes['ObjectId'], rowIds: Array<ResolversParentTypes['ObjectId']>, sheetIds: Array<ResolversParentTypes['ObjectId']> };
  OlimanagerJobItem: Omit<OlimanagerJobItem, '_id' | 'jobId' | 'rowId' | 'sheetId'> & { _id: ResolversParentTypes['ObjectId'], jobId: ResolversParentTypes['ObjectId'], rowId: ResolversParentTypes['ObjectId'], sheetId?: Maybe<ResolversParentTypes['ObjectId']> };
  OlimanagerMyDistrict: OlimanagerMyDistrict;
  OlimanagerMyRoles: OlimanagerMyRoles;
  OlimanagerMySchool: OlimanagerMySchool;
  OlimanagerResultDifference: OlimanagerResultDifference;
  OlimanagerRowData: OlimanagerRowData;
  OlimanagerSheetContest: OlimanagerSheetContest;
  OlimanagerSheetEdition: OlimanagerSheetEdition;
  OlimanagerSheetOlympiad: OlimanagerSheetOlympiad;
  OlimanagerUpdateExtraFieldsResult: OlimanagerUpdateExtraFieldsResult;
  OlimanagerVenueSheet: OlimanagerVenueSheet;
  OlimanagerVenueSheetsPreview: OlimanagerVenueSheetsPreview;
  OmrWorkerInstance: Omit<OmrWorkerInstance, 'jobId'> & { jobId?: Maybe<ResolversParentTypes['ObjectId']> };
  OmrWorkerStatus: OmrWorkerStatus;
  OpenedDocumentFolder: Omit<OpenedDocumentFolder, '_id'> & { _id: ResolversParentTypes['ObjectId'] };
  Permission: Permission;
  PermissionInput: PermissionInput;
  Query: {};
  RankingReport: RankingReport;
  ReportEntry: Omit<ReportEntry, 'rowId' | 'sheetId'> & { rowId: ResolversParentTypes['ObjectId'], sheetId: ResolversParentTypes['ObjectId'] };
  ReportEntrySheet: ReportEntrySheet;
  Row: Omit<Row, '_id'> & { _id: ResolversParentTypes['ObjectId'] };
  RowHistoryEntry: Omit<RowHistoryEntry, '_id' | 'rowId'> & { _id: ResolversParentTypes['ObjectId'], rowId: ResolversParentTypes['ObjectId'] };
  ScanJob: Omit<ScanJob, '_id' | 'sheetId'> & { _id: ResolversParentTypes['ObjectId'], sheetId: ResolversParentTypes['ObjectId'] };
  ScanMessage: ScanMessage;
  ScanResults: Omit<ScanResults, '_id' | 'jobId'> & { _id: ResolversParentTypes['ObjectId'], jobId: ResolversParentTypes['ObjectId'] };
  ScanSheetJob: Omit<ScanSheetJob, '_id' | 'sheetId'> & { _id: ResolversParentTypes['ObjectId'], sheetId: ResolversParentTypes['ObjectId'] };
  ScanSheetOrder: ScanSheetOrder;
  ScoreDistributionItem: ScoreDistributionItem;
  Setting: Omit<Setting, '_id'> & { _id: ResolversParentTypes['ObjectId'] };
  Sheet: Omit<Sheet, '_id'> & { _id: ResolversParentTypes['ObjectId'] };
  SheetInput: SheetInput;
  String: Scalars['String']['output'];
  Subscription: {};
  TimeDistributionItem: TimeDistributionItem;
  TimeDistributionReport: TimeDistributionReport;
  Timestamp: Scalars['Timestamp']['output'];
  UpdateSheetInput: UpdateSheetInput;
  User: Omit<User, '_id'> & { _id: ResolversParentTypes['ObjectId'] };
  UserCursor: UserCursor;
  Workbook: Omit<Workbook, '_id'> & { _id?: Maybe<ResolversParentTypes['ObjectId']> };
  WorkerFile: WorkerFile;
  WorkerFileArea: WorkerFileArea;
  WorkerFileDeletion: WorkerFileDeletion;
  WorkerFileFailure: WorkerFileFailure;
  WorkerFileGroup: Omit<WorkerFileGroup, 'jobId' | 'sheetId' | 'workbookId'> & { jobId?: Maybe<ResolversParentTypes['ObjectId']>, sheetId?: Maybe<ResolversParentTypes['ObjectId']>, workbookId?: Maybe<ResolversParentTypes['ObjectId']> };
  WorkerFileInput: WorkerFileInput;
  WorkerFiles: WorkerFiles;
};

export type AgeDistributionItemResolvers<ContextType = any, ParentType extends ResolversParentTypes['AgeDistributionItem'] = ResolversParentTypes['AgeDistributionItem']> = {
  age?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  rows?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type AgeDistributionReportResolvers<ContextType = any, ParentType extends ResolversParentTypes['AgeDistributionReport'] = ResolversParentTypes['AgeDistributionReport']> = {
  classYearItems?: Resolver<Array<ResolversTypes['ClassYearDistributionItem']>, ParentType, ContextType>;
  items?: Resolver<Array<ResolversTypes['AgeDistributionItem']>, ParentType, ContextType>;
  mean?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  schema?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  totalRows?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  unknownAgeRows?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  unknownClassYearRows?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  variance?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type AnomalyIndicesResolvers<ContextType = any, ParentType extends ResolversParentTypes['AnomalyIndices'] = ResolversParentTypes['AnomalyIndices']> = {
  blanks?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  coherence?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  coherenceProbability?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  district?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  expectedHighScores?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  highScores?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  highScoresProbability?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  key?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  label?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  mean?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  meanProbability?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  shape?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  shapeProbability?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  sheetId?: Resolver<Maybe<ResolversTypes['ObjectId']>, ParentType, ContextType>;
  sheets?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  students?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  suspectSheets?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type AnomalyReportResolvers<ContextType = any, ParentType extends ResolversParentTypes['AnomalyReport'] = ResolversParentTypes['AnomalyReport']> = {
  blanks?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  districts?: Resolver<Array<ResolversTypes['AnomalyIndices']>, ParentType, ContextType>;
  highScoreRate?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  highScoreThreshold?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  mean?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  schema?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  sheets?: Resolver<Array<ResolversTypes['AnomalyIndices']>, ParentType, ContextType>;
  simulations?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  students?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type ApiTokenResolvers<ContextType = any, ParentType extends ResolversParentTypes['ApiToken'] = ResolversParentTypes['ApiToken']> = {
  _id?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['Timestamp'], ParentType, ContextType>;
  expiresAt?: Resolver<ResolversTypes['Timestamp'], ParentType, ContextType>;
  hint?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  lastUsedAt?: Resolver<Maybe<ResolversTypes['Timestamp']>, ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  readOnly?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type AppLogEntryResolvers<ContextType = any, ParentType extends ResolversParentTypes['AppLogEntry'] = ResolversParentTypes['AppLogEntry']> = {
  data?: Resolver<ResolversTypes['JSON'], ParentType, ContextType>;
  event?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  level?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  source?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  timestamp?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  userEmail?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  userId?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type AppLogsResolvers<ContextType = any, ParentType extends ResolversParentTypes['AppLogs'] = ResolversParentTypes['AppLogs']> = {
  available?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  day?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  days?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  entries?: Resolver<Array<ResolversTypes['AppLogEntry']>, ParentType, ContextType>;
  truncated?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type ClassYearDistributionItemResolvers<ContextType = any, ParentType extends ResolversParentTypes['ClassYearDistributionItem'] = ResolversParentTypes['ClassYearDistributionItem']> = {
  classYear?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  rows?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type ConfigResolvers<ContextType = any, ParentType extends ResolversParentTypes['Config'] = ResolversParentTypes['Config']> = {
  OLIMANAGER_URL?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type CreatedApiTokenResolvers<ContextType = any, ParentType extends ResolversParentTypes['CreatedApiToken'] = ResolversParentTypes['CreatedApiToken']> = {
  apiToken?: Resolver<ResolversTypes['ApiToken'], ParentType, ContextType>;
  token?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export interface DataScalarConfig extends GraphQLScalarTypeConfig<ResolversTypes['Data'], any> {
  name: 'Data';
}

export type DistributionReportResolvers<ContextType = any, ParentType extends ResolversParentTypes['DistributionReport'] = ResolversParentTypes['DistributionReport']> = {
  mean?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  schema?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  scoreDistribution?: Resolver<Array<ResolversTypes['ScoreDistributionItem']>, ParentType, ContextType>;
  totalStudents?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  variance?: Resolver<Maybe<ResolversTypes['Float']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type DocumentDownloadResolvers<ContextType = any, ParentType extends ResolversParentTypes['DocumentDownload'] = ResolversParentTypes['DocumentDownload']> = {
  _id?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  at?: Resolver<ResolversTypes['Timestamp'], ParentType, ContextType>;
  fileId?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  filename?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  schoolCode?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  sha256?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  userEmail?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  userName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  variant?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type DocumentFileResolvers<ContextType = any, ParentType extends ResolversParentTypes['DocumentFile'] = ResolversParentTypes['DocumentFile']> = {
  _id?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  downloadName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  filename?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  inUse?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  nDownloads?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  sha256?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  size?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  uploadedBy?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  uploadedOn?: Resolver<ResolversTypes['Timestamp'], ParentType, ContextType>;
  variant?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type DocumentFolderResolvers<ContextType = any, ParentType extends ResolversParentTypes['DocumentFolder'] = ResolversParentTypes['DocumentFolder']> = {
  _id?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  closesAt?: Resolver<Maybe<ResolversTypes['Timestamp']>, ParentType, ContextType>;
  createdBy?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  createdOn?: Resolver<ResolversTypes['Timestamp'], ParentType, ContextType>;
  editionId?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  files?: Resolver<Array<ResolversTypes['DocumentFile']>, ParentType, ContextType>;
  nDownloads?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  nSchools?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  olympiadId?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  open?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  opensAt?: Resolver<Maybe<ResolversTypes['Timestamp']>, ParentType, ContextType>;
  rules?: Resolver<Array<ResolversTypes['DocumentRule']>, ParentType, ContextType>;
  schoolCodes?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  schoolMode?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  title?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  updatedOn?: Resolver<ResolversTypes['Timestamp'], ParentType, ContextType>;
  variants?: Resolver<Array<ResolversTypes['DocumentVariant']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type DocumentRuleResolvers<ContextType = any, ParentType extends ResolversParentTypes['DocumentRule'] = ResolversParentTypes['DocumentRule']> = {
  kind?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type DocumentSchoolResolvers<ContextType = any, ParentType extends ResolversParentTypes['DocumentSchool'] = ResolversParentTypes['DocumentSchool']> = {
  assignedOn?: Resolver<Maybe<ResolversTypes['Timestamp']>, ParentType, ContextType>;
  assignedToEmail?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  lastDownloadAt?: Resolver<Maybe<ResolversTypes['Timestamp']>, ParentType, ContextType>;
  nDownloads?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  schoolCode?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  variant?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type DocumentVariantResolvers<ContextType = any, ParentType extends ResolversParentTypes['DocumentVariant'] = ResolversParentTypes['DocumentVariant']> = {
  nFiles?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  nSchools?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type ExerciseDistributionAnswersResolvers<ContextType = any, ParentType extends ResolversParentTypes['ExerciseDistributionAnswers'] = ResolversParentTypes['ExerciseDistributionAnswers']> = {
  answer?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  count?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type ExerciseDistributionItemResolvers<ContextType = any, ParentType extends ResolversParentTypes['ExerciseDistributionItem'] = ResolversParentTypes['ExerciseDistributionItem']> = {
  answers?: Resolver<Array<ResolversTypes['ExerciseDistributionAnswers']>, ParentType, ContextType>;
  correct?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  correct_answer?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  empty?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  exercise?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  invalid?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  wrong?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type ExerciseReportResolvers<ContextType = any, ParentType extends ResolversParentTypes['ExerciseReport'] = ResolversParentTypes['ExerciseReport']> = {
  exerciseDistribution?: Resolver<Array<ResolversTypes['ExerciseDistributionItem']>, ParentType, ContextType>;
  schema?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  totalStudents?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export interface JsonScalarConfig extends GraphQLScalarTypeConfig<ResolversTypes['JSON'], any> {
  name: 'JSON';
}

export type MutationResolvers<ContextType = any, ParentType extends ResolversParentTypes['Mutation'] = ResolversParentTypes['Mutation']> = {
  addDocumentFolder?: Resolver<ResolversTypes['DocumentFolder'], ParentType, ContextType, RequireFields<MutationAddDocumentFolderArgs, 'editionId' | 'olympiadId' | 'title'>>;
  addRow?: Resolver<Maybe<ResolversTypes['Row']>, ParentType, ContextType, RequireFields<MutationAddRowArgs, 'data' | 'sheetId'>>;
  addRows?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType, RequireFields<MutationAddRowsArgs, 'columns' | 'rows' | 'sheetId'>>;
  addSheet?: Resolver<Maybe<ResolversTypes['ObjectId']>, ParentType, ContextType, RequireFields<MutationAddSheetArgs, 'name' | 'schema' | 'workbookId'>>;
  addSheets?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType, RequireFields<MutationAddSheetsArgs, 'sheets'>>;
  addWorkbook?: Resolver<Maybe<ResolversTypes['Workbook']>, ParentType, ContextType, RequireFields<MutationAddWorkbookArgs, 'name'>>;
  cancelOlimanagerImport?: Resolver<ResolversTypes['OlimanagerJob'], ParentType, ContextType, RequireFields<MutationCancelOlimanagerImportArgs, 'jobId'>>;
  closeSheet?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType, RequireFields<MutationCloseSheetArgs, '_id'>>;
  confirmOlimanagerImport?: Resolver<ResolversTypes['OlimanagerJob'], ParentType, ContextType, RequireFields<MutationConfirmOlimanagerImportArgs, 'jobId'>>;
  createApiToken?: Resolver<ResolversTypes['CreatedApiToken'], ParentType, ContextType, RequireFields<MutationCreateApiTokenArgs, 'expiresInDays' | 'name' | 'readOnly'>>;
  createSheets?: Resolver<ResolversTypes['String'], ParentType, ContextType, RequireFields<MutationCreateSheetsArgs, 'sheetId'>>;
  cryptSheets?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType, RequireFields<MutationCryptSheetsArgs, 'password' | 'sheetIds'>>;
  decryptSheets?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType, RequireFields<MutationDecryptSheetsArgs, 'password' | 'sheetIds'>>;
  deleteAllRows?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType, RequireFields<MutationDeleteAllRowsArgs, 'sheetId'>>;
  deleteApiToken?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationDeleteApiTokenArgs, '_id'>>;
  deleteDocumentFile?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationDeleteDocumentFileArgs, '_id'>>;
  deleteDocumentFolder?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationDeleteDocumentFolderArgs, '_id'>>;
  deleteRow?: Resolver<Maybe<ResolversTypes['ObjectId']>, ParentType, ContextType, RequireFields<MutationDeleteRowArgs, '_id'>>;
  deleteRows?: Resolver<Array<ResolversTypes['ObjectId']>, ParentType, ContextType, RequireFields<MutationDeleteRowsArgs, 'ids'>>;
  deleteScan?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType, RequireFields<MutationDeleteScanArgs, 'jobId'>>;
  deleteScanSheetJob?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType, RequireFields<MutationDeleteScanSheetJobArgs, 'jobId'>>;
  deleteSheet?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType, RequireFields<MutationDeleteSheetArgs, '_id'>>;
  deleteSheets?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType, RequireFields<MutationDeleteSheetsArgs, 'ids'>>;
  deleteStudentIds?: Resolver<ResolversTypes['Int'], ParentType, ContextType, RequireFields<MutationDeleteStudentIdsArgs, 'sheetId'>>;
  deleteWorkbook?: Resolver<Maybe<ResolversTypes['ObjectId']>, ParentType, ContextType, RequireFields<MutationDeleteWorkbookArgs, '_id'>>;
  deleteWorkerFileGroup?: Resolver<ResolversTypes['WorkerFileDeletion'], ParentType, ContextType, RequireFields<MutationDeleteWorkerFileGroupArgs, 'kind'>>;
  deleteWorkerFiles?: Resolver<ResolversTypes['WorkerFileDeletion'], ParentType, ContextType, RequireFields<MutationDeleteWorkerFilesArgs, 'files'>>;
  generateStudentIds?: Resolver<ResolversTypes['Int'], ParentType, ContextType, RequireFields<MutationGenerateStudentIdsArgs, 'sheetId'>>;
  lockSheet?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType, RequireFields<MutationLockSheetArgs, '_id'>>;
  moveCursor?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType, RequireFields<MutationMoveCursorArgs, 'sheetId' | 'tabId'>>;
  olimanagerBulkUpdateResults?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, Partial<MutationOlimanagerBulkUpdateResultsArgs>>;
  olimanagerCreateParticipant?: Resolver<Array<ResolversTypes['OlimanagerCreateResult']>, ParentType, ContextType, Partial<MutationOlimanagerCreateParticipantArgs>>;
  olimanagerUpdateExtraFields?: Resolver<Array<ResolversTypes['OlimanagerUpdateExtraFieldsResult']>, ParentType, ContextType, Partial<MutationOlimanagerUpdateExtraFieldsArgs>>;
  openDocumentFolder?: Resolver<ResolversTypes['OpenedDocumentFolder'], ParentType, ContextType, RequireFields<MutationOpenDocumentFolderArgs, 'folderId' | 'schoolCode'>>;
  openSheet?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType, RequireFields<MutationOpenSheetArgs, '_id'>>;
  patchRow?: Resolver<Maybe<ResolversTypes['Row']>, ParentType, ContextType, RequireFields<MutationPatchRowArgs, '_id' | 'data' | 'updatedOn'>>;
  prepareOlimanagerVenueSheets?: Resolver<ResolversTypes['OlimanagerVenueSheetsPreview'], ParentType, ContextType, RequireFields<MutationPrepareOlimanagerVenueSheetsArgs, 'contestId' | 'editionId' | 'olympiadId' | 'schema' | 'workbookId'>>;
  recountSheet?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType, RequireFields<MutationRecountSheetArgs, '_id'>>;
  requestOlimanagerCheck?: Resolver<ResolversTypes['OlimanagerJob'], ParentType, ContextType, Partial<MutationRequestOlimanagerCheckArgs>>;
  requestOlimanagerImport?: Resolver<ResolversTypes['OlimanagerJob'], ParentType, ContextType, RequireFields<MutationRequestOlimanagerImportArgs, 'contestId' | 'schema' | 'workbookId'>>;
  requestOlimanagerMatch?: Resolver<ResolversTypes['OlimanagerJob'], ParentType, ContextType, Partial<MutationRequestOlimanagerMatchArgs>>;
  requestOlimanagerResults?: Resolver<ResolversTypes['OlimanagerJob'], ParentType, ContextType, Partial<MutationRequestOlimanagerResultsArgs>>;
  requestScanSheetGeneration?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType, RequireFields<MutationRequestScanSheetGenerationArgs, 'sheetId'>>;
  restoreRowHistory?: Resolver<ResolversTypes['Int'], ParentType, ContextType, RequireFields<MutationRestoreRowHistoryArgs, 'ids' | 'sheetId'>>;
  resumeOlimanagerCheck?: Resolver<ResolversTypes['OlimanagerJob'], ParentType, ContextType, RequireFields<MutationResumeOlimanagerCheckArgs, 'jobId'>>;
  setDocumentFilesVariant?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationSetDocumentFilesVariantArgs, 'fileIds' | 'variant'>>;
  unlockSheet?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType, RequireFields<MutationUnlockSheetArgs, '_id'>>;
  updateDocumentFile?: Resolver<ResolversTypes['DocumentFile'], ParentType, ContextType, RequireFields<MutationUpdateDocumentFileArgs, '_id' | 'downloadName' | 'variant'>>;
  updateDocumentFolder?: Resolver<ResolversTypes['DocumentFolder'], ParentType, ContextType, RequireFields<MutationUpdateDocumentFolderArgs, '_id' | 'rules' | 'schoolCodes' | 'schoolMode' | 'title'>>;
  updateSetting?: Resolver<ResolversTypes['Setting'], ParentType, ContextType, RequireFields<MutationUpdateSettingArgs, 'key' | 'value'>>;
  updateSheet?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType, RequireFields<MutationUpdateSheetArgs, '_id'>>;
  updateSheets?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType, RequireFields<MutationUpdateSheetsArgs, 'sheets'>>;
  updateUserRole?: Resolver<Maybe<ResolversTypes['User']>, ParentType, ContextType, RequireFields<MutationUpdateUserRoleArgs, 'isAdmin' | 'isSupervisor' | 'userId'>>;
  updateWorkbook?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType, RequireFields<MutationUpdateWorkbookArgs, '_id'>>;
  validateRows?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType, RequireFields<MutationValidateRowsArgs, 'sheetId'>>;
};

export type MyDocumentFileResolvers<ContextType = any, ParentType extends ResolversParentTypes['MyDocumentFile'] = ResolversParentTypes['MyDocumentFile']> = {
  _id?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  downloadName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type MyDocumentFolderResolvers<ContextType = any, ParentType extends ResolversParentTypes['MyDocumentFolder'] = ResolversParentTypes['MyDocumentFolder']> = {
  _id?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  closesAt?: Resolver<Maybe<ResolversTypes['Timestamp']>, ParentType, ContextType>;
  editionId?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  olympiadId?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  open?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  opensAt?: Resolver<ResolversTypes['Timestamp'], ParentType, ContextType>;
  schools?: Resolver<Array<ResolversTypes['MyDocumentSchool']>, ParentType, ContextType>;
  title?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type MyDocumentSchoolResolvers<ContextType = any, ParentType extends ResolversParentTypes['MyDocumentSchool'] = ResolversParentTypes['MyDocumentSchool']> = {
  city?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  code?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  variant?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export interface ObjectIdScalarConfig extends GraphQLScalarTypeConfig<ResolversTypes['ObjectId'], any> {
  name: 'ObjectId';
}

export type OlifogliWorkerStatusResolvers<ContextType = any, ParentType extends ResolversParentTypes['OlifogliWorkerStatus'] = ResolversParentTypes['OlifogliWorkerStatus']> = {
  activeWorkers?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  lastSeenAt?: Resolver<Maybe<ResolversTypes['Timestamp']>, ParentType, ContextType>;
  running?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OlimanagerAddressBookResolvers<ContextType = any, ParentType extends ResolversParentTypes['OlimanagerAddressBook'] = ResolversParentTypes['OlimanagerAddressBook']> = {
  districts?: Resolver<Array<ResolversTypes['OlimanagerAddressBookDistrict']>, ParentType, ContextType>;
  warnings?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OlimanagerAddressBookDistrictResolvers<ContextType = any, ParentType extends ResolversParentTypes['OlimanagerAddressBookDistrict'] = ResolversParentTypes['OlimanagerAddressBookDistrict']> = {
  admins?: Resolver<Array<ResolversTypes['OlimanagerContact']>, ParentType, ContextType>;
  coordinators?: Resolver<Array<ResolversTypes['OlimanagerContact']>, ParentType, ContextType>;
  id?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  schools?: Resolver<Array<ResolversTypes['OlimanagerAddressBookSchool']>, ParentType, ContextType>;
  sheets?: Resolver<Array<ResolversTypes['OlimanagerAddressBookSheet']>, ParentType, ContextType>;
  warnings?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OlimanagerAddressBookSchoolResolvers<ContextType = any, ParentType extends ResolversParentTypes['OlimanagerAddressBookSchool'] = ResolversParentTypes['OlimanagerAddressBookSchool']> = {
  city?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  code?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  contact?: Resolver<Maybe<ResolversTypes['OlimanagerContact']>, ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  province?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  sheets?: Resolver<Array<ResolversTypes['OlimanagerAddressBookSheet']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OlimanagerAddressBookSheetResolvers<ContextType = any, ParentType extends ResolversParentTypes['OlimanagerAddressBookSheet'] = ResolversParentTypes['OlimanagerAddressBookSheet']> = {
  _id?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  closed?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  label?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  locked?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  nRows?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  nValidRows?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OlimanagerContactResolvers<ContextType = any, ParentType extends ResolversParentTypes['OlimanagerContact'] = ResolversParentTypes['OlimanagerContact']> = {
  email?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  surname?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OlimanagerCreateResultResolvers<ContextType = any, ParentType extends ResolversParentTypes['OlimanagerCreateResult'] = ResolversParentTypes['OlimanagerCreateResult']> = {
  converted?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType>;
  error?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  participantId?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  skipped?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType>;
  success?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OlimanagerImportResolvers<ContextType = any, ParentType extends ResolversParentTypes['OlimanagerImport'] = ResolversParentTypes['OlimanagerImport']> = {
  alreadyPresentRows?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  contestId?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  job?: Resolver<ResolversTypes['OlimanagerJob'], ParentType, ContextType>;
  schema?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  sheets?: Resolver<Array<ResolversTypes['OlimanagerImportSheet']>, ParentType, ContextType>;
  warnings?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OlimanagerImportSheetResolvers<ContextType = any, ParentType extends ResolversParentTypes['OlimanagerImportSheet'] = ResolversParentTypes['OlimanagerImportSheet']> = {
  existingRows?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  newRows?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  participants?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  sheetId?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  sheetName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OlimanagerJobResolvers<ContextType = any, ParentType extends ResolversParentTypes['OlimanagerJob'] = ResolversParentTypes['OlimanagerJob']> = {
  _id?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  checkMode?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['Timestamp'], ParentType, ContextType>;
  createdBy?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  endpoint?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  error?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  failedRows?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  finishedAt?: Resolver<Maybe<ResolversTypes['Timestamp']>, ParentType, ContextType>;
  operation?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  rowIds?: Resolver<Array<ResolversTypes['ObjectId']>, ParentType, ContextType>;
  sheetIds?: Resolver<Array<ResolversTypes['ObjectId']>, ParentType, ContextType>;
  skippedRows?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  startedAt?: Resolver<Maybe<ResolversTypes['Timestamp']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  succeededRows?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  totalRows?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OlimanagerJobItemResolvers<ContextType = any, ParentType extends ResolversParentTypes['OlimanagerJobItem'] = ResolversParentTypes['OlimanagerJobItem']> = {
  _id?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  attempts?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  checkResult?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  competitorCreated?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType>;
  competitorId?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  differences?: Resolver<Maybe<Array<ResolversTypes['String']>>, ParentType, ContextType>;
  error?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  finishedAt?: Resolver<Maybe<ResolversTypes['Timestamp']>, ParentType, ContextType>;
  jobId?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  multipleCompetitorsMatched?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType>;
  participantCreated?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType>;
  participantId?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  resultDifferences?: Resolver<Maybe<Array<ResolversTypes['OlimanagerResultDifference']>>, ParentType, ContextType>;
  rowId?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  rowSurname?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  sheetId?: Resolver<Maybe<ResolversTypes['ObjectId']>, ParentType, ContextType>;
  sheetName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OlimanagerMyDistrictResolvers<ContextType = any, ParentType extends ResolversParentTypes['OlimanagerMyDistrict'] = ResolversParentTypes['OlimanagerMyDistrict']> = {
  id?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  primary?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OlimanagerMyRolesResolvers<ContextType = any, ParentType extends ResolversParentTypes['OlimanagerMyRoles'] = ResolversParentTypes['OlimanagerMyRoles']> = {
  districts?: Resolver<Array<ResolversTypes['OlimanagerMyDistrict']>, ParentType, ContextType>;
  olympiadAdmin?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  olympiadAdminReadOnly?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  schools?: Resolver<Array<ResolversTypes['OlimanagerMySchool']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OlimanagerMySchoolResolvers<ContextType = any, ParentType extends ResolversParentTypes['OlimanagerMySchool'] = ResolversParentTypes['OlimanagerMySchool']> = {
  city?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  code?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  editionId?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  valid?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OlimanagerResultDifferenceResolvers<ContextType = any, ParentType extends ResolversParentTypes['OlimanagerResultDifference'] = ResolversParentTypes['OlimanagerResultDifference']> = {
  field?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  localValue?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  remoteValue?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OlimanagerRowDataResolvers<ContextType = any, ParentType extends ResolversParentTypes['OlimanagerRowData'] = ResolversParentTypes['OlimanagerRowData']> = {
  contestId?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  error?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  participantCreatedOn?: Resolver<Maybe<ResolversTypes['Timestamp']>, ParentType, ContextType>;
  participantId?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  result?: Resolver<Maybe<ResolversTypes['JSON']>, ParentType, ContextType>;
  resultsUpdatedOn?: Resolver<Maybe<ResolversTypes['Timestamp']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OlimanagerSheetContestResolvers<ContextType = any, ParentType extends ResolversParentTypes['OlimanagerSheetContest'] = ResolversParentTypes['OlimanagerSheetContest']> = {
  id?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  scope?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OlimanagerSheetEditionResolvers<ContextType = any, ParentType extends ResolversParentTypes['OlimanagerSheetEdition'] = ResolversParentTypes['OlimanagerSheetEdition']> = {
  contests?: Resolver<Array<ResolversTypes['OlimanagerSheetContest']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  year?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OlimanagerSheetOlympiadResolvers<ContextType = any, ParentType extends ResolversParentTypes['OlimanagerSheetOlympiad'] = ResolversParentTypes['OlimanagerSheetOlympiad']> = {
  editions?: Resolver<Array<ResolversTypes['OlimanagerSheetEdition']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OlimanagerUpdateExtraFieldsResultResolvers<ContextType = any, ParentType extends ResolversParentTypes['OlimanagerUpdateExtraFieldsResult'] = ResolversParentTypes['OlimanagerUpdateExtraFieldsResult']> = {
  error?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  participantId?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  skipped?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType>;
  success?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OlimanagerVenueSheetResolvers<ContextType = any, ParentType extends ResolversParentTypes['OlimanagerVenueSheet'] = ResolversParentTypes['OlimanagerVenueSheet']> = {
  commonData?: Resolver<ResolversTypes['Data'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  permissions?: Resolver<Array<ResolversTypes['Permission']>, ParentType, ContextType>;
  schema?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OlimanagerVenueSheetsPreviewResolvers<ContextType = any, ParentType extends ResolversParentTypes['OlimanagerVenueSheetsPreview'] = ResolversParentTypes['OlimanagerVenueSheetsPreview']> = {
  sheets?: Resolver<Array<ResolversTypes['OlimanagerVenueSheet']>, ParentType, ContextType>;
  warnings?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OmrWorkerInstanceResolvers<ContextType = any, ParentType extends ResolversParentTypes['OmrWorkerInstance'] = ResolversParentTypes['OmrWorkerInstance']> = {
  busySince?: Resolver<Maybe<ResolversTypes['Timestamp']>, ParentType, ContextType>;
  jobId?: Resolver<Maybe<ResolversTypes['ObjectId']>, ParentType, ContextType>;
  lastSeenAt?: Resolver<ResolversTypes['Timestamp'], ParentType, ContextType>;
  startedAt?: Resolver<Maybe<ResolversTypes['Timestamp']>, ParentType, ContextType>;
  state?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  stuck?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  version?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OmrWorkerStatusResolvers<ContextType = any, ParentType extends ResolversParentTypes['OmrWorkerStatus'] = ResolversParentTypes['OmrWorkerStatus']> = {
  activeWorkers?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  instances?: Resolver<Array<ResolversTypes['OmrWorkerInstance']>, ParentType, ContextType>;
  lastSeenAt?: Resolver<Maybe<ResolversTypes['Timestamp']>, ParentType, ContextType>;
  running?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  type?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type OpenedDocumentFolderResolvers<ContextType = any, ParentType extends ResolversParentTypes['OpenedDocumentFolder'] = ResolversParentTypes['OpenedDocumentFolder']> = {
  _id?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  closesAt?: Resolver<Maybe<ResolversTypes['Timestamp']>, ParentType, ContextType>;
  files?: Resolver<Array<ResolversTypes['MyDocumentFile']>, ParentType, ContextType>;
  schoolCode?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  schoolName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  title?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  variant?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type PermissionResolvers<ContextType = any, ParentType extends ResolversParentTypes['Permission'] = ResolversParentTypes['Permission']> = {
  email?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  role?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type QueryResolvers<ContextType = any, ParentType extends ResolversParentTypes['Query'] = ResolversParentTypes['Query']> = {
  apiTokens?: Resolver<Array<ResolversTypes['ApiToken']>, ParentType, ContextType>;
  appLogs?: Resolver<ResolversTypes['AppLogs'], ParentType, ContextType, Partial<QueryAppLogsArgs>>;
  config?: Resolver<Maybe<ResolversTypes['Config']>, ParentType, ContextType>;
  cursors?: Resolver<Array<ResolversTypes['UserCursor']>, ParentType, ContextType, RequireFields<QueryCursorsArgs, 'sheetId'>>;
  documentDownloads?: Resolver<Array<ResolversTypes['DocumentDownload']>, ParentType, ContextType, RequireFields<QueryDocumentDownloadsArgs, 'folderId'>>;
  documentFolder?: Resolver<Maybe<ResolversTypes['DocumentFolder']>, ParentType, ContextType, RequireFields<QueryDocumentFolderArgs, '_id'>>;
  documentFolders?: Resolver<Array<ResolversTypes['DocumentFolder']>, ParentType, ContextType>;
  documentSchools?: Resolver<Array<ResolversTypes['DocumentSchool']>, ParentType, ContextType, RequireFields<QueryDocumentSchoolsArgs, 'folderId'>>;
  getSetting?: Resolver<Maybe<ResolversTypes['Setting']>, ParentType, ContextType, RequireFields<QueryGetSettingArgs, 'key'>>;
  hello?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  me?: Resolver<Maybe<ResolversTypes['User']>, ParentType, ContextType>;
  myDocumentFolders?: Resolver<Array<ResolversTypes['MyDocumentFolder']>, ParentType, ContextType>;
  olifogliWorkerStatus?: Resolver<ResolversTypes['OlifogliWorkerStatus'], ParentType, ContextType>;
  olimanagerActiveJobs?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  olimanagerAddressBook?: Resolver<ResolversTypes['OlimanagerAddressBook'], ParentType, ContextType, RequireFields<QueryOlimanagerAddressBookArgs, 'editionId' | 'olympiadId'>>;
  olimanagerImport?: Resolver<Maybe<ResolversTypes['OlimanagerImport']>, ParentType, ContextType, RequireFields<QueryOlimanagerImportArgs, 'workbookId'>>;
  olimanagerJobItems?: Resolver<Array<ResolversTypes['OlimanagerJobItem']>, ParentType, ContextType, RequireFields<QueryOlimanagerJobItemsArgs, 'jobId'>>;
  olimanagerJobs?: Resolver<Array<ResolversTypes['OlimanagerJob']>, ParentType, ContextType, Partial<QueryOlimanagerJobsArgs>>;
  olimanagerMyRoles?: Resolver<ResolversTypes['OlimanagerMyRoles'], ParentType, ContextType, RequireFields<QueryOlimanagerMyRolesArgs, 'olympiadId'>>;
  olimanagerOlympiads?: Resolver<Array<ResolversTypes['OlimanagerSheetOlympiad']>, ParentType, ContextType>;
  olimanagerVenueSheetChoices?: Resolver<Array<ResolversTypes['OlimanagerSheetOlympiad']>, ParentType, ContextType>;
  omrWorkerStatus?: Resolver<Array<ResolversTypes['OmrWorkerStatus']>, ParentType, ContextType>;
  rowHistory?: Resolver<Array<ResolversTypes['RowHistoryEntry']>, ParentType, ContextType, RequireFields<QueryRowHistoryArgs, 'sheetId'>>;
  rows?: Resolver<Array<ResolversTypes['Row']>, ParentType, ContextType, RequireFields<QueryRowsArgs, 'sheetId'>>;
  scanJobs?: Resolver<Array<ResolversTypes['ScanJob']>, ParentType, ContextType, RequireFields<QueryScanJobsArgs, 'sheetId'>>;
  scanResults?: Resolver<Array<ResolversTypes['ScanResults']>, ParentType, ContextType, RequireFields<QueryScanResultsArgs, 'jobId'>>;
  scanSheetJobs?: Resolver<Array<ResolversTypes['ScanSheetJob']>, ParentType, ContextType, RequireFields<QueryScanSheetJobsArgs, 'sheetId'>>;
  sheet?: Resolver<Maybe<ResolversTypes['Sheet']>, ParentType, ContextType, RequireFields<QuerySheetArgs, 'sheetId'>>;
  sheets?: Resolver<Array<ResolversTypes['Sheet']>, ParentType, ContextType, Partial<QuerySheetsArgs>>;
  users?: Resolver<Maybe<Array<Maybe<ResolversTypes['User']>>>, ParentType, ContextType>;
  workbook?: Resolver<Maybe<ResolversTypes['Workbook']>, ParentType, ContextType, RequireFields<QueryWorkbookArgs, 'workbookId'>>;
  workbookAgeDistributionReport?: Resolver<Array<ResolversTypes['AgeDistributionReport']>, ParentType, ContextType, RequireFields<QueryWorkbookAgeDistributionReportArgs, 'workbookId'>>;
  workbookAnomalyReport?: Resolver<Array<ResolversTypes['AnomalyReport']>, ParentType, ContextType, RequireFields<QueryWorkbookAnomalyReportArgs, 'workbookId'>>;
  workbookDistributionReport?: Resolver<Array<ResolversTypes['DistributionReport']>, ParentType, ContextType, RequireFields<QueryWorkbookDistributionReportArgs, 'workbookId'>>;
  workbookExerciseReport?: Resolver<Array<ResolversTypes['ExerciseReport']>, ParentType, ContextType, RequireFields<QueryWorkbookExerciseReportArgs, 'workbookId'>>;
  workbookRankingReport?: Resolver<Array<ResolversTypes['RankingReport']>, ParentType, ContextType, RequireFields<QueryWorkbookRankingReportArgs, 'workbookId'>>;
  workbookTimeDistributionReport?: Resolver<Array<ResolversTypes['TimeDistributionReport']>, ParentType, ContextType, RequireFields<QueryWorkbookTimeDistributionReportArgs, 'workbookId'>>;
  workbooks?: Resolver<Array<ResolversTypes['Workbook']>, ParentType, ContextType>;
  workerFileGroupFiles?: Resolver<Array<ResolversTypes['WorkerFile']>, ParentType, ContextType, RequireFields<QueryWorkerFileGroupFilesArgs, 'kind'>>;
  workerFiles?: Resolver<ResolversTypes['WorkerFiles'], ParentType, ContextType>;
};

export type RankingReportResolvers<ContextType = any, ParentType extends ResolversParentTypes['RankingReport'] = ResolversParentTypes['RankingReport']> = {
  ranking?: Resolver<Array<ResolversTypes['ReportEntry']>, ParentType, ContextType>;
  schema?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  totalStudents?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type ReportEntryResolvers<ContextType = any, ParentType extends ResolversParentTypes['ReportEntry'] = ResolversParentTypes['ReportEntry']> = {
  city?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  classSection?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  classYear?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  district?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  participantId?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  rank?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  reserve?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType>;
  rowId?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  school?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  score?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  sheet?: Resolver<ResolversTypes['ReportEntrySheet'], ParentType, ContextType>;
  sheetId?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  sheetName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  studentBirthDate?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  studentName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  studentSurname?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type ReportEntrySheetResolvers<ContextType = any, ParentType extends ResolversParentTypes['ReportEntrySheet'] = ResolversParentTypes['ReportEntrySheet']> = {
  commonData?: Resolver<ResolversTypes['Data'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type RowResolvers<ContextType = any, ParentType extends ResolversParentTypes['Row'] = ResolversParentTypes['Row']> = {
  _id?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  anomalies?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  createdBy?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  createdOn?: Resolver<Maybe<ResolversTypes['Timestamp']>, ParentType, ContextType>;
  data?: Resolver<ResolversTypes['Data'], ParentType, ContextType>;
  error?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  olimanager?: Resolver<Maybe<ResolversTypes['OlimanagerRowData']>, ParentType, ContextType>;
  sourceTabId?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  updatedBy?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  updatedOn?: Resolver<ResolversTypes['Timestamp'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type RowHistoryEntryResolvers<ContextType = any, ParentType extends ResolversParentTypes['RowHistoryEntry'] = ResolversParentTypes['RowHistoryEntry']> = {
  _id?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  at?: Resolver<ResolversTypes['Timestamp'], ParentType, ContextType>;
  by?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  data?: Resolver<ResolversTypes['Data'], ParentType, ContextType>;
  encrypted?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  error?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  reason?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  restoredBy?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  restoredOn?: Resolver<Maybe<ResolversTypes['Timestamp']>, ParentType, ContextType>;
  rowId?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type ScanJobResolvers<ContextType = any, ParentType extends ResolversParentTypes['ScanJob'] = ResolversParentTypes['ScanJob']> = {
  _id?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  createdBy?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  messages?: Resolver<Array<ResolversTypes['ScanMessage']>, ParentType, ContextType>;
  sheetId?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  timestamp?: Resolver<ResolversTypes['Timestamp'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type ScanMessageResolvers<ContextType = any, ParentType extends ResolversParentTypes['ScanMessage'] = ResolversParentTypes['ScanMessage']> = {
  message?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  timestamp?: Resolver<ResolversTypes['Timestamp'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type ScanResultsResolvers<ContextType = any, ParentType extends ResolversParentTypes['ScanResults'] = ResolversParentTypes['ScanResults']> = {
  _id?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  image?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  jobId?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  rawData?: Resolver<ResolversTypes['Data'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type ScanSheetJobResolvers<ContextType = any, ParentType extends ResolversParentTypes['ScanSheetJob'] = ResolversParentTypes['ScanSheetJob']> = {
  _id?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  createdBy?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  filename?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  message?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  nBlankSheets?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  nRows?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  sheetId?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  timestamp?: Resolver<ResolversTypes['Timestamp'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type ScoreDistributionItemResolvers<ContextType = any, ParentType extends ResolversParentTypes['ScoreDistributionItem'] = ResolversParentTypes['ScoreDistributionItem']> = {
  count?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  score?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type SettingResolvers<ContextType = any, ParentType extends ResolversParentTypes['Setting'] = ResolversParentTypes['Setting']> = {
  _id?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  key?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  updatedBy?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  updatedOn?: Resolver<ResolversTypes['Timestamp'], ParentType, ContextType>;
  value?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type SheetResolvers<ContextType = any, ParentType extends ResolversParentTypes['Sheet'] = ResolversParentTypes['Sheet']> = {
  _id?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  anomalies?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  closed?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType>;
  closedBy?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  closedOn?: Resolver<Maybe<ResolversTypes['Timestamp']>, ParentType, ContextType>;
  commonData?: Resolver<ResolversTypes['Data'], ParentType, ContextType>;
  createdBy?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  locked?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType>;
  lockedBy?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  lockedOn?: Resolver<Maybe<ResolversTypes['Timestamp']>, ParentType, ContextType>;
  nEmptyRows?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  nRows?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  nScanJobs?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  nScanSheetJobs?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  nSyncedRows?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  nValidRows?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  permissions?: Resolver<Array<ResolversTypes['Permission']>, ParentType, ContextType>;
  schema?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  updatedAt?: Resolver<Maybe<ResolversTypes['Timestamp']>, ParentType, ContextType>;
  workbook?: Resolver<ResolversTypes['Workbook'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type SubscriptionResolvers<ContextType = any, ParentType extends ResolversParentTypes['Subscription'] = ResolversParentTypes['Subscription']> = {
  appLogAdded?: SubscriptionResolver<ResolversTypes['AppLogEntry'], "appLogAdded", ParentType, ContextType>;
  cursorChanged?: SubscriptionResolver<ResolversTypes['UserCursor'], "cursorChanged", ParentType, ContextType, RequireFields<SubscriptionCursorChangedArgs, 'sheetId'>>;
  olimanagerJobsUpdated?: SubscriptionResolver<ResolversTypes['Boolean'], "olimanagerJobsUpdated", ParentType, ContextType>;
  rowChanged?: SubscriptionResolver<ResolversTypes['Row'], "rowChanged", ParentType, ContextType, RequireFields<SubscriptionRowChangedArgs, 'sheetId'>>;
  rowsDeleted?: SubscriptionResolver<Array<ResolversTypes['ObjectId']>, "rowsDeleted", ParentType, ContextType, RequireFields<SubscriptionRowsDeletedArgs, 'sheetId'>>;
  scanJobUpdated?: SubscriptionResolver<ResolversTypes['Boolean'], "scanJobUpdated", ParentType, ContextType, RequireFields<SubscriptionScanJobUpdatedArgs, 'sheetId'>>;
  scanSheetJobUpdated?: SubscriptionResolver<ResolversTypes['Boolean'], "scanSheetJobUpdated", ParentType, ContextType, RequireFields<SubscriptionScanSheetJobUpdatedArgs, 'sheetId'>>;
  sheetUpdated?: SubscriptionResolver<ResolversTypes['Sheet'], "sheetUpdated", ParentType, ContextType, RequireFields<SubscriptionSheetUpdatedArgs, 'sheetId'>>;
  workbookUpdated?: SubscriptionResolver<ResolversTypes['Boolean'], "workbookUpdated", ParentType, ContextType, RequireFields<SubscriptionWorkbookUpdatedArgs, 'workbookId'>>;
};

export type TimeDistributionItemResolvers<ContextType = any, ParentType extends ResolversParentTypes['TimeDistributionItem'] = ResolversParentTypes['TimeDistributionItem']> = {
  closedSheets?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  cumulativeClosedSheets?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  cumulativeRows?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  cumulativeValidRows?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  hour?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  rows?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  validRows?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type TimeDistributionReportResolvers<ContextType = any, ParentType extends ResolversParentTypes['TimeDistributionReport'] = ResolversParentTypes['TimeDistributionReport']> = {
  schema?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  timeDistribution?: Resolver<Array<ResolversTypes['TimeDistributionItem']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export interface TimestampScalarConfig extends GraphQLScalarTypeConfig<ResolversTypes['Timestamp'], any> {
  name: 'Timestamp';
}

export type UserResolvers<ContextType = any, ParentType extends ResolversParentTypes['User'] = ResolversParentTypes['User']> = {
  _id?: Resolver<ResolversTypes['ObjectId'], ParentType, ContextType>;
  createdAt?: Resolver<Maybe<ResolversTypes['Timestamp']>, ParentType, ContextType>;
  email?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  isAdmin?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType>;
  isSupervisor?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType>;
  lastLogin?: Resolver<Maybe<ResolversTypes['Timestamp']>, ParentType, ContextType>;
  name?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  uid?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type UserCursorResolvers<ContextType = any, ParentType extends ResolversParentTypes['UserCursor'] = ResolversParentTypes['UserCursor']> = {
  email?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  fieldName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  lineKey?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  tabId?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type WorkbookResolvers<ContextType = any, ParentType extends ResolversParentTypes['Workbook'] = ResolversParentTypes['Workbook']> = {
  _id?: Resolver<Maybe<ResolversTypes['ObjectId']>, ParentType, ContextType>;
  commonData?: Resolver<Maybe<ResolversTypes['Data']>, ParentType, ContextType>;
  createdBy?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  name?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  sheetsCount?: Resolver<Maybe<ResolversTypes['Int']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type WorkerFileResolvers<ContextType = any, ParentType extends ResolversParentTypes['WorkerFile'] = ResolversParentTypes['WorkerFile']> = {
  area?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  folder?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  modifiedAt?: Resolver<ResolversTypes['Timestamp'], ParentType, ContextType>;
  path?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  size?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type WorkerFileAreaResolvers<ContextType = any, ParentType extends ResolversParentTypes['WorkerFileArea'] = ResolversParentTypes['WorkerFileArea']> = {
  area?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  available?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  kind?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  label?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type WorkerFileDeletionResolvers<ContextType = any, ParentType extends ResolversParentTypes['WorkerFileDeletion'] = ResolversParentTypes['WorkerFileDeletion']> = {
  deleted?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  failed?: Resolver<Array<ResolversTypes['WorkerFileFailure']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type WorkerFileFailureResolvers<ContextType = any, ParentType extends ResolversParentTypes['WorkerFileFailure'] = ResolversParentTypes['WorkerFileFailure']> = {
  area?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  path?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  reason?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type WorkerFileGroupResolvers<ContextType = any, ParentType extends ResolversParentTypes['WorkerFileGroup'] = ResolversParentTypes['WorkerFileGroup']> = {
  fileCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  folders?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  jobExists?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  jobId?: Resolver<Maybe<ResolversTypes['ObjectId']>, ParentType, ContextType>;
  kind?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  lastModified?: Resolver<ResolversTypes['Timestamp'], ParentType, ContextType>;
  sheetId?: Resolver<Maybe<ResolversTypes['ObjectId']>, ParentType, ContextType>;
  sheetName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  status?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  timestamp?: Resolver<Maybe<ResolversTypes['Timestamp']>, ParentType, ContextType>;
  totalSize?: Resolver<ResolversTypes['Float'], ParentType, ContextType>;
  workbookId?: Resolver<Maybe<ResolversTypes['ObjectId']>, ParentType, ContextType>;
  workbookName?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type WorkerFilesResolvers<ContextType = any, ParentType extends ResolversParentTypes['WorkerFiles'] = ResolversParentTypes['WorkerFiles']> = {
  areas?: Resolver<Array<ResolversTypes['WorkerFileArea']>, ParentType, ContextType>;
  groups?: Resolver<Array<ResolversTypes['WorkerFileGroup']>, ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type Resolvers<ContextType = any> = {
  AgeDistributionItem?: AgeDistributionItemResolvers<ContextType>;
  AgeDistributionReport?: AgeDistributionReportResolvers<ContextType>;
  AnomalyIndices?: AnomalyIndicesResolvers<ContextType>;
  AnomalyReport?: AnomalyReportResolvers<ContextType>;
  ApiToken?: ApiTokenResolvers<ContextType>;
  AppLogEntry?: AppLogEntryResolvers<ContextType>;
  AppLogs?: AppLogsResolvers<ContextType>;
  ClassYearDistributionItem?: ClassYearDistributionItemResolvers<ContextType>;
  Config?: ConfigResolvers<ContextType>;
  CreatedApiToken?: CreatedApiTokenResolvers<ContextType>;
  Data?: GraphQLScalarType;
  DistributionReport?: DistributionReportResolvers<ContextType>;
  DocumentDownload?: DocumentDownloadResolvers<ContextType>;
  DocumentFile?: DocumentFileResolvers<ContextType>;
  DocumentFolder?: DocumentFolderResolvers<ContextType>;
  DocumentRule?: DocumentRuleResolvers<ContextType>;
  DocumentSchool?: DocumentSchoolResolvers<ContextType>;
  DocumentVariant?: DocumentVariantResolvers<ContextType>;
  ExerciseDistributionAnswers?: ExerciseDistributionAnswersResolvers<ContextType>;
  ExerciseDistributionItem?: ExerciseDistributionItemResolvers<ContextType>;
  ExerciseReport?: ExerciseReportResolvers<ContextType>;
  JSON?: GraphQLScalarType;
  Mutation?: MutationResolvers<ContextType>;
  MyDocumentFile?: MyDocumentFileResolvers<ContextType>;
  MyDocumentFolder?: MyDocumentFolderResolvers<ContextType>;
  MyDocumentSchool?: MyDocumentSchoolResolvers<ContextType>;
  ObjectId?: GraphQLScalarType;
  OlifogliWorkerStatus?: OlifogliWorkerStatusResolvers<ContextType>;
  OlimanagerAddressBook?: OlimanagerAddressBookResolvers<ContextType>;
  OlimanagerAddressBookDistrict?: OlimanagerAddressBookDistrictResolvers<ContextType>;
  OlimanagerAddressBookSchool?: OlimanagerAddressBookSchoolResolvers<ContextType>;
  OlimanagerAddressBookSheet?: OlimanagerAddressBookSheetResolvers<ContextType>;
  OlimanagerContact?: OlimanagerContactResolvers<ContextType>;
  OlimanagerCreateResult?: OlimanagerCreateResultResolvers<ContextType>;
  OlimanagerImport?: OlimanagerImportResolvers<ContextType>;
  OlimanagerImportSheet?: OlimanagerImportSheetResolvers<ContextType>;
  OlimanagerJob?: OlimanagerJobResolvers<ContextType>;
  OlimanagerJobItem?: OlimanagerJobItemResolvers<ContextType>;
  OlimanagerMyDistrict?: OlimanagerMyDistrictResolvers<ContextType>;
  OlimanagerMyRoles?: OlimanagerMyRolesResolvers<ContextType>;
  OlimanagerMySchool?: OlimanagerMySchoolResolvers<ContextType>;
  OlimanagerResultDifference?: OlimanagerResultDifferenceResolvers<ContextType>;
  OlimanagerRowData?: OlimanagerRowDataResolvers<ContextType>;
  OlimanagerSheetContest?: OlimanagerSheetContestResolvers<ContextType>;
  OlimanagerSheetEdition?: OlimanagerSheetEditionResolvers<ContextType>;
  OlimanagerSheetOlympiad?: OlimanagerSheetOlympiadResolvers<ContextType>;
  OlimanagerUpdateExtraFieldsResult?: OlimanagerUpdateExtraFieldsResultResolvers<ContextType>;
  OlimanagerVenueSheet?: OlimanagerVenueSheetResolvers<ContextType>;
  OlimanagerVenueSheetsPreview?: OlimanagerVenueSheetsPreviewResolvers<ContextType>;
  OmrWorkerInstance?: OmrWorkerInstanceResolvers<ContextType>;
  OmrWorkerStatus?: OmrWorkerStatusResolvers<ContextType>;
  OpenedDocumentFolder?: OpenedDocumentFolderResolvers<ContextType>;
  Permission?: PermissionResolvers<ContextType>;
  Query?: QueryResolvers<ContextType>;
  RankingReport?: RankingReportResolvers<ContextType>;
  ReportEntry?: ReportEntryResolvers<ContextType>;
  ReportEntrySheet?: ReportEntrySheetResolvers<ContextType>;
  Row?: RowResolvers<ContextType>;
  RowHistoryEntry?: RowHistoryEntryResolvers<ContextType>;
  ScanJob?: ScanJobResolvers<ContextType>;
  ScanMessage?: ScanMessageResolvers<ContextType>;
  ScanResults?: ScanResultsResolvers<ContextType>;
  ScanSheetJob?: ScanSheetJobResolvers<ContextType>;
  ScoreDistributionItem?: ScoreDistributionItemResolvers<ContextType>;
  Setting?: SettingResolvers<ContextType>;
  Sheet?: SheetResolvers<ContextType>;
  Subscription?: SubscriptionResolvers<ContextType>;
  TimeDistributionItem?: TimeDistributionItemResolvers<ContextType>;
  TimeDistributionReport?: TimeDistributionReportResolvers<ContextType>;
  Timestamp?: GraphQLScalarType;
  User?: UserResolvers<ContextType>;
  UserCursor?: UserCursorResolvers<ContextType>;
  Workbook?: WorkbookResolvers<ContextType>;
  WorkerFile?: WorkerFileResolvers<ContextType>;
  WorkerFileArea?: WorkerFileAreaResolvers<ContextType>;
  WorkerFileDeletion?: WorkerFileDeletionResolvers<ContextType>;
  WorkerFileFailure?: WorkerFileFailureResolvers<ContextType>;
  WorkerFileGroup?: WorkerFileGroupResolvers<ContextType>;
  WorkerFiles?: WorkerFilesResolvers<ContextType>;
};

