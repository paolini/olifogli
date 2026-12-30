import type { OlimanagerCheckResult, OlimanagerJob, OlimanagerResultsSnapshot, OlimanagerResultDifference, Row, Sheet, Workbook } from './models'
import type { InspectEntry, OlimanagerAccess, RowInspector } from './olimanagerRemoteCheck'
import { schemas } from './schema'
import type { OlimanagerProblemResult } from './schema/Schema'
import { validateOlimanagerJobRow } from './olimanagerJobValidation'
import { CheckFailed, LoginRequired, NEEDS_LOGIN, createOlimanagerRequester, createRemoteInspector } from './olimanagerRemoteCheck'
import { describeOlimanagerRejection, type OlimanagerMessages } from './olimanagerRejection'

const UPDATE_RESULTS = `mutation BulkUpdateResults($contestId: Int!, $problemResults: [ParticipantProblemResultInput!]!) {
  participants {
    bulkUpdateResults(contestId: $contestId, problemResults: $problemResults) {
      __typename
      ... on BulkUpdateResultsSuccess { nothing }
      ... on OperationInfo { messages { message kind } }
    }
  }
}`
type ResultsData = { participants?: { bulkUpdateResults?: { __typename: string, messages?: OlimanagerMessages } } }
const graphqlInt = (value: number) => Number.isInteger(value) && value >= -2147483648 && value <= 2147483647

// A row whose local checks passed, waiting for the participant read.
type Prepared = { inspectRow: Row, contestId: number, id: string, problemResults: OlimanagerProblemResult[], local: OlimanagerResultsSnapshot,
    previous?: OlimanagerResultsSnapshot }
// A row whose results must be written.
type ToSend = { prepared: Prepared, ids: { participantId: string, competitorId?: string, contestId: string } }

function failure(error: unknown): OlimanagerCheckResult {
    if (error instanceof LoginRequired) return NEEDS_LOGIN
    return { result: 'unverifiable', error: error instanceof CheckFailed ? error.message : 'Invio dei risultati non riuscito: verificare dati e configurazione e controllare l’esito su Olimanager prima di riprovare.' }
}

