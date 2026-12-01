import { Context } from '../types'
import { getRowsCollection, getWorkbooksCollection } from '@/app/lib/mongodb'
import { QueryWorkbookAgeDistributionReportArgs, AgeDistributionReport, AgeDistributionItem } from '../generated'
import { ObjectId, WithId } from 'mongodb'
import { Sheet } from '@/app/lib/models'
import { getAllSheets } from './sheetsReportHelper'
import { schemas } from '@/app/lib/schema'

export default async function workbookAgeDistributionReport(
    _: unknown, 
    { workbookId, schema, commonData, state, macroarea, indirizzo }: QueryWorkbookAgeDistributionReportArgs, 
    context: Context
): Promise<AgeDistributionReport[]> {
    const allSheets = await getAllSheets(new ObjectId(workbookId), schema || null, commonData || {}, state || '', context, { macroarea, indirizzo })
    const allSchemas = Array.from(new Set(allSheets.map(s => s.schema)))

    // Ages refer to the contest year of the workbook (as the «Età inconsueta»
    // warning of the birth date field), or to the current year if it is not set.
    const workbook = await (await getWorkbooksCollection()).findOne({ _id: new ObjectId(workbookId) })
    const contestYear = parseInt(workbook?.commonData?.contest_year ?? '', 10)
    const referenceYear = Number.isFinite(contestYear) ? contestYear : new Date().getFullYear()

    const reports: AgeDistributionReport[] = []

    for (const schema of allSchemas) {  
        if (schemas[schema].extract_ranking) {
            const sheets = allSheets.filter(s => s.schema === schema)
            reports.push({
                schema,
                ...await generateAgeDistributionReport(sheets, referenceYear)
            })
        }
    }

    return reports
}

// Year of a birth date as stored by DateField (gg/mm/aaaa), or in ISO form
// (aaaa-mm-gg). `new Date()` must not be used: it reads 05/12/2010 as May 12
// and 25/05/2010 as an invalid date.
export function birthYear(value: unknown): number | null {
    if (typeof value !== 'string') return null
    const match = value.trim().match(/^\d{1,2}\/\d{1,2}\/(\d{4})$/) ?? value.trim().match(/^(\d{4})-\d{1,2}-\d{1,2}$/)
    return match ? Number(match[1]) : null
}

async function generateAgeDistributionReport(sheets: WithId<Sheet>[], referenceYear: number) {
    const rowsCollection = await getRowsCollection() // Ottieni la collezione delle righe
    const sheetIds = sheets.map(s => s._id)
    const items: AgeDistributionItem[] = []
    
    // Recupera tutte le righe dai fogli
    const rows = await rowsCollection.find({
        sheetId: { $in: sheetIds }
    }).toArray()

    const ageMap = new Map<number, number>()
    const classYearMap = new Map([1, 2, 3, 4, 5].map(year => [year, 0]))
    let unknownClassYearRows = 0
    for (const row of rows) {
        // Independent of birth date: missing dates must not exclude class years.
        const classYearValue = row.data?.classYear?.trim() ?? ''
        if (/^[1-5]$/.test(classYearValue)) {
            const classYear = Number(classYearValue)
            classYearMap.set(classYear, classYearMap.get(classYear)! + 1)
        } else unknownClassYearRows++
        const year = birthYear(row.data?.birthDate)
        if (year === null) continue // Salta date mancanti o non valide
        let age = referenceYear - year
        if (age < 0) age = 0;
        if (age > 100) age = 100; // Limita età massima a 100
        ageMap.set(age, (ageMap.get(age) || 0) + 1)
    }
    // Converti in array e ordina per età
    for (const [age, rows] of Array.from(ageMap.entries()).sort((a, b) => a[0] - b[0])) {
        items.push({ age, rows })
    }

    // Calcola media e varianza
    const ages = Array.from(items)
    const knownAgeRows = ages.reduce((sum, item) => sum + item.rows, 0)
    const mean = ages.length > 0 ? ages.reduce((sum, item) => sum + (item.age * item.rows), 0) / knownAgeRows : null
    const variance = ages.length > 0 ? ages.reduce((sum, item) => sum + (item.rows * Math.pow(item.age - (mean as number), 2)), 0) / knownAgeRows : null
    

    return {
        items,
        totalRows: rows.length,
        unknownAgeRows: rows.length - knownAgeRows,
        mean,
        variance,
        classYearItems: Array.from(classYearMap, ([classYear, rows]) => ({ classYear, rows })),
        unknownClassYearRows,
    }
}
