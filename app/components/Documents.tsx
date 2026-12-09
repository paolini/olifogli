'use client'
import { useEffect, useState } from 'react'
import { gql } from '@apollo/client'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { ObjectId } from 'bson'
import { Download } from 'lucide-react'

import {
    useMyDocumentFoldersQuery, useOpenDocumentFolderMutation, useDocumentFoldersQuery, useDocumentFolderQuery,
    useDocumentSchoolsQuery, useDocumentDownloadsQuery, useAddDocumentFolderMutation, useUpdateDocumentFolderMutation,
    useDeleteDocumentFolderMutation, useUpdateDocumentFileMutation, useSetDocumentFilesVariantMutation, useDeleteDocumentFileMutation,
    useOlimanagerAddressBookQuery,
    type DocumentFolderQuery, type MyDocumentFoldersQuery,
} from '../graphql/generated'
import Button, { LinkButton } from './Button'
import ErrorElement from './Error'
import Loading from './Loading'
import { HeaderBreadcrumbs, type Breadcrumb } from './BreadcrumbsProvider'
import DataTable, { type Column } from './DataTable'
import { useOlympiads, editionLabel, editionHref } from './OlimanagerOlympiads'
import { SheetLinks } from './AddressBookParts'
import { districtKey, type Sheet } from '../lib/addressBookEntries'
import { myTimestamp, pluralize } from '../lib/util'
import { DOCUMENT_SCHOOL_MODES } from '../lib/documents'
import useProfile from '../lib/useProfile'

// Competition documents (docs/documenti.md): folders of files with variants.
// RI open the folders of their schools (the first opening assigns the school
// a variant) and download the files of that variant; administrators create
// folders, upload files, set variants, names, rules and dates, and see
// assignments and downloads; supervisors see the same pages read only.
//
// Mutations report errors through their result (onError), never by
// rejecting: Button keeps itself disabled after a rejected click handler.

const MY_FOLDERS = gql`
    query MyDocumentFolders {
        myDocumentFolders { _id title olympiadId editionId open opensAt closesAt schools { code name city } }
    }
`
const OPEN_FOLDER = gql`
    mutation OpenDocumentFolder($folderId: ObjectId!, $schoolCode: String!) {
        openDocumentFolder(folderId: $folderId, schoolCode: $schoolCode) {
            _id title closesAt schoolCode schoolName variant files { _id downloadName }
        }
    }
`
const FOLDER_FIELDS = gql`
    fragment DocumentFolderFields on DocumentFolder {
        _id title olympiadId editionId rules { kind } schoolMode schoolCodes opensAt closesAt open createdBy createdOn updatedOn
        files { _id filename downloadName variant size sha256 uploadedBy uploadedOn nDownloads inUse }
        variants { name nFiles nSchools }
        nSchools nDownloads
    }
`
const FOLDERS = gql`
    query DocumentFolders { documentFolders { ...DocumentFolderFields } }
    ${FOLDER_FIELDS}
`
const FOLDER = gql`
    query DocumentFolder($_id: ObjectId!) { documentFolder(_id: $_id) { ...DocumentFolderFields } }
    ${FOLDER_FIELDS}
`
const SCHOOLS = gql`
    query DocumentSchools($folderId: ObjectId!) {
        documentSchools(folderId: $folderId) { schoolCode variant assignedOn assignedToEmail nDownloads lastDownloadAt }
    }
`
const DOWNLOADS = gql`
    query DocumentDownloads($folderId: ObjectId!, $schoolCode: String) {
        documentDownloads(folderId: $folderId, schoolCode: $schoolCode) { _id fileId filename variant sha256 schoolCode userEmail userName at }
    }
`
const ADD_FOLDER = gql`
    mutation AddDocumentFolder($title: String!, $olympiadId: String!, $editionId: String!) {
        addDocumentFolder(title: $title, olympiadId: $olympiadId, editionId: $editionId) { _id }
    }
`
const UPDATE_FOLDER = gql`
    mutation UpdateDocumentFolder($_id: ObjectId!, $title: String!, $rules: [DocumentRuleInput!]!, $schoolMode: String!, $schoolCodes: [String!]!, $opensAt: Timestamp, $closesAt: Timestamp) {
        updateDocumentFolder(_id: $_id, title: $title, rules: $rules, schoolMode: $schoolMode, schoolCodes: $schoolCodes, opensAt: $opensAt, closesAt: $closesAt) { ...DocumentFolderFields }
    }
    ${FOLDER_FIELDS}
`
const DELETE_FOLDER = gql`
    mutation DeleteDocumentFolder($_id: ObjectId!) { deleteDocumentFolder(_id: $_id) }
`
const UPDATE_FILE = gql`
    mutation UpdateDocumentFile($_id: ObjectId!, $downloadName: String!, $variant: String!) {
        updateDocumentFile(_id: $_id, downloadName: $downloadName, variant: $variant) { _id downloadName variant }
    }
`
const SET_VARIANT = gql`
    mutation SetDocumentFilesVariant($fileIds: [ObjectId!]!, $variant: String!) { setDocumentFilesVariant(fileIds: $fileIds, variant: $variant) }
`
const DELETE_FILE = gql`
    mutation DeleteDocumentFile($_id: ObjectId!, $force: Boolean) { deleteDocumentFile(_id: $_id, force: $force) }
`

