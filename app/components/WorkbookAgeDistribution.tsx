'use client'

import { gql } from '@apollo/client'
import { ObjectId } from 'bson'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'
import { Chart } from 'react-chartjs-2'
import type { TooltipItem } from 'chart.js'
import Error from './Error'
import Loading from './Loading'
import { AgeDistributionReport, useGetSheetsQuery, GetWorkbookAgeDistributionReportDocument, GetWorkbookAgeDistributionReportQuery, GetWorkbookAgeDistributionReportQueryVariables } from '../graphql/generated'
import SheetsFilter, { filterSheets, reportFilterVariables, SheetsFilterState } from './SheetsFilter'
import { useSheetsFilterWithQuerystring } from './SheetsFilterQuery'
import { useWorkbookReportUpdated } from './useWorkbookUpdated'
import { schemas } from '../lib/schema'
import { INDIRIZZI } from '../lib/schoolCode'
import { schoolsByIndirizzo } from '../lib/schoolsByIndirizzo'
import { useSeriesReports } from './useSeriesReports'
import { groupBySchema, seriesColor, seriesLabels } from '../lib/reportSeries'

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
)

const _ = gql`
    query GetWorkbookAgeDistributionReport($workbookId: ObjectId!, $schema: String, $commonData: Data, $state: SheetState, $macroarea: String, $indirizzo: String) {
        workbookAgeDistributionReport(workbookId: $workbookId, schema: $schema, commonData: $commonData, state: $state, macroarea: $macroarea, indirizzo: $indirizzo) {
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
`

export default function WorkbookAgeDistribution({ workbookId }: { workbookId: ObjectId }) {
    const { loading: loadingSheets, error: sheetsError, data: sheetsData, refetch: refetchSheets } = useGetSheetsQuery({
        variables: { workbookId },
    })
    const { filterState, seriesControls } = useSheetsFilterWithQuerystring()
    const sheets = (sheetsData?.sheets || [])
        .filter(s => ["archimede_biennio","archimede_triennio"].includes(s.schema))
    const filteredSheets = filterSheets(filterState, sheets)

    // Il report non filtra per anno di corso: le serie si distinguono per gli altri filtri.
    const series = seriesControls.series
    const { loading, error, data, refetch: refetchReport } = useSeriesReports<GetWorkbookAgeDistributionReportQuery, GetWorkbookAgeDistributionReportQueryVariables>(
        GetWorkbookAgeDistributionReportDocument,
        series.map(f => ({ workbookId, ...reportFilterVariables(f) })),
    )

    useWorkbookReportUpdated(workbookId, () => { refetchSheets(); refetchReport() })

    if (loading || loadingSheets) return <Loading />
    if (error) return <Error error={error} />
    if (sheetsError) return <Error error={sheetsError} />

    const groups = groupBySchema((data || []).map(d => d.workbookAgeDistributionReport))
    const labels = seriesLabels(series, { classYear: false })

    return <div className="p-4 space-y-6" style={{ width: 'fit-content', maxWidth: '100%' }}>
        <SheetsFilter filterState={filterState} sheets={sheets} filteredSheets={filteredSheets} seriesControls={seriesControls} />
        {series.length === 1
            ? <SchoolsByIndirizzoSection sheets={filteredSheets} />
            : <SchoolsByIndirizzoComparison series={series} sheets={sheets} labels={labels} />}
        {groups.length === 0 && <div>Nessun dato disponibile</div>}
        {groups.map(({ schema, reports }) => series.length === 1
            ? <AgeDistributionSection key={schema} report={reports[0]!} />
            : <AgeComparisonSection key={schema} schema={schema} reports={reports} labels={labels} />
        )}
    </div>
}

function SchoolsByIndirizzoSection({ sheets }: { sheets: Parameters<typeof schoolsByIndirizzo>[0] }) {
    const rows = schoolsByIndirizzo(sheets)
    return <div className="border rounded-lg p-4 space-y-4">
        <h3 className="text-xl font-semibold">Scuole e alunni per indirizzo</h3>
        <table>
            <thead>
                <tr>
                    <th>indirizzo</th>
                    <th>scuole</th>
                    <th>alunni biennio</th>
                    <th>alunni triennio</th>
                    <th>alunni totali</th>
                </tr>
            </thead>
            <tbody>
                {rows.map(row => {
                    const isTotal = row.indirizzo === 'totale'
                    return <tr key={row.indirizzo} className={isTotal ? 'font-bold' : ''}>
                        <td className="long">{row.indirizzo === 'totale' ? 'Totale' : `${row.indirizzo}: ${INDIRIZZI[row.indirizzo]}`}</td>
                        <td className="text-right">{row.schools}</td>
                        <td className="text-right">{row.biennio}</td>
                        <td className="text-right">{row.triennio}</td>
                        <td className="text-right">{row.total}</td>
                    </tr>
                })}
            </tbody>
        </table>
        <p className="text-sm text-gray-600">
            Indirizzo ricavato dal codice meccanografico; si contano le righe valide dei fogli.
        </p>
    </div>
}

