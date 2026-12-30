import type { OlimanagerCheckResult, Row, Sheet, Workbook, OlimanagerJob, OlimanagerResultsSnapshot } from './models'
import { schemas } from './schema'

const PERMISSIONS = `query OlimanagerCheckPermissions($contestId: Int!) {
  users { me { isStaff } }
  contests { contests(filters: {id: $contestId}) { id edition { olympiad { admin { __typename } } } } }
}`
const PARTICIPANT_FIELDS = `
    pk officialVenue { contest { id } }
    problemResults @include(if: $includeResults) { problem { index } score disqualified }
    totalScore @include(if: $includeResults)
    competitor { pk school { externalId } members { name surname birthDate classYear section } }
  `
const PARTICIPANT = `query OlimanagerCheckParticipant($contestId: Int!, $participantId: Int!, $includeResults: Boolean! = false) {
  participants { participants(contestId: $contestId, participantId: $participantId) { edges { node {${PARTICIPANT_FIELDS}} } } }
}`
// The same read for several participants in one request: one aliased field per
// participant, so each one is filtered exactly as in PARTICIPANT.
function participantsQuery(count: number) {
    const indices = Array.from({ length: count }, (_, i) => i)
    return `query OlimanagerCheckParticipants(${indices.map(i => `$c${i}: Int!, $p${i}: Int!`).join(', ')}, $includeResults: Boolean! = false) {
  participants {
${indices.map(i => `    p${i}: participants(contestId: $c${i}, participantId: $p${i}) { edges { node {${PARTICIPANT_FIELDS}} } }`).join('\n')}
  }
}`
}
/** Participants read in one request by `RowInspector.many`. */
export const PARTICIPANTS_PER_REQUEST = 50
type Member = { name: string, surname: string, birthDate: string | null, classYear: number | null, section: string }
type Participant = { pk: number,
    problemResults?: { problem: { index: number }, score: number | null, disqualified: boolean | null }[]
    totalScore?: number | null
    officialVenue: { contest: { id: number } },
    competitor: { pk: number, school: { externalId: string }, members: Member[] } }
type QueryData = { users?: { me?: { isStaff: boolean } },
    contests?: { contests: { id: number, edition: { olympiad: { admin: object | null } } }[] },
    participants?: { participants?: { edges: { node: Participant }[] } } }
type ParticipantsData = { participants?: Record<string, { edges?: unknown } | null> }
export class LoginRequired extends Error {}
export type InspectEntry = { row: Row, sheet: Sheet, workbook: Workbook }
/**
 * Checks one row against Olimanager. `many` checks several rows, in order, with
 * fewer requests; `keepAlive` is called before each request it makes for a
 * single row, so that a long batch keeps the job lease.
 */
export type RowInspector = ((row: Row, sheet: Sheet, workbook: Workbook) => Promise<OlimanagerCheckResult>) & {
    many?: (entries: InspectEntry[], keepAlive?: () => Promise<void>) => Promise<OlimanagerCheckResult[]>
}
export const NEEDS_LOGIN: OlimanagerCheckResult = { result: 'needs_login', error: 'La delega OAuth è scaduta o non è più valida. Rifare il login con scope api e riprendere il lavoro.' }
/**
 * The delegated access token of a job, refreshed when needed; `rejected` is a
 * token olimanager refused. Throws LoginRequired when only a new login helps.
 */