export function createResultsSender(job: OlimanagerJob, access: OlimanagerAccess | null,
    options: Parameters<typeof createOlimanagerRequester>[2] = {},
): RowInspector & Required<Pick<RowInspector, 'many'>> {
    const query = createOlimanagerRequester(job, access, options)
    // Share pacing across the link checks and the mutation.
    const inspect = createRemoteInspector(job, access, options, query, true)

    // Local checks, before any remote request. Throws on invalid rows.
    function prepare(row: Row, sheet: Sheet, workbook: Workbook): { result: OlimanagerCheckResult } | Prepared {
        if (row.encrypted_data) throw new CheckFailed('La riga è criptata: decriptarla prima del trasferimento.')
        const schema = schemas[sheet.schema]
        if (!schema) throw new CheckFailed('Schema del foglio non disponibile.')
        const context = schema.validationContext(sheet.commonData, workbook.commonData)
        if (context.absent(row.data)) return { result: { result: 'absent' } }
        // Nothing to send without a link. Skipped, not failed: the row keeps the
        // error of Crea/abbina (a duplicate, different personal data, …).
        if (!row.olimanager?.participantId) return { result: { result: 'not_linked' } }
        validateOlimanagerJobRow(row, sheet, workbook)
        const contestId = context.contest_id
        if (!graphqlInt(contestId) || contestId <= 0) throw new CheckFailed('ID gara non valido.')
        if (!schema.extract_olimanager_results) throw new CheckFailed('Lo schema del foglio non supporta l’invio dei risultati.')
        const id = row.olimanager?.participantId || ''
        const participantId = Number(id)
        if (!/^\d+$/.test(id) || !graphqlInt(participantId) || participantId <= 0) {
            throw new CheckFailed('Collegamento Olimanager mancante o non valido: eseguire prima Crea/abbina partecipanti.')
        }
        if (row.olimanager?.contestId && Number(row.olimanager.contestId) !== contestId) {
            return { result: { result: 'wrong_contest', error: 'Il collegamento locale si riferisce a una gara diversa.' } }
        }
        const problemResults = schema.extract_olimanager_results(row, context)
        if (!problemResults.length || problemResults.some(result =>
            result.participantId !== participantId || !graphqlInt(result.problemIndex) || result.problemIndex <= 0 ||
            (result.score !== null && !graphqlInt(result.score)) || typeof result.disqualified !== 'boolean') ||
            new Set(problemResults.map(result => result.problemIndex)).size !== problemResults.length) {
            throw new CheckFailed('I risultati dei singoli esercizi non sono validi.')
        }
        const total = problemResults.reduce((sum, result) => sum + (result.score ?? 0), 0)
        if (!row.data.score?.trim() || !Number.isFinite(Number(row.data.score)) || total !== Number(row.data.score)) {
            throw new CheckFailed('Il punteggio totale della riga non corrisponde alla somma dei singoli esercizi: rivalidare il foglio.')
        }
        const classYear = row.data.classYear || (schema.fields.some(field => field.name === 'classYear') ? '' : '1')
        const local: OlimanagerResultsSnapshot = {
            endpoint: job.endpoint, contestId: String(contestId), participantId: id,
            scores: problemResults.map(result => ({ problemIndex: result.problemIndex, score: result.score,
                disqualified: result.disqualified })).sort((a, b) => a.problemIndex - b.problemIndex),
            totalScore: total,
        }
        const previous = row.olimanager?.resultsSnapshot
        return { inspectRow: { ...row, data: { ...row.data, classYear } }, contestId, id, problemResults, local,
            previous: previous?.endpoint === job.endpoint && previous.contestId === String(contestId) && previous.participantId === id ? previous : undefined }
    }

    // Compares local and remote results: the outcome, or the results to write.
    function decide(prepared: Prepared, checked: OlimanagerCheckResult): { result: OlimanagerCheckResult } | ToSend {
        if (checked.result !== 'matched') return { result: checked }
        const { local, previous: baseline } = prepared
        const remote = checked.remoteResults
        if (!remote) throw new CheckFailed('Risultati remoti non disponibili: nessun punteggio è stato sovrascritto.')
        const ids = { participantId: prepared.id, competitorId: checked.competitorId, contestId: String(prepared.contestId) }
        if (sameResults(local, remote)) return { result: { ...ids, result: 'results_unchanged', resultsSnapshot: local } }
        const empty = remote.scores.length === 0 && remote.totalScore === null
        const unexpectedProblems = remote.scores.some(score => !local.scores.some(value => value.problemIndex === score.problemIndex))
        if (unexpectedProblems || (baseline ? !sameResults(baseline, remote) : !empty)) {
            return { result: { ...ids, result: 'results_conflict', resultDifferences: resultDifferences(local, remote),
                error: unexpectedProblems ? 'Su Olimanager esistono risultati per esercizi non presenti nell’invio locale. Nessun punteggio è stato sovrascritto.'
                    : baseline ? 'I risultati su Olimanager sono cambiati dall’ultima sincronizzazione. Nessun punteggio è stato sovrascritto.'
                    : 'Su Olimanager sono già presenti risultati diversi, senza uno storico condiviso. Nessun punteggio è stato sovrascritto.',
            } }
        }
        return { prepared, ids }
    }

    const payload = ({ prepared }: ToSend) => prepared.problemResults.map(result => ({
        participantId: result.participantId, problemIndex: result.problemIndex,
        score: result.score, disqualified: result.disqualified,
    }))
    const updated = ({ prepared, ids }: ToSend): OlimanagerCheckResult => ({ ...ids, result: 'results_updated', resultsSnapshot: prepared.local })

    // Writes the results of rows of one contest. Throws when they were not all written.
    async function write(contestId: number, rows: ToSend[]): Promise<void> {
        const data = await query<ResultsData>(UPDATE_RESULTS, { contestId, problemResults: rows.flatMap(payload) })
        const result = data.participants?.bulkUpdateResults
        if (result?.__typename === 'OperationInfo') throw new CheckFailed(describeOlimanagerRejection(result.messages,
            'Olimanager ha rifiutato i risultati: verificare la configurazione degli esercizi e i permessi sulla gara.'))
        if (result?.__typename !== 'BulkUpdateResultsSuccess') throw new CheckFailed('Risposta all’invio dei risultati non valida: verificare l’esito su Olimanager prima di riprovare.')
    }

    async function send(row: Row, sheet: Sheet, workbook: Workbook): Promise<OlimanagerCheckResult> {
        try {
            const prepared = prepare(row, sheet, workbook)
            if ('result' in prepared) return prepared.result
            const decision = decide(prepared, await inspect(prepared.inspectRow, sheet, workbook))
            if ('result' in decision) return decision.result
            await write(prepared.contestId, [decision])
            return updated(decision)
        } catch (error) {
            return failure(error)
        }
    }

    // The same checks for several rows, with one read request every
    // PARTICIPANTS_PER_REQUEST rows and one write per contest. Olimanager
    // validates a whole write before saving anything, so a rejected write is
    // repeated row by row: each error ends up on its own row.
    async function many(entries: InspectEntry[], keepAlive?: () => Promise<void>): Promise<OlimanagerCheckResult[]> {
        const results: OlimanagerCheckResult[] = new Array(entries.length)
        const pending: { index: number, prepared: Prepared, entry: InspectEntry }[] = []
        entries.forEach((entry, index) => {
            try {
                const prepared = prepare(entry.row, entry.sheet, entry.workbook)
                if ('result' in prepared) results[index] = prepared.result
                else pending.push({ index, prepared, entry })
            } catch (error) { results[index] = failure(error) }
        })
        // Rows linked to the same participant would be compared with the same
        // remote read, and the last one would silently overwrite the others:
        // none of them is sent.
        const linked = new Map<string, number>()
        for (const { prepared } of pending) linked.set(`${prepared.contestId}:${prepared.id}`, (linked.get(`${prepared.contestId}:${prepared.id}`) || 0) + 1)
        for (let i = pending.length - 1; i >= 0; i--) {
            const { index, prepared } = pending[i]
            if ((linked.get(`${prepared.contestId}:${prepared.id}`) || 0) < 2) continue
            results[index] = { result: 'unverifiable', participantId: prepared.id, contestId: String(prepared.contestId),
                error: 'Più righe sono collegate allo stesso partecipante Olimanager: correggere il duplicato prima di inviare i risultati.' }
            pending.splice(i, 1)
        }
        const checks = pending.length ? await inspect.many(pending.map(({ prepared, entry }) =>
            ({ row: prepared.inspectRow, sheet: entry.sheet, workbook: entry.workbook })), keepAlive) : []
        const contests = new Map<number, (ToSend & { index: number })[]>()
        pending.forEach(({ index, prepared }, i) => {
            try {
                const decision = decide(prepared, checks[i])
                if ('result' in decision) results[index] = decision.result
                else contests.set(prepared.contestId, [...contests.get(prepared.contestId) || [], { ...decision, index }])
            } catch (error) { results[index] = failure(error) }
        })
        for (const [contestId, rows] of contests) {
            if (rows.length > 1) {
                try {
                    await write(contestId, rows)
                    for (const row of rows) results[row.index] = updated(row)
                    continue
                } catch (error) {
                    if (error instanceof LoginRequired) {
                        for (const row of rows) results[row.index] = NEEDS_LOGIN
                        continue
                    }
                }
            }
            for (const row of rows) {
                await keepAlive?.()
                try {
                    await write(contestId, [row])
                    results[row.index] = updated(row)
                } catch (error) { results[row.index] = failure(error) }
            }
        }
        return results
    }

    return Object.assign(send, { many })
}