function AgeDistributionSection({ report }: { report: AgeDistributionReport }) {
    const labels = report.items.map((item: { age: number; rows: number }) => item.age.toString())
    const counts = report.items.map((item: { age: number; rows: number }) => item.rows)
    if (report.unknownAgeRows > 0) {
        labels.push('Età non indicata')
        counts.push(report.unknownAgeRows)
    }
    const schema = schemas[report.schema];
    const classYearLabels = report.classYearItems.map(item => `${item.classYear}°`)
    const classYearCounts = report.classYearItems.map(item => item.rows)
    if (report.unknownClassYearRows > 0) {
        classYearLabels.push('Non indicato')
        classYearCounts.push(report.unknownClassYearRows)
    }

    return <div className="space-y-4">
        <div className="border rounded-lg p-4 space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold">Distribuzione per età - {schema.header}</h3>
                <div className="text-gray-600 text-right">
                    <div>Totale studenti: {report.totalRows}</div>
                    {report.mean !== null && report.mean !== undefined && (
                        <div>μ: {report.mean.toFixed(1)} anni</div>
                    )}
                    {report.variance !== null && report.variance !== undefined && (
                        <div>σ: {Math.sqrt(report.variance).toFixed(1)} anni</div>
                    )}
                </div>
            </div>
            {report.unknownAgeRows > 0 && <p className="text-sm text-gray-600">
                Età non indicata per {report.unknownAgeRows} studenti. Media e deviazione standard si riferiscono alle età disponibili.
            </p>}
            <StudentDistributionChart labels={labels} counts={counts} dimension="Età" />
        </div>
        <div className="border rounded-lg p-4 space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold">Distribuzione per anno di corso - {schema.header}</h3>
                <div className="text-gray-600">Totale studenti: {report.totalRows}</div>
            </div>
            <StudentDistributionChart labels={classYearLabels} counts={classYearCounts} dimension="Anno di corso" />
        </div>
    </div>
}

function StudentDistributionChart({ labels, counts, dimension }: { labels: string[], counts: number[], dimension: string }) {
    if (!counts.some(count => count > 0)) return <p className="text-gray-600">Nessun dato disponibile</p>

    const chartData = {
        labels,
        datasets: [
            {
                label: 'Studenti',
                data: counts,
                backgroundColor: '#3b82f6',
                borderColor: '#3b82f6',
                borderWidth: 1,
                borderRadius: 8,
            },
        ],
    }

    const options = {
        responsive: true,
        maintainAspectRatio: true,
        height: 600,
        plugins: {
            legend: {
                display: true,
            },
            tooltip: {
                callbacks: {
                    label: (context: TooltipItem<'bar'>) => `${context.parsed.y} studenti`,
                    title: (context: TooltipItem<'bar'>[]) => `${dimension}: ${context[0].label}`,
                },
            },
        },
        scales: {
            x: {
                title: {
                    display: true,
                    text: dimension,
                },
            },
            y: {
                title: {
                    display: true,
                    text: 'Numero di studenti',
                },
                beginAtZero: true,
                ticks: { precision: 0 },
            },
        },
    }

    return <Chart type="bar" data={chartData} options={options} />
}

const SeriesSwatch = ({ index }: { index: number }) =>
    <span className="inline-block w-3 h-3 rounded mr-2 align-middle" style={{ backgroundColor: seriesColor(index) }} />

// Più serie: una riga per serie con i totali di scuole e alunni, e la
// ripartizione degli alunni per indirizzo in percentuale sul totale di ciascuna.
function SchoolsByIndirizzoComparison({ series, sheets, labels }: {
    series: SheetsFilterState[],
    sheets: Parameters<typeof schoolsByIndirizzo>[0],
    labels: string[],
}) {
    const tables = series.map(f => schoolsByIndirizzo(filterSheets(f, sheets)))
    const totals = tables.map(table => table.find(row => row.indirizzo === 'totale')!)
    // Gli indirizzi senza alunni in nessuna serie non compaiono nel grafico.
    const indirizzi = tables[0].map(row => row.indirizzo)
        .filter(indirizzo => indirizzo !== 'totale' && tables.some(table => table.find(row => row.indirizzo === indirizzo)!.total > 0))
    const counts = tables.map(table => indirizzi.map(indirizzo => table.find(row => row.indirizzo === indirizzo)!.total))
    return <div className="border rounded-lg p-4 space-y-4">
        <h3 className="text-xl font-semibold">Scuole e alunni per indirizzo</h3>
        <table>
            <thead>
                <tr>
                    <th>serie</th>
                    <th>scuole</th>
                    <th>alunni biennio</th>
                    <th>alunni triennio</th>
                    <th>alunni totali</th>
                </tr>
            </thead>
            <tbody>
                {totals.map((row, index) => <tr key={index}>
                    <td className="long"><SeriesSwatch index={index} />{labels[index]}</td>
                    <td className="text-right">{row.schools}</td>
                    <td className="text-right">{row.biennio}</td>
                    <td className="text-right">{row.triennio}</td>
                    <td className="text-right">{row.total}</td>
                </tr>)}
            </tbody>
        </table>
        <StudentComparisonChart labels={indirizzi} counts={counts} seriesLabels={labels} dimension="Indirizzo"
            categoryTitle={label => `${label}: ${INDIRIZZI[label as keyof typeof INDIRIZZI]}`} />
        <p className="text-sm text-gray-600">
            Indirizzo ricavato dal codice meccanografico; si contano le righe valide dei fogli.
        </p>
    </div>
}

