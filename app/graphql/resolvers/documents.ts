import { unlink } from 'node:fs/promises'
import { ObjectId } from 'mongodb'
import { ForbiddenError, UserInputError } from 'apollo-server-errors'

import type { DocumentFile, DocumentFolder } from '@/app/lib/models'
import {
    getDocumentAssignmentsCollection, getDocumentDownloadsCollection, getDocumentFilesCollection,
    getDocumentFoldersCollection, getUsersCollection,
} from '@/app/lib/mongodb'
import { assignFolderVariant, documentFilePath } from '@/app/lib/documentsServer'
import {
    documentSchoolCodes, filesForVariant, folderVariants, isDocumentOpen, normalizeSchoolCode, normalizeVariant, parseDocumentRules, parseSchoolCodes, parseSchoolMode,
} from '@/app/lib/documents'
import { loadMyRoles } from '@/app/lib/olimanagerRoles'
import { appLog } from '@/app/lib/appLog'
import { check_admin, check_admin_or_supervisor, get_authenticated_user } from './utils'
import type { Context } from '../types'

// Competition documents (docs/documenti.md): folders of files with variants.
// Only administrators manage folders and files; administrators and
// supervisors see folders, files, assignments and downloads; RI see the folders of their schools (myDocumentFolders),
// open them (openDocumentFolder, which assigns the variant) and download
// through /documents/download/….

const byName = (a: string, b: string) => a.localeCompare(b, 'it', { numeric: true })

async function withDetails(folders: DocumentFolder[]) {
    const folderIds = folders.map(f => f._id)
    const files = (await (await getDocumentFilesCollection()).find({ folderId: { $in: folderIds } }).toArray())
        .sort((a, b) => byName(a.variant, b.variant) || byName(a.downloadName, b.downloadName))
    const assignments = await (await getDocumentAssignmentsCollection()).aggregate<{ _id: { folderId: ObjectId, variant: string }, n: number }>([
        { $match: { folderId: { $in: folderIds } } }, { $group: { _id: { folderId: '$folderId', variant: '$variant' }, n: { $sum: 1 } } },
    ]).toArray()
    const downloads = new Map((await (await getDocumentDownloadsCollection()).aggregate<{ _id: ObjectId, n: number, nSchool: number }>([
        { $match: { folderId: { $in: folderIds } } },
        { $group: { _id: '$fileId', n: { $sum: 1 }, nSchool: { $sum: { $cond: [{ $ifNull: ['$schoolCode', false] }, 1, 0] } } } },
    ]).toArray()).map(d => [String(d._id), d]))
    const now = new Date()
    return folders.map(folder => {
        const schools = (variant: string) => assignments.find(a => a._id.folderId.equals(folder._id) && a._id.variant === variant)?.n ?? 0
        const folderFiles = files.filter(f => f.folderId.equals(folder._id)).map(f => {
            const d = downloads.get(String(f._id))
            return { ...f, nDownloads: d?.n ?? 0, inUse: !!d?.nSchool || (!!f.variant && schools(f.variant) > 0) }
        })
        return {
            ...folder, schoolMode: folder.schoolMode ?? 'all', schoolCodes: folder.schoolCodes ?? [], open: isDocumentOpen(folder, now), files: folderFiles,
            variants: folderVariants(folderFiles).map(name => ({
                name, nFiles: folderFiles.filter(f => f.variant === name).length, nSchools: schools(name),
            })),
            nSchools: assignments.filter(a => a._id.folderId.equals(folder._id)).reduce((n, a) => n + a.n, 0),
            nDownloads: folderFiles.reduce((n, f) => n + f.nDownloads, 0),
        }
    })
}

async function findFolder(_id: ObjectId) {
    const folder = await (await getDocumentFoldersCollection()).findOne({ _id })
    if (!folder) throw new UserInputError('fascicolo inesistente')
    return folder
}

async function findFile(_id: ObjectId) {
    const file = await (await getDocumentFilesCollection()).findOne({ _id })
    if (!file) throw new UserInputError('file inesistente')
    return file
}

async function fileUse(file: DocumentFile) {
    const downloaded = await (await getDocumentDownloadsCollection())
        .countDocuments({ fileId: file._id, schoolCode: { $exists: true } }, { limit: 1 })
    const assigned = !!file.variant && await (await getDocumentAssignmentsCollection())
        .countDocuments({ folderId: file.folderId, variant: file.variant }, { limit: 1 })
    return { downloaded: downloaded > 0, assigned: !!assigned }
}

/**
 * What schools have received must stay known: a file already downloaded by a
 * school, or belonging to a variant already assigned to a school, cannot
 * change variant, and can be deleted only with force (its school downloads
 * stay in the log).
 */
