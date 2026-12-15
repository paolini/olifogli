'use client'

import { gql } from '@apollo/client'
import { ObjectId } from 'bson'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  BarController,
  LineController,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'
import { Chart } from 'react-chartjs-2'
import { useState } from 'react'
import Error from './Error'
import Loading from './Loading'
import { DistributionReport, useGetSheetsQuery, GetWorkbookDistributionReportDocument, GetWorkbookDistributionReportQuery, GetWorkbookDistributionReportQueryVariables } from '../graphql/generated'
import { schemas } from '../lib/schema'
import { ScoreField } from '../lib/schema/fields'
import SheetsFilter, { filterSheets, reportFilterVariables, reportRowFilterVariables } from './SheetsFilter'
import { useSheetsFilterWithQuerystring } from './SheetsFilterQuery'
import { useWorkbookReportUpdated } from './useWorkbookUpdated'
import { useSeriesReports } from './useSeriesReports'
import { groupBySchema, seriesColor, seriesLabels } from '../lib/reportSeries'

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  BarController,
  LineController,
  Title,
  Tooltip,
  Legend
)

const _ = gql`
    query GetWorkbookDistributionReport($workbookId: ObjectId!, $schema: String, $commonData: Data, $state: SheetState, $macroarea: String, $indirizzo: String, $classYear: String, $reserve: Boolean) {
        workbookDistributionReport(workbookId: $workbookId, schema: $schema, commonData: $commonData, state: $state, macroarea: $macroarea, indirizzo: $indirizzo, classYear: $classYear, reserve: $reserve) {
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
`

export default function WorkbookDistribution({ workbookId }: { workbookId: ObjectId }) {
    const { loading: loadingSheets, error: sheetsError, data: sheetsData, refetch: refetchSheets } = useGetSheetsQuery({
        variables: { workbookId },
    })
    const { filterState, seriesControls } = useSheetsFilterWithQuerystring();
    const sheets = (sheetsData?.sheets || [])
        .filter(s => schemas[s.schema].extract_ranking)
    const filteredSheets = filterSheets(filterState, sheets) as typeof sheets

    const [useBinning, setUseBinning] = useState(false)
    const [showPercentiles, setShowPercentiles] = useState(false)

    const series = seriesControls.series
    const { loading, error, data, refetch: refetchReport } = useSeriesReports<GetWorkbookDistributionReportQuery, GetWorkbookDistributionReportQueryVariables>(
        GetWorkbookDistributionReportDocument,
        series.map(f => ({ workbookId, ...reportFilterVariables(f), ...reportRowFilterVariables(f) })),
    )

    useWorkbookReportUpdated(workbookId, () => { refetchSheets(); refetchReport() })

    if (loading || loadingSheets) return <Loading />
    if (error) return <Error error={error} />
    if (sheetsError) return <Error error={sheetsError} />

    const groups = groupBySchema((data || []).map(d => d.workbookDistributionReport))
    const labels = seriesLabels(series)

    return (
        <div className="p-4 space-y-6" style={{ width: 'fit-content', maxWidth: '100%' }}>
            <SheetsFilter filterState={filterState} sheets={sheets} filteredSheets={filteredSheets} showClassYear showProva seriesControls={seriesControls} />
            <div className="flex items-center space-x-4">
                <label className="flex items-center space-x-2">
                    <input
                        type="checkbox"
                        checked={useBinning}
                        onChange={e => setUseBinning(e.target.checked)}
                    />
                    <span>Raggruppa punteggi</span>
                </label>
                <label className="flex items-center space-x-2">
                    <input
                        type="checkbox"
                        checked={showPercentiles}
                        onChange={e => setShowPercentiles(e.target.checked)}
                    />
                    <span>Mostra percentili</span>
                </label>
            </div>
            {groups.map(({ schema, reports }) => series.length === 1
                ? <DistributionSection key={schema} report={reports[0]!} useBinning={useBinning} showPercentiles={showPercentiles} />
                : <DistributionComparisonSection key={schema} schema={schema} reports={reports} labels={labels} useBinning={useBinning} showPercentiles={showPercentiles} />
            )}
        </div>
    )
}

// Punteggio massimo dello schema, se ha un campo `ScoreField`.
function schemaMaxScore(schema: string): number | undefined {
    const field = schemas[schema]?.fields.find(f => f instanceof ScoreField)
    return field instanceof ScoreField ? field.max_score : undefined
}

