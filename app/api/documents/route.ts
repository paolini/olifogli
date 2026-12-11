import { createHash } from 'node:crypto'
import { mkdir, rename, unlink, writeFile } from 'node:fs/promises'
import { NextRequest, NextResponse } from 'next/server'
import { ObjectId } from 'mongodb'

import { get_context } from '@/app/graphql/types'
import { get_authenticated_user } from '@/app/graphql/resolvers/utils'
import { getDocumentFilesCollection, getDocumentFoldersCollection } from '@/app/lib/mongodb'
import { normalizeVariant } from '@/app/lib/documents'
import { documentFilePath, documentsDir } from '@/app/lib/documentsServer'
import { appLog } from '@/app/lib/appLog'
import { logDiagnostic } from '@/app/lib/logging'

// Administrators upload files into a document folder (docs/documenti.md):
// multipart form with folderId, an optional variant and one or more «file»
// fields. The downloaded name starts equal to the uploaded one.
export async function POST(req: NextRequest) {
    let user
    const context = await get_context({ req })
    try {
        user = await get_authenticated_user(context)
    } catch {
        return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })
    }
    if (context.apiToken?.readOnly) return NextResponse.json({ error: 'Read-only token' }, { status: 403 })
    if (!user.isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })

    const formData = await req.formData()
    const folderIdValue = formData.get('folderId')
    if (typeof folderIdValue !== 'string' || !ObjectId.isValid(folderIdValue)) {
        return NextResponse.json({ error: 'Fascicolo non valido' }, { status: 400 })
    }
    const folder = await (await getDocumentFoldersCollection()).findOne({ _id: new ObjectId(folderIdValue) })
    if (!folder) return NextResponse.json({ error: 'Fascicolo inesistente' }, { status: 400 })
    const variant = normalizeVariant(String(formData.get('variant') ?? ''))

    const uploads = formData.getAll('file').filter((f): f is File => f instanceof File)
    if (!uploads.length) return NextResponse.json({ error: 'Missing file' }, { status: 400 })
    // Check every file before saving any: an invalid file rejects the upload.
    // (Request size is limited by nginx: client_max_body_size.)
    const buffers: Buffer[] = []
    for (const upload of uploads) {
        const buffer = Buffer.from(await upload.arrayBuffer())
        if (buffer.subarray(0, 5).toString('latin1') !== '%PDF-') {
            return NextResponse.json({ error: `Non è un PDF: ${upload.name}` }, { status: 400 })
        }
        buffers.push(buffer)
    }

    const files = await getDocumentFilesCollection()
    const ids: ObjectId[] = []
    try {
        await mkdir(/* turbopackIgnore: true */ documentsDir(), { recursive: true })
        for (const [i, upload] of uploads.entries()) {
            const _id = new ObjectId()
            const path = documentFilePath(_id)
            await writeFile(/* turbopackIgnore: true */ `${path}.part`, buffers[i])
            await rename(/* turbopackIgnore: true */ `${path}.part`, path)
            try {
                const now = new Date()
                await files.insertOne({
                    _id, folderId: folder._id, filename: upload.name, downloadName: upload.name, variant, size: buffers[i].length,
                    sha256: createHash('sha256').update(buffers[i]).digest('hex'),
                    uploadedBy: user.email, uploadedOn: now, updatedBy: user.email, updatedOn: now,
                })
            } catch (error) {
                await unlink(/* turbopackIgnore: true */ path).catch(() => {})
                throw error
            }
            ids.push(_id)
        }
    } catch (error) {
        logDiagnostic('app/api/documents/route.upload_failed', error)
        if (ids.length) appLog('documents.files_uploaded', { folderId: folder._id.toString(), files: ids.length }, { userId: user._id })
        return NextResponse.json({
            error: `Salvataggio non riuscito (${ids.length} file salvati): la directory DOCUMENTS_DIR esiste ed è scrivibile?`,
            saved: ids.length,
        }, { status: 500 })
    }
    appLog('documents.files_uploaded', { folderId: folder._id.toString(), files: ids.length }, { userId: user._id })
    return NextResponse.json({ ids: ids.map(String) })
}
