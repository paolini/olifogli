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
        key label sheetId district sheets students mean median
        highScores expectedHighScores ratio probability suspectSheets histogram
    }
    query GetWorkbookAnomalyReport($workbookId: ObjectId!, $schema: String, $commonData: Data, $state: SheetState, $macroarea: String, $indirizzo: String, $classYear: String, $reserve: Boolean) {
        workbookAnomalyReport(workbookId: $workbookId, schema: $schema, commonData: $commonData, state: $state, macroarea: $macroarea, indirizzo: $indirizzo, classYear: $classYear, reserve: $reserve) {
            schema students mean median highScoreThreshold highScoreRate binWidth simulations
            districts { ...AnomalyIndicesFields }
            sheets { ...AnomalyIndicesFields }
        }
    }
`

// Colori: giallo sotto 1 su 100, rosso sotto 1 su 1000.
const YELLOW = 0.01
const RED = 0.001
// Probabilità più piccole si mostrano come «< 1 su 1 milione».
const SMALLEST = 1e-6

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
            <strong>La coda alta è più pesante di quella prevista dal livello?</strong> La coda sono
            i punteggi del 3% migliore dei fogli selezionati dal filtro. Il livello di un foglio o di
            un distretto è la sua mediana: la coda prevista è quella del riferimento spostato fino ad
            avere la stessa mediana. Una scuola che allena gli studenti sposta tutta la distribuzione
            e ha la coda prevista; un secondo gruppo di punteggi alti sopra un corpo normale no.
        </p>
        <p>
            La <strong>probabilità</strong> è quella di avere per caso almeno quegli studenti in coda:
            per un foglio, come se i suoi studenti fossero estratti a caso con quel livello; per un
            distretto di M fogli, confrontandolo con M fogli estratti a caso dagli altri distretti.
            In <span className="px-1 bg-yellow-200">giallo</span> sotto 1 su 100,
            in <span className="px-1 bg-red-300">rosso</span> sotto 1 su 1000.
            Nell&apos;istogramma, in arancione le fasce della coda.
            Sono indizi da verificare, non prove.
        </p>
    </div>
}

function AnomalySection({ report }: { report: AnomalyReport }) {
    const schemaName = schemas[report.schema]?.header || report.schema
    const withProbability = report.sheets.filter(s => s.probability != null)
    const below = withProbability.filter(s => s.probability! <= YELLOW).length

    return (
        <div className="border rounded-lg p-4 space-y-4">
            <h3 className="text-xl font-semibold">{schemaName} - Anomalie</h3>
            <p className="text-sm">
                Riferimento: {report.students} studenti, media {format(report.mean)}, mediana {format(report.median)}.
                Coda: punteggio ≥ {format(report.highScoreThreshold)} ({percent(report.highScoreRate)} del riferimento).
            </p>
            {report.districts.length > 0 && <>
                <h4 className="text-lg font-semibold">Distretti</h4>
                <DataTable rows={byProbability(report.districts)} columns={columns(report, 'district')} storageKey="anomalies.districts"
                    rowKey={r => r.key} unit="distretti" />
            </>}
            <h4 className="text-lg font-semibold">Fogli</h4>
            <p className="text-sm text-gray-600">
                Fogli sotto 1 su 100: {below} su {withProbability.length} (circa {format(withProbability.length * YELLOW)} se
                fossero tutti normali). I fogli con meno di 10 studenti non hanno probabilità.
            </p>
            <DataTable rows={byProbability(report.sheets)} columns={columns(report, 'sheet')} storageKey="anomalies.sheets"
                rowKey={r => r.key} unit="fogli" />
        </div>
    )
}

// Prima la probabilità più piccola; a pari probabilità, il rapporto più alto.
function byProbability(rows: AnomalyIndices[]): AnomalyIndices[] {
    return [...rows].sort((a, b) => (a.probability ?? 2) - (b.probability ?? 2) || (b.ratio ?? 0) - (a.ratio ?? 0))
}

function columns(report: AnomalyReport, level: 'district' | 'sheet'): Column<AnomalyIndices>[] {
    const smallest = level === 'district' ? 1 / (report.simulations + 1) : SMALLEST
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
                { key: 'suspectSheets', header: 'Fogli sotto 1 su 100', descendingFirst: true, value: (r: AnomalyIndices) => r.suspectSheets ?? null },
            ],
        { key: 'students', header: 'Studenti', descendingFirst: true, value: r => r.students },
        { key: 'histogram', header: 'Distribuzione', sortable: false, value: () => null,
            render: r => <MiniHistogram counts={r.histogram} binWidth={report.binWidth} threshold={report.highScoreThreshold} /> },
        { key: 'mean', header: 'Media', descendingFirst: true, value: r => r.mean, render: r => format(r.mean) },
        { key: 'median', header: 'Mediana', descendingFirst: true, value: r => r.median, render: r => format(r.median) },
        { key: 'highScores', header: 'In coda', descendingFirst: true, value: r => r.highScores,
            render: r => <span>{r.highScores} <span className="text-gray-600 text-xs">previsti {format(r.expectedHighScores)}</span></span> },
        { key: 'ratio', header: 'Rapporto', descendingFirst: true, value: r => r.ratio ?? null,
            render: r => r.ratio != null ? `×${format(r.ratio)}` : '—' },
        { key: 'probability', header: 'Probabilità', value: r => r.probability ?? null,
            render: r => <span title={r.probability != null ? `probabilità ${r.probability.toPrecision(2)}` : 'meno di 10 studenti'}>
                {formatProbability(r.probability, smallest)}
            </span>,
            className: r => probabilityClass(r.probability) },
    ]
}

// Una barretta per fascia di punteggio, alta in proporzione alla fascia più
// numerosa del foglio; in arancione le fasce della coda.
export function MiniHistogram({ counts, binWidth, threshold }: { counts: number[], binWidth: number, threshold: number }) {
    const bar = 4, gap = 1, height = 24
    const max = Math.max(1, ...counts)
    const label = (i: number) => {
        const from = i * binWidth, to = from + binWidth - 1
        return i === counts.length - 1 ? `${from} e oltre` : `${from}–${to}`
    }
    return <svg width={counts.length * (bar + gap)} height={height} role="img"
        aria-label={counts.map((c, i) => `${label(i)}: ${c}`).join(', ')} style={{ display: 'inline-block', verticalAlign: 'middle' }}>
        {counts.map((c, i) => {
            const h = c ? Math.max(1, Math.round(c / max * height)) : 0
            const tail = i * binWidth + binWidth - 1 >= threshold
            return <rect key={i} x={i * (bar + gap)} y={height - h} width={bar} height={h} fill={tail ? '#f97316' : '#3b82f6'}>
                <title>{`${label(i)}: ${c}`}</title>
            </rect>
        })}
    </svg>
}

function probabilityClass(p: number | null | undefined): string | undefined {
    if (p == null) return undefined
    if (p <= RED) return 'bg-red-300'
    if (p <= YELLOW) return 'bg-yellow-200'
    if (p >= 0.1) return 'text-gray-500'
    return undefined
}

// «1 su X» con X arrotondato a due cifre significative; «—» se non c'è nulla
// di insolito (probabilità almeno 1/2); sotto `smallest`, «< 1 su …».
export function formatProbability(p: number | null | undefined, smallest: number): string {
    if (p == null) return ''
    if (p >= 0.5) return '—'
    if (p <= smallest * (1 + 1e-9)) {
        const bound = Math.round(1 / smallest)
        return `< 1 su ${bound >= 1e6 ? `${(bound / 1e6).toLocaleString('it-IT')} milione` : (bound - (bound % 10)).toLocaleString('it-IT')}`
    }
    const x = 1 / p
    const digits = Math.max(0, Math.floor(Math.log10(x)) - 1)
    const rounded = Math.round(x / 10 ** digits) * 10 ** digits
    return `1 su ${rounded.toLocaleString('it-IT')}`
}

function format(x: number, digits = 1): string {
    return x.toLocaleString('it-IT', { maximumFractionDigits: digits })
}

function percent(x: number): string {
    return `${(x * 100).toLocaleString('it-IT', { maximumFractionDigits: 1 })}%`
}
