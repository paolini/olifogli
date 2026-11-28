import { join } from 'node:path'
import { MongoServerError, ObjectId } from 'mongodb'
import type { DocumentFile } from './models'
import { getDocumentAssignmentsCollection, getDocumentDownloadsCollection, getDocumentFilesCollection } from './mongodb'
import { chooseAlternative } from './documents'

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
 * The file of a group of alternatives assigned to the school, assigning one
 * now if this is the school's first download: the least assigned file, ties
 * at random. Concurrent first downloads are resolved by the unique index on
 * (groupId, schoolCode): the loser reads the winner's assignment.
 */
export async function assignDocumentFile(groupId: ObjectId, schoolCode: string, userId: ObjectId): Promise<DocumentFile | null> {
    const assignments = await getDocumentAssignmentsCollection()
    const files = await getDocumentFilesCollection()
    const existing = await assignments.findOne({ groupId, schoolCode })
    if (existing) return files.findOne({ _id: existing.fileId })

    const candidates = await files.find({ groupId }, { sort: { _id: 1 } }).toArray()
    if (!candidates.length) return null
    const counts = new Map<string, number>()
    for (const { _id, n } of await assignments.aggregate<{ _id: ObjectId, n: number }>([
        { $match: { groupId } }, { $group: { _id: '$fileId', n: { $sum: 1 } } },
    ]).toArray()) counts.set(String(_id), n)
    // Compared as strings: ObjectId instances are not reliably the same object.
    const chosen = chooseAlternative(candidates.map(c => String(c._id)), counts)
    const file = candidates.find(f => String(f._id) === chosen)!
    try {
        await assignments.insertOne({
            _id: new ObjectId(), groupId, schoolCode, fileId: file._id, assignedOn: new Date(), assignedTo: userId,
        })
        return file
    } catch (error) {
        if (!(error instanceof MongoServerError && error.code === 11000)) throw error
        const winner = await assignments.findOne({ groupId, schoolCode })
        return winner ? files.findOne({ _id: winner.fileId }) : null
    }
}

export async function recordDocumentDownload(file: DocumentFile, userId: ObjectId, schoolCode?: string) {
    const downloads = await getDocumentDownloadsCollection()
    await downloads.insertOne({
        _id: new ObjectId(), fileId: file._id, ...(file.groupId ? { groupId: file.groupId } : {}), sha256: file.sha256, userId,
        ...(schoolCode ? { schoolCode } : {}), at: new Date(),
    })
}