type Folder = NonNullable<DocumentFolderQuery['documentFolder']>
type FolderFile = Folder['files'][number]

const linkClass = 'text-blue-600 hover:text-blue-800'

// Downloads a file served by a route handler (Content-Disposition: attachment)
// without leaving the page; the Next router would request it as a page.
const formatSize = (size: number) => size < 1024 * 1024 ? `${Math.ceil(size / 1024)} kB` : `${(size / 1024 / 1024).toFixed(1)} MB`
const formatDate = (date: string | Date | null | undefined) => date ? myTimestamp(date) : '—'
// Navbar breadcrumbs: «testi», then the folder and the school.
const ROOT_CRUMB: Breadcrumb = { label: 'testi', title: 'testo della gara', href: '/documents' }
const Crumbs = ({ crumbs }: { crumbs: Breadcrumb[] }) => <HeaderBreadcrumbs breadcrumbs={[ROOT_CRUMB, ...crumbs]} />

// Value of ?downloads= for the downloads of administrators (not a school code).
const ADMINS = '*'
const downloadsHref = (folderId: unknown, schoolCode: string | null) =>
    `/documents?folder=${String(folderId)}&downloads=${encodeURIComponent(schoolCode ?? ADMINS)}`
const folderHref = (folderId: unknown, schoolCode?: string) =>
    `/documents?folder=${String(folderId)}${schoolCode ? `&school=${encodeURIComponent(schoolCode)}` : ''}`

