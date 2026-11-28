import { readFile } from 'node:fs/promises'
import { NextRequest, NextResponse } from 'next/server'
import { ObjectId } from 'mongodb'

import { get_context } from '@/app/graphql/types'
import { get_authenticated_user } from '@/app/graphql/resolvers/utils'
import { getDocumentFilesCollection, getDocumentFoldersCollection } from '@/app/lib/mongodb'
import { assignFolderVariant, documentFilePath, recordDocumentDownload } from '@/app/lib/documentsServer'
import { contentDisposition, documentSchoolCodes, isDocumentOpen, normalizeSchoolCode } from '@/app/lib/documents'
import { loadMyRoles } from '@/app/lib/olimanagerRoles'
import { appLog } from '@/app/lib/appLog'
import { logDiagnostic } from '@/app/lib/logging'

// A school's download of a file of a folder (docs/documenti.md). The user
// must be the RI of a valid subscription of the school to the folder's
// edition, read from olimpiadi-scientifiche now. A file with a variant is
// served only to the schools assigned that variant; the variant is assigned
// here too if the school had not opened the folder yet.
export async function GET(req: NextRequest, { params }: { params: Promise<{ fileId: string, schoolCode: string }> }) {
    const { fileId, schoolCode: rawCode } = await params
    let user
    try {
        user = await get_authenticated_user(await get_context({ req }))
    } catch {
        return new NextResponse('Accesso richiesto.', { status: 401 })
    }
    if (!ObjectId.isValid(fileId)) return new NextResponse('Documento non trovato.', { status: 404 })
    const file = await (await getDocumentFilesCollection()).findOne({ _id: new ObjectId(fileId) })
    const folder = file && await (await getDocumentFoldersCollection()).findOne({ _id: file.folderId })
    if (!file || !folder || !isDocumentOpen(folder, new Date())) return new NextResponse('Documento non trovato.', { status: 404 })

    const schoolCode = normalizeSchoolCode(decodeURIComponent(rawCode))
    let schoolCodes: string[]
    try {
        schoolCodes = documentSchoolCodes(folder, (await loadMyRoles(req, folder.olympiadId)).schools)
    } catch (error) {
        logDiagnostic('app/documents/download/route.roles_failed', error)
        return new NextResponse('olimpiadi-scientifiche non raggiungibile o login scaduto.', { status: 502 })
    }
    if (!schoolCodes.includes(schoolCode)) return new NextResponse('Non autorizzato.', { status: 403 })
    if (file.variant && file.variant !== await assignFolderVariant(folder, schoolCode, user._id)) {
        return new NextResponse('Questo file appartiene a una variante diversa da quella della scuola.', { status: 403 })
    }

    let content: Buffer
    try {
        content = await readFile(/* turbopackIgnore: true */ documentFilePath(file._id))
    } catch (error) {
        logDiagnostic('app/documents/download/route.read_failed', error)
        return new NextResponse('Documento non trovato.', { status: 404 })
    }
    await recordDocumentDownload(file, user._id, schoolCode)
    appLog('documents.school_downloaded', {
        folderId: folder._id.toString(), fileId: file._id.toString(), variant: file.variant, schoolCode,
    }, { userId: user._id })
    return new NextResponse(new Uint8Array(content), {
        headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': contentDisposition(file.downloadName),
            'Cache-Control': 'no-store',
        },
    })
}
