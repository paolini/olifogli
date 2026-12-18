'use client'

import { ObjectId } from 'bson'
import Link from 'next/link'
import { gql } from '@apollo/client'
import Error from './Error'
import Loading from './Loading'
import DataTable, { Column } from './DataTable'
import { AnomalyIndices, AnomalyReport, useGetSheetsQuery, useGetWorkbookAnomalyReportQuery } from '../graphql/generated'
import { schemas } from '../lib/schema'
import SheetsFilter, { filterSheets, reportFilterVariables, reportRowFilterVariables } from './SheetsFilter'
import { useSheetsFilterWithQuerystring } from './SheetsFilterQuery'
import { useWorkbookReportUpdated } from './useWorkbookUpdated'

const _ = gql`
    fragment AnomalyIndicesFields on AnomalyIndices {
        key label sheetId district sheets students
        mean meanProbability
        highScores expectedHighScores highScoresProbability
        shape shapeProbability
        coherence coherenceProbability
        blanks suspectSheets
    }
    query GetWorkbookAnomalyReport($workbookId: ObjectId!, $schema: String, $commonData: Data, $state: SheetState, $macroarea: String, $indirizzo: String, $classYear: String, $reserve: Boolean) {
        workbookAnomalyReport(workbookId: $workbookId, schema: $schema, commonData: $commonData, state: $state, macroarea: $macroarea, indirizzo: $indirizzo, classYear: $classYear, reserve: $reserve) {
            schema students mean blanks highScoreThreshold highScoreRate simulations
            districts { ...AnomalyIndicesFields }
            sheets { ...AnomalyIndicesFields }
        }
    }
`

// Soglie dei colori: giallo sotto 1 su 100, rosso sotto 1 su 1000.
const YELLOW = 0.01
const RED = 0.001

const PROBABILITIES = ['meanProbability', 'highScoresProbability', 'shapeProbability', 'coherenceProbability'] as const

export default function WorkbookAnomalies({ workbookId }: { workbookId: ObjectId }) {
    const { loading: loadingSheets, error: sheetsError, data: sheetsData, refetch: refetchSheets } = useGetSheetsQuery({
        variables: { workbookId },
    })
    const { filterState } = useSheetsFilterWithQuerystring()
    const sheets = sheetsData?.sheets || []
    const filteredSheets = filterSheets(filterState, sheets)

    const { loading, error, data, refetch: refetchReport } = useGetWorkbookAnomalyReportQuery({
        variables: { workbookId, ...reportFilterVariables(filterState), ...reportRowFilterVariables(filterState) },
    })

    useWorkbookReportUpdated(workbookId, () => { refetchSheets(); refetchReport() })

    if (loading || loadingSheets) return <Loading />
    if (error) return <Error error={error} />
    if (sheetsError) return <Error error={sheetsError} />

    const reports = data?.workbookAnomalyReport || []

    return (
        <div className="p-4 space-y-6" style={{ maxWidth: '100%' }}>
            <SheetsFilter filterState={filterState} sheets={sheets} filteredSheets={filteredSheets} showClassYear showProva />
            <Legend />
            {reports.length === 0 && <p className="text-gray-600">Nessun dato disponibile</p>}
            {reports.map(report => <AnomalySection key={report.schema} report={report} />)}
        </div>
    )
}

function Legend() {
    return <div className="text-sm space-y-1 max-w-4xl">
        <p>
            Ogni indice è la <strong>probabilità di ottenere per caso</strong> un valore almeno così estremo.
            Per un foglio di N studenti il «caso» sono N studenti estratti a caso dai fogli selezionati dal filtro;
            per un distretto di M fogli, M fogli estratti a caso dagli altri distretti.
            In <span className="px-1 bg-yellow-200">giallo</span> sotto 1 su 100,
            in <span className="px-1 bg-red-300">rosso</span> sotto 1 su 1000.
        </p>
        <ul className="list-disc pl-6">
            <li><strong>Media</strong>: punteggi più alti del normale?</li>
            <li><strong>Coda alta</strong>: troppi studenti sopra la soglia del 10% migliore?</li>
            <li><strong>Forma</strong>: distribuzione dei punteggi diversa dal normale (più stretta, con due gruppi, con picchi)? χ² su fasce da 5 punti.</li>
            <li><strong>Coerenza</strong>: i quesiti difficili sono difficili anche qui? Probabilità di una correlazione così bassa tra le risposte giuste per quesito e quelle del riferimento; solo da 10 studenti.</li>
        </ul>
        <p className="text-gray-600">
            Una classe non è un gruppo estratto a caso: molti fogli normali hanno probabilità piccole.
            Per i fogli le probabilità servono soprattutto a ordinare; non sono una prova.
        </p>
    </div>
}

