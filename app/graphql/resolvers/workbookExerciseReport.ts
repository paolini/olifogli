import { logDiagnostic } from '../../lib/logging'
import { Context } from '../types'
import { getRowsCollection } from '@/app/lib/mongodb'
import { QueryWorkbookExerciseReportArgs, ExerciseReport, ExerciseDistributionItem } from '../generated'
import { WithId } from 'mongodb'
import { Sheet } from '@/app/lib/models'
import { schemas } from '@/app/lib/schema'
import { AnswerField, ChoiceAnswerField, Field } from '@/app/lib/schema/fields'
import { getAllSheets } from './sheetsReportHelper'
import { ObjectId } from 'bson'
import Competition, { variantRowFilter } from '@/app/lib/schema/Competition'

export default async function workbookExerciseReport(
    _: unknown, 
    { workbookId, schema, commonData, state, macroarea, indirizzo, classYear, reserve }: QueryWorkbookExerciseReportArgs, 
    context: Context
): Promise<ExerciseReport[]> {
    const allSheets = await getAllSheets(new ObjectId(workbookId), schema || null, commonData || {}, state || '', context, { macroarea, indirizzo })
    const allSchemas = Array.from(new Set(allSheets.map(s => s.schema)))

    const reports: ExerciseReport[] = []

    for (const schema of allSchemas) {  
        const theSchema = schemas[schema]
        if (!theSchema) continue
        if (!(theSchema instanceof Competition)) continue
        const variantFilter = variantRowFilter(theSchema, !!reserve)
        if (!variantFilter) continue
        const sheets = allSheets.filter(s => s.schema === schema)
        reports.push({
            schema,
            ...await generateExerciseReport(sheets, schema, classYear || null, variantFilter)
        })
    }

    return reports
}

async function generateExerciseReport(sheets: WithId<Sheet>[], schema: string, classYear: string | null, variantFilter: Record<string, unknown>): Promise<{totalStudents: number, exerciseDistribution: ExerciseDistributionItem[]}> {
    const rowsCollection = await getRowsCollection()
    const sheetIds = sheets.map(s => s._id)
    const theSchema = schemas[schema]
    if (!theSchema) {
        throw new Error(`Schema non supportato: ${schema}`)
    }

    const fields = theSchema.fields.filter(f => f instanceof AnswerField) as AnswerField[]

    // Recupera tutte le righe dai fogli
    const rows = await rowsCollection.find({
        sheetId: { $in: sheetIds },
        error: "", // righe valide
        "data.score": { $exists: true, $ne: "" }, // togli studenti assenti
        ...classYear ? { 'data.classYear': classYear } : {},
        // Prove ordinarie o di riserva: domande diverse, non vanno mescolate.
        ...variantFilter,
    }).toArray()

    type Counts = {
        field: Field;
        correct: number;
        wrong: number;
        empty: number;
        invalid: number;
        correct_answer: string;
        answers: Record<string, number>; // conteggio per ogni risposta data, giusta o sbagliata (es. A, B, C, D, E)
    }

    // Prepara le entry con conteggi per esercizio
    const exerciseCounts = new Map<string, Counts>()
    for (const field of fields) {
        exerciseCounts.set(field.name, {
            field,
            correct: 0, wrong: 0, empty: 0, invalid: 0, 
            correct_answer: '',
            answers: {}})
    }

    for (const row of rows) {
        for (const field of fields) {
            const counts = exerciseCounts.get(field.name)!
            const value = row.data[field.name] || ''

            let given = value
            let correct = ""

            const m = value.match(/^(.*)\s\[(.*)\]$/)
            if (m) {
                // "<given> [<correct>]"
                given = m[1]
                correct = m[2]
                if (field instanceof ChoiceAnswerField && correct.length===3) {
                    // "X [YZW]"
                    given = correct[1] // Z
                    correct = correct[2] // W
                }
            }

            if (counts.correct_answer === '') {
                counts.correct_answer = correct
            } else if (counts.correct_answer !== correct) {
                logDiagnostic('app/graphql/resolvers/workbookExerciseReport.warning_different_correct_answers_found_for_field', undefined, 'warn')
            }

            if (given === '-') {
                counts.empty++
            } else if (given === 'X' || given === '') {
                // La validazione non produce celle vuote: le contiamo come nulle.
                counts.invalid++
            } else {
                if (given === correct) counts.correct++
                else counts.wrong++
                counts.answers[given] = (counts.answers[given] || 0) + 1
            }
        }
    }

    // Converti in array
    const exerciseDistribution: ExerciseDistributionItem[] = Array.from(exerciseCounts.entries())
        .map(([exercise, item]) => (
            { exercise, 
                correct: item.correct,
                wrong: item.wrong,
                empty: item.empty,
                invalid: item.invalid,
                correct_answer: item.correct_answer,
                answers: Object.entries(item.answers)
                    .map(([answer, count]) => ({ answer, count }))
                    .sort((a, b) => item.field.cmp(a.answer, b.answer))
             }))
        .sort((a, b) => a.exercise.localeCompare(b.exercise))

    return {
        totalStudents: rows.length,
        exerciseDistribution
    }
}