// Punteggi raggruppati a intervalli di 5, se richiesto, su tutto l'intervallo
// da 0 (o dal minimo, se negativo) al massimo dello schema (o al massimo
// ottenuto, se maggiore): i punteggi che nessuno ha ottenuto restano a zero,
// così le barre sono nella posizione del loro valore e si vedono i buchi.
// Con punteggi non interi non si riempie nulla.
function binDistribution(distribution: DistributionReport['scoreDistribution'], useBinning: boolean, maxScore?: number) {
    const step = useBinning ? 5 : 1
    const binMap = new Map<number, number>()
    for (const item of distribution) {
        const bin = Math.floor(item.score / step) * step
        binMap.set(bin, (binMap.get(bin) || 0) + item.count)
    }
    if (binMap.size > 0 && [...binMap.keys()].every(Number.isInteger)) {
        const keys = [...binMap.keys()]
        const first = Math.min(0, ...keys)
        const last = Math.max(...keys, maxScore !== undefined ? Math.floor(maxScore / step) * step : -Infinity)
        for (let bin = first; bin <= last; bin += step) {
            if (!binMap.has(bin)) binMap.set(bin, 0)
        }
    }
    return Array.from(binMap.entries()).map(([score, count]) => ({ score, count })).sort((a, b) => a.score - b.score)
}

function DistributionSection({ report, useBinning, showPercentiles }: { report: DistributionReport, useBinning: boolean, showPercentiles: boolean }) {
    const schemaName = schemas[report.schema].header

    const processedDistribution = binDistribution(report.scoreDistribution, useBinning, schemaMaxScore(report.schema))

    return (
        <div className="border rounded-lg p-4 space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold">{schemaName}</h3>
                <div className="text-gray-600 text-right">
                    <div>Totale studenti: {report.totalStudents}</div>
                    {report.mean !== null && report.mean !== undefined && (
                        <div>μ: {report.mean.toFixed(2)}</div>
                    )}
                    {report.variance !== null && report.variance !== undefined && (
                        <div>σ: {Math.sqrt(report.variance).toFixed(2)}</div>
                    )}
                </div>
            </div>

            <ScoreDistributionChart distribution={processedDistribution} showPercentiles={showPercentiles} />
        </div>
    )
}

function ScoreDistributionChart({ distribution, showPercentiles }: { distribution: DistributionReport['scoreDistribution'], showPercentiles: boolean }) {
    if (distribution.length === 0) {
        return <p className="text-gray-600">Nessun dato disponibile</p>
    }

    // Trasforma i dati nel formato richiesto da Chart.js
    const labels = distribution.map(item => item.score.toString())
    const studentData = distribution.map(item => item.count)

    const totalStudents = distribution.reduce((sum, d) => sum + d.count, 0)

    // Calcola la cumulativa: percentuale di studenti con punteggio <= corrente
    let cum = 0
    const percentileData = distribution.map(item => {
        cum += item.count
        return (cum / totalStudents) * 100
    })

    const datasets = [
        ...(showPercentiles ? [{
            type: 'line' as const,
            label: 'Percentile',
            data: percentileData,
            borderColor: '#ff7300',
            backgroundColor: '#ff7300',
            borderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
            yAxisID: 'y2',
            tension: 0.1,
        }] : []),
        {
            type: 'bar' as const,
            label: 'Studenti',
            data: studentData,
            backgroundColor: '#3b82f6',
            borderColor: '#3b82f6',
            borderWidth: 1,
            borderRadius: 8,
            yAxisID: 'y',
        },
    ]

    const chartData = {
        labels,
        datasets,
    }

    // Calcola la larghezza in base al numero di barre
    const numBars = distribution.length
    const chartWidth = Math.min(Math.max(numBars * 30 + 100, 400), 1200)

    const options = {
        responsive: true,
        maintainAspectRatio: true,
        //width: chartWidth,
        height: 1200,
        plugins: {
            legend: {
                display: true,
            },
            tooltip: {
                callbacks: {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    label: (context: any) => {
                        if (context.dataset.type === 'bar') {
                            return `${context.parsed.y} studenti`
                        } else {
                            return `${context.parsed.y.toFixed(1)}% percentile`
                        }
                    },
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    title: (context: any) => {
                        return `Punteggio: ${context[0].label}`
                    },
                },
            },
        },
        scales: {
            x: {
                title: {
                    display: true,
                    text: 'Punteggio',
                },
            },
            y: {
                type: 'linear' as const,
                display: true,
                position: 'left' as const,
                title: {
                    display: true,
                    text: 'Numero di studenti',
                },
                beginAtZero: true,
            },
            y2:{
                type: 'linear' as const,
                display: showPercentiles,
                position: 'right' as const,
                title: {
                    display: true,
                    text: 'Percentile (%)',
                },
                beginAtZero: true,
                max: 100,
                grid: {
                    drawOnChartArea: false,
                },
            },
        },
    }

    return (
        <div className="space-y-4">
            <div>
                <Chart type="bar" data={chartData} options={options} />
            </div>
        </div>
    )
}