// <input type="datetime-local"> works in local time without a zone.
function toLocalInput(date: string | Date | null | undefined) {
    if (!date) return ''
    const d = new Date(date)
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
const fromLocalInput = (value: string) => value ? new Date(value) : null
// Inputs changed and not saved yet.
const unsaved = (changed: boolean) => changed ? 'bg-yellow-100' : ''

// Schools of the folder's edition, by code, from the address book
// (OlimanagerAddressBook.tsx, same query and cache): name, district with the
// link to its address book page, and the Olifogli sheets.
type SchoolInfo = { name: string, city: string, district: string, districtHref: string, sheets: Sheet[] }
function useEditionSchools(folder: { olympiadId: string, editionId: string } | null | undefined) {
    const { data, error } = useOlimanagerAddressBookQuery({
        variables: { olympiadId: folder?.olympiadId ?? '', editionId: folder?.editionId ?? '' },
        skip: !folder, fetchPolicy: 'cache-first',
    })
    const schools = new Map<string, SchoolInfo>()
    if (folder) for (const district of data?.olimanagerAddressBook.districts ?? []) {
        const districtHref = `${editionHref(folder.olympiadId, folder.editionId)}/${encodeURIComponent(districtKey(district))}`
        for (const school of district.schools) schools.set(school.code.toUpperCase(),
            { name: school.name, city: school.city, district: district.name, districtHref, sheets: school.sheets })
    }
    return { schools: data ? schools : undefined, error }
}

function folderState(folder: Pick<Folder, 'open' | 'opensAt' | 'rules'>) {
    if (!folder.opensAt) return 'bozza'
    const state = folder.open ? 'aperto' : new Date(folder.opensAt) > new Date() ? 'non ancora aperto' : 'chiuso'
    return folder.rules.length ? state : `${state}, solo amministratori`
}

export default function Documents() {
    const profile = useProfile()
    const params = useSearchParams()
    const folderId = params.get('folder')
    const school = params.get('school')
    const downloads = params.get('downloads')
    if (profile === undefined) return <Loading />
    const canView = !!(profile?.isAdmin || profile?.isSupervisor)
    const editable = !!profile?.isAdmin
    if (folderId && school) return <OpenedFolder folderId={folderId} schoolCode={school} />
    if (folderId && downloads && canView) return <SchoolDownloads folderId={folderId} schoolCode={downloads === ADMINS ? null : downloads} />
    if (folderId && canView) return <FolderAdmin folderId={folderId} editable={editable} />
    return <div className="p-2 space-y-6">
        <HeaderBreadcrumbs breadcrumbs={[{ label: ROOT_CRUMB.label, title: ROOT_CRUMB.title }]} />
        <MyFolders />
        {canView && <FoldersAdmin editable={editable} />}
    </div>
}

type MyFolder = MyDocumentFoldersQuery['myDocumentFolders'][number]

function MyFolders() {
    const { data, loading, error } = useMyDocumentFoldersQuery({ fetchPolicy: 'cache-and-network' })
    return <section className="space-y-2">
        <h2 className="text-lg font-bold">I tuoi testi</h2>
        {loading && !data && <Loading />}
        <ErrorElement error={error} />
        {data && !data.myDocumentFolders.length && <p>Non ci sono documenti da scaricare per le tue scuole.</p>}
        {data && data.myDocumentFolders.length > 0 && <FolderList folders={data.myDocumentFolders} />}
    </section>
}

// Home page section, shown before the workbooks only when the user has open
// or upcoming folders. It needs a session that can read olimpiadi-scientifiche;
// errors are left to the documents page, the home page stays quiet.
export function HomeDocuments({ ready }: { ready: boolean }) {
    const { data } = useMyDocumentFoldersQuery({ skip: !ready, fetchPolicy: 'cache-and-network' })
    if (!data?.myDocumentFolders.length) return null
    return <div className="p-4 space-y-4">
        <h1>Testo della gara</h1>
        <FolderList folders={data.myDocumentFolders} />
    </div>
}

// One row per folder and school. «Apri» (first column) opens the folder for
// the school (the files to download are there); disabled outside the dates.
function FolderList({ folders }: { folders: MyFolder[] }) {
    return <table className="table-auto">
        <thead><tr className="border-b">
            <th className="text-center p-2">Azione</th>
            <th className="text-center p-2 px-4">Gara</th>
            <th className="text-center p-2 px-4">Codice</th>
            <th className="text-center p-2 px-4">Scuola</th>
            <th className="text-center p-2 px-4">Città</th>
            <th className="text-center p-2">Disponibilità</th>
        </tr></thead>
        <tbody>{folders.flatMap(folder => folder.schools.map(school => <tr key={`${folder._id}-${school.code}`}>
            <td className="p-2"><LinkButton className="px-3" href={folderHref(folder._id, school.code)}
                disabled={!folder.open} title={folder.open ? undefined : 'Il fascicolo non è ancora disponibile'}>Apri</LinkButton></td>
            <td className="p-2 px-4 long">{folder.title}</td>
            <td className="p-2 px-4">{school.code}</td>
            <td className="p-2 px-4 long">{school.name}</td>
            <td className="p-2 px-4 long">{school.city}</td>
            <td className="p-2 text-center text-gray-600">
                dal {formatDate(folder.opensAt)}{folder.closesAt && ` al ${formatDate(folder.closesAt)}`}
            </td>
        </tr>))}</tbody>
    </table>
}

// Opening the folder assigns the school its variant (the first time).
function OpenedFolder({ folderId, schoolCode }: { folderId: string, schoolCode: string }) {
    const [openFolder, { data, error, loading }] = useOpenDocumentFolderMutation({ onError: () => {} })
    useEffect(() => {
        openFolder({ variables: { folderId: new ObjectId(folderId), schoolCode } })
    }, [openFolder, folderId, schoolCode])
    const folder = data?.openDocumentFolder
    return <div className="p-2 space-y-3">
        <Crumbs crumbs={[{ label: folder?.title ?? 'fascicolo' }, { label: schoolCode, title: folder?.schoolName }]} />
        {loading && <Loading />}
        <ErrorElement error={error} />
        {folder && <>
            {/* Folder and school code are in the breadcrumbs. */}
            {folder.schoolName && <h2 className="text-lg font-bold">{folder.schoolName}</h2>}
            {folder.closesAt && <p className="text-gray-600">Disponibile fino al {formatDate(folder.closesAt)}.</p>}
            {!folder.files.length && <p>Nessun file.</p>}
            {folder.files.length > 0 && <table className="table-auto">
                <thead><tr className="border-b">
                    <th className="text-center p-2">Azione</th>
                    <th className="text-center p-2 px-4">File</th>
                </tr></thead>
                <tbody>{folder.files.map(file => <tr key={String(file._id)}>
                    <td className="p-2"><LinkButton plain className="px-3" href={`/documents/download/${String(file._id)}/${encodeURIComponent(folder.schoolCode)}`}>Scarica</LinkButton></td>
                    <td className="p-2 px-4 long">{file.downloadName}</td>
                </tr>)}</tbody>
            </table>}
        </>}
    </div>
}

function FoldersAdmin({ editable }: { editable: boolean }) {
    const { data, loading, error } = useDocumentFoldersQuery({ fetchPolicy: 'cache-and-network' })
    return <section className="space-y-3">
        <h2 className="text-lg font-bold">Fascicoli ({editable ? 'amministratori' : 'supervisori, sola lettura'})</h2>
        {loading && !data && <Loading />}
        <ErrorElement error={error} />
        {data && data.documentFolders.length > 0 && <table className="table-auto">
            <thead><tr className="border-b">
                <th className="text-center p-2 pr-6">Fascicolo</th>
                <th className="text-center p-2 pr-6">Edizione</th>
                <th className="text-center p-2 pr-6">Stato</th>
                <th className="text-center p-2 pr-6">File</th>
                <th className="text-center p-2 pr-6">Plichi</th>
                <th className="text-center p-2 pr-6">Scuole</th>
                <th className="text-center p-2">Download</th>
            </tr></thead>
            <tbody>{data.documentFolders.map(folder => <tr key={String(folder._id)} className="border-b">
                <td className="p-2 pr-6 long"><Link prefetch={false} className={linkClass} href={folderHref(folder._id)}>{folder.title}</Link></td>
                <td className="p-2 pr-6 text-gray-600">{folder.editionId}</td>
                <td className="p-2 pr-6">{folderState(folder)}</td>
                <td className="p-2 pr-6 text-right">{folder.files.length}</td>
                <td className="p-2 pr-6 text-right">{folder.variants.length}</td>
                <td className="p-2 pr-6 text-right">{folder.nSchools}</td>
                <td className="p-2 text-right">{folder.nDownloads}</td>
            </tr>)}</tbody>
        </table>}
        {data && !data.documentFolders.length && <p>Nessun fascicolo.</p>}
        {editable && <NewFolder />}
    </section>
}

function NewFolder() {
    const router = useRouter()
    const olympiads = useOlympiads()
    const [title, setTitle] = useState('')
    const [olympiadId, setOlympiadId] = useState('')
    const [editionId, setEditionId] = useState('')
    const [addFolder, { error }] = useAddDocumentFolderMutation({ onError: () => {} })
    const olympiad = olympiads.data?.olimanagerOlympiads.find(o => o.id === olympiadId)
    const editions = [...(olympiad?.editions || [])].sort((a, b) => (b.year ?? 0) - (a.year ?? 0))
    const missing = !title.trim() ? 'scrivi il nome' : !olympiadId ? 'scegli l’olimpiade' : !editionId ? 'scegli l’edizione' : null
    return <div className="space-y-2 border-t pt-2">
        <h3 className="font-bold">Nuovo fascicolo</h3>
        <ErrorElement error={olympiads.error || error} />
        <div className="flex flex-wrap gap-2 items-center">
            <input className="border p-1" placeholder="Nome, es. Gara di Archimede" value={title} onChange={e => setTitle(e.target.value)} />
            <select className="border p-1" value={olympiadId} onChange={e => { setOlympiadId(e.target.value); setEditionId('') }}>
                <option value="">olimpiade…</option>
                {olympiads.data?.olimanagerOlympiads.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
            <select className="border p-1" value={editionId} onChange={e => setEditionId(e.target.value)} disabled={!olympiad}>
                <option value="">edizione…</option>
                {editions.map(e => <option key={e.id} value={e.id}>{editionLabel(e)} ({e.name})</option>)}
            </select>
            <Button disabled={!!missing} onClick={async () => {
                const result = await addFolder({ variables: { title, olympiadId, editionId } })
                const id = result.data?.addDocumentFolder._id
                if (id) router.push(folderHref(id))
            }}>Crea</Button>
            {missing && <span className="text-gray-600">{missing}</span>}
        </div>
    </div>
}

// Supervisors (not editable) see the folder without forms and buttons.
function FolderAdmin({ folderId, editable }: { folderId: string, editable: boolean }) {
    const { data, loading, error, refetch } = useDocumentFolderQuery({ variables: { _id: new ObjectId(folderId) }, fetchPolicy: 'cache-and-network' })
    const folder = data?.documentFolder
    if (loading && !data) return <Loading />
    return <div className="p-2 space-y-6">
        <Crumbs crumbs={[{ label: folder?.title ?? 'fascicolo' }]} />
        <ErrorElement error={error} />
        {data && !folder && <ErrorElement error="Fascicolo non trovato." />}
        {folder && <>
            {editable ? <>
                <FolderForm key={String(folder.updatedOn)} folder={folder} />
                <Upload folderId={folder._id} variants={folder.variants.map(v => v.name)} onUploaded={() => refetch()} />
            </> : <FolderInfo folder={folder} />}
            <Variants folder={folder} />
            <Files folder={folder} refetch={refetch} editable={editable} />
            <Schools folder={folder} />
        </>}
    </div>
}

const folderSubtitle = (folder: Folder) =>
    `Edizione ${folder.editionId} (${folder.olympiadId}) · ${folderState(folder)} · creato da ${folder.createdBy} il ${formatDate(folder.createdOn)}`

// The settings of FolderForm, read only.
function FolderInfo({ folder }: { folder: Folder }) {
    return <section className="space-y-2">
        {/* The title is in the breadcrumbs. */}
        <p className="text-gray-600">{folderSubtitle(folder)}</p>
        <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 max-w-2xl">
            <span>Chi apre</span>
            <span>{folder.rules.some(r => r.kind === 'ri') ? 'RI di un’iscrizione valida all’edizione' : 'solo amministratori'}</span>
            <span>Scuole</span>
            <span>
                {DOCUMENT_SCHOOL_MODES[folder.schoolMode as keyof typeof DOCUMENT_SCHOOL_MODES] ?? folder.schoolMode}
                {folder.schoolMode !== 'all' && <span className="font-mono">: {folder.schoolCodes.join(', ') || '—'}</span>}
            </span>
            <span>Apertura</span>
            <span>{folder.opensAt ? formatDate(folder.opensAt) : 'senza data: non è disponibile'}</span>
            <span>Chiusura</span>
            <span>{folder.closesAt ? formatDate(folder.closesAt) : 'senza data: non chiude'}</span>
        </div>
    </section>
}

function FolderForm({ folder }: { folder: Folder }) {
    const router = useRouter()
    const [title, setTitle] = useState(folder.title)
    const [ri, setRi] = useState(folder.rules.some(r => r.kind === 'ri'))
    const [schoolMode, setSchoolMode] = useState(folder.schoolMode)
    const [schoolCodes, setSchoolCodes] = useState(folder.schoolCodes.join('\n'))
    const [opensAt, setOpensAt] = useState(toLocalInput(folder.opensAt))
    const [closesAt, setClosesAt] = useState(toLocalInput(folder.closesAt))
    const [updateFolder, { error }] = useUpdateDocumentFolderMutation({ onError: () => {} })
    const [deleteFolder, deletion] = useDeleteDocumentFolderMutation({ refetchQueries: [FOLDERS], onError: () => {} })
    const saved = { title: folder.title, ri: folder.rules.some(r => r.kind === 'ri'), schoolMode: folder.schoolMode, schoolCodes: folder.schoolCodes.join('\n'), opensAt: toLocalInput(folder.opensAt), closesAt: toLocalInput(folder.closesAt) }
    return <section className="space-y-2">
        {/* The title is in the breadcrumbs. */}
        <p className="text-gray-600">{folderSubtitle(folder)}</p>
        <ErrorElement error={error || deletion.error} />
        <div className="grid grid-cols-[auto_1fr] gap-2 items-center max-w-2xl">
            <label>Nome</label>
            <input className={`border p-1 ${unsaved(title !== saved.title)}`} value={title} onChange={e => setTitle(e.target.value)} />
            <label>Chi apre</label>
            <label className={unsaved(ri !== saved.ri)}><input type="checkbox" checked={ri} onChange={e => setRi(e.target.checked)} /> RI di un’iscrizione valida all’edizione (altrimenti solo amministratori)</label>
            <label>Scuole</label>
            <select className={`border p-1 w-fit ${unsaved(schoolMode !== saved.schoolMode)}`} value={schoolMode} onChange={e => setSchoolMode(e.target.value)}>
                {Object.entries(DOCUMENT_SCHOOL_MODES).map(([mode, label]) => <option key={mode} value={mode}>{label}</option>)}
            </select>
            {schoolMode !== 'all' && <>
                <span />
                <div>
                    <textarea rows={3} className={`border p-1 w-48 font-mono ${unsaved(schoolCodes !== saved.schoolCodes)}`} value={schoolCodes} onChange={e => setSchoolCodes(e.target.value)} />
                    <div className="text-gray-600">codici meccanografici, uno per riga</div>
                </div>
            </>}
            <label>Apertura</label>
            <div><input type="datetime-local" className={`border p-1 ${unsaved(opensAt !== saved.opensAt)}`} value={opensAt} onChange={e => setOpensAt(e.target.value)} /> <span className="text-gray-600">senza data non è disponibile</span></div>
            <label>Chiusura</label>
            <div><input type="datetime-local" className={`border p-1 ${unsaved(closesAt !== saved.closesAt)}`} value={closesAt} onChange={e => setClosesAt(e.target.value)} /> <span className="text-gray-600">senza data non chiude</span></div>
        </div>
        <div className="flex gap-2">
            <Button onClick={async () => {
                await updateFolder({ variables: {
                    _id: folder._id, title, rules: ri ? [{ kind: 'ri' }] : [],
                    schoolMode, schoolCodes: schoolMode === 'all' ? [] : schoolCodes.split(/[\s,;]+/).filter(Boolean),
                    opensAt: fromLocalInput(opensAt), closesAt: fromLocalInput(closesAt),
                } })
            }}>Salva</Button>
            <Button variant="danger" disabled={folder.nSchools > 0} title={folder.nSchools > 0 ? 'Alcune scuole hanno già aperto il fascicolo' : undefined} onClick={async () => {
                if (!confirm(`Eliminare il fascicolo «${folder.title}» e i suoi file?`)) return
                const result = await deleteFolder({ variables: { _id: folder._id } })
                if (result.data?.deleteDocumentFolder) router.push('/documents')
            }}>Elimina fascicolo</Button>
        </div>
    </section>
}

function Upload({ folderId, variants, onUploaded }: { folderId: unknown, variants: string[], onUploaded: () => unknown }) {
    const [files, setFiles] = useState<File[]>([])
    const [variant, setVariant] = useState('')
    const [uploading, setUploading] = useState(false)
    const [uploadError, setUploadError] = useState<string | null>(null)
    const [inputKey, setInputKey] = useState(0)
    async function upload() {
        setUploading(true)
        setUploadError(null)
        try {
            const formData = new FormData()
            formData.append('folderId', String(folderId))
            formData.append('variant', variant)
            for (const file of files) formData.append('file', file)
            const response = await fetch('/api/documents', { method: 'POST', body: formData })
            if (!response.ok) {
                const body = await response.json().catch(() => ({}))
                setUploadError(body.error || `Caricamento non riuscito (${response.status})`)
            } else {
                setFiles([])
                setInputKey(k => k + 1)
            }
        } catch {
            setUploadError('Caricamento non riuscito')
        } finally {
            setUploading(false)
        }
        // A failed refetch shows up in the folder query, not here.
        try { await onUploaded() } catch { /* shown by the folder query */ }
    }
    return <section className="space-y-2">
        <h3 className="font-bold">Carica file</h3>
        <ErrorElement error={uploadError} />
        <div className="flex flex-wrap gap-2 items-center">
            <input key={inputKey} type="file" accept="application/pdf" multiple disabled={uploading}
                onChange={e => setFiles(Array.from(e.target.files || []))} />
            <label>plico <input className="border p-1 w-24" list="document-variants" value={variant} onChange={e => setVariant(e.target.value)} /></label>
            <datalist id="document-variants">{variants.map(v => <option key={v} value={v} />)}</datalist>
            {/* Not async: Button would keep itself disabled if the promise were rejected. */}
            <Button disabled={uploading || !files.length} onClick={() => { void upload() }}>Carica</Button>
            {uploading ? <Loading /> : !files.length && <span className="text-gray-600">scegli uno o più PDF</span>}
        </div>
        <p className="text-gray-600">I file caricati insieme vanno nel plico indicato; senza plico vanno a tutte le scuole. Si può cambiare dopo.</p>
    </section>
}

function Variants({ folder }: { folder: Folder }) {
    if (!folder.variants.length) return <p className="text-gray-600">Nessun plico: tutte le scuole ricevono tutti i file.</p>
    const counts = new Set(folder.variants.map(v => v.nFiles))
    return <section className="space-y-2">
        <h3 className="font-bold">Plichi ({folder.variants.length})</h3>
        <p className="text-gray-600">Alla prima apertura del fascicolo una scuola riceve il plico assegnato a meno scuole, a parità a caso, e da allora sempre quello.</p>
        {counts.size > 1 && <p className="text-yellow-700">Attenzione: i plichi non hanno tutti lo stesso numero di file.</p>}
        <table className="table-auto">
            <thead><tr className="border-b">
                <th className="text-center p-2 pr-6">Plico</th>
                <th className="text-center p-2 pr-6">File</th>
                <th className="text-center p-2">Scuole</th>
            </tr></thead>
            <tbody>{folder.variants.map(v => <tr key={v.name}>
                <td className="p-2 pr-6">{v.name}</td>
                <td className="p-2 pr-6 text-right">{v.nFiles}</td>
                <td className="p-2 text-right">{v.nSchools}</td>
            </tr>)}</tbody>
        </table>
    </section>
}

function Files({ folder, refetch, editable }: { folder: Folder, refetch: () => unknown, editable: boolean }) {
    const [selected, setSelected] = useState<string[]>([])
    const [bulkVariant, setBulkVariant] = useState('')
    const [setVariant, settingVariant] = useSetDocumentFilesVariantMutation({ onError: () => {} })
    const files = folder.files
    return <section className="space-y-2">
        <h3 className="font-bold">File ({files.length})</h3>
        <ErrorElement error={settingVariant.error} />
        {files.length > 0 && <>
            <table className="table-auto">
                <thead><tr className="border-b">
                    {editable && <th className="p-2"><input type="checkbox" checked={selected.length === files.length}
                        onChange={e => setSelected(e.target.checked ? files.map(f => String(f._id)) : [])} /></th>}
                    <th className="text-center p-2 pr-4">Plico</th>
                    <th className="text-center p-2 pr-4">Nome file caricato</th>
                    <th className="text-center p-2 pr-4">Nome file scaricato</th>
                    <th className="text-center p-2 pr-4">Dimensione</th>
                    <th className="text-center p-2 pr-4">Download</th>
                    <th className="text-center p-2 pr-4">Scarica</th>
                    {editable && <th></th>}
                </tr></thead>
                <tbody>{files.map(file => <FileRow key={`${file._id}|${file.downloadName}|${file.variant}`} file={file} refetch={refetch} editable={editable}
                    selected={selected.includes(String(file._id))}
                    onSelect={checked => setSelected(checked ? [...selected, String(file._id)] : selected.filter(id => id !== String(file._id)))} />)}</tbody>
            </table>
            {editable && <div className="flex flex-wrap gap-2 items-center">
                <span>Ai file selezionati:</span>
                <label>plico <input className="border p-1 w-24" list="document-variants" value={bulkVariant} onChange={e => setBulkVariant(e.target.value)} /></label>
                <Button disabled={!selected.length} onClick={async () => {
                    const result = await setVariant({ variables: { fileIds: selected.map(id => new ObjectId(id)), variant: bulkVariant } })
                    if (result.data?.setDocumentFilesVariant) setSelected([])
                    await refetch()
                }}>Imposta</Button>
                <span className="text-gray-600">vuoto: per tutte le scuole</span>
            </div>}
        </>}
    </section>
}

// Keyed by name and variant: a saved change remounts the row with fresh values.
function FileRow({ file, selected, onSelect, refetch, editable }: {
    file: FolderFile, selected: boolean, onSelect: (checked: boolean) => void, refetch: () => unknown, editable: boolean,
}) {
    const [downloadName, setDownloadName] = useState(file.downloadName)
    const [variant, setVariant] = useState(file.variant)
    const [updateFile, updating] = useUpdateDocumentFileMutation({ onError: () => {} })
    const [deleteFile, deletion] = useDeleteDocumentFileMutation({ onError: () => {} })
    const changed = downloadName !== file.downloadName || variant !== file.variant
    return <>
        <tr className="align-top">
            {editable && <td className="p-2"><input type="checkbox" checked={selected} onChange={e => onSelect(e.target.checked)} /></td>}
            <td className="p-2 pr-4 text-center">{editable
                ? <input className={`border p-1 w-20 text-center ${unsaved(variant !== file.variant)}`} list="document-variants" value={variant} onChange={e => setVariant(e.target.value)} />
                : file.variant || '—'}</td>
            <td className="p-2 pr-4 long" title={`caricato il ${formatDate(file.uploadedOn)} da ${file.uploadedBy}`}>{file.filename}</td>
            <td className="p-2 pr-4 long">{editable
                ? <input className={`border p-1 w-72 ${unsaved(downloadName !== file.downloadName)}`} value={downloadName} onChange={e => setDownloadName(e.target.value)} />
                : file.downloadName}</td>
            <td className="p-2 pr-4 text-center">{formatSize(file.size)}</td>
            <td className="p-2 pr-4 text-center">{file.nDownloads}</td>
            <td className="p-2 pr-4 text-center">
                <a className={`${linkClass} inline-block`} href={`/documents/files/${String(file._id)}`} title={`Scarica ${file.filename}`} aria-label={`Scarica ${file.filename}`}>
                    <Download size={16} />
                </a>
            </td>
            {editable && <td className="p-2 space-x-2 whitespace-nowrap">
                {changed && <Button onClick={async () => {
                    const result = await updateFile({ variables: { _id: file._id, downloadName, variant } })
                    if (result.data) await refetch()
                }}>Salva</Button>}
                <Button variant="danger" onClick={async () => {
                    if (!confirm(file.inUse
                        ? `Il file «${file.filename}» è già stato scaricato da una scuola o il suo plico è già assegnato: le scuole non lo vedranno più. I loro download restano nel registro. Eliminarlo comunque?`
                        : `Eliminare il file «${file.filename}»?`)) return
                    const result = await deleteFile({ variables: { _id: file._id, force: file.inUse } })
                    if (result.data?.deleteDocumentFile) await refetch()
                }}>Elimina</Button>
            </td>}
        </tr>
        {(updating.error || deletion.error) && <tr><td></td><td className="long" colSpan={7}><ErrorElement error={updating.error || deletion.error} /></td></tr>}
    </>
}

// Schools that opened the folder or downloaded from it; a click shows their
// downloads. Name, district and sheets come from the address book.
function Schools({ folder }: { folder: Folder }) {
    const folderId = String(folder._id)
    const { data, error } = useDocumentSchoolsQuery({ variables: { folderId: folder._id }, fetchPolicy: 'cache-and-network' })
    const editionSchools = useEditionSchools(folder)
    type School = NonNullable<typeof data>['documentSchools'][number]
    const info = (s: School) => s.schoolCode ? editionSchools.schools?.get(s.schoolCode.toUpperCase()) : undefined
    const time = (date: unknown) => date ? new Date(date as string).getTime() : null
    const columns: Column<School>[] = [
        { key: 'school', header: 'Scuola', value: s => s.schoolCode ?? 'amministratori',
            render: s => <Link prefetch={false} className={linkClass} href={downloadsHref(folderId, s.schoolCode ?? null)}>{s.schoolCode ?? 'amministratori'}</Link> },
        { key: 'name', header: 'Nome', long: true, value: s => info(s) ? `${info(s)!.name} (${info(s)!.city})` : '' },
        { key: 'district', header: 'Distretto', long: true, value: s => info(s)?.district ?? '',
            render: s => { const i = info(s); return i && <Link prefetch={false} className={linkClass} href={i.districtHref} title="Rubrica del distretto">{i.district}</Link> } },
        { key: 'sheets', header: 'Fogli', long: true, value: s => info(s)?.sheets.map(sheet => sheet.label).join(', ') ?? '',
            render: s => { const i = info(s); return i?.sheets.length ? <SheetLinks sheets={i.sheets} /> : null } },
        { key: 'variant', header: 'Plico', value: s => s.variant ?? '' },
        { key: 'assignedOn', header: 'Prima apertura', value: s => time(s.assignedOn), render: s => s.assignedOn ? formatDate(s.assignedOn) : '' },
        { key: 'user', header: 'Aperto da', value: s => s.assignedToEmail ?? '', className: 'text-gray-600', long: true },
        { key: 'nDownloads', header: 'Download', value: s => s.nDownloads, className: 'text-right' },
        { key: 'lastDownloadAt', header: 'Ultimo download', value: s => time(s.lastDownloadAt), render: s => s.lastDownloadAt ? formatDate(s.lastDownloadAt) : '' },
    ]
    const schools = data?.documentSchools.filter(s => s.schoolCode).length ?? 0
    return <section className="space-y-2">
        <h3 className="font-bold">Scuole{data && ` (${schools})`}</h3>
        <ErrorElement error={error} />
        {editionSchools.error && <p className="text-gray-600">Rubrica non disponibile: nomi, distretti e fogli delle scuole non sono mostrati.</p>}
        {data && <DataTable rows={data.documentSchools} columns={columns} rowKey={s => s.schoolCode ?? ADMINS} unit="scuole" storageKey="documents.schools"
            empty={<p>Nessuna scuola ha ancora aperto il fascicolo.</p>} />}
    </section>
}

// Name, city, district (link to the address book) and sheets of a school.
function SchoolHeader({ school }: { school: SchoolInfo }) {
    return <div className="space-y-1">
        <h2 className="text-lg font-bold">{school.name} <span className="font-normal text-gray-600">({school.city})</span></h2>
        <p><b>Distretto:</b> <Link prefetch={false} className={linkClass} href={school.districtHref} title="Rubrica del distretto">{school.district}</Link></p>
        {school.sheets.length > 0 && <p><b>Fogli:</b> <SheetLinks sheets={school.sheets} /></p>}
    </div>
}

function SchoolDownloads({ folderId, schoolCode }: { folderId: string, schoolCode: string | null }) {
    const folder = useDocumentFolderQuery({ variables: { _id: new ObjectId(folderId) }, fetchPolicy: 'cache-first' })
    const { data, error, loading } = useDocumentDownloadsQuery({ variables: { folderId: new ObjectId(folderId), schoolCode }, fetchPolicy: 'cache-and-network' })
    const editionSchools = useEditionSchools(folder.data?.documentFolder)
    const school = schoolCode ? editionSchools.schools?.get(schoolCode.toUpperCase()) : undefined
    type Download = NonNullable<typeof data>['documentDownloads'][number]
    const columns: Column<Download>[] = [
        { key: 'at', header: 'Quando', value: d => new Date(d.at).getTime(), render: d => formatDate(d.at) },
        { key: 'file', header: 'File', long: true, value: d => d.filename, render: d => d.filename || <span className="text-gray-600">(eliminato)</span> },
        { key: 'variant', header: 'Plico', value: d => d.variant, render: d => d.variant || '—' },
        { key: 'user', header: 'Utente', value: d => `${d.userName ?? ''} ${d.userEmail ?? ''}`.trim(), className: 'text-gray-600', long: true },
        { key: 'sha256', header: 'Versione', value: d => d.sha256.slice(0, 8), className: 'font-mono text-gray-600' },
    ]
    return <div className="p-2 space-y-3">
        <Crumbs crumbs={[
            { label: folder.data?.documentFolder?.title ?? 'fascicolo', href: folderHref(folderId) },
            { label: schoolCode ?? 'amministratori', title: 'download' },
        ]} />
        {/* Folder and school (or «amministratori») are in the breadcrumbs. */}
        {school && <SchoolHeader school={school} />}
        <h2 className="text-lg font-bold">Download</h2>
        {loading && !data && <Loading />}
        <ErrorElement error={error} />
        {data && <DataTable rows={data.documentDownloads} columns={columns} rowKey={d => String(d._id)} unit="download" storageKey="documents.downloads"
            empty={<p>Nessun download.</p>} />}
    </div>
}