function sameResults(a: OlimanagerResultsSnapshot, b: OlimanagerResultsSnapshot): boolean {
    if (a.totalScore !== b.totalScore || a.scores.length !== b.scores.length) return false
    const scores = new Map(b.scores.map(score => [score.problemIndex, score]))
    return a.scores.every(score => {
        const other = scores.get(score.problemIndex)
        return other && score.score === other.score && score.disqualified === other.disqualified
    })
}

function resultDifferences(local: OlimanagerResultsSnapshot, remote: OlimanagerResultsSnapshot): OlimanagerResultDifference[] {
    const value = (score: OlimanagerResultsSnapshot['scores'][number] | undefined) => score
        ? `${score.score === null ? 'non assegnato' : score.score}${score.disqualified === true ? ' (squalificato)' : score.disqualified === null ? ' (squalifica non specificata)' : ''}`
        : 'nessun risultato'
    const indices = [...new Set([...local.scores, ...remote.scores].map(score => score.problemIndex))].sort((a, b) => a - b)
    const differences = indices.flatMap(index => {
        const localValue = value(local.scores.find(score => score.problemIndex === index))
        const remoteValue = value(remote.scores.find(score => score.problemIndex === index))
        return localValue === remoteValue ? [] : [{ field: `Esercizio ${index}`, localValue, remoteValue }]
    })
    if (local.totalScore !== remote.totalScore) differences.push({ field: 'Totale',
        localValue: String(local.totalScore ?? 'non assegnato'), remoteValue: String(remote.totalScore ?? 'non assegnato') })
    return differences
}