async function checkFileUnused(file: DocumentFile, action: string) {
    const { downloaded, assigned } = await fileUse(file)
    if (downloaded) throw new ForbiddenError(`«${file.downloadName}» è già stato scaricato da una scuola: non si può ${action}`)
    if (assigned) throw new ForbiddenError(`il plico «${file.variant}» è già assegnato a una scuola: non si può ${action} «${file.downloadName}»`)
}

export async function documentFolders(_: unknown, __: unknown, context: Context) {
    check_admin_or_supervisor(await get_authenticated_user(context))
    return withDetails(await (await getDocumentFoldersCollection()).find({}, { sort: { createdOn: -1 } }).toArray())
}

export async function documentFolder(_: unknown, args: { _id: ObjectId }, context: Context) {
    check_admin_or_supervisor(await get_authenticated_user(context))
    const folder = await (await getDocumentFoldersCollection()).findOne({ _id: args._id })
    return folder ? (await withDetails([folder]))[0] : null
}

async function usersById(userIds: ObjectId[]) {
    const users = await (await getUsersCollection()).find({ _id: { $in: userIds } }, { projection: { email: 1, name: 1 } }).toArray()
    return new Map(users.map(u => [String(u._id), u]))
}

// One row per school that opened the folder or downloaded from it, plus one
// (schoolCode null) for the downloads of administrators and supervisors.
export async function documentSchools(_: unknown, args: { folderId: ObjectId }, context: Context) {
    check_admin_or_supervisor(await get_authenticated_user(context))
    const assignments = await (await getDocumentAssignmentsCollection()).find({ folderId: args.folderId }).toArray()
    const downloads = await (await getDocumentDownloadsCollection()).aggregate<{ _id: string | null, n: number, last: Date }>([
        { $match: { folderId: args.folderId } },
        { $group: { _id: { $ifNull: ['$schoolCode', null] }, n: { $sum: 1 }, last: { $max: '$at' } } },
    ]).toArray()
    const users = await usersById(assignments.map(a => a.assignedTo))
    const codes = [...new Set([...assignments.map(a => a.schoolCode), ...downloads.map(d => d._id)])]
    return codes.map(schoolCode => {
        const assignment = assignments.find(a => a.schoolCode === schoolCode)
        const download = downloads.find(d => d._id === schoolCode)
        return {
            schoolCode, variant: assignment?.variant ?? null, assignedOn: assignment?.assignedOn ?? null,
            assignedToEmail: assignment ? users.get(String(assignment.assignedTo))?.email ?? null : null,
            nDownloads: download?.n ?? 0, lastDownloadAt: download?.last ?? null,
        }
    }).sort((a, b) => (a.schoolCode === null ? 1 : 0) - (b.schoolCode === null ? 1 : 0) || byName(a.schoolCode ?? '', b.schoolCode ?? ''))
}

export async function documentDownloads(_: unknown, args: { folderId: ObjectId, schoolCode?: string | null }, context: Context) {
    check_admin_or_supervisor(await get_authenticated_user(context))
    const school = args.schoolCode ? normalizeSchoolCode(args.schoolCode) : null
    const downloads = await (await getDocumentDownloadsCollection())
        .find({ folderId: args.folderId, schoolCode: school ?? { $exists: false } }, { sort: { at: -1 } }).toArray()
    const files = await (await getDocumentFilesCollection()).find({ folderId: args.folderId }, { projection: { downloadName: 1 } }).toArray()
    const names = new Map(files.map(f => [String(f._id), f.downloadName]))
    const users = await usersById([...new Map(downloads.map(d => [String(d.userId), d.userId])).values()])
    return downloads.map(d => ({
        _id: d._id, fileId: d.fileId, filename: names.get(String(d.fileId)) ?? d.deletedFilename ?? '', variant: d.variant, sha256: d.sha256,
        schoolCode: d.schoolCode ?? null, at: d.at,
        userEmail: users.get(String(d.userId))?.email ?? null, userName: users.get(String(d.userId))?.name ?? null,
    }))
}

