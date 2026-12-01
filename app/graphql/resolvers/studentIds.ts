import { getSheetsCollection, getRowsCollection, getRowHistoryCollection, getWorkbooksCollection, withTransaction } from '@/app/lib/mongodb'
import { overwritesData, rowHistoryEntry } from '../../lib/rowHistory'
import type { RowHistoryEntry } from '@/app/lib/models'
import { TOPICS, workbookUpdatedPayload } from '@/app/lib/pubsub'
import { schemas } from '@/app/lib/schema'
import { ObjectId } from 'mongodb'
import { Context } from '../types'
import { get_authenticated_user, check_user_can_edit_rows } from './utils'
import { rowCounters } from './rowTrash'

/**
 * Assigns (or clears) the student id (`data.id`, used to match the scanned
 * answer sheets) of the rows of a sheet, all in one transaction.
 *
 * - generate: the rows without an id get consecutive ids after the largest id
 *   of the whole sheet, in the order of `rowIds` (the order shown in the table);
 * - clear: the id of the rows is emptied.
 *
 * Without `rowIds` every row of the sheet is involved. Returns the number of
 * rows changed and the acting user. The rows and the largest id are read inside the transaction,
 * so concurrent edits cannot produce duplicates and the sheet counters are
 * updated once.
 */
export async function setStudentIds(sheetId: ObjectId, rowIds: ObjectId[] | null | undefined, mode: 'generate' | 'clear', context: Context) {
    const user = await get_authenticated_user(context)
    const sheets = await getSheetsCollection()
    const sheet = await sheets.findOne({ _id: sheetId })
    check_user_can_edit_rows(user, sheet)
    const schema = schemas[sheet.schema]
    if (!schema.fields.some(field => field.name === 'id')) throw new Error('Il foglio non prevede l’ID studente.')
    const workbook = await (await getWorkbooksCollection()).findOne({ _id: sheet.workbookId })
    if (!workbook) throw new Error('Workbook not found for sheet')
    const validationContext = schema.validationContext(sheet.commonData, workbook.commonData)

    const rows = await getRowsCollection()
    const changed = await withTransaction(async session => {
        const all = await rows.find({ sheetId }, { session }).toArray()
        const byId = new Map(all.map(row => [row._id.toString(), row]))
        const selected = rowIds
            ? [...new Set(rowIds.map(id => id.toString()))].map(id => byId.get(id)).filter(row => row !== undefined)
            : all
        const hasId = (id: unknown) => typeof id === 'string' ? id.trim() !== '' : id !== undefined && id !== null
        const targets = selected.filter(row => mode === 'generate' ? !hasId(row.data?.id) : hasId(row.data?.id))
        if (targets.length === 0) return 0

        let nextId = all.reduce((max, row) => {
            const id = parseInt(String(row.data?.id ?? ''), 10)
            return isNaN(id) ? max : Math.max(max, id)
        }, 0) + 1

        const updatedOn = new Date()
        const totals = { nValidRows: 0, anomalies: 0 }
        const updates = []
        const snapshots: RowHistoryEntry[] = []
        for (const row of targets) {
            const id = mode === 'generate' ? String(nextId++) : ''
            const derived = await schema.computeDerivedData(schema.clean({ ...row.data, id }), validationContext)
            if (overwritesData(schema.fields, row.data, derived.data)) snapshots.push(rowHistoryEntry(row, 'modified', updatedOn, user.email))
            const before = rowCounters(row), after = rowCounters({ ...row, ...derived })
            totals.nValidRows += after.nValidRows - before.nValidRows
            totals.anomalies += after.anomalies - before.anomalies
            updates.push({ updateOne: { filter: { _id: row._id }, update: { $set: { ...derived, updatedOn, updatedBy: user.email } } } })
        }
        await rows.bulkWrite(updates, { session })
        if (snapshots.length > 0) await (await getRowHistoryCollection()).insertMany(snapshots, { session })
        await sheets.updateOne({ _id: sheetId }, { $inc: totals, $set: { updatedAt: updatedOn } }, { session })
        return targets.length
    })

    if (changed > 0) {
        // Signal only: the open tables refetch the rows and the counters.
        context.pubsub?.publish(TOPICS.SHEET_UPDATED(sheetId.toString()), { sheetUpdated: await sheets.findOne({ _id: sheetId }) })
        context.pubsub?.publish(TOPICS.WORKBOOK_UPDATED(sheet.workbookId.toString()), workbookUpdatedPayload(sheet))
    }
    return { changed, userId: user._id }
}
