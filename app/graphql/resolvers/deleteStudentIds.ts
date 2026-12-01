import { appLog } from '@/app/lib/appLog'
import { Context } from '../types'
import { MutationDeleteStudentIdsArgs } from '../generated'
import { setStudentIds } from './studentIds'

export default async function deleteStudentIds(_: unknown, { sheetId, rowIds }: MutationDeleteStudentIdsArgs, context: Context) {
    const { changed, userId } = await setStudentIds(sheetId, rowIds, 'clear', context)
    appLog('student_ids.cleared', { count: changed, sheetId: sheetId.toString() }, { userId })
    return changed
}
