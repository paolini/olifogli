import { Context } from '../types'
import { get_authenticated_user, check_user_can_view_row_history } from './utils'
import { getSheetsCollection, getRowHistoryCollection } from '@/app/lib/mongodb'
import { QueryRowHistoryArgs } from '../generated'

// Row history of a sheet (docs/architettura.md), latest first: deleted rows not
// yet restored and previous versions of modified rows.
export default async function rowHistory(_: unknown, { sheetId }: QueryRowHistoryArgs, context: Context) {
    const user = await get_authenticated_user(context)
    const sheet = await (await getSheetsCollection()).findOne({ _id: sheetId })
    check_user_can_view_row_history(user, sheet)
    const entries = await (await getRowHistoryCollection())
        .find({ sheetId, $or: [{ reason: 'modified' }, { reason: 'deleted', restoredOn: { $exists: false } }] })
        .sort({ at: -1 })
        .toArray()
    return entries.map(entry => ({
        _id: entry._id,
        rowId: entry.rowId,
        reason: entry.reason,
        at: entry.at,
        by: entry.by,
        error: entry.error,
        data: entry.data ?? {},
        encrypted: !!entry.encrypted_data,
        restoredOn: entry.restoredOn,
        restoredBy: entry.restoredBy,
    }))
}
