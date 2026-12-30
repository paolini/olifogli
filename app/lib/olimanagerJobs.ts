import { ObjectId, type ClientSession, type Db, type Filter } from 'mongodb'
import type { OlimanagerJob, OlimanagerJobItem, OlimanagerJobCredential, OlimanagerCheckResult, Row, RowHistoryEntry, Sheet, Workbook, User } from './models'
import { rowHistoryEntry } from './rowHistory'
import { recountOlimanagerErrors } from './rowCounters'
import { appLog } from './appLog'

export type Transaction = <T>(fn: (session: ClientSession) => Promise<T>) => Promise<T>
const LEASE_MS = 60_000
const BATCH_SIZE = 200
// Rows checked together by an inspector that supports `many`.
const INSPECT_BATCH_SIZE = 50
const unique = (ids: ObjectId[]) => [...new Map(ids.map(id => [id.toString(), id])).values()]

export function jobCollections(db: Db) {
    return {
        jobs: db.collection<OlimanagerJob>('olimanager_jobs'),
        items: db.collection<OlimanagerJobItem>('olimanager_job_items'),
        credentials: db.collection<OlimanagerJobCredential>('olimanager_job_credentials'),
        rows: db.collection<Row>('rows'), rowHistory: db.collection<RowHistoryEntry>('row_history'), sheets: db.collection<Sheet>('sheets'),
        workbooks: db.collection<Workbook>('workbooks'), users: db.collection<User>('users'),
    }
}

// Index creation is idempotent but not free: run it once per database and process.
const indexesReady = new WeakMap<Db, Promise<void>>()

export function ensureJobIndexes(db: Db): Promise<void> {
    let ready = indexesReady.get(db)
    if (!ready) {
        ready = createJobIndexes(db)
        indexesReady.set(db, ready)
        // A failed attempt is retried on the next call.
        ready.catch(() => indexesReady.delete(db))
    }
    return ready
}

async function createJobIndexes(db: Db) {
    const { jobs, items, credentials } = jobCollections(db)
    await jobs.createIndex({ status: 1, leaseExpiresAt: 1, createdAt: 1 })
    await jobs.createIndex({ affectedSheetIds: 1, createdAt: -1 })
    await jobs.createIndex({ operation: 1, status: 1, cryptKeyExpiresAt: 1 })
    await items.createIndex({ jobId: 1, rowId: 1 }, { unique: true })
    await items.createIndex({ jobId: 1, status: 1, _id: 1 })
    await credentials.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
}

