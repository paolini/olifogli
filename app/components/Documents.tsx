'use client'
import { useState } from 'react'
import { gql } from '@apollo/client'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { ObjectId } from 'bson'

import {
    useMyDocumentsQuery, useDocumentFilesQuery, useDocumentGroupQuery, useDocumentAssignmentsQuery, useDocumentDownloadsQuery,
    useUpdateDocumentFileMutation, useGroupDocumentFilesMutation, useUngroupDocumentFileMutation, useDeleteDocumentFileMutation,
    type DocumentFilesQuery,
} from '../graphql/generated'
import Button from './Button'
import ErrorElement from './Error'
import Loading from './Loading'
import { useOlympiads, editionLabel } from './OlimanagerOlympiads'
import { myTimestamp, pluralize } from '../lib/util'
import useProfile from '../lib/useProfile'

// Mutations report errors through their result (onError), never by
// rejecting: Button keeps itself disabled after a rejected click handler.

// Competition documents (docs/documenti.md): RI download the open documents
// for their schools; administrators upload files, make some of them
// alternatives, set title, rules and dates, and see assignments and downloads.

const MY_DOCUMENTS = gql`
    query MyDocuments {
        myDocuments { _id title olympiadId editionId closesAt schools { code name city filename } }
    }
`
const FILE_FIELDS = gql`
    fragment DocumentFileFields on DocumentFile {
        _id olympiadId editionId title groupId rules { kind } opensAt closesAt open
        filename size sha256 uploadedBy uploadedOn nAssignments nDownloads
    }
`
const DOCUMENT_FILES = gql`
    query DocumentFiles { documentFiles { ...DocumentFileFields } }
    ${FILE_FIELDS}
`
const DOCUMENT_GROUP = gql`
    query DocumentGroup($fileId: ObjectId!) { documentGroup(fileId: $fileId) { ...DocumentFileFields } }
    ${FILE_FIELDS}
`
const DOCUMENT_ASSIGNMENTS = gql`
    query DocumentAssignments($groupId: ObjectId!) {
        documentAssignments(groupId: $groupId) { schoolCode fileId filename assignedOn assignedToEmail }
    }
`
const DOCUMENT_DOWNLOADS = gql`
    query DocumentDownloads($fileIds: [ObjectId!]!) {
        documentDownloads(fileIds: $fileIds) { _id fileId filename sha256 schoolCode userEmail userName at }
    }
`
const UPDATE_FILE = gql`
    mutation UpdateDocumentFile($_id: ObjectId!, $title: String!, $rules: [DocumentRuleInput!]!, $opensAt: Timestamp, $closesAt: Timestamp) {
        updateDocumentFile(_id: $_id, title: $title, rules: $rules, opensAt: $opensAt, closesAt: $closesAt) { ...DocumentFileFields }
    }
    ${FILE_FIELDS}
`
const GROUP_FILES = gql`
    mutation GroupDocumentFiles($fileIds: [ObjectId!]!) { groupDocumentFiles(fileIds: $fileIds) { ...DocumentFileFields } }
    ${FILE_FIELDS}
`
const UNGROUP_FILE = gql`
    mutation UngroupDocumentFile($_id: ObjectId!) { ungroupDocumentFile(_id: $_id) { ...DocumentFileFields } }
    ${FILE_FIELDS}
`
const DELETE_FILE = gql`
    mutation DeleteDocumentFile($_id: ObjectId!) { deleteDocumentFile(_id: $_id) }
`

type DocumentFile = DocumentFilesQuery['documentFiles'][number]

const linkClass = 'text-blue-600 hover:text-blue-800'
const formatSize = (size: number) => size < 1024 * 1024 ? `${Math.ceil(size / 1024)} kB` : `${(size / 1024 / 1024).toFixed(1)} MB`
const formatDate = (date: string | Date | null | undefined) => date ? myTimestamp(date) : '—'

