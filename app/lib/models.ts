import { ObjectId } from 'bson';

export type Account = {
    _id: ObjectId
    provider: string
    providerAccountId: string
    userId: ObjectId
    accessToken?: string
    refreshToken?: string
    idToken: string
    expiresAt?: Date | null
    scope?: string // scope concessi; assente negli account salvati prima del rinnovo dei token
    refreshLockedUntil?: Date // rinnovo del token in corso (app/lib/olimanagerToken.ts)
    updatedAt?: Date | null
}

export type User = {
    _id: ObjectId
    name: string
    email: string
    isAdmin?: boolean // può fare tutto
    isSupervisor?: boolean // può vedere tutto, ma non modificare
    createdAt?: Date
    lastLogin?: Date
}

/**
 * Personal API token: lets a program (for example an AI agent) call /graphql
 * and the REST routes on behalf of the user, with the user's permissions.
 * Only the SHA-256 hash is stored; `hint` is the start shown in the list.
 * MongoDB deletes the token when it expires (TTL index on expiresAt).
 */
export type ApiToken = {
    _id: ObjectId
    userId: ObjectId
    name: string
    hash: string
    hint: string
    readOnly: boolean
    createdAt: Date
    expiresAt: Date
    lastUsedAt?: Date
}

/**
 * manager (responsabile): può fare tutto sui fogli dove ha questo permesso
 *        in particolare può dare permessi manager/editor/viewer a chi vuole
 *        (gli amministratori globali hanno questo ruolo su tutti i fogli)
 * editor (aiutante): può modificare i dati, ma non i metadati (nome, schema, permessi)
 * viewer (osservatore): può solo vedere i dati, non può modificarli
 *        (i supervisori globali hanno questo ruolo su tutti i fogli)
 */

export type SheetPermissionRole = 'manager' | 'editor' | 'viewer';

export type Permission = {
    email: string
    role: SheetPermissionRole
}

export type Sheet = {
    _id: ObjectId
    name: string
    schema: string
    createdBy?: string // email di chi ha creato il foglio; solo informativo
    permissions: Permission[]
    workbookId: ObjectId
    commonData: Record<string, string>
    createdAt: Date
    updatedAt: Date

    // denormalized statistics
    nRows: number // Numero di righe collegate (denormalizzato, gestito con transazioni)
    nValidRows: number // Numero di righe valide con error='' e non vuote (denormalizzato, gestito con transazioni)
    nEmptyRows: number // Numero di righe con tutti i campi vuoti, mai valide (denormalizzato, gestito con transazioni)
    nSyncedRows: number // Numero di righe sincronizzate con Olimanager (denormalizzato, gestito con transazioni)
    nOlimanagerErrors: number // Numero di righe con l'ultimo trasferimento Olimanager fallito, olimanager.error (denormalizzato)
    anomalies: number // Numero totale di anomalie nelle righe valide (denormalizzato, gestito con transazioni)
    nScanJobs: number // Numero di ScanJobs associati a questo foglio (denormalizzato, gestito con transazioni)
    nScanSheetJobs: number // Numero di ScanSheetJobs associati a questo foglio (denormalizzato, gestito con transazioni)

    olimanagerJobId?: ObjectId // prevents unlocking/reopening while a check is queued or running
    closed?: boolean
    closedBy?: string
    closedOn?: Date
    locked?: boolean
    lockedBy?: string
    lockedOn?: Date
}

export type Data = {
  [key: string]: string
}

export type Row = {
    _id: ObjectId
    sheetId: ObjectId
    error: string // eventuale errore di validazione
    anomalies: number // numero di anomalie riscontrate in questa riga

    data: Data

    createdOn: Date
    createdBy: string
    updatedOn: Date
    updatedBy: string
    olimanager?: {
        participantId?: string
        contestId?: string
        participantCreatedOn?: Date 
        resultsUpdatedOn?: Date
        resultsSnapshot?: OlimanagerResultsSnapshot
        error: string
    }
    encrypted_data?: string // se presente, i dati originali della riga criptati
}

// A snapshot of a row in `row_history`: the row fields as they were before a
// change or a deletion, with the row _id in `rowId` (docs/architettura.md).
export type RowHistoryEntry = Omit<Row, '_id'> & {
    _id: ObjectId
    rowId: ObjectId
    reason: 'modified' | 'deleted'
    at: Date // when the row was changed or deleted
    by: string // email of who changed or deleted it
    restoredOn?: Date // a deleted row that has been restored
    restoredBy?: string
}

export type Workbook = {
    _id: ObjectId
    name: string
    commonData: Record<string, string>
    createdOn: Date
    updatedOn: Date
    createdBy: string // email di chi ha creato il raccoglitore; solo informativo
    updatedBy: string
}

export type ScanMessage = {
    status: string
    message: string
    timestamp: Date
}

export type ScanJob = {
    _id: ObjectId
    sheetId: ObjectId
    timestamp: Date
    createdBy: string // email di chi ha caricato il PDF; solo informativo
    messages: ScanMessage[]
}

export type ScanResults = {
    _id: ObjectId
    jobId: ObjectId
    image: string
    rawData: Data
}

export type ScanSheetJob = {
    _id: ObjectId
    sheetId: ObjectId
    timestamp: Date
    filename?: string
    status: 'pending' | 'completed' | 'error' | 'processing'
    message: string
    createdBy: string
    nRows?: number // pagine con i dati degli studenti (assente nei lavori più vecchi)
    nBlankSheets?: number // pagine bianche, senza dati personali, in fondo al PDF (per ora sempre 1)
}

