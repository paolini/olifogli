import { getSheetsCollection } from '@/app/lib/mongodb'
import { Context } from '../types'
import { get_authenticated_user, check_user_is_sheet_admin } from './utils'
import { ObjectId } from 'mongodb'

export default async function openSheet(_: unknown, args: { _id: ObjectId }, context: Context): Promise<boolean> {
  const user = await get_authenticated_user(context)
  const sheets = await getSheetsCollection()
  const sheet = await sheets.findOne({ _id: args._id })
  
  if (!sheet) throw new Error('Sheet not found')
  
  if (sheet.locked) {
    if (!user.isAdmin) {
      throw new Error('Only system admins can open a locked sheet')
    }
  } else {
      // Only sheet admins can open a sheet
      check_user_is_sheet_admin(user, sheet)
  }

  if (sheet.olimanagerJobId) throw new Error("Una sincronizzazione con olimpiadi-scientifiche è in corso su questo foglio: attendere il completamento prima di riaprirlo.")

  const res = await sheets.updateOne(
    { _id: args._id, olimanagerJobId: { $exists: false } },
    { 
      $unset: { 
        closed: "", 
        closedBy: "", 
        closedOn: "" 
      } 
    }
  )
  
  if (!res.acknowledged || res.matchedCount === 0) throw new Error('Impossibile riaprire il foglio: una sincronizzazione con olimpiadi-scientifiche potrebbe essere appena iniziata.')
  return true
}