function AnomalySection({ report }: { report: AnomalyReport }) {
    const schemaName = schemas[report.schema]?.header || report.schema
    const below = (rows: AnomalyIndices[], key: typeof PROBABILITIES[number]) =>
        rows.filter(r => r[key] !== null && r[key] !== undefined && r[key]! <= YELLOW).length

    return (
        <div className="border rounded-lg p-4 space-y-4">
            <h3 className="text-xl font-semibold">{schemaName} - Anomalie</h3>
            <p className="text-sm">
                Riferimento: {report.students} studenti, media {format(report.mean)},
                {} {format(report.blanks)} risposte in bianco per studente.
                Coda alta: punteggio ≥ {format(report.highScoreThreshold)} ({percent(report.highScoreRate)} del riferimento).
                {} {report.simulations} simulazioni per indice.
            </p>
            {report.districts.length > 0 && <>
                <h4 className="text-lg font-semibold">Distretti</h4>
                <DataTable rows={bySuspicion(report.districts)} columns={columns(report, 'district')} storageKey="anomalies.districts"
                    rowKey={r => r.key} unit="distretti" />
            </>}
            <h4 className="text-lg font-semibold">Fogli</h4>
            <p className="text-sm text-gray-600">
                Fogli sotto 1 su 100, su {report.sheets.length} (attesi circa {format(report.sheets.length * YELLOW)} se le classi fossero estratte a caso):
                {} media {below(report.sheets, 'meanProbability')},
                {} coda alta {below(report.sheets, 'highScoresProbability')},
                {} forma {below(report.sheets, 'shapeProbability')},
                {} coerenza {below(report.sheets, 'coherenceProbability')}.
            </p>
            <DataTable rows={bySuspicion(report.sheets)} columns={columns(report, 'sheet')} storageKey="anomalies.sheets"
                rowKey={r => r.key} unit="fogli" />
        </div>
    )
}

// Prima le righe con la probabilità più piccola, tra tutti gli indici.
function bySuspicion(rows: AnomalyIndices[]): AnomalyIndices[] {
    const minimum = (r: AnomalyIndices) => Math.min(...PROBABILITIES.map(k => r[k] ?? 1))
    return [...rows].sort((a, b) => minimum(a) - minimum(b))
}

function columns(report: AnomalyReport, level: 'district' | 'sheet'): Column<AnomalyIndices>[] {
    const probability = (key: typeof PROBABILITIES[number], header: string, detail: (r: AnomalyIndices) => string): Column<AnomalyIndices> => ({
        key, header,
        value: r => r[key] ?? null,
        render: r => <span title={r[key] != null ? `probabilità ${r[key]!.toPrecision(2)}` : undefined}>
            <strong>{formatProbability(r[key], report.simulations)}</strong>
            <span className="text-gray-600 text-xs"> {detail(r)}</span>
        </span>,
        className: r => probabilityClass(r[key]),
    })

    return [
        level === 'sheet'
            ? { key: 'label', header: 'Foglio', long: true, value: r => r.label,
                render: r => r.sheetId
                    ? <Link prefetch={false} className="text-blue-600 hover:underline" href={`/sheet/${r.sheetId}`}>{r.label}</Link>
                    : r.label }
            : { key: 'label', header: 'Distretto', long: true, value: r => r.label },
        ...level === 'sheet'
            ? [{ key: 'district', header: 'Distretto', long: true, value: (r: AnomalyIndices) => r.district ?? '' }]
            : [
                { key: 'sheets', header: 'Fogli', descendingFirst: true, value: (r: AnomalyIndices) => r.sheets },
                { key: 'suspectSheets', header: 'Fogli sospetti', descendingFirst: true, value: (r: AnomalyIndices) => r.suspectSheets ?? null,
                    render: (r: AnomalyIndices) => <span title="Fogli con probabilità della coda alta sotto 1 su 100">
                        {r.suspectSheets ?? ''} <span className="text-gray-600 text-xs">attesi {format(r.sheets * YELLOW)}</span>
                    </span> },
            ],
        { key: 'students', header: 'Studenti', descendingFirst: true, value: r => r.students },
        probability('meanProbability', 'Media', r => `${format(r.mean)} (rif. ${format(report.mean)})`),
        probability('highScoresProbability', 'Coda alta', r => `${r.highScores} su ${r.students} (attesi ${format(r.expectedHighScores)})`),
        probability('shapeProbability', 'Forma', r => r.shape != null ? `χ² ${format(r.shape)}` : ''),
        probability('coherenceProbability', 'Coerenza', r => r.coherence != null ? `ρ ${format(r.coherence, 2)}` : ''),
        { key: 'blanks', header: 'Bianche', descendingFirst: true, value: r => r.blanks,
            render: r => <span>{format(r.blanks)} <span className="text-gray-600 text-xs">rif. {format(report.blanks)}</span></span> },
    ]
}

function probabilityClass(p: number | null | undefined): string | undefined {
    if (p == null) return undefined
    if (p <= RED) return 'bg-red-300'
    if (p <= YELLOW) return 'bg-yellow-200'
    return undefined
}

// «1 su X»; il minimo che le simulazioni distinguono è «< 1 su N».
export function formatProbability(p: number | null | undefined, simulations: number): string {
    if (p == null) return '—'
    if (p <= 1 / (simulations + 1) + 1e-12) return `< 1 su ${simulations}`
    return `1 su ${Math.max(1, Math.round(1 / p))}`
}

function format(x: number, digits = 1): string {
    return x.toLocaleString('it-IT', { maximumFractionDigits: digits })
}

function percent(x: number): string {
    return `${(x * 100).toLocaleString('it-IT', { maximumFractionDigits: 1 })}%`
}
