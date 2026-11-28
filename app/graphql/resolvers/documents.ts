import { unlink } from 'node:fs/promises'
import { ObjectId } from 'mongodb'
import { ForbiddenError, UserInputError } from 'apollo-server-errors'

import type { DocumentFile } from '@/app/lib/models'
import {
    getDocumentAssignmentsCollection, getDocumentDownloadsCollection, getDocumentFilesCollection, getUsersCollection,
} from '@/app/lib/mongodb'
import { documentFilePath } from '@/app/lib/documentsServer'
import { commonTitle, documentSchoolCodes, isDocumentOpen, normalizeSchoolCode, parseDocumentRules } from '@/app/lib/documents'
import { loadMyRoles } from '@/app/lib/olimanagerRoles'
import { appLog } from '@/app/lib/appLog'
import { check_admin, get_authenticated_user } from './utils'
import type { Context } from '../types'

// Competition documents (docs/documenti.md). The file is the basic object;
// files sharing a groupId are alternatives, and title, edition, rules and
// dates are kept equal in the whole group. Only administrators manage files
// and see assignments and downloads; RI see the open documents of their
// schools (myDocuments) and download them through /documents/download/….

async function countByFile(collection: 'assignments' | 'downloads', fileIds: ObjectId[]) {
    const source = collection === 'assignments' ? await getDocumentAssignmentsCollection() : await getDocumentDownloadsCollection()
    const counts = new Map<string, number>()
    const rows = await source.aggregate<{ _id: ObjectId, n: number }>([
        { $match: { fileId: { $in: fileIds } } }, { $group: { _id: '$fileId', n: { $sum: 1 } } },
    ]).toArray()
    for (const { _id, n } of rows) counts.set(String(_id), n)
    return counts
}

async function withCounts(files: DocumentFile[]) {
    const ids = files.map(f => f._id)
    const [assignments, downloads] = await Promise.all([countByFile('assignments', ids), countByFile('downloads', ids)])
    const now = new Date()
    return files.map(file => ({
        ...file, groupId: file.groupId ?? null, open: isDocumentOpen(file, now),
        nAssignments: assignments.get(String(file._id)) ?? 0, nDownloads: downloads.get(String(file._id)) ?? 0,
    }))
}

const groupFilter = (file: DocumentFile) => file.groupId ? { groupId: file.groupId } : { _id: file._id }

async function findFile(_id: ObjectId) {
    const file = await (await getDocumentFilesCollection()).findOne({ _id })
    if (!file) throw new UserInputError('file inesistente')
    return file
}

async function groupFiles(file: DocumentFile) {
    return (await getDocumentFilesCollection()).find(groupFilter(file), { sort: { filename: 1, _id: 1 } }).toArray()
}

async function isAssigned(fileId: ObjectId) {
    return (await (await getDocumentAssignmentsCollection()).countDocuments({ fileId }, { limit: 1 })) > 0
}

// A group left with one file and no assignments goes back to a single file.
async function dissolveSingletonGroups(groupIds: ObjectId[]) {
    const files = await getDocumentFilesCollection()
    const assignments = await getDocumentAssignmentsCollection()
    for (const groupId of groupIds) {
        if (await files.countDocuments({ groupId }) !== 1) continue
        if (await assignments.countDocuments({ groupId }, { limit: 1 })) continue
        await files.updateOne({ groupId }, { $unset: { groupId: '' } })
    }
}

export async function documentFiles(_: unknown, __: unknown, context: Context) {
    check_admin(await get_authenticated_user(context))
    const files = await (await getDocumentFilesCollection()).find({}, { sort: { uploadedOn: -1, filename: 1 } }).toArray()
    return withCounts(files)
}

export async function documentGroup(_: unknown, args: { fileId: ObjectId }, context: Context) {
    check_admin(await get_authenticated_user(context))
    const file = await (await getDocumentFilesCollection()).findOne({ _id: args.fileId })
    return file ? withCounts(await groupFiles(file)) : []
}

async function usersById(userIds: ObjectId[]) {
    const users = await (await getUsersCollection()).find({ _id: { $in: userIds } }, { projection: { email: 1, name: 1 } }).toArray()
    return new Map(users.map(u => [String(u._id), u]))
}

async function filenamesById(fileIds: ObjectId[]) {
    const files = await (await getDocumentFilesCollection()).find({ _id: { $in: fileIds } }, { projection: { filename: 1 } }).toArray()
    return new Map(files.map(f => [String(f._id), f.filename]))
}

