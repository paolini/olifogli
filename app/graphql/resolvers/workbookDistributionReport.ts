import { Context } from '../types'
import { getRowsCollection } from '@/app/lib/mongodb'
import { QueryWorkbookDistributionReportArgs, DistributionReport, ScoreDistributionItem } from '../generated'
import { ObjectId, WithId } from 'mongodb'
import { Sheet } from '@/app/lib/models'
import { getAllSheets } from './sheetsReportHelper'
import { schemas } from '@/app/lib/schema'
import { variantRowFilter } from '@/app/lib/schema/Competition'

export default async function workbookDistributionReport(
    _: unknown, 
    { workbookId, schema, commonData, state, macroarea, indirizzo, classYear, reserve }: QueryWorkbookDistributionReportArgs, 
    context: Context
): Promise<DistributionReport[]> {
    const allSheets = await getAllSheets(new ObjectId(workbookId), schema || null, commonData || {}, state || '', context, { macroarea, indirizzo })
    const allSchemas = Array.from(new Set(allSheets.map(s => s.schema)))
    const reports: DistributionReport[] = []
    
    for (const schema of allSchemas) {  
        const variantFilter = variantRowFilter(schemas[schema], !!reserve)
        if (schemas[schema].extract_ranking && variantFilter) {
            const sheets = allSheets.filter(s => s.schema === schema)
            reports.push({
                schema,
                ...await generateDistributionReport(sheets, classYear || null, variantFilter)
            })
        }
    }

    return reports
}

async function generateDistributionReport(sheets: WithId<Sheet>[], classYear: string | null, variantFilter: Record<string, unknown>) {
    const rowsCollection = await getRowsCollection() // Ottieni la collezione delle righe
    const sheetIds = sheets.map(s => s._id)
    
    // Recupera tutte le righe dai fogli
    const rows = await rowsCollection.find({
        sheetId: { $in: sheetIds },
        error: "",
        ...classYear ? { 'data.classYear': classYear } : {},
        // Prove ordinarie o di riserva: domande diverse, non vanno mescolate.
        ...variantFilter,
    }).toArray()

    // Prepara le entry con punteggio
    const scores = rows.map(row => parseFloat(row.data?.score)).filter(score => !isNaN(score))

    // Calcola media e varianza
    const mean = scores.length > 0 ? scores.reduce((sum, score) => sum + score, 0) / scores.length : 0
    const variance = scores.length > 0 ? scores.reduce((sum, score) => sum + Math.pow(score - mean, 2), 0) / scores.length : 0

    // Ordina per punteggio decrescente
    scores.sort((a, b) => b - a)

    // Calcola la distribuzione dei punteggi
    const scoreMap = new Map<number, number>()
    for (const score of scores) {
        // Arrotonda il punteggio all'intero più vicino per aggregare
        const roundedScore = Math.round(score)
        scoreMap.set(roundedScore, (scoreMap.get(roundedScore) || 0) + 1)
    }

    // Converti in array e ordina per punteggio
    const scoreDistribution: ScoreDistributionItem[] = Array.from(scoreMap.entries())
        .map(([score, count]) => ({ score, count }))
        .sort((a, b) => a.score - b.score)

    return {
        totalStudents: scores.length,
        scoreDistribution,
        mean,
        variance
    }
}