// Più serie per lo stesso schema: percentuali sul totale di ciascuna serie,
// perché le serie possono avere dimensioni molto diverse.
function DistributionComparisonSection({ schema, reports, labels, useBinning, showPercentiles }: {
    schema: string,
    reports: (DistributionReport | undefined)[],
    labels: string[],
    useBinning: boolean,
    showPercentiles: boolean,
}) {
    const distributions = reports.map(report => report ? binDistribution(report.scoreDistribution, useBinning, schemaMaxScore(schema)) : [])
    const scores = Array.from(new Set(distributions.flatMap(d => d.map(item => item.score)))).sort((a, b) => a - b)
    const totals = distributions.map(d => d.reduce((sum, item) => sum + item.count, 0))
    const counts = distributions.map(d => scores.map(score => d.find(item => item.score === score)?.count || 0))
    const percentage = (count: number, index: number) => totals[index] ? count / totals[index] * 100 : 0

    const datasets = [
        ...(showPercentiles ? counts.map((row, index) => {
            let cum = 0
            return {
                type: 'line' as const,
                label: `${labels[index]} – percentile`,
                data: row.map(count => { cum += count; return percentage(cum, index) }),
                borderColor: seriesColor(index),
                backgroundColor: seriesColor(index),
                borderDash: [6, 4],
                borderWidth: 2,
                pointRadius: 2,
                yAxisID: 'y2',
                tension: 0.1,
                seriesIndex: index,
            }
        }) : []),
        ...counts.map((row, index) => ({
            type: 'bar' as const,
            label: labels[index],
            data: row.map(count => percentage(count, index)),
            backgroundColor: seriesColor(index),
            borderColor: seriesColor(index),
            borderWidth: 1,
            borderRadius: 4,
            yAxisID: 'y',
            seriesIndex: index,
        })),
    ]

    const options = {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
            legend: { display: true },
            tooltip: {
                callbacks: {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    label: (context: any) => {
                        const index = context.dataset.seriesIndex
                        if (context.dataset.type === 'bar') {
                            return `${labels[index]}: ${context.parsed.y.toFixed(1)}% (${counts[index][context.dataIndex]} studenti)`
                        }
                        return `${labels[index]}: ${context.parsed.y.toFixed(1)}% percentile`
                    },
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    title: (context: any) => `Punteggio: ${context[0].label}`,
                },
            },
        },
        scales: {
            x: { title: { display: true, text: 'Punteggio' } },
            y: {
                type: 'linear' as const,
                position: 'left' as const,
                title: { display: true, text: 'Studenti (% della serie)' },
                beginAtZero: true,
                ticks: { callback: (value: string | number) => `${value}%` },
            },
            y2: {
                type: 'linear' as const,
                display: showPercentiles,
                position: 'right' as const,
                title: { display: true, text: 'Percentile (%)' },
                beginAtZero: true,
                max: 100,
                grid: { drawOnChartArea: false },
            },
        },
    }

    return (
        <div className="border rounded-lg p-4 space-y-4">
            <h3 className="text-xl font-semibold">{schemas[schema]?.header || schema}</h3>
            <SeriesStatsTable reports={reports} labels={labels} />
            {scores.length === 0
                ? <p className="text-gray-600">Nessun dato disponibile</p>
                : <Chart type="bar" data={{ labels: scores.map(String), datasets }} options={options} />}
        </div>
    )
}

function SeriesStatsTable({ reports, labels }: { reports: (DistributionReport | undefined)[], labels: string[] }) {
    return <table>
        <thead>
            <tr>
                <th>serie</th>
                <th>studenti</th>
                <th>μ</th>
                <th>σ</th>
            </tr>
        </thead>
        <tbody>
            {reports.map((report, index) => <tr key={index}>
                <td className="long">
                    <span className="inline-block w-3 h-3 rounded mr-2" style={{ backgroundColor: seriesColor(index) }} />
                    {labels[index]}
                </td>
                {report ? <>
                    <td className="text-right">{report.totalStudents}</td>
                    <td className="text-right">{report.mean?.toFixed(2) ?? ''}</td>
                    <td className="text-right">{report.variance !== null && report.variance !== undefined ? Math.sqrt(report.variance).toFixed(2) : ''}</td>
                </> : <td colSpan={3} className="text-gray-600">nessun dato</td>}
            </tr>)}
        </tbody>
    </table>
}