export type Setting = {
    _id: ObjectId
    key: string
    value: string
    updatedBy: string
    updatedOn: Date
}

// Legacy check jobs without checkMode keep their local-only behavior.
export type OlimanagerJob = {
    _id: ObjectId
    operation: 'check_participants' | 'match_or_create_participants' | 'update_results' | 'crypt_sheets' | 'decrypt_sheets' | 'import_participants'
    checkMode?: 'local' | 'remote'
    rowIds: ObjectId[]
    sheetIds: ObjectId[]
    affectedSheetIds: ObjectId[]
    endpoint: string
    createdBy: ObjectId
    createdAt: Date
    // awaiting_confirmation and cancelled are used only by import_participants.
    status: 'queued' | 'preparing' | 'running' | 'completed' | 'completed_with_errors' | 'failed' | 'needs_login' | 'awaiting_confirmation' | 'cancelled'
    totalRows: number
    succeededRows: number
    failedRows: number
    skippedRows?: number
    cryptKeyExpiresAt?: Date // Availability of the key held only in worker memory
    preparedAt?: Date
    startedAt?: Date
    finishedAt?: Date
    error?: string
    leaseOwner?: string
    leaseExpiresAt?: Date
    // import_participants: target of the import and outcome of the preview.
    workbookId?: ObjectId
    importSchema?: string
    importContestId?: number
    warnings?: string[]
    alreadyPresentRows?: number // participants already linked to a row, not part of totalRows
    confirmedAt?: Date
    confirmedBy?: ObjectId
}

export type OlimanagerJobItem = {
    _id: ObjectId
    jobId: ObjectId
    rowId: ObjectId
    sheetId?: ObjectId
    status: 'pending' | 'succeeded' | 'failed' | 'skipped'
    checkResult?: OlimanagerCheckResult['result']
    resultDifferences?: OlimanagerResultDifference[]
    differences?: string[]
    participantId?: string
    competitorId?: string
    competitorCreated?: boolean
    participantCreated?: boolean
    multipleCompetitorsMatched?: boolean
    // import_participants: data of the row to create (rowId is preallocated); removed when the job ends.
    importData?: Data
    attempts: number
    error?: string
    finishedAt?: Date
}

export type OlimanagerResultsSnapshot = {
    endpoint: string
    contestId: string
    participantId: string
    scores: { problemIndex: number, score: number | null, disqualified: boolean | null }[]
    totalScore: number | null
}

export type OlimanagerResultDifference = { field: string, localValue: string, remoteValue: string }

export type OlimanagerCheckResult = {
    result: 'imported' | 'already_present' | 'matched' | 'unmatched' | 'different' | 'not_found' | 'wrong_contest' | 'wrong_school' | 'unverifiable' | 'needs_login' | 'created' | 'linked' | 'already_linked' | 'absent' | 'not_linked' | 'results_updated' | 'results_unchanged' | 'results_conflict'
    remoteResults?: OlimanagerResultsSnapshot
    resultsSnapshot?: OlimanagerResultsSnapshot
    resultDifferences?: OlimanagerResultDifference[]
    contestId?: string
    competitorCreated?: boolean
    participantCreated?: boolean
    multipleCompetitorsMatched?: boolean
    error?: string
    differences?: string[]
    participantId?: string
    competitorId?: string
}

// OAuth delegation of a job: while it exists, the worker may read olimanager
// with the tokens of the administrator who queued the job (job.createdBy).
// Private collection, never exposed through GraphQL or websocket payloads.
export type OlimanagerJobCredential = {
    _id: ObjectId
    userId: ObjectId
    expiresAt: Date
}

/**
 * Documenti di gara (docs/documenti.md). Un fascicolo raccoglie dei file;
 * i file possono avere una variante. A ogni scuola viene assegnata una
 * variante del fascicolo quando l'RI lo apre: la scuola riceve i file di
 * quella variante e quelli senza variante.
 */

// Per ora un solo tipo: RI di un'iscrizione valida all'edizione del fascicolo.
export type DocumentRule = { kind: 'ri' }

export type DocumentFolder = {
    _id: ObjectId
    title: string
    olympiadId: string
    editionId: string
    rules: DocumentRule[] // vuoto: solo gli amministratori
    schoolMode?: 'all' | 'only' | 'except' // scuole ammesse dalla regola: tutte, solo quelle elencate, tutte tranne quelle; assente = tutte
    schoolCodes?: string[] // codici meccanografici dell'elenco; vuoto con 'all'
    opensAt?: Date | null // senza data di apertura il fascicolo non è disponibile
    closesAt?: Date | null // senza data di chiusura non chiude
    createdBy: string // email; solo informativo
    createdOn: Date
    updatedBy: string
    updatedOn: Date
}

export type DocumentFile = {
    _id: ObjectId
    folderId: ObjectId
    filename: string // nome con cui è stato caricato
    downloadName: string // nome del file scaricato
    variant: string // '' = per tutte le scuole
    size: number
    sha256: string
    uploadedBy: string // email; solo informativo
    uploadedOn: Date
    updatedBy: string
    updatedOn: Date
}

// Unica per (folderId, schoolCode).
export type DocumentAssignment = {
    _id: ObjectId
    folderId: ObjectId
    schoolCode: string
    variant: string
    assignedOn: Date
    assignedTo: ObjectId // utente che ha aperto il fascicolo
}

export type DocumentDownload = {
    _id: ObjectId
    folderId: ObjectId
    fileId: ObjectId
    variant: string
    sha256: string
    userId: ObjectId
    schoolCode?: string // assente per i download degli amministratori
    at: Date
    deletedFilename?: string // nome scaricato del file, se è stato eliminato
}
