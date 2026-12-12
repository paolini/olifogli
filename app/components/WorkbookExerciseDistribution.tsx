'use client'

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
import { Bar } from 'react-chartjs-2'
import Error from './Error'
import Loading from './Loading'
import { gql } from '@apollo/client'
import { useGetSheetsQuery, ExerciseReport, GetWorkbookExerciseReportDocument, GetWorkbookExerciseReportQuery, GetWorkbookExerciseReportQueryVariables } from '../graphql/generated'
import { schemas } from '../lib/schema'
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
  Title,
  Tooltip,
  Legend
)

const CORRECTNESS_LABELS = {
    correct: 'giuste',
    wrong: 'sbagliate',
    empty: 'vuote',
    invalid: 'nulle'
}

const _ = gql`
    query GetWorkbookExerciseReport($workbookId: ObjectId!, $schema: String, $commonData: Data, $state: SheetState, $macroarea: String, $indirizzo: String, $classYear: String, $reserve: Boolean) {
        workbookExerciseReport(workbookId: $workbookId, schema: $schema, commonData: $commonData, state: $state, macroarea: $macroarea, indirizzo: $indirizzo, classYear: $classYear, reserve: $reserve) {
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
`

export default function WorkbookExerciseDistribution({ workbookId }: { workbookId: ObjectId }) {
    const { loading: loadingSheets, error: sheetsError, data: sheetsData, refetch: refetchSheets } = useGetSheetsQuery({
        variables: { workbookId },
    })
    const { filterState, seriesControls } = useSheetsFilterWithQuerystring()
    const sheets = (sheetsData?.sheets || [])
        // .filter(s => ["archimede_biennio","archimede_triennio"].includes(s.schema))
    const filteredSheets = filterSheets(filterState, sheets)

    const series = seriesControls.series
    const { loading, error, data, refetch: refetchReport } = useSeriesReports<GetWorkbookExerciseReportQuery, GetWorkbookExerciseReportQueryVariables>(
        GetWorkbookExerciseReportDocument,
        series.map(f => ({ workbookId, ...reportFilterVariables(f), ...reportRowFilterVariables(f) })),
    )

    useWorkbookReportUpdated(workbookId, () => { refetchSheets(); refetchReport() })

    if (loading || loadingSheets) return <Loading />
    if (error) return <Error error={error} />
    if (sheetsError) return <Error error={sheetsError} />

    const groups = groupBySchema((data || []).map(d => d.workbookExerciseReport))
    const labels = seriesLabels(series)

    return (
        <div className="p-4 space-y-6" style={{ width: 'fit-content', maxWidth: '100%' }}>
            <SheetsFilter filterState={filterState} sheets={sheets} filteredSheets={filteredSheets} showClassYear showProva seriesControls={seriesControls} />
            {groups.map(({ schema, reports }) => series.length === 1
                ? <ExerciseDistributionSection key={schema} report={reports[0]!} />
                : <ExerciseComparisonSection key={schema} schema={schema} reports={reports} labels={labels} />
            )}
        </div>
    )
}

function ExerciseDistributionSection({ report }: { report: ExerciseReport }) {
    const schemaName = schemas[report.schema].header

    return (
        <div className="border rounded-lg p-4 space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold">{schemaName} - Distribuzione per Quesito</h3>
                <span className="text-gray-600">Totale studenti: {report.totalStudents}</span>
            </div>
            <ExerciseDistributionChart distribution={report.exerciseDistribution} totalStudents={report.totalStudents} />
            {
                report.exerciseDistribution.map(item => (
                    <div key={item.exercise} className="text-sm">
                        <strong>Quesito {item.exercise}: </strong>
                            {item.correct} giuste, {}
                            {item.wrong} sbagliate, {}
                            {item.empty} vuote, {}
                            {item.invalid} nulle {}
                            <AnswerDistributionChart item={item} />
                    </div>
                ))
            }
        </div>
    )
}

