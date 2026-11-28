import { createHash } from 'node:crypto'
import { mkdir, rename, unlink, writeFile } from 'node:fs/promises'
import { NextRequest, NextResponse } from 'next/server'
import { ObjectId } from 'mongodb'

import { get_context } from '@/app/graphql/types'
import { get_authenticated_user } from '@/app/graphql/resolvers/utils'
import { getDocumentFilesCollection } from '@/app/lib/mongodb'
import { commonTitle, titleFromFilename } from '@/app/lib/documents'
import { documentFilePath, documentsDir } from '@/app/lib/documentsServer'
import { appLog } from '@/app/lib/appLog'
import { logDiagnostic } from '@/app/lib/logging'

// Administrators upload competition documents (docs/documenti.md): multipart
// form with olympiadId, editionId, one or more «file» fields and, optionally,
// alternatives=1 to make the files one group of alternatives. New files have
// no rules and no opening date: nobody but administrators sees them yet.
export async function POST(req: NextRequest) {
    let user
    try {
        user = await get_authenticated_user(await get_context({ req }))
    } catch {
        return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })
    }
    if (!user.isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })

    const formData = await req.formData()
    const olympiadId = String(formData.get('olympiadId') ?? '').trim()
    const editionId = String(formData.get('editionId') ?? '').trim()
    if (!olympiadId || !editionId) return NextResponse.json({ error: 'Scegli olimpiade ed edizione' }, { status: 400 })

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

    const alternatives = formData.get('alternatives') === '1' && uploads.length > 1
    const groupId = alternatives ? new ObjectId() : null
    const titles = uploads.map(upload => titleFromFilename(upload.name))
    const groupTitle = commonTitle(titles)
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
                    _id, olympiadId, editionId, title: groupId ? groupTitle : titles[i],
                    ...(groupId ? { groupId } : {}), rules: [], opensAt: null, closesAt: null,
                    filename: upload.name, size: buffers[i].length,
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
        if (ids.length) appLog('documents.files_uploaded', { editionId, files: ids.length, groupId: groupId?.toString() ?? null }, { userId: user._id })
        return NextResponse.json({
            error: `Salvataggio non riuscito (${ids.length} file salvati): la directory DOCUMENTS_DIR esiste ed è scrivibile?`,
            saved: ids.length,
        }, { status: 500 })
    }
    appLog('documents.files_uploaded', { editionId, files: ids.length, groupId: groupId?.toString() ?? null }, { userId: user._id })
    return NextResponse.json({ ids: ids.map(String), groupId: groupId?.toString() ?? null })
}
