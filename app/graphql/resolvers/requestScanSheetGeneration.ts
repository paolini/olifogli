import { appLog } from '@/app/lib/appLog'
import { getRowsCollection, getScanSheetJobsCollection, getSheetsCollection, withTransaction } from '@/app/lib/mongodb'
import { Context } from '../types'
import { get_authenticated_user, check_user_is_sheet_admin } from './utils'
import { ObjectId } from 'mongodb'
import { MutationRequestScanSheetGenerationArgs } from '../generated'
import { schemas } from '@/app/lib/schema'
import { stageSpoolFile } from '@/app/lib/spool'
import { hasStudentId, isScanSheetOrder, sortRowsForScanSheet } from '@/app/lib/scanSheetOrder'
import { setStudentIds } from './studentIds'

export default async function requestScanSheetGeneration(_: unknown, args: MutationRequestScanSheetGenerationArgs, context: Context): Promise<boolean> {
  const user = await get_authenticated_user(context)

  const sheets = await getSheetsCollection()
  const sheet = await sheets.findOne({ _id: new ObjectId(args.sheetId) })

  if (!sheet) throw new Error(`Foglio non trovato: ${args.sheetId}`)

  check_user_is_sheet_admin(user, sheet)

  const schema = schemas[sheet.schema]

  const rowsCollection = await getRowsCollection() 

  const $match: {sheetId: ObjectId,_id?: {$in: ObjectId[]}} = { sheetId: sheet._id }
  const rowIds = args.selectedRowIds

  // se mi viene dato un elenco di row._id lo uso per filtrare
  // altrimenti prendo tutte le righe del foglio
  if (rowIds) $match['_id'] = { $in: rowIds }

  if (args.order != null && !isScanSheetOrder(args.order)) throw new Error('Ordinamento dei fogli-risposta non valido')

  let rows = await rowsCollection.find($match).toArray()

  // riordina le righe nell'ordine specificato in selectedRowIds
  let rowMap = new Map(rows.map(r => [r._id.toString(), r]))
  let orderedRows = rowIds 
    ? rowIds.map(rid => rowMap.get(rid.toString())!).filter(r => r)
    : rows

  // With an order (from the «Gestione lettura ottica» tab) the rows are sorted
  // and the missing student ids are assigned in that order, after the largest
  // one, in one transaction (setStudentIds). The ids stay even if the job
  // cannot be created: they are valid ids, and a new request reuses them.
  if (args.order) {
    orderedRows = sortRowsForScanSheet(orderedRows, args.order)
    const missing = orderedRows.filter(row => !hasStudentId(row.data?.id))
    if (missing.length > 0 && schema.fields.some(field => field.name === 'id')) {
      const { changed } = await setStudentIds(sheet._id, missing.map(row => row._id), 'generate', context)
      appLog('student_ids.generated', { count: changed, sheetId: sheet._id.toString() }, { userId: user._id })
      rows = await rowsCollection.find({ _id: { $in: orderedRows.map(row => row._id) } }).toArray()
      rowMap = new Map(rows.map(r => [r._id.toString(), r]))
      orderedRows = orderedRows.map(row => rowMap.get(row._id.toString())!).filter(r => r)
    }
  }

  // In fondo al PDF va un foglio bianco da fotocopiare per i partecipanti non
  // registrati: un record senza dati personali, con il solo nome del foglio
  // come negli altri. olisheet non lo aggiunge più da sé.
  const nBlankSheets = 1
  const records = [
    ...orderedRows.map(row => ({ sheet_name: sheet.name, ...row.data })),
    ...Array.from({ length: nBlankSheets }, () => ({ sheet_name: sheet.name })),
  ]
  const payload = records.map(record => JSON.stringify(record)).join('\n')

  const SPOOL_DIR = process.env["SHEETGENSPOOL_DIR"] || '/app/sheetgenspool';

  const now = new Date();
  const jobId = new ObjectId()

  const scanSheetJobsCollection = await getScanSheetJobsCollection()
  const sheetsCollection = await getSheetsCollection()

  // The records are written before the job exists and published after it is
  // committed: olisheet never sees a partial file, and a failed write leaves
  // neither an orphan job nor a wrong nScanSheetJobs counter.
  const staged = await stageSpoolFile(SPOOL_DIR, `${schema.name}-${jobId.toString()}.jsonl`, payload)

  try {
    await withTransaction(async (session) => {
      await scanSheetJobsCollection.insertOne({
          _id: jobId,
          sheetId: sheet._id,
          timestamp: now,
          status: 'pending',
          message: 'submitting job',
          createdBy: user.email,
          nRows: orderedRows.length,
          nBlankSheets,
      }, { session })
      await sheetsCollection.updateOne(
          { _id: sheet._id },
          { $inc: { nScanSheetJobs: 1 } },
          { session }
      )
    })
  } catch (error) {
    await staged.discard()
    throw error
  }

  try {
    await staged.publish()
  } catch (error) {
    await staged.discard()
    await withTransaction(async (session) => {
      await scanSheetJobsCollection.deleteOne({ _id: jobId }, { session })
      await sheetsCollection.updateOne(
          { _id: sheet._id },
          { $inc: { nScanSheetJobs: -1 } },
          { session }
      )
    })
    throw error
  }

  appLog('scan_sheets.requested', { jobId: jobId.toString(), sheetId: sheet._id.toString(), rowCount: orderedRows.length, nBlankSheets }, { userId: user._id })

  return true
}