export async function documentAssignments(_: unknown, args: { groupId: ObjectId }, context: Context) {
    check_admin(await get_authenticated_user(context))
    const assignments = await (await getDocumentAssignmentsCollection()).find({ groupId: args.groupId }, { sort: { schoolCode: 1 } }).toArray()
    const filenames = await filenamesById(assignments.map(a => a.fileId))
    const users = await usersById(assignments.map(a => a.assignedTo))
    return assignments.map(a => ({
        schoolCode: a.schoolCode, fileId: a.fileId, filename: filenames.get(String(a.fileId)) ?? '',
        assignedOn: a.assignedOn, assignedToEmail: users.get(String(a.assignedTo))?.email ?? null,
    }))
}

export async function documentDownloads(_: unknown, args: { fileIds: ObjectId[] }, context: Context) {
    check_admin(await get_authenticated_user(context))
    const downloads = await (await getDocumentDownloadsCollection()).find({ fileId: { $in: args.fileIds } }, { sort: { at: -1 } }).toArray()
    const filenames = await filenamesById(args.fileIds)
    const users = await usersById([...new Map(downloads.map(d => [String(d.userId), d.userId])).values()])
    return downloads.map(d => ({
        _id: d._id, fileId: d.fileId, filename: filenames.get(String(d.fileId)) ?? '', sha256: d.sha256,
        schoolCode: d.schoolCode ?? null, at: d.at,
        userEmail: users.get(String(d.userId))?.email ?? null, userName: users.get(String(d.userId))?.name ?? null,
    }))
}

export async function myDocuments(_: unknown, __: unknown, context: Context) {
    const user = await get_authenticated_user(context)
    const now = new Date()
    const open = (await (await getDocumentFilesCollection())
        .find({ 'rules.0': { $exists: true }, opensAt: { $lte: now } }, { sort: { opensAt: -1, title: 1 } }).toArray())
        .filter(file => isDocumentOpen(file, now))
    // One entry per group of alternatives or single file.
    const documents = new Map<string, DocumentFile>()
    for (const file of open) {
        const key = String(file.groupId ?? file._id)
        if (!documents.has(key)) documents.set(key, file)
    }
    if (!documents.size) return []
    if (!context.req) throw new Error('Sessione HTTP richiesta.')
    const req = context.req
    const olympiadIds = [...new Set([...documents.values()].map(f => f.olympiadId))]
    const roles = new Map(await Promise.all(olympiadIds.map(async id => [id, await loadMyRoles(req, id)] as const)))
    const groupIds = [...documents.values()].flatMap(f => f.groupId ? [f.groupId] : [])
    const assignments = await (await getDocumentAssignmentsCollection()).find({ groupId: { $in: groupIds } }).toArray()
    const filenames = await filenamesById(assignments.map(a => a.fileId))
    const result = []
    for (const [key, file] of documents) {
        const schools = roles.get(file.olympiadId)!.schools
        const codes = documentSchoolCodes(file, schools)
        if (!codes.length) continue
        result.push({
            _id: new ObjectId(key), title: file.title, olympiadId: file.olympiadId, editionId: file.editionId,
            closesAt: file.closesAt ?? null,
            schools: codes.map(code => {
                const school = schools.find(s => s.editionId === file.editionId && normalizeSchoolCode(s.code) === code)
                const assignment = file.groupId && assignments.find(a => a.groupId.equals(file.groupId!) && a.schoolCode === code)
                return {
                    code, name: school?.name ?? '', city: school?.city ?? '',
                    filename: assignment ? filenames.get(String(assignment.fileId)) ?? null : null,
                }
            }),
        })
    }
    appLog('documents.my_documents_viewed', { documents: result.length }, { userId: user._id })
    return result
}

const validDate = (value: Date | null | undefined, name: string) => {
    if (!value) return null
    if (Number.isNaN(value.getTime())) throw new UserInputError(`data di ${name} non valida`)
    return value
}

export async function updateDocumentFile(_: unknown, args: {
    _id: ObjectId, title: string, rules: { kind: string }[], opensAt?: Date | null, closesAt?: Date | null,
}, context: Context) {
    const user = await get_authenticated_user(context)
    check_admin(user)
    const file = await findFile(args._id)
    const title = args.title.trim()
    if (!title) throw new UserInputError('titolo obbligatorio')
    let rules
    try {
        rules = parseDocumentRules(args.rules)
    } catch (error) {
        throw new UserInputError((error as Error).message)
    }
    const opensAt = validDate(args.opensAt, 'apertura')
    const closesAt = validDate(args.closesAt, 'chiusura')
    if (opensAt && closesAt && closesAt <= opensAt) throw new UserInputError('la chiusura deve seguire l’apertura')
    await (await getDocumentFilesCollection()).updateMany(groupFilter(file), { $set: {
        title, rules, opensAt, closesAt, updatedBy: user.email, updatedOn: new Date(),
    } })
    appLog('documents.file_updated', {
        fileId: file._id.toString(), groupId: file.groupId?.toString() ?? null, rules: rules.map(r => r.kind),
        opensAt: opensAt?.toISOString() ?? null, closesAt: closesAt?.toISOString() ?? null,
    }, { userId: user._id })
    return withCounts(await groupFiles(file))
}