export type OlimanagerAccess = (rejected?: string) => Promise<string>
export class CheckFailed extends Error {}
const text = (value: string | null | undefined) => (value || '').normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('it-IT')
function date(value: string | undefined | null) {
    const match = (value || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
    return match ? `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}` : value || ''
}
export function compareParticipant(row: Row, participant: Participant, contestId: number, school: string): OlimanagerCheckResult {
    const ids = { participantId: String(participant.pk), competitorId: String(participant.competitor.pk) }
    if (Number(participant.officialVenue.contest.id) !== contestId) return { ...ids, result: 'wrong_contest', error: 'Il partecipante appartiene a una gara diversa.' }
    if (text(participant.competitor.school.externalId) !== text(school)) return { ...ids, result: 'wrong_school', error: 'Il partecipante appartiene a una scuola diversa.' }
    if (participant.competitor.members.length !== 1) return { ...ids, result: 'unverifiable', error: 'Il concorrente non ha una singola anagrafica: verifica manuale necessaria.' }
    const member = participant.competitor.members[0]
    const differences = [
        text(row.data.name) !== text(member.name) ? 'Nome' : '',
        text(row.data.surname) !== text(member.surname) ? 'Cognome' : '',
        date(row.data.birthDate) !== date(member.birthDate) ? 'Data di nascita' : '',
        !/^[1-5]$/.test(row.data.classYear || '') || Number(row.data.classYear) + 8 !== member.classYear ? 'Anno di corso' : '',
        text(row.data.classSection) !== text(member.section) ? 'Sezione' : '',
    ].filter(Boolean)
    return differences.length ? { ...ids, result: 'different', differences, error: `Anagrafica diversa: ${differences.join(', ')}.` }
        : { ...ids, result: 'matched', differences: [] }
}

export function createOlimanagerRequester(job: OlimanagerJob, access: OlimanagerAccess | null, {
    endpoint = process.env.OLIMANAGER_GRAPHQL_ENDPOINT, request = fetch, now = () => Date.now(),
    wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms)),
} = {}) {
    // Bind delegated credentials to exactly the configured destination, including path.
    if (!endpoint || new URL(endpoint).href !== job.endpoint) throw new Error('L’endpoint del job non corrisponde alla configurazione del worker.')
    const destination = new URL(endpoint)
    if (!['http:', 'https:'].includes(destination.protocol) || destination.username || destination.password || destination.search || destination.hash) {
        throw new Error('Endpoint Olimanager non valido.')
    }
    let lastRequest: number | null = null
    return async function query<T>(query: string, variables: Record<string, unknown>): Promise<T> {
        if (!access) throw new LoginRequired()
        if (lastRequest !== null) await wait(Math.max(0, 250 - (now() - lastRequest)))
        lastRequest = now()
        const send = async (token: string) => {
            try {
                return await request(job.endpoint, { method: 'POST', redirect: 'error', cache: 'no-store',
                    signal: AbortSignal.timeout(15_000), headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                    body: JSON.stringify({ query, variables }) })
            } catch { throw new CheckFailed('Connessione a Olimanager non riuscita: esito non verificabile.') }
        }
        const token = await access()
        let response = await send(token)
        // A refresh elsewhere revokes the previous token at once: retry once with a new one.
        if (response.status === 401) response = await send(await access(token))
        if (response.status === 401) throw new LoginRequired()
        if (response.status === 403) throw new CheckFailed('Permessi insufficienti su Olimanager: esito non verificabile.')
        if (!response.ok) throw new CheckFailed(`Olimanager ha restituito HTTP ${response.status}: esito non verificabile.`)
        let body
        try { body = await response.json() } catch { throw new CheckFailed('Risposta Olimanager non valida.') }
        if (body.errors?.length || !body.data) throw new CheckFailed('La query Olimanager non è riuscita: verificare permessi e compatibilità API.')
        return body.data
    }
}