// Folders the user may consult as RI, with the schools and their variants:
// the open ones and those scheduled to open, shown with their opening date.
export async function myDocumentFolders(_: unknown, __: unknown, context: Context) {
    const user = await get_authenticated_user(context)
    const now = new Date()
    const folders = (await (await getDocumentFoldersCollection())
        .find({ 'rules.0': { $exists: true }, opensAt: { $ne: null } }, { sort: { opensAt: -1, title: 1 } }).toArray())
        .filter(folder => isDocumentOpen(folder, now) || folder.opensAt! > now)
    if (!folders.length) return []
    if (!context.req) throw new Error('Sessione HTTP richiesta.')
    const req = context.req
    const olympiadIds = [...new Set(folders.map(f => f.olympiadId))]
    const roles = new Map(await Promise.all(olympiadIds.map(async id => [id, await loadMyRoles(req, id)] as const)))
    const assignments = await (await getDocumentAssignmentsCollection()).find({ folderId: { $in: folders.map(f => f._id) } }).toArray()
    const result = []
    for (const folder of folders) {
        const schools = roles.get(folder.olympiadId)!.schools
        const codes = documentSchoolCodes(folder, schools)
        if (!codes.length) continue
        result.push({
            _id: folder._id, title: folder.title, olympiadId: folder.olympiadId, editionId: folder.editionId,
            open: isDocumentOpen(folder, now), opensAt: folder.opensAt!, closesAt: folder.closesAt ?? null,
            schools: codes.map(code => {
                const school = schools.find(s => s.editionId === folder.editionId && normalizeSchoolCode(s.code) === code)
                return {
                    code, name: school?.name ?? '', city: school?.city ?? '',
                    variant: assignments.find(a => a.folderId.equals(folder._id) && a.schoolCode === code)?.variant ?? null,
                }
            }),
        })
    }
    appLog('documents.my_folders_viewed', { folders: result.length }, { userId: user._id })
    return result
}

export async function openDocumentFolder(_: unknown, args: { folderId: ObjectId, schoolCode: string }, context: Context) {
    const user = await get_authenticated_user(context)
    const folder = await (await getDocumentFoldersCollection()).findOne({ _id: args.folderId })
    if (!folder || !isDocumentOpen(folder, new Date())) throw new UserInputError('fascicolo non disponibile')
    if (!context.req) throw new Error('Sessione HTTP richiesta.')
    const schoolCode = normalizeSchoolCode(args.schoolCode)
    const schools = (await loadMyRoles(context.req, folder.olympiadId)).schools
    if (!documentSchoolCodes(folder, schools).includes(schoolCode)) throw new ForbiddenError('non autorizzato')
    const variant = await assignFolderVariant(folder, schoolCode, user._id)
    const files = filesForVariant(await (await getDocumentFilesCollection()).find({ folderId: folder._id }).toArray(), variant)
        .sort((a, b) => byName(a.downloadName, b.downloadName))
    appLog('documents.folder_opened', { folderId: folder._id.toString(), schoolCode, variant }, { userId: user._id })
    const school = schools.find(s => s.editionId === folder.editionId && normalizeSchoolCode(s.code) === schoolCode)
    return {
        _id: folder._id, title: folder.title, closesAt: folder.closesAt ?? null, schoolCode, schoolName: school?.name ?? '',
        variant, files: files.map(f => ({ _id: f._id, downloadName: f.downloadName })),
    }
}

const required = (value: string, name: string) => {
    const trimmed = value.trim()
    if (!trimmed) throw new UserInputError(`${name} obbligatorio`)
    return trimmed
}

const validDate = (value: Date | null | undefined, name: string) => {
    if (!value) return null
    if (Number.isNaN(value.getTime())) throw new UserInputError(`data di ${name} non valida`)
    return value
}

export async function addDocumentFolder(_: unknown, args: { title: string, olympiadId: string, editionId: string }, context: Context) {
    const user = await get_authenticated_user(context)
    check_admin(user)
    const now = new Date()
    const folder: DocumentFolder = {
        _id: new ObjectId(), title: required(args.title, 'nome'),
        olympiadId: required(args.olympiadId, 'olimpiade'), editionId: required(args.editionId, 'edizione'),
        rules: [], schoolMode: 'all', schoolCodes: [], opensAt: null, closesAt: null,
        createdBy: user.email, createdOn: now, updatedBy: user.email, updatedOn: now,
    }
    await (await getDocumentFoldersCollection()).insertOne(folder)
    appLog('documents.folder_created', { folderId: folder._id.toString(), olympiadId: folder.olympiadId, editionId: folder.editionId }, { userId: user._id })
    return (await withDetails([folder]))[0]
}

export async function updateDocumentFolder(_: unknown, args: {
    _id: ObjectId, title: string, rules: { kind: string }[], schoolMode: string, schoolCodes: string[], opensAt?: Date | null, closesAt?: Date | null,
}, context: Context) {
    const user = await get_authenticated_user(context)
    check_admin(user)
    await findFolder(args._id)
    let rules, schoolMode, schoolCodes
    try {
        rules = parseDocumentRules(args.rules)
        schoolMode = parseSchoolMode(args.schoolMode)
        schoolCodes = schoolMode === 'all' ? [] : parseSchoolCodes(args.schoolCodes)
    } catch (error) {
        throw new UserInputError((error as Error).message)
    }
    const opensAt = validDate(args.opensAt, 'apertura')
    const closesAt = validDate(args.closesAt, 'chiusura')
    if (opensAt && closesAt && closesAt <= opensAt) throw new UserInputError('la chiusura deve seguire l’apertura')
    const folder = await (await getDocumentFoldersCollection()).findOneAndUpdate({ _id: args._id }, { $set: {
        title: required(args.title, 'nome'), rules, schoolMode, schoolCodes, opensAt, closesAt, updatedBy: user.email, updatedOn: new Date(),
    } }, { returnDocument: 'after' })
    if (!folder) throw new UserInputError('fascicolo inesistente')
    appLog('documents.folder_updated', {
        folderId: folder._id.toString(), rules: rules.map(r => r.kind), schoolMode, schoolCodes,
        opensAt: opensAt?.toISOString() ?? null, closesAt: closesAt?.toISOString() ?? null,
    }, { userId: user._id })
    return (await withDetails([folder]))[0]
}