/**
 * Makes the files alternatives of one group. If some already belong to a
 * group, the others join it and take its title, rules and dates; at most one
 * of the groups involved may already have assignments (assigned files cannot
 * move). Otherwise a new group takes the settings of the first file and the
 * common beginning of the titles.
 */
export async function groupDocumentFiles(_: unknown, args: { fileIds: ObjectId[] }, context: Context) {
    const user = await get_authenticated_user(context)
    check_admin(user)
    const collection = await getDocumentFilesCollection()
    const ids = [...new Map(args.fileIds.map(id => [String(id), id])).values()]
    const files = await collection.find({ _id: { $in: ids } }).toArray()
    if (files.length !== ids.length) throw new UserInputError('file inesistente')
    if (files.length < 2) throw new UserInputError('servono almeno due file')
    files.sort((a, b) => ids.findIndex(id => id.equals(a._id)) - ids.findIndex(id => id.equals(b._id)))
    if (files.some(f => f.olympiadId !== files[0].olympiadId || f.editionId !== files[0].editionId)) {
        throw new UserInputError('le alternative devono essere della stessa edizione')
    }
    const groupIds = [...new Map(files.flatMap(f => f.groupId ? [[String(f.groupId), f.groupId] as const] : [])).values()]
    const assignments = await getDocumentAssignmentsCollection()
    const assignedGroups = []
    for (const groupId of groupIds) if (await assignments.countDocuments({ groupId }, { limit: 1 })) assignedGroups.push(groupId)
    if (assignedGroups.length > 1) throw new ForbiddenError('più gruppi hanno già file assegnati: non si possono unire')

    const target = assignedGroups[0] ?? groupIds[0]
    const model = target ? await collection.findOne({ groupId: target }) : null
    const groupId = target ?? new ObjectId()
    const settings = model
        ? { title: model.title, rules: model.rules, opensAt: model.opensAt ?? null, closesAt: model.closesAt ?? null }
        : { title: commonTitle(files.map(f => f.title)), rules: files[0].rules, opensAt: files[0].opensAt ?? null, closesAt: files[0].closesAt ?? null }
    await collection.updateMany({ _id: { $in: ids } }, { $set: { groupId, ...settings, updatedBy: user.email, updatedOn: new Date() } })
    await dissolveSingletonGroups(groupIds.filter(id => !id.equals(groupId)))
    appLog('documents.files_grouped', { groupId: groupId.toString(), files: ids.length }, { userId: user._id })
    return withCounts(await collection.find({ groupId }, { sort: { filename: 1, _id: 1 } }).toArray())
}

export async function ungroupDocumentFile(_: unknown, args: { _id: ObjectId }, context: Context) {
    const user = await get_authenticated_user(context)
    check_admin(user)
    const file = await findFile(args._id)
    if (!file.groupId) throw new UserInputError('il file non fa parte di un gruppo')
    if (await isAssigned(file._id)) throw new ForbiddenError('il file è già assegnato ad alcune scuole: non si può togliere dal gruppo')
    const collection = await getDocumentFilesCollection()
    await collection.updateOne({ _id: file._id }, { $unset: { groupId: '' }, $set: { updatedBy: user.email, updatedOn: new Date() } })
    await dissolveSingletonGroups([file.groupId])
    appLog('documents.file_ungrouped', { fileId: file._id.toString(), groupId: file.groupId.toString() }, { userId: user._id })
    return (await withCounts([(await collection.findOne({ _id: file._id }))!]))[0]
}

// Assigned files are part of what the administrator must be able to know:
// they cannot be deleted.
export async function deleteDocumentFile(_: unknown, args: { _id: ObjectId }, context: Context) {
    const user = await get_authenticated_user(context)
    check_admin(user)
    const file = await findFile(args._id)
    if (await isAssigned(file._id)) throw new ForbiddenError('il file è già assegnato ad alcune scuole: non si può cancellare')
    await (await getDocumentFilesCollection()).deleteOne({ _id: file._id })
    await (await getDocumentDownloadsCollection()).deleteMany({ fileId: file._id })
    await unlink(/* turbopackIgnore: true */ documentFilePath(file._id)).catch(() => {})
    if (file.groupId) await dissolveSingletonGroups([file.groupId])
    appLog('documents.file_deleted', { fileId: file._id.toString(), groupId: file.groupId?.toString() ?? null }, { userId: user._id })
    return true
}
