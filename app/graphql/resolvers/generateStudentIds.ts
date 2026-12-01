import { appLog } from '@/app/lib/appLog'
import { Context } from '../types'
import { MutationGenerateStudentIdsArgs } from '../generated'
import { setStudentIds } from './studentIds'

export default async function generateStudentIds(_: unknown, { sheetId, rowIds }: MutationGenerateStudentIdsArgs, context: Context) {
    const { changed, userId } = await setStudentIds(sheetId, rowIds, 'generate', context)
    appLog('student_ids.generated', { count: changed, sheetId: sheetId.toString() }, { userId })
    return changed
}