export async function queueOlimanagerJob(db: Db, transaction: Transaction, user: User,
    targets: { rowIds?: ObjectId[] | null, sheetIds?: ObjectId[] | null }, endpoint: string,
    protect?: (job: OlimanagerJob) => OlimanagerJobCredential,
    operation: OlimanagerJob['operation'] = 'check_participants',
    details: Pick<OlimanagerJob, 'workbookId' | 'importSchema' | 'importContestId'> = {},
): Promise<OlimanagerJob> {
    if (!user.isAdmin) throw new Error('non autorizzato')
    if (!['check_participants', 'match_or_create_participants', 'update_results', 'crypt_sheets', 'decrypt_sheets', 'import_participants'].includes(operation)) throw new Error('Operazione Olimanager non supportata.')
    if (operation !== 'check_participants' && operation !== 'crypt_sheets' && operation !== 'decrypt_sheets' && !protect) throw new Error('Il trasferimento richiede una delega OAuth.')
    const rowIds = unique(targets.rowIds || []), sheetIds = unique(targets.sheetIds || [])
    if (!rowIds.length && !sheetIds.length) throw new Error('Selezionare almeno una riga o un foglio.')
    const crypt = operation === 'crypt_sheets' || operation === 'decrypt_sheets'
    // Participants are imported before the contest, into sheets still open.
    const requiresLock = !crypt && operation !== 'import_participants'
    const url = crypt ? null : new URL(endpoint)
    if (url && (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash)) {
        throw new Error('OLIMANAGER_GRAPHQL_ENDPOINT non valido.')
    }
    await ensureJobIndexes(db)
    const { jobs, rows, sheets, credentials } = jobCollections(db)
    const queued = await transaction(async session => {
        const explicitRows = await rows.find({ _id: { $in: rowIds } }, { session, projection: { sheetId: 1 } }).toArray()
        if (explicitRows.length !== rowIds.length) throw new Error('Una delle righe selezionate non esiste più.')
        const affectedSheetIds = unique([...sheetIds, ...explicitRows.map(row => row.sheetId)])
        const selectedSheets = await sheets.find({ _id: { $in: affectedSheetIds } }, { session }).toArray()
        if (selectedSheets.length !== affectedSheetIds.length) throw new Error('Uno dei fogli selezionati non esiste più.')
        for (const sheet of selectedSheets) {
            if (requiresLock && !sheet.locked) throw new Error(`Finalizzare il foglio «${sheet.name}» prima del lavoro Olimanager.`)
            if (sheet.olimanagerJobId) throw new Error(`Il foglio «${sheet.name}» ha già un lavoro Olimanager attivo.`)
        }
        const job: OlimanagerJob = {
            _id: new ObjectId(), operation, checkMode: protect ? 'remote' : 'local', rowIds, sheetIds, affectedSheetIds,
            endpoint: url?.href || '', createdBy: user._id, createdAt: new Date(), status: 'queued',
            totalRows: 0, succeededRows: 0, failedRows: 0, skippedRows: 0, ...details,
        }
        // Lock sheets and enqueue atomically, also serializing concurrent queue/reopen requests.
        const locked = await sheets.updateMany({ _id: { $in: affectedSheetIds }, ...(requiresLock ? { locked: true } : {}),
            olimanagerJobId: { $exists: false } }, { $set: { olimanagerJobId: job._id } }, { session })
        if (locked.matchedCount !== affectedSheetIds.length) throw new Error('La selezione è cambiata: riprovare.')
        if (crypt) job.cryptKeyExpiresAt = new Date(Date.now() + LEASE_MS)
        if (protect) await credentials.insertOne(protect(job), { session })
        await jobs.insertOne(job, { session })
        return job
    })
    appLog('olimanager_job.queued', { jobId: queued._id.toString(), operation,
        sheetCount: queued.affectedSheetIds.length, rowCount: rowIds.length }, { userId: user._id })
    return queued
}

export const queueOlimanagerCheck = queueOlimanagerJob

export async function resumeOlimanagerCheck(db: Db, transaction: Transaction, user: User, jobId: ObjectId,
    protect: (job: OlimanagerJob) => OlimanagerJobCredential, endpoint: string,
): Promise<OlimanagerJob> {
    if (!user.isAdmin) throw new Error('non autorizzato')
    const { jobs, credentials } = jobCollections(db)
    return transaction(async session => {
        const job = await jobs.findOne({ _id: jobId }, { session })
        if (!job || job.checkMode !== 'remote' || job.status !== 'needs_login') throw new Error('Il lavoro non è in attesa di un nuovo login.')
        if (!job.createdBy.equals(user._id)) throw new Error('Solo l’amministratore che ha avviato il lavoro può rinnovare la delega OAuth.')
        if (job.endpoint !== new URL(endpoint).href) throw new Error('L’endpoint configurato è diverso da quello del lavoro.')
        await credentials.replaceOne({ _id: job._id }, protect(job), { upsert: true, session })
        await jobs.updateOne({ _id: job._id, status: 'needs_login' }, {
            $set: { status: 'queued' }, $unset: { error: '', leaseOwner: '', leaseExpiresAt: '' },
        }, { session })
        return { ...job, status: 'queued', error: undefined }
    })
}

// The preview of an import waits for an administrator: confirming queues the
// creation of the rows, which needs no OAuth delegation.
export async function confirmParticipantImport(db: Db, transaction: Transaction, user: User, jobId: ObjectId): Promise<OlimanagerJob> {
    if (!user.isAdmin) throw new Error('non autorizzato')
    const { jobs, sheets } = jobCollections(db)
    const confirmed = await transaction(async session => {
        const job = await jobs.findOne({ _id: jobId }, { session })
        if (!job || job.operation !== 'import_participants' || job.status !== 'awaiting_confirmation') throw new Error('L’importazione non è in attesa di conferma.')
        const existing = await sheets.find({ _id: { $in: job.affectedSheetIds } }, { session, projection: { _id: 1, name: 1, olimanagerJobId: 1 } }).toArray()
        const busy = existing.find(sheet => sheet.olimanagerJobId)
        if (busy) throw new Error(`Il foglio «${busy.name}» ha già un lavoro Olimanager attivo.`)
        const reserved = await sheets.updateMany({ _id: { $in: existing.map(sheet => sheet._id) }, olimanagerJobId: { $exists: false } },
            { $set: { olimanagerJobId: job._id } }, { session })
        if (reserved.matchedCount !== existing.length) throw new Error('La selezione è cambiata: riprovare.')
        const update = { status: 'queued' as const, confirmedAt: new Date(), confirmedBy: user._id }
        const result = await jobs.updateOne({ _id: job._id, status: 'awaiting_confirmation' }, { $set: update }, { session })
        if (!result.matchedCount) throw new Error('L’importazione non è in attesa di conferma.')
        return { ...job, ...update }
    })
    appLog('olimanager_job.import_confirmed', { jobId: confirmed._id.toString(), rowCount: confirmed.totalRows }, { userId: user._id })
    return confirmed
}

