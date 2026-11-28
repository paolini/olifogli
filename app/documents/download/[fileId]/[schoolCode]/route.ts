import { readFile } from 'node:fs/promises'
import { NextRequest, NextResponse } from 'next/server'
import { ObjectId } from 'mongodb'

import { get_context } from '@/app/graphql/types'
import { get_authenticated_user } from '@/app/graphql/resolvers/utils'
import { getDocumentFilesCollection } from '@/app/lib/mongodb'
import { assignDocumentFile, documentFilePath, recordDocumentDownload } from '@/app/lib/documentsServer'
import { documentSchoolCodes, downloadFilename, isDocumentOpen, normalizeSchoolCode } from '@/app/lib/documents'
import { loadMyRoles } from '@/app/lib/olimanagerRoles'
import { appLog } from '@/app/lib/appLog'
import { logDiagnostic } from '@/app/lib/logging'

// A school's download (docs/documenti.md). id is a group of alternatives or a
// single file. The user must be the RI of a valid subscription of the school
// to the file's edition, read from Olimanager now. In a group, the first
// download assigns the school one of the files.
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string, schoolCode: string }> }) {
    const { id, schoolCode: rawCode } = await params
    let user
    try {
        user = await get_authenticated_user(await get_context({ req }))
    } catch {
        return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })
    }
    if (!ObjectId.isValid(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const _id = new ObjectId(id)
    const files = await getDocumentFilesCollection()
    // Title, edition, rules and dates are the same in the whole group.
    const settings = await files.findOne({ groupId: _id }) ?? await files.findOne({ _id, groupId: { $in: [null] } })
    if (!settings || !isDocumentOpen(settings, new Date())) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const schoolCode = normalizeSchoolCode(decodeURIComponent(rawCode))
    let schoolCodes: string[]
    try {
        schoolCodes = documentSchoolCodes(settings, (await loadMyRoles(req, settings.olympiadId)).schools)
    } catch (error) {
        logDiagnostic('app/documents/download/route.roles_failed', error)
        return NextResponse.json({ error: 'Olimanager non raggiungibile o login scaduto' }, { status: 502 })
    }
    if (!schoolCodes.includes(schoolCode)) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })

    const file = settings.groupId ? await assignDocumentFile(settings.groupId, schoolCode, user._id) : settings
    if (!file) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    let content: Buffer
    try {
        content = await readFile(/* turbopackIgnore: true */ documentFilePath(file._id))
    } catch (error) {
        logDiagnostic('app/documents/download/route.read_failed', error)
        return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }
    await recordDocumentDownload(file, user._id, schoolCode)
    appLog('documents.school_downloaded', {
        fileId: file._id.toString(), groupId: file.groupId?.toString() ?? null, schoolCode,
    }, { userId: user._id })
    return new NextResponse(new Uint8Array(content), {
        headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="${downloadFilename(file.filename, schoolCode)}"`,
            'Cache-Control': 'no-store',
        },
    })
}
