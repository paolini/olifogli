import { ObjectId } from 'mongodb'
import { Context } from '../types'
import { AnomalyReport, QueryWorkbookAnomalyReportArgs } from '../generated'
import { getRowsCollection } from '@/app/lib/mongodb'
import { schemas } from '@/app/lib/schema'
import { AnswerField, parseAnswerValue } from '@/app/lib/schema/fields'
import Competition, { variantRowFilter } from '@/app/lib/schema/Competition'
import { AnomalySheet, AnomalyStudent, computeAnomalies } from '@/app/lib/anomalyIndices'
import { check_admin, get_authenticated_user } from './utils'
import { getAllSheets } from './sheetsReportHelper'

// Il riferimento sono i fogli scelti dal filtro: senza filtri, tutto il raccoglitore.
export default async function workbookAnomalyReport(
    _: unknown,
    { workbookId, schema, commonData, state, macroarea, indirizzo, classYear, reserve }: QueryWorkbookAnomalyReportArgs,
    context: Context
): Promise<AnomalyReport[]> {
    check_admin(await get_authenticated_user(context))
    const allSheets = await getAllSheets(new ObjectId(workbookId), schema || null, commonData || {}, state || '', context, { macroarea, indirizzo })
    const rowsCollection = await getRowsCollection()
    const reports: AnomalyReport[] = []

    for (const schemaName of Array.from(new Set(allSheets.map(s => s.schema))).sort()) {
        const theSchema = schemas[schemaName]
        if (!(theSchema instanceof Competition)) continue
        const variantFilter = variantRowFilter(theSchema, !!reserve)
        if (!variantFilter) continue
        const fields = theSchema.fields.filter(f => f instanceof AnswerField) as AnswerField[]
        const sheets = allSheets.filter(s => s.schema === schemaName)

        const rows = await rowsCollection.find({
            sheetId: { $in: sheets.map(s => s._id) },
            error: '',
            'data.score': { $exists: true, $ne: '' }, // assenti esclusi
            ...classYear ? { 'data.classYear': classYear } : {},
            // Prove ordinarie o di riserva: domande diverse, non vanno mescolate.
            ...variantFilter,
        }, { projection: { sheetId: 1, data: 1 } }).toArray()

        const studentsBySheet = new Map<string, AnomalyStudent[]>()
        for (const row of rows) {
            const score = parseFloat(row.data?.score)
            if (isNaN(score)) continue
            let blanks = 0
            const correct = fields.map(field => {
                const { given, correct } = parseAnswerValue(field, row.data?.[field.name] || '')
                if (given === '-') blanks++
                return given !== '-' && given !== 'X' && given !== '' && given === correct
            })
            const key = row.sheetId.toString()
            if (!studentsBySheet.has(key)) studentsBySheet.set(key, [])
            studentsBySheet.get(key)!.push({ score, correct, blanks })
        }

        const anomalySheets: AnomalySheet[] = sheets.map(sheet => ({
            sheetId: sheet._id.toString(),
            name: sheet.name,
            district: (sheet.commonData?.Distretto as string | undefined) || null,
            students: studentsBySheet.get(sheet._id.toString()) || [],
        }))
        if (!anomalySheets.some(s => s.students.length > 0)) continue

        const result = computeAnomalies(anomalySheets)
        reports.push({
            schema: schemaName,
            ...result,
            districts: result.districts.map(d => ({ ...d, sheetId: null })),
            sheets: result.sheets.map(s => ({ ...s, sheetId: s.sheetId ? new ObjectId(s.sheetId) : null })),
        })
    }

    return reports
}