// Più serie per lo stesso schema: distribuzioni per età e per anno di corso in
// percentuale sul totale di ciascuna serie.
function AgeComparisonSection({ schema, reports, labels }: { schema: string, reports: (AgeDistributionReport | undefined)[], labels: string[] }) {
    const header = schemas[schema]?.header || schema
    const ages = Array.from(new Set(reports.flatMap(r => r?.items.map(item => item.age) || []))).sort((a, b) => a - b)
    const ageCounts = reports.map(r => [
        ...ages.map(age => r?.items.find(item => item.age === age)?.rows || 0),
        ...(reports.some(r => r && r.unknownAgeRows > 0) ? [r?.unknownAgeRows || 0] : []),
    ])
    const ageLabels = [...ages.map(String), ...(reports.some(r => r && r.unknownAgeRows > 0) ? ['Età non indicata'] : [])]
    const years = Array.from(new Set(reports.flatMap(r => r?.classYearItems.map(item => item.classYear) || []))).sort((a, b) => a - b)
    const hasUnknownYear = reports.some(r => r && r.unknownClassYearRows > 0)
    const yearCounts = reports.map(r => [
        ...years.map(year => r?.classYearItems.find(item => item.classYear === year)?.rows || 0),
        ...(hasUnknownYear ? [r?.unknownClassYearRows || 0] : []),
    ])
    const yearLabels = [...years.map(year => `${year}°`), ...(hasUnknownYear ? ['Non indicato'] : [])]

    return <div className="space-y-4">
        <div className="border rounded-lg p-4 space-y-4">
            <h3 className="text-xl font-semibold">Distribuzione per età - {header}</h3>
            <table>
                <thead><tr><th>serie</th><th>studenti</th><th>μ</th><th>σ</th></tr></thead>
                <tbody>
                    {reports.map((report, index) => <tr key={index}>
                        <td className="long"><SeriesSwatch index={index} />{labels[index]}</td>
                        {report ? <>
                            <td className="text-right">{report.totalRows}</td>
                            <td className="text-right">{report.mean !== null && report.mean !== undefined ? `${report.mean.toFixed(1)} anni` : ''}</td>
                            <td className="text-right">{report.variance !== null && report.variance !== undefined ? `${Math.sqrt(report.variance).toFixed(1)} anni` : ''}</td>
                        </> : <td colSpan={3} className="text-gray-600">nessun dato</td>}
                    </tr>)}
                </tbody>
            </table>
            <StudentComparisonChart labels={ageLabels} counts={ageCounts} seriesLabels={labels} dimension="Età" />
        </div>
        <div className="border rounded-lg p-4 space-y-4">
            <h3 className="text-xl font-semibold">Distribuzione per anno di corso - {header}</h3>
            <StudentComparisonChart labels={yearLabels} counts={yearCounts} seriesLabels={labels} dimension="Anno di corso" />
        </div>
    </div>
}

function StudentComparisonChart({ labels, counts, seriesLabels, dimension, categoryTitle = label => label }: {
    labels: string[],
    counts: number[][],
    seriesLabels: string[],
    dimension: string,
    // Titolo del tooltip per una categoria, ad esempio il nome esteso dell'indirizzo.
    categoryTitle?: (label: string) => string,
}) {
    if (!counts.some(row => row.some(count => count > 0))) return <p className="text-gray-600">Nessun dato disponibile</p>
    const totals = counts.map(row => row.reduce((sum, count) => sum + count, 0))
    const chartData = {
        labels,
        datasets: counts.map((row, index) => ({
            label: seriesLabels[index],
            data: row.map(count => totals[index] ? count / totals[index] * 100 : 0),
            backgroundColor: seriesColor(index),
            borderColor: seriesColor(index),
            borderWidth: 1,
            borderRadius: 4,
        })),
    }
    const options = {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
            legend: { display: true },
            tooltip: {
                callbacks: {
                    label: (context: TooltipItem<'bar'>) =>
                        `${seriesLabels[context.datasetIndex]}: ${(context.parsed.y ?? 0).toFixed(1)}% (${counts[context.datasetIndex][context.dataIndex]} studenti)`,
                    title: (context: TooltipItem<'bar'>[]) => `${dimension}: ${categoryTitle(context[0].label)}`,
                },
            },
        },
        scales: {
            x: { title: { display: true, text: dimension } },
            y: {
                title: { display: true, text: 'Studenti (% della serie)' },
                beginAtZero: true,
                ticks: { callback: (value: string | number) => `${value}%` },
            },
        },
    }
    return <Chart type="bar" data={chartData} options={options} />
}
