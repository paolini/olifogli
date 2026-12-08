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
import { useGetSheetsQuery, ExerciseReport, useGetWorkbookExerciseReportQuery, SheetState } from '../graphql/generated'
import { schemas } from '../lib/schema'
import SheetsFilter, { filterSheets, reportFilterVariables, reportRowFilterVariables } from './SheetsFilter'
import { useSheetsFilterWithQuerystring } from './SheetsFilterQuery'
import { useWorkbookReportUpdated } from './useWorkbookUpdated'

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
    const { filterState } = useSheetsFilterWithQuerystring({})
    const sheets = (sheetsData?.sheets || [])
        // .filter(s => ["archimede_biennio","archimede_triennio"].includes(s.schema))
    const filteredSheets = filterSheets(filterState, sheets)

    const { loading, error, data, refetch: refetchReport } = useGetWorkbookExerciseReportQuery({
        variables: { workbookId, ...reportFilterVariables(filterState), ...reportRowFilterVariables(filterState) },
    })

    useWorkbookReportUpdated(workbookId, () => { refetchSheets(); refetchReport() })

    if (loading || loadingSheets) return <Loading />
    if (error) return <Error error={error} />
    if (sheetsError) return <Error error={sheetsError} />

    const reports = data?.workbookExerciseReport

    return (
        <div className="p-4 space-y-6" style={{ width: 'fit-content', maxWidth: '100%' }}>
            <SheetsFilter filterState={filterState} sheets={sheets} filteredSheets={filteredSheets} showClassYear showProva />
            {reports?.map(report => (
                <ExerciseDistributionSection key={report.schema} report={report} />
            ))}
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