export async function cancelParticipantImport(db: Db, transaction: Transaction, user: User, jobId: ObjectId): Promise<OlimanagerJob> {
    if (!user.isAdmin) throw new Error('non autorizzato')
    const { jobs, items, sheets, credentials } = jobCollections(db)
    const cancelled = await transaction(async session => {
        const job = await jobs.findOne({ _id: jobId }, { session })
        if (!job || job.operation !== 'import_participants' || !['awaiting_confirmation', 'needs_login'].includes(job.status)) {
            throw new Error('Si può annullare solo un’importazione in attesa di conferma o di un nuovo login.')
        }
        const update = { status: 'cancelled' as const, finishedAt: new Date() }
        const result = await jobs.updateOne({ _id: job._id, status: job.status }, { $set: update }, { session })
        if (!result.matchedCount) throw new Error('Lo stato dell’importazione è cambiato: riprovare.')
        // The preview holds personal data that is no longer needed.
        await items.deleteMany({ jobId: job._id }, { session })
        await credentials.deleteOne({ _id: job._id }, { session })
        await sheets.updateMany({ olimanagerJobId: job._id }, { $unset: { olimanagerJobId: '' } }, { session })
        return { ...job, ...update }
    })
    appLog('olimanager_job.import_cancelled', { jobId: cancelled._id.toString() }, { userId: user._id })
    return cancelled
}

class LeaseLost extends Error {}
class WorkerStopped extends Error {}

// What runNextOlimanagerJob hands to the participant import, which has its own phases.
export type ImportJobContext = {
    job: OlimanagerJob
    user: User
    owner: string
    collections: ReturnType<typeof jobCollections>
    transaction: Transaction
    now: () => Date
    checkpoint: (session: ClientSession, update?: Partial<OlimanagerJob>) => Promise<void>
    finish: (status: OlimanagerJob['status'], error?: string) => Promise<void>
    pauseForLogin: (error: string) => Promise<void>
    checkStop: () => void
}

type InspectEntry = { row: Row, sheet: Sheet, workbook: Workbook }
// Checks rows against Olimanager; `many` checks several rows with fewer
// requests, calling `keepAlive` before each request for a single row.
export type JobInspector = ((row: Row, sheet: Sheet, workbook: Workbook) => Promise<OlimanagerCheckResult>) & {
    many?: (entries: InspectEntry[], keepAlive?: () => Promise<void>) => Promise<OlimanagerCheckResult[]>
}
const INSPECT_OK: OlimanagerCheckResult['result'][] = ['matched', 'unmatched', 'created', 'linked', 'already_linked', 'absent', 'not_linked', 'results_updated', 'results_unchanged']

type WorkerOptions = {
    workerId: string
    validate: (row: Row, sheet: Sheet, workbook: Workbook) => void
    createInspector?: (job: OlimanagerJob) => Promise<JobInspector>
    encryptionKeys?: ReadonlyMap<string, (row: Row, sheet: Sheet) => Record<string, string> | Promise<Record<string, string>>>
    runImport?: (context: ImportJobContext) => Promise<void>
    now?: () => Date
    shouldStop?: () => boolean
}

