"use client"
import { gql, useMutation, useQuery } from '@apollo/client'
import { useState } from 'react'

import Button from './Button'
import Error from './Error'
import Loading from './Loading'
import { myTimestamp } from '../lib/util'
import useProfile from '../lib/useProfile'

type ApiTokenItem = {
    _id: string
    name: string
    hint: string
    readOnly: boolean
    createdAt: string
    expiresAt: string
    lastUsedAt?: string | null
}

const API_TOKENS = gql`
    query ApiTokens {
        apiTokens { _id name hint readOnly createdAt expiresAt lastUsedAt }
    }
`

const CREATE_API_TOKEN = gql`
    mutation CreateApiToken($name: String!, $readOnly: Boolean!, $expiresInDays: Int!) {
        createApiToken(name: $name, readOnly: $readOnly, expiresInDays: $expiresInDays) {
            token
            apiToken { _id }
        }
    }
`

const DELETE_API_TOKEN = gql`
    mutation DeleteApiToken($_id: ObjectId!) {
        deleteApiToken(_id: $_id)
    }
`

const DURATIONS = [
    { days: 7, label: '7 giorni' },
    { days: 30, label: '30 giorni' },
    { days: 90, label: '90 giorni' },
    { days: 365, label: '1 anno' },
]

/*
 * Personal API tokens of the logged-in user (docs/api-token.md): creation,
 * list and revocation. The token itself is shown only right after creation.
 */
export default function ApiTokens() {
    const profile = useProfile()
    const isAdmin = !!profile?.isAdmin
    const canCreate = isAdmin || !!profile?.isSupervisor
    const { data, loading, error, refetch } = useQuery<{ apiTokens: ApiTokenItem[] }>(API_TOKENS, { fetchPolicy: 'network-only' })
    const [createApiToken] = useMutation<{ createApiToken: { token: string } }>(CREATE_API_TOKEN)
    const [deleteApiToken] = useMutation(DELETE_API_TOKEN)
    const [name, setName] = useState('')
    const [readOnly, setReadOnly] = useState(true)
    const [expiresInDays, setExpiresInDays] = useState(30)
    const [created, setCreated] = useState<string | null>(null)
    const [copied, setCopied] = useState(false)
    const [actionError, setActionError] = useState<string | null>(null)

    if (loading) return <Loading />
    if (error) return <Error error={error} />

    const origin = typeof window === 'undefined' ? '' : window.location.origin

    async function create() {
        setActionError(null)
        try {
            const result = await createApiToken({ variables: { name, readOnly: readOnly || !isAdmin, expiresInDays } })
            setCreated(result.data?.createApiToken.token ?? null)
            setCopied(false)
            setName('')
            await refetch()
        } catch (e) {
            setActionError((e as Error).message)
        }
    }

    async function revoke(token: ApiTokenItem) {
        if (!confirm(`Revocare il token «${token.name}»? I programmi che lo usano non potranno più accedere.`)) return
        setActionError(null)
        try {
            await deleteApiToken({ variables: { _id: token._id } })
            await refetch()
        } catch (e) {
            setActionError((e as Error).message)
        }
    }

    async function copy() {
        if (!created) return
        await navigator.clipboard.writeText(created)
        setCopied(true)
    }

    const tokens = data?.apiTokens ?? []

    return <div className="space-y-6 max-w-4xl">
        <h1>Token API</h1>
        <p>
            Un token permette a un programma, per esempio un agente AI, di usare Olifogli
            a tuo nome, con i tuoi stessi permessi. Un token in sola lettura può solo leggere i dati.
            Non dare il token ad altre persone e revocalo quando non serve più.
            Le operazioni su olimpiadi-scientifiche non sono disponibili con un token.
        </p>

        {created && <div className="border border-green-600 bg-green-50 p-3 rounded space-y-2">
            <p className="font-bold">Copia il token adesso: non sarà più mostrato.</p>
            <div className="flex gap-2 items-center">
                <code className="break-all bg-white border px-2 py-1 flex-1">{created}</code>
                <Button className="px-3" onClick={copy}>{copied ? 'copiato' : 'copia'}</Button>
            </div>
            <p>Esempio di richiesta:</p>
            <pre className="bg-white border p-2 text-sm whitespace-pre-wrap break-all">{
`curl -s ${origin}/graphql \\
  -H 'Authorization: Bearer ${created}' \\
  -H 'Content-Type: application/json' \\
  -d '{"query":"{ me { email } workbooks { _id name } }"}'`
            }</pre>
            <p>Lo schema GraphQL si scarica da <code>{origin}/api/schema</code> con lo stesso header.</p>
            <Button variant="secondary" className="px-3" onClick={() => setCreated(null)}>chiudi</Button>
        </div>}

        {!canCreate && <p className="italic">Solo amministratori e supervisori possono creare nuovi token.</p>}

        {canCreate && <form className="flex flex-wrap gap-3 items-end" onSubmit={e => { e.preventDefault(); void create() }}>
            <label className="flex flex-col">
                nome
                <input className="border px-2 py-1" value={name} maxLength={100} required
                    onChange={e => setName(e.target.value)} />
            </label>
            <label className="flex flex-col">
                durata
                <select className="border px-2 py-1" value={expiresInDays} onChange={e => setExpiresInDays(Number(e.target.value))}>
                    {DURATIONS.map(d => <option key={d.days} value={d.days}>{d.label}</option>)}
                </select>
            </label>
            <label className="flex gap-1 items-center py-1">
                <input type="checkbox" checked={readOnly || !isAdmin} disabled={!isAdmin}
                    onChange={e => setReadOnly(e.target.checked)} />
                sola lettura
            </label>
            <Button type="submit" className="px-3" disabled={!name.trim()}>crea token</Button>
        </form>}

        {actionError && <Error error={actionError} dismiss={() => setActionError(null)} />}

        {tokens.length === 0 ? <p>Nessun token attivo.</p> :
        <table className="table-auto">
            <thead>
                <tr className="border-b">
                    <th className="p-2 text-left">nome</th>
                    <th className="p-2 text-left">token</th>
                    <th className="p-2 text-left">permessi</th>
                    <th className="p-2 text-left">creato</th>
                    <th className="p-2 text-left">scade</th>
                    <th className="p-2 text-left">ultimo uso</th>
                    <th className="p-2"></th>
                </tr>
            </thead>
            <tbody>
                {tokens.map(token => <tr key={token._id} className="border-b">
                    <td className="p-2">{token.name}</td>
                    <td className="p-2"><code>{token.hint}…</code></td>
                    <td className="p-2">{token.readOnly ? 'sola lettura' : 'lettura e scrittura'}</td>
                    <td className="p-2">{myTimestamp(token.createdAt)}</td>
                    <td className="p-2">{myTimestamp(token.expiresAt)}</td>
                    <td className="p-2">{token.lastUsedAt ? myTimestamp(token.lastUsedAt) : 'mai'}</td>
                    <td className="p-2"><Button variant="danger" className="px-3" onClick={() => revoke(token)}>revoca</Button></td>
                </tr>)}
            </tbody>
        </table>}
    </div>
}
