import { getSheetsCollection } from '@/app/lib/mongodb'
import { Context } from '../types'
import { get_authenticated_user } from './utils'
import { ObjectId } from 'mongodb'

export default async function unlockSheet(_: unknown, args: { _id: ObjectId }, context: Context): Promise<boolean> {
  const user = await get_authenticated_user(context)
  
  const sheets = await getSheetsCollection()
  const sheet = await sheets.findOne({ _id: args._id })
  
  if (!sheet) throw new Error('Sheet not found')

  // Only system admins can unlock a sheet
  if (!user.isAdmin) {
    throw new Error('Only system admins can unlock the sheet')
  }

  if (sheet.olimanagerJobId) throw new Error('Una sincronizzazione con olimpiadi-scientifiche è in corso su questo foglio: attendere il completamento prima di sbloccarlo.')

  const res = await sheets.updateOne(
    { _id: args._id, olimanagerJobId: { $exists: false } },
    { 
      $unset: { 
        locked: "", 
        lockedBy: "", 
        lockedOn: "" 
      } 
    }
  )
  
  if (!res.acknowledged || res.matchedCount === 0) throw new Error('Impossibile sbloccare il foglio: una sincronizzazione con olimpiadi-scientifiche potrebbe essere appena iniziata.')
  return true
}