export async function runNextOlimanagerJob(db: Db, transaction: Transaction, options: WorkerOptions): Promise<boolean> {
    const { jobs, items, rows, rowHistory, sheets, workbooks, users, credentials } = jobCollections(db)
    const now = options.now || (() => new Date())
    // A unique lease per claim prevents an old incarnation of a worker from committing.
    const owner = `${options.workerId}:${new ObjectId()}`
    // A lost in-memory key cannot be recovered after a worker restart.
    for await (const expired of jobs.find({ operation: { $in: ['crypt_sheets', 'decrypt_sheets'] }, status: { $in: ['queued', 'preparing', 'running'] },
        cryptKeyExpiresAt: { $lte: now() } })) {
        await transaction(async session => {
            const failed = await jobs.updateOne({ _id: expired._id, status: { $in: ['queued', 'preparing', 'running'] }, cryptKeyExpiresAt: { $lte: now() } },
                { $set: { status: 'failed', finishedAt: now(), error: `Il worker è stato interrotto e il segreto in memoria è andato perso. Avviare nuovamente ${expired.operation === 'decrypt_sheets' ? 'Decripta' : 'Cripta'}.` },
                    $unset: { leaseOwner: '', leaseExpiresAt: '' } }, { session })
            if (failed.matchedCount) await sheets.updateMany({ olimanagerJobId: expired._id }, { $unset: { olimanagerJobId: '' } }, { session })
        })
    }
    const job = await jobs.findOneAndUpdate({ $and: [ { $or: [
        { operation: { $in: ['check_participants', 'match_or_create_participants', 'update_results', 'import_participants'] } },
        { operation: { $in: ['crypt_sheets', 'decrypt_sheets'] }, _id: { $in: [...(options.encryptionKeys?.keys() || [])].map(id => new ObjectId(id)) }, cryptKeyExpiresAt: { $gt: now() } },
    ] }, { $or: [
        { status: 'queued' },
        { status: { $in: ['preparing', 'running'] }, leaseExpiresAt: { $lte: now() } },
    ] } ] }, { $set: { status: 'preparing', leaseOwner: owner, leaseExpiresAt: new Date(now().getTime() + LEASE_MS) } },
    { sort: { createdAt: 1 }, returnDocument: 'after' })
    if (!job) return false
    const startedAt = job.startedAt || now()
    const isCryptography = job.operation === 'crypt_sheets' || job.operation === 'decrypt_sheets'

    async function checkpoint(session: ClientSession, update: Partial<OlimanagerJob> = {}) {
        const result = await jobs.updateOne({ _id: job!._id, leaseOwner: owner, leaseExpiresAt: { $gt: now() },
            ...(isCryptography ? { cryptKeyExpiresAt: { $gt: now() } } : {}) },
            { $set: { ...update, leaseExpiresAt: new Date(now().getTime() + LEASE_MS) } }, { session })
        if (!result.matchedCount) throw new LeaseLost()
    }
    async function finish(status: OlimanagerJob['status'], error?: string) {
        await transaction(async session => {
            await checkpoint(session)
            await jobs.updateOne({ _id: job!._id, leaseOwner: owner }, {
                $set: { status, finishedAt: now(), ...(error ? { error } : {}) },
                $unset: { leaseOwner: '', leaseExpiresAt: '' },
            }, { session })
            await credentials.deleteOne({ _id: job!._id }, { session })
            await sheets.updateMany({ olimanagerJobId: job!._id }, { $unset: { olimanagerJobId: '' } }, { session })
        })
        appLog('olimanager_job.finished', { jobId: job!._id.toString(), operation: job!.operation, status },
            { level: status === 'failed' ? 'warn' : 'info', userId: job!.createdBy })
    }
    function checkStop() { if (options.shouldStop?.()) throw new WorkerStopped() }
    // Two rows linked to the same participant are a duplicate (Olimanager
    // matches a student by name, class year and section or birth date): such
    // a link is never created, and rows already sharing one are not processed.
    // Duplicates come from the same school, hence from the sheets of the job.
    const duplicateError = (other: Pick<Row, 'data'> | null | undefined, sheetName: string | undefined) =>
        `Anche ${other?.data?.surname ? `la riga «${other.data.surname}»` : 'un’altra riga'}${sheetName ? ` del foglio «${sheetName}»` : ''} è collegata allo stesso partecipante Olimanager: probabile duplicato, correggere le righe prima di procedere.`
    async function sharedLinks(entries: Row[]): Promise<Map<string, string>> {
        const linked = entries.filter(row => row.olimanager?.participantId)
        const errors = new Map<string, string>()
        if (!linked.length) return errors
        const others = await rows.find({ sheetId: { $in: job!.affectedSheetIds },
            'olimanager.participantId': { $in: [...new Set(linked.map(row => row.olimanager!.participantId!))] } },
        { projection: { _id: 1, sheetId: 1, 'data.surname': 1, olimanager: 1 } }).toArray()
        const names = new Map((await sheets.find({ _id: { $in: unique(others.map(row => row.sheetId)) } }, { projection: { name: 1 } }).toArray())
            .map(sheet => [sheet._id.toString(), sheet.name]))
        for (const row of linked) {
            const { participantId, contestId } = row.olimanager!
            const other = others.find(candidate => !candidate._id.equals(row._id) && candidate.olimanager?.participantId === participantId &&
                (!contestId || !candidate.olimanager?.contestId || candidate.olimanager.contestId === contestId))
            if (other) errors.set(row._id.toString(), duplicateError(other, names.get(other.sheetId.toString())))
        }
        return errors
    }
    // After the rows, encrypt or decrypt the row history of the reserved sheets
    // (old versions and deleted rows), with the same key. Returns the failures.
    async function cryptRowHistory(): Promise<number> {
        const decrypt = job!.operation === 'decrypt_sheets'
        const encrypt = options.encryptionKeys?.get(job!._id.toString())
        if (!encrypt) throw new Error('Segreto di crittografia/decrittazione non disponibile.')
        const sheetIds = (await sheets.find({ olimanagerJobId: job!._id }, { projection: { _id: 1 } }).toArray()).map(sheet => sheet._id)
        let failures = 0
        let after: ObjectId | undefined
        while (true) {
            checkStop()
            const batch = await rowHistory.find({ sheetId: { $in: sheetIds }, encrypted_data: { $exists: decrypt }, ...(after ? { _id: { $gt: after } } : {}) },
                { projection: { _id: 1 } }).sort({ _id: 1 }).limit(decrypt ? 20 : BATCH_SIZE).toArray()
            if (!batch.length) return failures
            after = batch[batch.length - 1]._id
            await transaction(async session => {
                await checkpoint(session)
                for (const { _id } of batch) {
                    const entry = await rowHistory.findOne({ _id }, { session })
                    const sheet = entry && await sheets.findOne({ _id: entry.sheetId, olimanagerJobId: job!._id }, { session })
                    if (!entry || !sheet) continue
                    let update: Record<string, string>
                    try { update = await encrypt({ ...entry, _id: entry.rowId }, sheet) }
                    catch { failures++; continue }
                    if (!Object.keys(update).length && !(decrypt && entry.encrypted_data)) continue
                    await rowHistory.updateOne({ _id }, { ...(Object.keys(update).length ? { $set: update } : {}),
                        ...(decrypt ? { $unset: { encrypted_data: '' as const } } : {}) }, { session })
                }
            })
        }
    }
    async function pauseForLogin(error: string) {
        await transaction(async session => {
            await checkpoint(session)
            await jobs.updateOne({ _id: job!._id, leaseOwner: owner }, {
                $set: { status: 'needs_login', error }, $unset: { leaseOwner: '', leaseExpiresAt: '' },
            }, { session })
            await credentials.deleteOne({ _id: job!._id }, { session })
        })
    }
    try {
        const user = await users.findOne({ _id: job.createdBy })
        if (!user?.isAdmin) {
            await finish('failed', 'L’utente che ha richiesto il lavoro non è più amministratore.')
            return true
        }
        if (job.operation === 'import_participants') {
            if (!options.runImport) throw new Error('Importazione non supportata da questa versione del worker.')
            await options.runImport({ job, user, owner, collections: jobCollections(db), transaction, now,
                checkpoint, finish, pauseForLogin, checkStop })
            return true
        }
        const inspect = job.checkMode === 'remote' ? await options.createInspector?.(job) : null
        if (job.checkMode === 'remote' && !inspect) throw new Error('Verifica remota non supportata da questa versione del worker.')
        if (!job.preparedAt) {
            const selection: Filter<Row> = { $or: [
                { _id: { $in: job.rowIds } }, { sheetId: { $in: job.sheetIds } },
            ] }
            // Explicit IDs also get an item if the row disappeared after enqueueing.
            let pending: { rowId: ObjectId, sheetId?: ObjectId }[] = job.rowIds.map(rowId => ({ rowId }))
            async function flush() {
                checkStop()
                if (!pending.length) return
                const batch = pending
                pending = []
                await transaction(async session => {
                    await checkpoint(session, { startedAt })
                    await items.bulkWrite(batch.map(({ rowId, sheetId }) => ({ updateOne: {
                        filter: { jobId: job!._id, rowId },
                        update: { $setOnInsert: { jobId: job!._id, rowId, status: 'pending', attempts: 0 }, ...(sheetId ? { $set: { sheetId } } : {}) },
                        upsert: true,
                    } })), { session })
                })
            }
            while (pending.length > BATCH_SIZE) {
                const rest = pending.splice(BATCH_SIZE)
                await flush()
                pending = rest
            }
            await flush()
            for await (const row of rows.find(selection, { projection: { _id: 1, sheetId: 1 } }).batchSize(BATCH_SIZE)) {
                pending.push({ rowId: row._id, sheetId: row.sheetId })
                if (pending.length >= BATCH_SIZE) await flush()
            }
            await flush()
            const totalRows = await items.countDocuments({ jobId: job._id })
            await transaction(session => checkpoint(session, { preparedAt: now(), totalRows, status: 'running' }))
        } else await transaction(session => checkpoint(session, { status: 'running' }))

        while (true) {
            checkStop()
            const batch = await items.find({ jobId: job._id, status: 'pending' }).sort({ _id: 1 })
                .limit(inspect ? (inspect.many ? INSPECT_BATCH_SIZE : 1) : job.operation === 'decrypt_sheets' ? 20 : BATCH_SIZE).toArray()
            if (!batch.length) break
            const outcomes: { item: OlimanagerJobItem, sheetId?: ObjectId, error?: string, check?: OlimanagerCheckResult }[] = []
            const ready: (InspectEntry & { item: OlimanagerJobItem })[] = []
            for (const item of batch) {
                try {
                    const row = await rows.findOne({ _id: item.rowId })
                    if (!row) throw new Error('La riga non esiste più.')
                    const sheet = await sheets.findOne({ _id: row.sheetId })
                    if (!sheet) throw new Error('Il foglio non esiste più.')
                    if (job.operation !== 'crypt_sheets' && job.operation !== 'decrypt_sheets' && !sheet.locked) throw new Error('Il foglio non è finalizzato.')
                    if (!sheet.olimanagerJobId?.equals(job._id)) throw new Error('Il foglio non è riservato a questo lavoro.')
                    const workbook = await workbooks.findOne({ _id: sheet.workbookId })
                    if (!workbook) throw new Error('La raccolta non esiste più.')
                    if (inspect) ready.push({ item, row, sheet, workbook })
                    else {
                        if (job.operation !== 'crypt_sheets' && job.operation !== 'decrypt_sheets') options.validate(row, sheet, workbook)
                        outcomes.push({ item, sheetId: row.sheetId })
                    }
                } catch (error) {
                    if (error instanceof LeaseLost) throw error
                    outcomes.push({ item, sheetId: item.sheetId, error: error instanceof Error ? error.message : 'Verifica fallita.' })
                }
            }
            // A row that needs a new login stays pending; the others are saved first.
            let loginError: string | undefined
            if (inspect && ready.length) {
                const duplicates = await sharedLinks(ready.map(entry => entry.row))
                for (let i = ready.length - 1; i >= 0; i--) {
                    const error = duplicates.get(ready[i].row._id.toString())
                    if (!error) continue
                    const { item, row } = ready[i]
                    outcomes.push({ item, sheetId: row.sheetId, error,
                        check: { result: 'unverifiable', error, participantId: row.olimanager?.participantId } })
                    ready.splice(i, 1)
                }
            }
            if (inspect && ready.length) {
                const keepAlive = () => transaction(session => checkpoint(session))
                await keepAlive()
                const checks: OlimanagerCheckResult[] = []
                if (inspect.many) {
                    checks.push(...await inspect.many(ready, keepAlive))
                    if (checks.length !== ready.length) throw new Error('Esiti della verifica incompleti.')
                } else for (const [i, entry] of ready.entries()) {
                    if (i) await keepAlive()
                    const check = await inspect(entry.row, entry.sheet, entry.workbook)
                    checks.push(check)
                    if (check.result === 'needs_login') break
                }
                ready.forEach(({ item, row }, i) => {
                    // Rows after a login request were not checked: they stay pending too.
                    const check = checks[i]
                    if (!check) return
                    if (check.result === 'needs_login') {
                        loginError ??= check.error || ''
                        return
                    }
                    outcomes.push({ item, sheetId: row.sheetId, check,
                        ...(!INSPECT_OK.includes(check.result) ? { error: check.error || 'Verifica non riuscita.' } : {}),
                    })
                })
            }
            if (outcomes.length) await transaction(async session => {
                await checkpoint(session)
                if (job.operation === 'crypt_sheets' || job.operation === 'decrypt_sheets') {
                    const encrypt = options.encryptionKeys?.get(job._id.toString())
                    if (!encrypt) throw new Error('Segreto di crittografia/decrittazione non disponibile.')
                    for (const outcome of outcomes) {
                        if (outcome.error) continue
                        // Read and write within the transaction so concurrent edits cannot be lost.
                        const row = await rows.findOne({ _id: outcome.item.rowId }, { session })
                        const sheet = row && await sheets.findOne({ _id: row.sheetId, olimanagerJobId: job._id }, { session })
                        if (!row || !sheet) { outcome.error = 'La riga o il foglio non è più disponibile.'; continue }
                        let update: Record<string, string>
                        try { update = await encrypt(row, sheet) }
                        catch { outcome.error = job.operation === 'decrypt_sheets'
                            ? 'Impossibile decriptare la riga: password errata o dati cifrati danneggiati.'
                            : 'Impossibile cifrare la riga con lo schema del foglio.'; continue }
                        if (Object.keys(update).length || (job.operation === 'decrypt_sheets' && row.encrypted_data)) await rows.updateOne({ _id: row._id },
                            { $set: { ...update, updatedOn: now(), updatedBy: user.email },
                                ...(job.operation === 'decrypt_sheets' ? { $unset: { encrypted_data: '' as const } } : {}) }, { session })
                    }
                }
                if (job.operation === 'match_or_create_participants') {
                    for (const outcome of outcomes) {
                        const { item, check, error } = outcome
                        if (!error && check && ['created', 'linked'].includes(check.result)) {
                            if (!check.participantId || !check.contestId) throw new Error('Collegamento Olimanager incompleto.')
                            // Also sees the links saved earlier in this transaction.
                            const other = await rows.findOne({ _id: { $ne: item.rowId }, sheetId: { $in: job.affectedSheetIds },
                                'olimanager.participantId': check.participantId, 'olimanager.contestId': { $in: [check.contestId, null] } },
                            { session, projection: { sheetId: 1, 'data.surname': 1 } })
                            if (other) {
                                const sheet = await sheets.findOne({ _id: other.sheetId }, { session, projection: { name: 1 } })
                                outcome.error = duplicateError(other, sheet?.name)
                                outcome.check = { ...check, result: 'unverifiable', error: outcome.error }
                                continue
                            }
                            // Replacing an existing link keeps the previous version in the row history.
                            const previous = await rows.findOne({ _id: item.rowId }, { session })
                            const link = previous?.olimanager
                            if (previous && ((link?.participantId && link.participantId !== check.participantId) ||
                                (link?.contestId && link.contestId !== check.contestId))) {
                                await rowHistory.insertOne(rowHistoryEntry(previous, 'modified', now(), user.email), { session })
                            }
                            const updated = await rows.updateOne({ _id: item.rowId }, { $set: {
                                'olimanager.participantId': check.participantId,
                                'olimanager.contestId': check.contestId,
                                'olimanager.participantCreatedOn': now(),
                                'olimanager.error': '',
                                updatedOn: now(), updatedBy: user.email,
                            } }, { session })
                            if (!updated.matchedCount) throw new Error('La riga da collegare non esiste più.')
                        }
                    }
                }
                if (job.operation === 'update_results') {
                    for (const { item, check, error } of outcomes) {
                        if (error || !check || !['results_updated', 'results_unchanged'].includes(check.result)) continue
                        const row = await rows.findOne({ _id: item.rowId }, { session })
                        if (!row?.olimanager || !check.participantId || !check.contestId || row.olimanager.participantId !== check.participantId ||
                            (row.olimanager.contestId && row.olimanager.contestId !== check.contestId)) {
                            throw new Error('Il collegamento della riga è cambiato durante il trasferimento.')
                        }
                        const syncedOn = now()
                        await rows.updateOne({ _id: item.rowId }, { $set: {
                            'olimanager.resultsUpdatedOn': syncedOn, 'olimanager.error': '',
                            ...(check.resultsSnapshot ? { 'olimanager.resultsSnapshot': check.resultsSnapshot } : {}),
                            updatedOn: syncedOn, updatedBy: user.email,
                        } }, { session })
                        if (!row.olimanager.resultsUpdatedOn) {
                            const updated = await sheets.updateOne({ _id: row.sheetId, olimanagerJobId: job._id },
                                { $inc: { nSyncedRows: 1 } }, { session })
                            if (!updated.matchedCount) throw new Error('Il foglio non è più riservato al lavoro.')
                        }
                    }
                }
                if (job.operation === 'match_or_create_participants' || job.operation === 'update_results') {
                    // A failed transfer is shown on the row (red cloud in the sheet table) until
                    // a later transfer succeeds and clears it. Not a user edit: updatedOn stays.
                    const failed = outcomes.filter(outcome => outcome.error)
                    if (failed.length) await rows.bulkWrite(failed.map(({ item, error }) => ({ updateOne: {
                        filter: { _id: item.rowId }, update: { $set: { 'olimanager.error': error! } },
                    } })), { session })
                    // Errors set here and cleared by the transfers above, in the same transaction.
                    await recountOlimanagerErrors(rows, sheets, outcomes.flatMap(({ sheetId }) => sheetId ? [sheetId] : []), session)
                }
                await items.bulkWrite(outcomes.map(({ item, sheetId, error, check }) => ({ updateOne: {
                    filter: { _id: item._id, jobId: job._id, status: 'pending' },
                    update: { $set: { status: check && ['unmatched', 'absent', 'already_linked', 'not_linked'].includes(check.result) ? 'skipped' : error ? 'failed' : 'succeeded', finishedAt: now(),
                        ...(check ? { checkResult: check.result, differences: check.differences || [],
                            resultDifferences: check.resultDifferences || [],
                            ...(check.participantId ? { participantId: check.participantId } : {}),
                            ...(check.competitorId ? { competitorId: check.competitorId } : {}),
                            ...(job.operation === 'match_or_create_participants' ? {
                                competitorCreated: !!check.competitorCreated, participantCreated: !!check.participantCreated,
                                multipleCompetitorsMatched: !!check.multipleCompetitorsMatched,
                            } : {}),
                        } : {}),
                        ...(sheetId ? { sheetId } : {}), ...(error ? { error } : {}) }, $inc: { attempts: 1 } },
                } })), { session })
                // Recompute from durable item state: retries cannot double-count progress.
                const succeededRows = await items.countDocuments({ jobId: job._id, status: 'succeeded' }, { session })
                const failedRows = await items.countDocuments({ jobId: job._id, status: 'failed' }, { session })
                const skippedRows = await items.countDocuments({ jobId: job._id, status: 'skipped' }, { session })
                await checkpoint(session, { succeededRows, failedRows, skippedRows })
            })
            if (loginError !== undefined) {
                await pauseForLogin(loginError)
                return true
            }
        }
        const historyFailures = isCryptography ? await cryptRowHistory() : 0
        const failedRows = await items.countDocuments({ jobId: job._id, status: 'failed' })
        await finish(failedRows || historyFailures ? 'completed_with_errors' : 'completed',
            historyFailures ? `${historyFailures} versioni dello storico delle righe non sono state elaborate: avviare di nuovo il lavoro.` : undefined)
    } catch (error) {
        if (error instanceof LeaseLost) return true
        if (error instanceof WorkerStopped) {
            await jobs.updateOne({ _id: job._id, leaseOwner: owner }, { $set: { leaseExpiresAt: now() } })
            return true
        }
        await finish('failed', job.operation === 'decrypt_sheets'
            ? 'Decrittazione interrotta. Avviare nuovamente Decripta: le righe già decriptate verranno saltate.'
            : job.operation === 'crypt_sheets'
            ? 'Crittografia interrotta. Avviare nuovamente Cripta: le righe già cifrate verranno saltate.'
            : job.operation === 'check_participants'
            ? 'Errore interno durante la verifica; il lavoro non ha trasferito dati a Olimanager.'
            : job.operation === 'import_participants'
            ? 'Importazione interrotta: le righe già importate restano nei fogli. Rilanciare l’importazione per aggiungere le altre.'
            : 'Lavoro interrotto: alcune operazioni potrebbero essere già state eseguite su Olimanager. Controllare gli esiti prima di riprovare.')
        throw error
    }
    return true
}

export const runNextOlimanagerCheck = runNextOlimanagerJob