// <input type="datetime-local"> works in local time without a zone.
function toLocalInput(date: string | Date | null | undefined) {
    if (!date) return ''
    const d = new Date(date)
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
const fromLocalInput = (value: string) => value ? new Date(value) : null

function documentState(file: Pick<DocumentFile, 'open' | 'opensAt' | 'rules'>) {
    if (!file.opensAt) return 'bozza'
    const state = file.open ? 'aperto' : new Date(file.opensAt) > new Date() ? 'non ancora aperto' : 'chiuso'
    return file.rules.length ? state : `${state}, solo amministratori`
}

export default function Documents() {
    const profile = useProfile()
    const params = useSearchParams()
    const fileId = params.get('file')
    if (profile === undefined) return <Loading />
    if (profile?.isAdmin && fileId) return <DocumentAdmin fileId={fileId} />
    return <div className="p-2 space-y-6">
        <MyDocuments />
        {profile?.isAdmin && <DocumentsAdmin />}
    </div>
}

function MyDocuments() {
    const { data, loading, error } = useMyDocumentsQuery({ fetchPolicy: 'cache-and-network' })
    return <section className="space-y-2">
        <h2 className="text-lg font-bold">I tuoi documenti</h2>
        {loading && !data && <Loading />}
        <ErrorElement error={error} />
        {data && !data.myDocuments.length && <p>Non ci sono documenti da scaricare per le tue scuole.</p>}
        {data?.myDocuments.map(doc => <div key={String(doc._id)} className="space-y-1">
            <h3 className="font-bold">{doc.title}</h3>
            {doc.closesAt && <p className="text-gray-600">Scaricabile fino al {formatDate(doc.closesAt)}.</p>}
            <ul className="list-disc pl-6">{doc.schools.map(school => <li key={school.code}>
                {school.name}{school.city && `, ${school.city}`} <span className="font-mono text-gray-600">{school.code}</span>{' '}
                <a className={linkClass} href={`/documents/download/${String(doc._id)}/${encodeURIComponent(school.code)}`}>scarica</a>
                {school.filename && <span className="text-gray-600"> (già scaricato: {school.filename})</span>}
            </li>)}</ul>
        </div>)}
    </section>
}

// One entry per group of alternatives or single file, in upload order.
function documentsOf(files: DocumentFile[]) {
    const documents = new Map<string, DocumentFile[]>()
    for (const file of files) {
        const key = String(file.groupId ?? file._id)
        documents.set(key, [...(documents.get(key) || []), file])
    }
    return [...documents.entries()].map(([key, files]) => ({ key, files, first: files[0] }))
}

function DocumentsAdmin() {
    const { data, loading, error, refetch } = useDocumentFilesQuery({ fetchPolicy: 'cache-and-network' })
    const [selected, setSelected] = useState<string[]>([])
    const [groupFiles, grouping] = useGroupDocumentFilesMutation({ onError: () => {} })
    const documents = documentsOf(data?.documentFiles || [])
    const selectedFiles = documents.filter(d => selected.includes(d.key)).flatMap(d => d.files)
    return <section className="space-y-3">
        <h2 className="text-lg font-bold">Gestione dei documenti (amministratori)</h2>
        <Upload onUploaded={() => refetch()} />
        {loading && !data && <Loading />}
        <ErrorElement error={error || grouping.error} />
        {data && documents.length > 0 && <>
            <table className="table-auto">
                <thead><tr className="border-b">
                    <th></th>
                    <th className="text-left p-2 pr-6">Titolo</th>
                    <th className="text-left p-2 pr-6">File</th>
                    <th className="text-left p-2 pr-6">Edizione</th>
                    <th className="text-left p-2 pr-6">Stato</th>
                    <th className="text-right p-2 pr-6">Scuole</th>
                    <th className="text-right p-2">Download</th>
                </tr></thead>
                <tbody>{documents.map(({ key, files, first }) => <tr key={key} className="align-top border-b">
                    <td className="p-2"><input type="checkbox" checked={selected.includes(key)}
                        onChange={e => setSelected(e.target.checked ? [...selected, key] : selected.filter(k => k !== key))} /></td>
                    <td className="p-2 pr-6"><Link className={linkClass} href={`/documents?file=${String(first._id)}`}>{first.title}</Link></td>
                    <td className="p-2 pr-6">
                        {first.groupId && <div className="text-gray-600">{files.length} alternative</div>}
                        {files.map(f => <div key={String(f._id)}>{f.filename}</div>)}
                    </td>
                    <td className="p-2 pr-6 font-mono text-gray-600">{first.editionId}</td>
                    <td className="p-2 pr-6">{documentState(first)}</td>
                    <td className="p-2 pr-6 text-right">{first.groupId ? files.reduce((n, f) => n + f.nAssignments, 0) : '—'}</td>
                    <td className="p-2 text-right">{files.reduce((n, f) => n + f.nDownloads, 0)}</td>
                </tr>)}</tbody>
            </table>
            <Button disabled={selectedFiles.length < 2} onClick={async () => {
                const result = await groupFiles({ variables: { fileIds: selectedFiles.map(f => f._id) } })
                if (!result.errors?.length && result.data) setSelected([])
                await refetch()
            }}>Rendi alternative</Button>
        </>}
        {data && !documents.length && <p>Nessun documento caricato.</p>}
    </section>
}

function Upload({ onUploaded }: { onUploaded: () => unknown }) {
    const olympiads = useOlympiads()
    const [olympiadId, setOlympiadId] = useState('')
    const [editionId, setEditionId] = useState('')
    const [files, setFiles] = useState<File[]>([])
    const [alternatives, setAlternatives] = useState(false)
    const [uploading, setUploading] = useState(false)
    const [uploadError, setUploadError] = useState<string | null>(null)
    const [inputKey, setInputKey] = useState(0)
    const olympiad = olympiads.data?.olimanagerOlympiads.find(o => o.id === olympiadId)
    const editions = [...(olympiad?.editions || [])].sort((a, b) => (b.year ?? 0) - (a.year ?? 0))
    async function upload() {
        setUploading(true)
        setUploadError(null)
        try {
            const formData = new FormData()
            formData.append('olympiadId', olympiadId)
            formData.append('editionId', editionId)
            if (alternatives) formData.append('alternatives', '1')
            for (const file of files) formData.append('file', file)
            const response = await fetch('/api/documents', { method: 'POST', body: formData })
            if (!response.ok) {
                const body = await response.json().catch(() => ({}))
                setUploadError(body.error || `Caricamento non riuscito (${response.status})`)
            } else {
                setFiles([])
                setAlternatives(false)
                setInputKey(k => k + 1)
            }
        } catch {
            setUploadError('Caricamento non riuscito')
        } finally {
            setUploading(false)
        }
        // A failed refetch shows up in the list, not here.
        try { await onUploaded() } catch { /* shown by the list query */ }
    }
    const missing = !olympiadId ? 'scegli l’olimpiade' : !editionId ? 'scegli l’edizione' : !files.length ? 'scegli uno o più PDF' : null
    return <div className="space-y-2">
        <ErrorElement error={olympiads.error || uploadError} />
        <div className="flex flex-wrap gap-2 items-center">
            <select className="border p-1" value={olympiadId} onChange={e => { setOlympiadId(e.target.value); setEditionId('') }}>
                <option value="">olimpiade…</option>
                {olympiads.data?.olimanagerOlympiads.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
            <select className="border p-1" value={editionId} onChange={e => setEditionId(e.target.value)} disabled={!olympiad}>
                <option value="">edizione…</option>
                {editions.map(e => <option key={e.id} value={e.id}>{editionLabel(e)} ({e.name})</option>)}
            </select>
            <input key={inputKey} type="file" accept="application/pdf" multiple disabled={uploading}
                onChange={e => setFiles(Array.from(e.target.files || []))} />
            <label className={files.length < 2 ? 'text-gray-400' : ''}>
                <input type="checkbox" checked={alternatives && files.length > 1} disabled={files.length < 2}
                    onChange={e => setAlternatives(e.target.checked)} /> sono alternative
            </label>
            {/* Not async: Button would keep itself disabled if the promise were rejected. */}
            <Button disabled={uploading || !!missing} onClick={() => { void upload() }}>Carica</Button>
            {uploading ? <Loading /> : missing && <span className="text-gray-600">{missing}</span>}
        </div>
        <p className="text-gray-600">I file caricati non hanno data di apertura: li vedono solo gli amministratori finché non la imposti.</p>
    </div>
}

function DocumentAdmin({ fileId }: { fileId: string }) {
    const { data, loading, error, refetch } = useDocumentGroupQuery({ variables: { fileId: new ObjectId(fileId) }, fetchPolicy: 'cache-and-network' })
    const files = data?.documentGroup || []
    const first = files[0]
    if (loading && !data) return <Loading />
    return <div className="p-2 space-y-6">
        <p><Link className={linkClass} href="/documents">← tutti i documenti</Link></p>
        <ErrorElement error={error} />
        {data && !first && <ErrorElement error="Documento non trovato." />}
        {first && <>
            <DocumentForm key={files.map(f => `${f._id}`).join() + String(first.title) + String(first.opensAt) + String(first.closesAt) + first.rules.length} file={first} />
            <GroupFiles files={files} refetch={refetch} />
            {first.groupId && <Assignments groupId={String(first.groupId)} />}
            <Downloads fileIds={files.map(f => String(f._id))} />
        </>}
    </div>
}

function DocumentForm({ file }: { file: DocumentFile }) {
    const [title, setTitle] = useState(file.title)
    const [ri, setRi] = useState(file.rules.some(r => r.kind === 'ri'))
    const [opensAt, setOpensAt] = useState(toLocalInput(file.opensAt))
    const [closesAt, setClosesAt] = useState(toLocalInput(file.closesAt))
    const [updateFile, { error }] = useUpdateDocumentFileMutation({ refetchQueries: [DOCUMENT_GROUP], onError: () => {} })
    return <section className="space-y-2">
        <h2 className="text-lg font-bold">{file.title}</h2>
        <p className="text-gray-600">
            Edizione <span className="font-mono">{file.editionId}</span> ({file.olympiadId}) · {documentState(file)}
            {file.groupId && ' · titolo, regole e date valgono per tutte le alternative'}
        </p>
        <ErrorElement error={error} />
        <div className="grid grid-cols-[auto_1fr] gap-2 items-center max-w-2xl">
            <label>Titolo</label>
            <input className="border p-1" value={title} onChange={e => setTitle(e.target.value)} />
            <label>Chi scarica</label>
            <label><input type="checkbox" checked={ri} onChange={e => setRi(e.target.checked)} /> RI di un’iscrizione valida all’edizione (altrimenti solo amministratori)</label>
            <label>Apertura</label>
            <div><input type="datetime-local" className="border p-1" value={opensAt} onChange={e => setOpensAt(e.target.value)} /> <span className="text-gray-600">senza data non è disponibile</span></div>
            <label>Chiusura</label>
            <div><input type="datetime-local" className="border p-1" value={closesAt} onChange={e => setClosesAt(e.target.value)} /> <span className="text-gray-600">senza data non chiude</span></div>
        </div>
        <Button onClick={async () => {
            await updateFile({ variables: {
                _id: file._id, title, rules: ri ? [{ kind: 'ri' }] : [],
                opensAt: fromLocalInput(opensAt), closesAt: fromLocalInput(closesAt),
            } })
        }}>Salva</Button>
    </section>
}

function GroupFiles({ files, refetch }: { files: DocumentFile[], refetch: () => unknown }) {
    const router = useRouter()
    const [deleteFile, deletion] = useDeleteDocumentFileMutation({ refetchQueries: [DOCUMENT_FILES], onError: () => {} })
    const [ungroupFile, ungrouping] = useUngroupDocumentFileMutation({ refetchQueries: [DOCUMENT_FILES], onError: () => {} })
    const grouped = !!files[0].groupId
    // After removing the file shown in the URL, show what is left of the group.
    const afterRemoval = async (removed: DocumentFile) => {
        const other = files.find(f => String(f._id) !== String(removed._id))
        if (other) router.replace(`/documents?file=${String(other._id)}`)
        else router.push('/documents')
        await refetch()
    }
    return <section className="space-y-2">
        <h3 className="font-bold">{grouped ? `Alternative (${files.length})` : 'File'}</h3>
        {grouped && <p className="text-gray-600">Al primo download una scuola riceve l’alternativa assegnata a meno scuole, a parità a caso, e da allora sempre quella.</p>}
        <ErrorElement error={deletion.error || ungrouping.error} />
        <table className="table-auto">
            <thead><tr className="border-b">
                <th className="text-left p-2 pr-6">Nome</th>
                <th className="text-right p-2 pr-6">Dimensione</th>
                <th className="text-left p-2 pr-6">Caricato</th>
                {grouped && <th className="text-right p-2 pr-6">Scuole</th>}
                <th className="text-right p-2 pr-6">Download</th>
                <th></th>
            </tr></thead>
            <tbody>{files.map(file => <tr key={String(file._id)}>
                <td className="p-2 pr-6"><a className={linkClass} href={`/documents/files/${String(file._id)}`}>{file.filename}</a></td>
                <td className="p-2 pr-6 text-right">{formatSize(file.size)}</td>
                <td className="p-2 pr-6 text-gray-600">{formatDate(file.uploadedOn)}, {file.uploadedBy}</td>
                {grouped && <td className="p-2 pr-6 text-right">{file.nAssignments}</td>}
                <td className="p-2 pr-6 text-right">{file.nDownloads}</td>
                <td className="p-2 space-x-2">{file.nAssignments === 0 && <>
                    {grouped && <Button variant="alert" onClick={async () => {
                        await ungroupFile({ variables: { _id: file._id } })
                        await refetch()
                    }}>Togli dalle alternative</Button>}
                    <Button variant="danger" onClick={async () => {
                        if (!confirm(`Cancellare il file «${file.filename}»?`)) return
                        const result = await deleteFile({ variables: { _id: file._id } })
                        if (result.data?.deleteDocumentFile) await afterRemoval(file)
                    }}>Cancella</Button>
                </>}</td>
            </tr>)}</tbody>
        </table>
    </section>
}

function Assignments({ groupId }: { groupId: string }) {
    const { data, error } = useDocumentAssignmentsQuery({ variables: { groupId: new ObjectId(groupId) }, fetchPolicy: 'cache-and-network' })
    return <section className="space-y-2">
        <h3 className="font-bold">Assegnazioni{data && ` (${pluralize(data.documentAssignments.length, '1 scuola', '% scuole')})`}</h3>
        <ErrorElement error={error} />
        {data && !data.documentAssignments.length && <p>Nessuna scuola ha ancora scaricato.</p>}
        {data && data.documentAssignments.length > 0 && <table className="table-auto">
            <thead><tr className="border-b">
                <th className="text-left p-2 pr-6">Scuola</th>
                <th className="text-left p-2 pr-6">File</th>
                <th className="text-left p-2 pr-6">Primo download</th>
                <th className="text-left p-2">Da</th>
            </tr></thead>
            <tbody>{data.documentAssignments.map(a => <tr key={a.schoolCode}>
                <td className="p-2 pr-6 font-mono">{a.schoolCode}</td>
                <td className="p-2 pr-6">{a.filename}</td>
                <td className="p-2 pr-6">{formatDate(a.assignedOn)}</td>
                <td className="p-2 text-gray-600">{a.assignedToEmail ?? '—'}</td>
            </tr>)}</tbody>
        </table>}
    </section>
}

function Downloads({ fileIds }: { fileIds: string[] }) {
    const { data, error } = useDocumentDownloadsQuery({ variables: { fileIds: fileIds.map(id => new ObjectId(id)) }, fetchPolicy: 'cache-and-network' })
    return <section className="space-y-2">
        <h3 className="font-bold">Download{data && ` (${data.documentDownloads.length})`}</h3>
        <ErrorElement error={error} />
        {data && data.documentDownloads.length > 0 && <table className="table-auto">
            <thead><tr className="border-b">
                <th className="text-left p-2 pr-6">Quando</th>
                <th className="text-left p-2 pr-6">Scuola</th>
                <th className="text-left p-2 pr-6">File</th>
                <th className="text-left p-2 pr-6">Utente</th>
                <th className="text-left p-2">Versione</th>
            </tr></thead>
            <tbody>{data.documentDownloads.map(d => <tr key={String(d._id)}>
                <td className="p-2 pr-6">{formatDate(d.at)}</td>
                <td className="p-2 pr-6 font-mono">{d.schoolCode ?? <span className="text-gray-600 font-sans">amministratore</span>}</td>
                <td className="p-2 pr-6">{d.filename}</td>
                <td className="p-2 pr-6 text-gray-600">{d.userName ? `${d.userName} ` : ''}{d.userEmail ?? '—'}</td>
                <td className="p-2 font-mono text-gray-600" title={d.sha256}>{d.sha256.slice(0, 8)}</td>
            </tr>)}</tbody>
        </table>}
    </section>
}
