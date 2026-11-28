import { join } from 'node:path'
import { MongoServerError, ObjectId } from 'mongodb'
import type { DocumentFile, DocumentFolder } from './models'
import { getDocumentAssignmentsCollection, getDocumentDownloadsCollection, getDocumentFilesCollection } from './mongodb'
import { chooseAlternative, folderVariants } from './documents'

// Competition documents (docs/documenti.md): server side, with the database
// and the documents volume.

export function documentsDir(): string {
    return process.env.DOCUMENTS_DIR || '/app/documents'
}

// Files are named by their id: the original name lives only in the database.
export function documentFilePath(fileId: ObjectId): string {
    return join(/* turbopackIgnore: true */ documentsDir(), `${fileId}.pdf`)
}

/**
 * The variant of the folder assigned to the school, assigning one now if this
 * is the first time the school opens the folder: the least assigned variant,
 * ties at random. null if the folder has no variants. Concurrent first
 * openings are resolved by the unique index on (folderId, schoolCode): the
 * loser reads the winner's assignment.
 */
export async function assignFolderVariant(folder: DocumentFolder, schoolCode: string, userId: ObjectId): Promise<string | null> {
    const assignments = await getDocumentAssignmentsCollection()
    const existing = await assignments.findOne({ folderId: folder._id, schoolCode })
    if (existing) return existing.variant

    const variants = folderVariants(await (await getDocumentFilesCollection())
        .find({ folderId: folder._id }, { projection: { variant: 1 } }).toArray())
    if (!variants.length) return null
    const counts = new Map<string, number>()
    for (const { _id, n } of await assignments.aggregate<{ _id: string, n: number }>([
        { $match: { folderId: folder._id } }, { $group: { _id: '$variant', n: { $sum: 1 } } },
    ]).toArray()) counts.set(_id, n)
    const variant = chooseAlternative(variants, counts)
    try {
        await assignments.insertOne({
            _id: new ObjectId(), folderId: folder._id, schoolCode, variant, assignedOn: new Date(), assignedTo: userId,
        })
        return variant
    } catch (error) {
        if (!(error instanceof MongoServerError && error.code === 11000)) throw error
        return (await assignments.findOne({ folderId: folder._id, schoolCode }))?.variant ?? null
    }
}

export async function recordDocumentDownload(file: DocumentFile, userId: ObjectId, schoolCode?: string) {
    const downloads = await getDocumentDownloadsCollection()
    await downloads.insertOne({
        _id: new ObjectId(), folderId: file.folderId, fileId: file._id, variant: file.variant, sha256: file.sha256, userId,
        ...(schoolCode ? { schoolCode } : {}), at: new Date(),
    })
}
