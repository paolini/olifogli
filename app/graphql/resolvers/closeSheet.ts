import { getRowsCollection, getSheetsCollection, withTransaction } from '@/app/lib/mongodb'
import { appLog } from '@/app/lib/appLog'
import { TOPICS, workbookUpdatedPayload } from '@/app/lib/pubsub'
import { isEmptyRowData } from '@/app/lib/rowCounters'
import { Context } from '../types'
import { get_authenticated_user, check_user_is_sheet_admin } from './utils'
import { moveRowsToTrash } from './rowTrash'
import { ObjectId } from 'mongodb'

// Closes a sheet and deletes its empty rows (kept in row_history), in one transaction.
export default async function closeSheet(_: unknown, args: { _id: ObjectId }, context: Context): Promise<boolean> {
  const user = await get_authenticated_user(context)
  const sheets = await getSheetsCollection()
  const rows = await getRowsCollection()
  const initial = await sheets.findOne({ _id: args._id })
  if (!initial) throw new Error('Sheet not found')
  // Only sheet admins can close a sheet
  check_user_is_sheet_admin(user, initial)

  const deleted = await withTransaction(async (session) => {
    // The counters are read again in the transaction, with the rows they describe.
    const sheet = await sheets.findOne({ _id: args._id }, { session })
    if (!sheet) throw new Error('Sheet not found')

    // Verifica che i contatori siano presenti
    if (sheet.nRows === undefined || sheet.nRows === null) {
      throw new Error('Il foglio non ha il campo nRows. Esegui la migrazione del database.')
    }
    if (sheet.nValidRows === undefined || sheet.nValidRows === null) {
      throw new Error('Il foglio non ha il campo nValidRows. Esegui la migrazione del database.')
    }

    // Verifica che tutte le righe non vuote siano valide prima di chiudere
    const nInvalidRows = sheet.nRows - (sheet.nEmptyRows ?? 0) - sheet.nValidRows
    if (!(user.isAdmin || nInvalidRows === 0)) {
      throw new Error(
        `Impossibile chiudere il foglio: ci sono ${nInvalidRows} righe non valide. ` +
        `Tutte le righe non vuote devono essere valide per poter chiudere il foglio.`
      )
    }

    const emptyIds = (await rows.find({ sheetId: args._id }, { session, projection: { _id: 1, data: 1 } }).toArray())
      .filter(row => isEmptyRowData(row.data)).map(row => row._id)
    const deleted = emptyIds.length
      ? await moveRowsToTrash({ _id: { $in: emptyIds }, sheetId: args._id }, user.email, session)
      : []

    const res = await sheets.updateOne(
      { _id: args._id },
      { $set: { closed: true, closedBy: user.email, closedOn: new Date() } },
      { session }
    )
    if (!res.acknowledged) throw new Error('close failed')
    return deleted
  })

  if (deleted.length) {
    context.pubsub?.publish(TOPICS.ROWS_DELETED(args._id.toString()), { rowsDeleted: deleted.map(row => row._id) })
    context.pubsub?.publish(TOPICS.WORKBOOK_UPDATED(initial.workbookId.toString()), workbookUpdatedPayload(initial))
  }
  appLog('sheet.closed', { sheetId: args._id.toString(), emptyRowsDeleted: deleted.length }, { userId: user._id })
  return true
}