function ExerciseDistributionChart({ distribution, totalStudents }: { distribution: ExerciseReport['exerciseDistribution'], totalStudents: number }) {
    if (distribution.length === 0) {
        return <p className="text-gray-600">Nessun dato disponibile</p>
    }

    const numExercises = distribution.length
    const chartWidth = Math.min(Math.max(numExercises * 60 + 100, 400), 1200)

    // Prepare data for Chart.js
    const labels = distribution.map(item => item.exercise.toString())

    const answers = Array.from(new Set(distribution.flatMap(item => item.answers.map(a => a.answer)))).sort()

    // console.log(`Unique answers across distribution:`, answers.sort())

    const datasets = [
        {
            label: CORRECTNESS_LABELS.correct,
            data: distribution.map(item => item.correct),
            backgroundColor: '#10b981',
            stack: 'stack1'
        },
        {
            label: CORRECTNESS_LABELS.wrong,
            data: distribution.map(item => item.wrong),
            backgroundColor: '#ef4444',
            stack: 'stack1'
        },
        {
            label: CORRECTNESS_LABELS.empty,
            data: distribution.map(item => item.empty),
            backgroundColor: '#6b7280',
            stack: 'stack1'
        },
        {
            label: CORRECTNESS_LABELS.invalid,
            data: distribution.map(item => item.invalid),
            backgroundColor: '#000000ff',
            stack: 'stack1'
        }
    ]

    const chartData = {
        labels,
        datasets
    }

    const options = {
        responsive: false,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'top' as const,
            },
            title: {
                display: false,
            },
            tooltip: {
                callbacks: {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    label: function(context: any) {
                        const value = context.parsed.y
                        const item = distribution[context.dataIndex]
                        const total = item.correct + item.wrong + item.empty + item.invalid
                        const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : '0.0'
                        return `${context.dataset.label}: ${value} risposte (${percentage}%)`
                    },
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    title: function(context: any) {
                        return `Quesito ${context[0].label}`
                    }
                }
            }
        },
        scales: {
            x: {
                title: {
                    display: true,
                    text: 'Quesito'
                },
                stacked: true
            },
            y: {
                title: {
                    display: true,
                    text: 'Numero di risposte'
                },
                stacked: true
            }
        }
    }

    return (
        <div className="space-y-4">
            <Bar data={chartData} options={options} width={chartWidth} height={400} />
        </div>
    )
}

function AnswerDistributionChart({ item }: { item: ExerciseReport['exerciseDistribution'][0] }) {
    const total = item.correct + item.wrong + item.empty + item.invalid
    if (total === 0) {
        return null
    }

    // Le risposte sono già ordinate server-side usando field.cmp().
    // In fondo la colonna «X»: vuote e nulle sommate, in grigio.
    const bars = [
        ...item.answers.map(a => ({
            label: a.answer,
            count: a.count,
            kind: a.answer === item.correct_answer ? 'giusta' : 'sbagliata',
            color: a.answer === item.correct_answer ? '#10b981' : '#ef4444',
        })),
        {
            label: 'X',
            count: item.empty + item.invalid,
            kind: 'vuote o nulle',
            color: '#6b7280',
        },
    ]

    // Percentuale sul totale delle risposte del quesito: le colonne sommano a 100%.
    const percentage = (count: number) => count / total * 100
    const colors = bars.map(b => b.color)

    const chartData = {
        labels: bars.map(b => b.label),
        datasets: [
            {
                label: 'Risposte',
                data: bars.map(b => percentage(b.count)),
                backgroundColor: colors,
                borderColor: colors,
                borderWidth: 1
            }
        ]
    }

    const options = {
        responsive: true,
        plugins: {
            legend: {
                display: false
            },
            title: {
                display: false
            },
            tooltip: {
                callbacks: {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    label: function(context: any) {
                        const bar = bars[context.dataIndex]
                        return `${bar.kind}: ${bar.count} risposte (${percentage(bar.count).toFixed(1)}%)`
                    }
                }
            }
        },
        scales: {
            x: {
                title: {
                    display: true,
                    text: 'Risposta'
                }
            },
            y: {
                title: {
                    display: true,
                    text: 'Percentuale'
                },
                beginAtZero: true,
                ticks: {
                    callback: (value: string | number) => `${value}%`
                }
            }
        }
    }

    return (
        <div className="mt-2" style={{ maxWidth: '400px' }}>
            <Bar data={chartData} options={options} />
        </div>
    )
}

type ExerciseItem = ExerciseReport['exerciseDistribution'][0]

const itemTotal = (item: ExerciseItem) => item.correct + item.wrong + item.empty + item.invalid
const itemPercentage = (count: number, item: ExerciseItem | undefined) => item && itemTotal(item) ? count / itemTotal(item) * 100 : 0
const SeriesSwatch = ({ index }: { index: number }) =>
    <span className="inline-block w-3 h-3 rounded mr-2 align-middle" style={{ backgroundColor: seriesColor(index) }} />

