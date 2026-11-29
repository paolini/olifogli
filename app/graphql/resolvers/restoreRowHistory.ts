import { appLog } from '@/app/lib/appLog'
import { getSheetsCollection, getRowsCollection, getRowHistoryCollection, getWorkbooksCollection, withTransaction } from '@/app/lib/mongodb'
import type { Row } from '@/app/lib/models'
import { schemas } from '@/app/lib/schema'
import { TOPICS, workbookUpdatedPayload } from '@/app/lib/pubsub'
import { overwritesData, rowHistoryEntry } from '../../lib/rowHistory'
import { Context } from '../types'
import { MutationRestoreRowHistoryArgs } from '../generated'
import { get_authenticated_user, check_user_can_edit_rows } from './utils'
import { rowCounters } from './rowTrash'

// Fields of a row imported from Olimanager that only admins can change (as in patchRow).
const OLIMANAGER_FIELDS = ['name', 'surname', 'birthDate', 'classYear', 'classSection']

/**
 * Restores entries of the row history (docs/architettura.md), in one transaction:
 *
 * - a deleted row goes back into the sheet with its original _id; validation is
 *   computed again (the common data of the sheet may have changed), except for
 *   encrypted rows, restored as stored. Entries whose row exists again are skipped.
 * - a previous version replaces the data of the current row, as an edit: the
 *   current version is kept in the history. Only the data are restored, not the
 *   Olimanager link. The row must exist and neither the row nor the version
 *   may be encrypted.
 *
 * The entries must refer to different rows. The restored entries are marked with restoredOn and restoredBy. Returns their number.
 */
export default async function restoreRowHistory(_: unknown, { sheetId, ids }: MutationRestoreRowHistoryArgs, context: Context) {
    const user = await get_authenticated_user(context)
    const sheets = await getSheetsCollection()
    const sheet = await sheets.findOne({ _id: sheetId })
    check_user_can_edit_rows(user, sheet)

    const workbook = await (await getWorkbooksCollection()).findOne({ _id: sheet.workbookId })
    if (!workbook) throw new Error('Workbook not found for sheet')
    const schema = schemas[sheet.schema]
    const validationContext = schema.validationContext(sheet.commonData, workbook.commonData)

    const restored = await withTransaction(async session => {
        const history = await getRowHistoryCollection()
        const rows = await getRowsCollection()
        const entries = await history.find({ _id: { $in: ids }, sheetId,
            $or: [{ reason: 'modified' }, { reason: 'deleted', restoredOn: { $exists: false } }] }, { session }).toArray()
        const rowKeys = entries.map(entry => entry.rowId.toString())
        if (new Set(rowKeys).size !== rowKeys.length) throw new Error('Sono state indicate più voci della stessa riga: sceglierne una sola per riga.')
        const restoredOn = new Date()
        const restoredEntries = []
        const totals = { nRows: 0, nValidRows: 0, nSyncedRows: 0, anomalies: 0 }
        const add = (counters: typeof totals, sign: 1 | -1) => {
            for (const key of Object.keys(totals) as (keyof typeof totals)[]) totals[key] += sign * counters[key]
        }

        const deleted = entries.filter(entry => entry.reason === 'deleted')
        const existing = new Set((await rows.find({ _id: { $in: deleted.map(entry => entry.rowId) } }, { session, projection: { _id: 1 } }).toArray())
            .map(row => row._id.toString()))
        const insertedRows: Row[] = []
        for (const entry of deleted) {
            const key = entry.rowId.toString()
            if (existing.has(key)) continue
            const { _id, rowId, reason, at, by, restoredOn: _restoredOn, restoredBy, ...fields } = entry
            const derived = entry.encrypted_data ? {} : await schema.computeDerivedData(schema.clean(fields.data ?? {}), validationContext)
            const row = { ...fields, ...derived, _id: rowId, updatedOn: restoredOn, updatedBy: user.email }
            insertedRows.push(row)
            add(rowCounters(row), 1)
            restoredEntries.push(entry._id)
        }
        if (insertedRows.length) await rows.insertMany(insertedRows, { session })

        for (const entry of entries.filter(entry => entry.reason === 'modified')) {
            const row = await rows.findOne({ _id: entry.rowId, sheetId }, { session })
            if (!row) throw new Error('La riga è stata cancellata: ripristinare prima la riga cancellata.')
            if (row.encrypted_data || entry.encrypted_data) throw new Error('Non è possibile ripristinare una versione di una riga cifrata: decifrare prima il foglio.')
            if (row.olimanager?.participantId && !user.isAdmin) {
                for (const field of OLIMANAGER_FIELDS) {
                    if ((entry.data?.[field] ?? '') !== (row.data?.[field] ?? '')) {
                        throw new Error(`Non è possibile modificare il campo ${field} di una riga importata da olimpiadi-scientifiche`)
                    }
                }
            }
            const derived = await schema.computeDerivedData(schema.clean({ ...(entry.data ?? {}) }), validationContext)
            const updated = await rows.updateOne({ _id: row._id, updatedOn: row.updatedOn ?? null },
                { $set: { ...derived, updatedOn: restoredOn, updatedBy: user.email } }, { session })
            if (updated.matchedCount === 0) throw new Error('La riga è stata modificata da qualcun altro')
            if (overwritesData(schema.fields, row.data, derived.data)) {
                await history.insertOne(rowHistoryEntry(row, 'modified', restoredOn, user.email), { session })
            }
            add(rowCounters(row), -1)
            add(rowCounters({ ...row, ...derived }), 1)
            restoredEntries.push(entry._id)
        }

        if (restoredEntries.length === 0) return 0
        await history.updateMany({ _id: { $in: restoredEntries } }, { $set: { restoredOn, restoredBy: user.email } }, { session })
        await sheets.updateOne({ _id: sheetId }, { $inc: totals, $set: { updatedAt: restoredOn } }, { session })
        return restoredEntries.length
    })

    if (restored > 0) {
        // Signal only: the open tables refetch the rows and the counters.
        context.pubsub?.publish(TOPICS.SHEET_UPDATED(sheetId.toString()), { sheetUpdated: await sheets.findOne({ _id: sheetId }) })
        context.pubsub?.publish(TOPICS.WORKBOOK_UPDATED(sheet.workbookId.toString()), workbookUpdatedPayload(sheet))
        appLog('rows.restored', { count: restored, sheetId: sheetId.toString() }, { userId: user._id })
    }
    return restored
}