export async function deleteDocumentFolder(_: unknown, args: { _id: ObjectId }, context: Context) {
    const user = await get_authenticated_user(context)
    check_admin(user)
    const folder = await findFolder(args._id)
    const used = await (await getDocumentAssignmentsCollection()).countDocuments({ folderId: folder._id }, { limit: 1 })
        || await (await getDocumentDownloadsCollection()).countDocuments({ folderId: folder._id, schoolCode: { $exists: true } }, { limit: 1 })
    if (used) throw new ForbiddenError('alcune scuole hanno già aperto il fascicolo: non si può eliminare')
    const filesCollection = await getDocumentFilesCollection()
    const files = await filesCollection.find({ folderId: folder._id }).toArray()
    await filesCollection.deleteMany({ folderId: folder._id })
    await (await getDocumentDownloadsCollection()).deleteMany({ folderId: folder._id })
    await (await getDocumentFoldersCollection()).deleteOne({ _id: folder._id })
    await Promise.all(files.map(f => unlink(/* turbopackIgnore: true */ documentFilePath(f._id)).catch(() => {})))
    appLog('documents.folder_deleted', { folderId: folder._id.toString(), files: files.length }, { userId: user._id })
    return true
}

export async function updateDocumentFile(_: unknown, args: { _id: ObjectId, downloadName: string, variant: string }, context: Context) {
    const user = await get_authenticated_user(context)
    check_admin(user)
    const file = await findFile(args._id)
    const downloadName = required(args.downloadName, 'nome del file scaricato')
    const variant = normalizeVariant(args.variant)
    if (variant !== file.variant) await checkFileUnused(file, 'cambiare il plico di')
    const files = await getDocumentFilesCollection()
    await files.updateOne({ _id: file._id }, { $set: { downloadName, variant, updatedBy: user.email, updatedOn: new Date() } })
    appLog('documents.file_updated', { folderId: file.folderId.toString(), fileId: file._id.toString(), variant }, { userId: user._id })
    const updated = (await files.findOne({ _id: file._id }))!
    const nDownloads = await (await getDocumentDownloadsCollection()).countDocuments({ fileId: file._id })
    const { downloaded, assigned } = await fileUse(updated)
    return { ...updated, nDownloads, inUse: downloaded || assigned }
}

export async function setDocumentFilesVariant(_: unknown, args: { fileIds: ObjectId[], variant: string }, context: Context) {
    const user = await get_authenticated_user(context)
    check_admin(user)
    const variant = normalizeVariant(args.variant)
    const files = await (await getDocumentFilesCollection()).find({ _id: { $in: args.fileIds } }).toArray()
    if (files.length !== args.fileIds.length) throw new UserInputError('file inesistente')
    for (const file of files) if (file.variant !== variant) await checkFileUnused(file, 'cambiare il plico di')
    await (await getDocumentFilesCollection()).updateMany({ _id: { $in: args.fileIds } }, { $set: { variant, updatedBy: user.email, updatedOn: new Date() } })
    appLog('documents.files_variant_set', { files: files.length, variant }, { userId: user._id })
    return true
}

export async function deleteDocumentFile(_: unknown, args: { _id: ObjectId, force?: boolean | null }, context: Context) {
    const user = await get_authenticated_user(context)
    check_admin(user)
    const file = await findFile(args._id)
    if (!args.force) await checkFileUnused(file, 'eliminare')
    const downloads = await getDocumentDownloadsCollection()
    await (await getDocumentFilesCollection()).deleteOne({ _id: file._id })
    // The downloads of the schools stay in the log, with the name the file had.
    await downloads.deleteMany({ fileId: file._id, schoolCode: { $exists: false } })
    await downloads.updateMany({ fileId: file._id }, { $set: { deletedFilename: file.downloadName } })
    await unlink(/* turbopackIgnore: true */ documentFilePath(file._id)).catch(() => {})
    appLog('documents.file_deleted', { folderId: file.folderId.toString(), fileId: file._id.toString(), forced: !!args.force }, { userId: user._id })
    return true
}