// Più serie per lo stesso schema: per ogni quesito la percentuale di risposte
// giuste di ciascuna serie; i conteggi completi nel tooltip e nel dettaglio.
function ExerciseComparisonSection({ schema, reports, labels }: { schema: string, reports: (ExerciseReport | undefined)[], labels: string[] }) {
    const exercises: string[] = []
    for (const report of reports) for (const item of report?.exerciseDistribution || []) {
        if (!exercises.includes(item.exercise)) exercises.push(item.exercise)
    }
    const items = (exercise: string) => reports.map(report => report?.exerciseDistribution.find(item => item.exercise === exercise))

    return (
        <div className="border rounded-lg p-4 space-y-4">
            <h3 className="text-xl font-semibold">{schemas[schema]?.header || schema} - Distribuzione per Quesito</h3>
            <table>
                <thead><tr><th>serie</th><th>studenti</th></tr></thead>
                <tbody>
                    {reports.map((report, index) => <tr key={index}>
                        <td className="long"><SeriesSwatch index={index} />{labels[index]}</td>
                        <td className="text-right">{report ? report.totalStudents : <span className="text-gray-600">nessun dato</span>}</td>
                    </tr>)}
                </tbody>
            </table>
            {exercises.length === 0
                ? <p className="text-gray-600">Nessun dato disponibile</p>
                : <CorrectComparisonChart exercises={exercises} items={exercises.map(items)} labels={labels} />}
            {exercises.map(exercise => (
                <div key={exercise} className="text-sm">
                    <strong>Quesito {exercise}:</strong>
                    {items(exercise).map((item, index) => <div key={index}>
                        <SeriesSwatch index={index} />{labels[index]}: {}
                        {item ? `${item.correct} giuste, ${item.wrong} sbagliate, ${item.empty} vuote, ${item.invalid} nulle` : 'nessun dato'}
                    </div>)}
                    <AnswerComparisonChart items={items(exercise)} labels={labels} />
                </div>
            ))}
        </div>
    )
}

function CorrectComparisonChart({ exercises, items, labels }: { exercises: string[], items: (ExerciseItem | undefined)[][], labels: string[] }) {
    const chartWidth = Math.min(Math.max(exercises.length * labels.length * 20 + 100, 400), 1200)
    const chartData = {
        labels: exercises,
        datasets: labels.map((label, index) => ({
            label,
            data: items.map(row => itemPercentage(row[index]?.correct || 0, row[index])),
            backgroundColor: seriesColor(index),
        })),
    }
    const options = {
        responsive: false,
        maintainAspectRatio: false,
        plugins: {
            legend: { position: 'top' as const },
            tooltip: {
                callbacks: {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    label: (context: any) => {
                        const item = items[context.dataIndex][context.datasetIndex]
                        if (!item) return `${labels[context.datasetIndex]}: nessun dato`
                        return `${labels[context.datasetIndex]}: ${context.parsed.y.toFixed(1)}% giuste `
                            + `(${item.correct} giuste, ${item.wrong} sbagliate, ${item.empty} vuote, ${item.invalid} nulle)`
                    },
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    title: (context: any) => `Quesito ${context[0].label}`,
                },
            },
        },
        scales: {
            x: { title: { display: true, text: 'Quesito' } },
            y: {
                title: { display: true, text: 'Risposte giuste' },
                beginAtZero: true,
                max: 100,
                ticks: { callback: (value: string | number) => `${value}%` },
            },
        },
    }
    return <Bar data={chartData} options={options} width={chartWidth} height={400} />
}

// Risposte date al quesito, una barra per serie, in percentuale sul totale del
// quesito di ciascuna serie. La risposta giusta è segnata con ✓; in fondo «X»,
// vuote e nulle sommate.
function AnswerComparisonChart({ items, labels }: { items: (ExerciseItem | undefined)[], labels: string[] }) {
    const answers: string[] = []
    for (const item of items) for (const a of item?.answers || []) if (!answers.includes(a.answer)) answers.push(a.answer)
    if (answers.length === 0 && !items.some(item => item && item.empty + item.invalid > 0)) return null
    const correct = items.find(item => item)?.correct_answer
    const count = (item: ExerciseItem | undefined, answer: string | null) => !item ? 0
        : answer === null ? item.empty + item.invalid
        : item.answers.find(a => a.answer === answer)?.count || 0
    const columns: (string | null)[] = [...answers, null]

    const chartData = {
        labels: columns.map(answer => answer === null ? 'X' : answer === correct ? `${answer} ✓` : answer),
        datasets: labels.map((label, index) => ({
            label,
            data: columns.map(answer => itemPercentage(count(items[index], answer), items[index])),
            backgroundColor: seriesColor(index),
        })),
    }
    const options = {
        responsive: true,
        plugins: {
            legend: { display: false },
            tooltip: {
                callbacks: {
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    label: (context: any) => {
                        const n = count(items[context.datasetIndex], columns[context.dataIndex])
                        return `${labels[context.datasetIndex]}: ${n} risposte (${context.parsed.y.toFixed(1)}%)`
                    },
                },
            },
        },
        scales: {
            x: { title: { display: true, text: 'Risposta' } },
            y: {
                title: { display: true, text: 'Percentuale' },
                beginAtZero: true,
                ticks: { callback: (value: string | number) => `${value}%` },
            },
        },
    }
    return (
        <div className="mt-2" style={{ maxWidth: '400px' }}>
            <Bar data={chartData} options={options} />
        </div>
    )
}
