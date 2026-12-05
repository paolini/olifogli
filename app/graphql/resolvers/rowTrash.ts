import { ClientSession, Filter, ObjectId } from 'mongodb'
import { getDb, getRowHistoryCollection, getRowsCollection, getSheetsCollection } from '@/app/lib/mongodb'
import { Row, Sheet } from '@/app/lib/models'
import { rowHistoryEntry } from '../../lib/rowHistory'
import { addCounters, RowCounters, rowCounters, zeroCounters } from '../../lib/rowCounters'

/**
 * Deletes the rows matching `filter`, keeping a snapshot of each one in
 * `row_history` (reason 'deleted'), and updates the counters
 * of their sheets. Must run inside the caller's transaction: the rows are read
 * with the same session, so the copy, the deletion and the counters refer to
 * the same rows even if others are added or changed concurrently.
 * Returns the deleted rows, each with the id of its history entry.
 */
export async function moveRowsToTrash(filter: Filter<Row>, deletedBy: string, session: ClientSession): Promise<(Row & { historyId: ObjectId })[]> {
    const rows = await getRowsCollection()
    const found = await rows.find(filter, { session }).toArray()
    if (found.length === 0) return []

    const deletedOn = new Date()
    const history = await getRowHistoryCollection()
    const entries = found.map(row => rowHistoryEntry(row, 'deleted', deletedOn, deletedBy))
    await history.insertMany(entries, { session })
    await rows.deleteMany({ _id: { $in: found.map(row => row._id) } }, { session })

    const bySheet = new Map<string, RowCounters>()
    for (const row of found) {
        const key = row.sheetId.toString()
        bySheet.set(key, addCounters(bySheet.get(key) ?? zeroCounters(), rowCounters(row), -1))
    }
    const sheets = await getSheetsCollection()
    await sheets.bulkWrite([...bySheet].map(([sheetId, total]) => ({ updateOne: {
        filter: { _id: new ObjectId(sheetId) },
        update: {
            $inc: total,
            $set: { updatedAt: deletedOn },
        },
    } })), { session })
    return found.map((row, i) => ({ ...row, historyId: entries[i]._id }))
}

/**
 * Deletes sheets with all their rows, keeping the rows in row_history and the
 * sheets in deleted_sheets, inside the caller's transaction. Returns the deleted sheets.
 */
export async function moveSheetsToTrash(ids: ObjectId[], deletedBy: string, session: ClientSession): Promise<Sheet[]> {
    const sheets = await getSheetsCollection()
    const found = await sheets.find({ _id: { $in: ids } }, { session }).toArray()
    if (found.length === 0) return []
    const foundIds = found.map(sheet => sheet._id)
    await moveRowsToTrash({ sheetId: { $in: foundIds } }, deletedBy, session)

    const deletedOn = new Date()
    const trash = (await getDb()).collection<Sheet & { deletedOn: Date, deletedBy: string }>('deleted_sheets')
    await trash.bulkWrite(found.map(sheet => ({ replaceOne: {
        filter: { _id: sheet._id },
        replacement: { ...sheet, deletedOn, deletedBy },
        upsert: true,
    } })), { session })
    await sheets.deleteMany({ _id: { $in: foundIds } }, { session })
    return found
}