export function createRemoteInspector(job: OlimanagerJob, access: OlimanagerAccess | null,
    options: Parameters<typeof createOlimanagerRequester>[2] = {},
    request = createOlimanagerRequester(job, access, options),
    includeResults = false,
): RowInspector & Required<Pick<RowInspector, 'many'>> {
    const query = (document: string, variables: Record<string, unknown>) => request<QueryData>(document, variables)
    const permissions = new Map<number, boolean>()
    const key = (contestId: number, participantId: number) => `${contestId}:${participantId}`
    async function allowed(contestId: number): Promise<boolean> {
        if (!permissions.has(contestId)) {
            const data = await query(PERMISSIONS, { contestId })
            const contests = data.contests?.contests
            if (typeof data.users?.me?.isStaff !== 'boolean' || !Array.isArray(contests)) throw new CheckFailed('Impossibile verificare i permessi sulla gara.')
            const contest = contests.find(contest => Number(contest.id) === contestId)
            if (!contest) throw new CheckFailed('La gara configurata non è disponibile su Olimanager.')
            permissions.set(contestId, data.users.me.isStaff || !!contest.edition.olympiad.admin)
        }
        return !!permissions.get(contestId)
    }
    // The participant a row is linked to, if the local checks of `inspect` pass.
    function target(row: Row, sheet: Sheet, workbook: Workbook): { contestId: number, participantId: number } | null {
        try {
            const id = row.olimanager?.participantId || ''
            const schema = schemas[sheet.schema]
            if (row.encrypted_data || !schema || !/^\d+$/.test(id) || !Number.isSafeInteger(Number(id)) || Number(id) <= 0) return null
            const context = schema.validationContext(sheet.commonData, workbook.commonData)
            const contestId = context.contest_id
            if (!Number.isSafeInteger(contestId) || contestId <= 0 || !context.school_external_id(row.data)?.trim()) return null
            if (row.olimanager?.contestId && Number(row.olimanager.contestId) !== contestId) return null
            return { contestId, participantId: Number(id) }
        } catch { return null }
    }
    // `prefetched` holds the participant edges already read by `many`.
    async function inspect(row: Row, sheet: Sheet, workbook: Workbook, prefetched?: Map<string, unknown>): Promise<OlimanagerCheckResult> {
        try {
            if (row.encrypted_data) throw new CheckFailed('La riga è criptata: anagrafica non verificabile.')
            const schema = schemas[sheet.schema]
            if (!schema) throw new CheckFailed('Schema del foglio non disponibile.')
            const context = schema.validationContext(sheet.commonData, workbook.commonData)
            const contestId = context.contest_id, school = context.school_external_id(row.data)
            if (!Number.isSafeInteger(contestId) || contestId <= 0 || !school?.trim()) throw new CheckFailed('Configurazione gara o scuola mancante.')
            if (!row.olimanager?.participantId) return { result: 'unmatched' }
            if (!/^\d+$/.test(row.olimanager.participantId) || !Number.isSafeInteger(Number(row.olimanager.participantId)) || Number(row.olimanager.participantId) <= 0) {
                throw new CheckFailed('Il participantId locale non è valido.')
            }
            if (row.olimanager.contestId && Number(row.olimanager.contestId) !== contestId) return { result: 'wrong_contest', error: 'Il collegamento locale si riferisce a una gara diversa da quella configurata.' }
            if (!await allowed(contestId)) throw new CheckFailed('L’account OAuth non è amministratore dell’olimpiade: partecipante non verificabile.')
            const participantId = Number(row.olimanager.participantId)
            const edges = prefetched?.has(key(contestId, participantId)) ? prefetched.get(key(contestId, participantId))
                : (await query(PARTICIPANT, { contestId, participantId, ...(includeResults ? { includeResults: true } : {}) })).participants?.participants?.edges
            if (!Array.isArray(edges)) throw new CheckFailed('Elenco dei partecipanti non disponibile.')
            if (!edges.length) {
                // Some permission extensions can return an empty connection on denial.
                // Recheck access before interpreting emptiness as a missing participant.
                const confirmed = await query(PERMISSIONS, { contestId })
                const contest = confirmed.contests?.contests?.find(contest => Number(contest.id) === contestId)
                if (!contest || typeof confirmed.users?.me?.isStaff !== 'boolean' ||
                    (!confirmed.users.me.isStaff && !contest.edition.olympiad.admin)) {
                    throw new CheckFailed('Permessi sulla gara non confermati: partecipante non verificabile.')
                }
                return { result: 'not_found', participantId: String(participantId), error: 'Partecipante non trovato nella gara prevista.' }
            }
            if (edges.length !== 1 || Number(edges[0]?.node?.pk) !== participantId) throw new CheckFailed('Risposta ambigua per il partecipante richiesto.')
            const participant: Participant = edges[0].node
            const checked = compareParticipant(row, participant, contestId, school)
            if (!includeResults || checked.result !== 'matched') return checked
            if (!Array.isArray(participant.problemResults) || participant.totalScore === undefined ||
                (participant.totalScore !== null && !Number.isFinite(participant.totalScore)) ||
                participant.problemResults.some(result => !Number.isSafeInteger(result.problem?.index) || result.problem.index <= 0 ||
                    (result.score !== null && !Number.isFinite(result.score)) ||
                    (result.disqualified !== null && typeof result.disqualified !== 'boolean')) ||
                new Set(participant.problemResults.map(result => result.problem.index)).size !== participant.problemResults.length) {
                throw new CheckFailed('Risultati remoti non disponibili o non validi: nessun punteggio è stato sovrascritto.')
            }
            const remoteResults: OlimanagerResultsSnapshot = {
                endpoint: job.endpoint, contestId: String(contestId), participantId: String(participantId),
                scores: participant.problemResults.map(result => ({ problemIndex: result.problem.index,
                    score: result.score, disqualified: result.disqualified })).sort((a, b) => a.problemIndex - b.problemIndex),
                totalScore: participant.totalScore,
            }
            return { ...checked, remoteResults }
        } catch (error) {
            if (error instanceof LoginRequired) return NEEDS_LOGIN
            return { result: 'unverifiable', error: error instanceof CheckFailed ? error.message : 'Verifica non riuscita: controllare configurazione e risposta Olimanager.' }
        }
    }
    async function many(entries: InspectEntry[], keepAlive?: () => Promise<void>): Promise<OlimanagerCheckResult[]> {
        const prefetched = new Map<string, unknown>()
        const targets = new Map<string, { contestId: number, participantId: number }>()
        for (const { row, sheet, workbook } of entries) {
            const found = target(row, sheet, workbook)
            if (found) targets.set(key(found.contestId, found.participantId), found)
        }
        try {
            const readable = []
            for (const found of targets.values()) if (await allowed(found.contestId)) readable.push(found)
            for (let start = 0; start < readable.length; start += PARTICIPANTS_PER_REQUEST) {
                const chunk = readable.slice(start, start + PARTICIPANTS_PER_REQUEST)
                const variables: Record<string, unknown> = includeResults ? { includeResults: true } : {}
                chunk.forEach((found, i) => { variables[`c${i}`] = found.contestId; variables[`p${i}`] = found.participantId })
                const data = await request<ParticipantsData>(participantsQuery(chunk.length), variables)
                chunk.forEach((found, i) => {
                    const edges = data.participants?.[`p${i}`]?.edges
                    if (Array.isArray(edges)) prefetched.set(key(found.contestId, found.participantId), edges)
                })
            }
        } catch (error) {
            if (error instanceof LoginRequired) return entries.map(() => NEEDS_LOGIN)
            // Any other failure: the rows not read yet are read one at a time below.
        }
        const results: OlimanagerCheckResult[] = []
        for (const { row, sheet, workbook } of entries) {
            const found = target(row, sheet, workbook)
            if (keepAlive && !(found && prefetched.has(key(found.contestId, found.participantId)))) await keepAlive()
            results.push(await inspect(row, sheet, workbook, prefetched))
        }
        return results
    }
    return Object.assign((row: Row, sheet: Sheet, workbook: Workbook) => inspect(row, sheet, workbook), { many })
}
