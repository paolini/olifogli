import { ObjectId } from 'mongodb'
import { Context } from '../types'
import { AnomalyReport, QueryWorkbookAnomalyReportArgs } from '../generated'
import { getRowsCollection } from '@/app/lib/mongodb'
import { schemas } from '@/app/lib/schema'
import Competition, { variantRowFilter } from '@/app/lib/schema/Competition'
import { AnomalySheet, computeAnomalies } from '@/app/lib/anomalyIndices'
import { check_admin_or_supervisor, get_authenticated_user } from './utils'
import { getAllSheets } from './sheetsReportHelper'

// Il riferimento sono i fogli scelti dal filtro: senza filtri, tutto il raccoglitore.
export default async function workbookAnomalyReport(
    _: unknown,
    { workbookId, schema, commonData, state, macroarea, indirizzo, classYear, reserve }: QueryWorkbookAnomalyReportArgs,
    context: Context
): Promise<AnomalyReport[]> {
    check_admin_or_supervisor(await get_authenticated_user(context))
    const allSheets = await getAllSheets(new ObjectId(workbookId), schema || null, commonData || {}, state || '', context, { macroarea, indirizzo })
    const rowsCollection = await getRowsCollection()
    const reports: AnomalyReport[] = []

    for (const schemaName of Array.from(new Set(allSheets.map(s => s.schema))).sort()) {
        const theSchema = schemas[schemaName]
        if (!(theSchema instanceof Competition)) continue
        const variantFilter = variantRowFilter(theSchema, !!reserve)
        if (!variantFilter) continue
        const sheets = allSheets.filter(s => s.schema === schemaName)

        const rows = await rowsCollection.find({
            sheetId: { $in: sheets.map(s => s._id) },
            error: '',
            'data.score': { $exists: true, $ne: '' }, // assenti esclusi
            ...classYear ? { 'data.classYear': classYear } : {},
            // Prove ordinarie o di riserva: domande diverse, non vanno mescolate.
            ...variantFilter,
        }, { projection: { sheetId: 1, 'data.score': 1 } }).toArray()

        const scoresBySheet = new Map<string, number[]>()
        for (const row of rows) {
            const score = parseFloat(row.data?.score)
            if (isNaN(score)) continue
            const key = row.sheetId.toString()
            if (!scoresBySheet.has(key)) scoresBySheet.set(key, [])
            scoresBySheet.get(key)!.push(score)
        }
        if (scoresBySheet.size === 0) continue

        const anomalySheets: AnomalySheet[] = sheets.map(sheet => ({
            sheetId: sheet._id.toString(),
            name: sheet.name,
            district: (sheet.commonData?.Distretto as string | undefined) || null,
            scores: scoresBySheet.get(sheet._id.toString()) || [],
        }))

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
