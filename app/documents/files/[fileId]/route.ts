import { readFile } from 'node:fs/promises'
import { NextRequest, NextResponse } from 'next/server'
import { ObjectId } from 'mongodb'

import { get_context } from '@/app/graphql/types'
import { get_authenticated_user } from '@/app/graphql/resolvers/utils'
import { getDocumentFilesCollection } from '@/app/lib/mongodb'
import { documentFilePath, recordDocumentDownload } from '@/app/lib/documentsServer'
import { contentDisposition } from '@/app/lib/documents'
import { appLog } from '@/app/lib/appLog'
import { logDiagnostic } from '@/app/lib/logging'

// Administrators and supervisors download any file, at any time
// (docs/documenti.md).
export async function GET(req: NextRequest, { params }: { params: Promise<{ fileId: string }> }) {
    const { fileId } = await params
    let user
    try {
        user = await get_authenticated_user(await get_context({ req }))
    } catch {
        return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })
    }
    if (!user.isAdmin && !user.isSupervisor) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    if (!ObjectId.isValid(fileId)) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const file = await (await getDocumentFilesCollection()).findOne({ _id: new ObjectId(fileId) })
    if (!file) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    let content: Buffer
    try {
        content = await readFile(/* turbopackIgnore: true */ documentFilePath(file._id))
    } catch (error) {
        logDiagnostic('app/documents/files/route.read_failed', error)
        return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }
    await recordDocumentDownload(file, user._id)
    appLog('documents.file_downloaded', { folderId: file.folderId.toString(), fileId: file._id.toString() }, { userId: user._id })
    return new NextResponse(new Uint8Array(content), {
        headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': contentDisposition(file.downloadName),
            'Cache-Control': 'no-store',
        },
    })
}
