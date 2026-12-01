'use client'
import { gql } from '@apollo/client'
import { useEffect } from 'react'
import { useOlimanagerMyRolesQuery, useOlimanagerOlympiadsQuery, type OlimanagerMyRolesQuery } from '../graphql/generated'
import { useBreadcrumbs } from './BreadcrumbsProvider'
import { OlimanagerLogin } from './LoginForm'
import Error from './Error'
import Loading from './Loading'
import { LinkButton } from './Button'

// Olimanager pages: /olimanager/<olympiad> lists the editions,
// /olimanager/<olympiad>/<edition>[/<district>] is the address book.
// Olympiads are named by their id (e.g. «olimat»), short and mnemonic.

const OLYMPIADS = gql`
    query OlimanagerOlympiads {
        olimanagerOlympiads { id name editions { id name year } }
    }
`

// The user's roles: OA, CD and RD belong to the olympiad (Olimanager keeps no
// history), RI to an edition.
const MY_ROLES = gql`
    query OlimanagerMyRoles($olympiadId: String!) {
        olimanagerMyRoles(olympiadId: $olympiadId) {
            olympiadAdmin olympiadAdminReadOnly
            districts { id name primary }
            schools { editionId code name city valid }
        }
    }
`

export const olympiadHref = (olympiadId: string) => `/olimanager/${encodeURIComponent(olympiadId)}`
export const editionHref = (olympiadId: string, editionId: string) => `${olympiadHref(olympiadId)}/${encodeURIComponent(editionId)}`
// The whole site is about the math olympiads: the year is enough.
export const editionLabel = (edition: { name: string, year?: number | null }) => edition.year ? String(edition.year) : edition.name
// The edition of year Y runs in the school year (Y-1)/Y.
export const schoolYearLabel = (edition: { name: string, year?: number | null }) => edition.year ? `${edition.year - 1}/${edition.year}` : edition.name

export function useOlympiads() {
    return useOlimanagerOlympiadsQuery()
}

// Home page section, only for Olifogli administrators (hence the gear): the
// olympiads when Olimanager can be read (ready: a valid token with the api
// scope), otherwise how to log in to read it.
export function OlimanagerOlympiads({ ready, expired }: { ready: boolean, expired: boolean }) {
    return <div className="p-4 space-y-4">
        <h1>⚙ Olimpiadi scientifiche</h1>
        {ready ? <OlympiadsTable />
            : <OlimanagerLogin expired={expired} intro="Per vedere i dati di olimpiadi-scientifiche (rubrica di CD, RD e RI)." />}
    </div>
}

function OlympiadsTable() {
    const { data, loading, error } = useOlympiads()
    return <>
        {loading && <Loading />}
        <Error error={error} />
        {data && <table className="table-auto">
            <thead><tr className="border-b">
                <th className="text-center p-2">Azione</th>
                <th className="text-center p-2 pr-8">Olimpiade</th>
                <th className="text-center p-2">Sigla</th>
            </tr></thead>
            <tbody>{data.olimanagerOlympiads.map(olympiad => <tr key={olympiad.id}>
                <td className="p-2"><LinkButton className="px-3" href={olympiadHref(olympiad.id)}>Apri</LinkButton></td>
                <td className="p-2 pr-8 long">{olympiad.name}</td>
                <td className="p-2 text-gray-600">{olympiad.id}</td>
            </tr>)}</tbody>
        </table>}
    </>
}

// The editions of an olympiad, latest first.
export function OlimanagerEditions({ olympiadId }: { olympiadId: string }) {
    const { data, loading, error } = useOlympiads()
    const roles = useOlimanagerMyRolesQuery({ variables: { olympiadId } })
    const myRoles = roles.data?.olimanagerMyRoles
    const { setBreadcrumbs } = useBreadcrumbs()
    const olympiad = data?.olimanagerOlympiads.find(o => o.id === olympiadId)
    const olympiadName = olympiad?.name
    useEffect(() => {
        setBreadcrumbs([{ label: olympiadId, title: olympiadName }])
        return () => setBreadcrumbs([])
    }, [olympiadId, olympiadName, setBreadcrumbs])

    if (loading) return <Loading />
    if (error) return <div className="p-2"><Error error={error} /></div>
    if (!olympiad) return <div className="p-2"><Error error="Olimpiade non trovata." /></div>
    const editions = [...olympiad.editions].sort((a, b) => (b.year ?? 0) - (a.year ?? 0))
    return <div className="p-2 space-y-3">
        <p>Scegli l’edizione per la rubrica di coordinatori distrettuali (CD), responsabili di distretto (RD) e referenti di istituto (RI), con i fogli Olifogli dell’edizione.</p>
        <Error error={roles.error} />
        {myRoles && <OlympiadRoles roles={myRoles} />}
        <table className="table-auto">
            <thead><tr className="border-b">
                <th className="text-center p-2">Azione</th>
                <th className="text-center p-2 pr-8">Anno scolastico</th>
                <th className="text-center p-2 pr-8">Nome</th>
                <th className="text-center p-2">I tuoi ruoli</th>
            </tr></thead>
            <tbody>{editions.map(edition => <tr key={edition.id} className="align-top">
                <td className="p-2"><LinkButton className="px-3" href={editionHref(olympiad.id, edition.id)}>Apri</LinkButton></td>
                <td className="p-2 pr-8">{schoolYearLabel(edition)}</td>
                <td className="p-2 pr-8 text-gray-600 long">{edition.name}</td>
                <td className="p-2 long">{myRoles?.schools.filter(s => s.editionId === edition.id).map(school =>
                    <div key={`${school.code}-${school.name}`}>
                        RI di {school.name}{school.city && `, ${school.city}`} {school.code && <span className="text-gray-600">{school.code}</span>}
                        {!school.valid && <span className="text-gray-600"> (iscrizione non valida)</span>}
                    </div>)}</td>
            </tr>)}</tbody>
        </table>
        {!editions.length && <p>Nessuna edizione.</p>}
    </div>
}

type MyRoles = OlimanagerMyRolesQuery['olimanagerMyRoles']

// Roles that hold for the whole olympiad, so for every edition.
function OlympiadRoles({ roles }: { roles: MyRoles }) {
    const labels = [
        ...(roles.olympiadAdmin ? [roles.olympiadAdminReadOnly ? 'OA (sola lettura)' : 'OA'] : []),
        ...roles.districts.map(d => `${d.primary ? 'CD' : 'RD'} di ${d.name}`),
    ]
    if (!labels.length) return null
    return <p>I tuoi ruoli in questa olimpiade, validi per tutte le edizioni: {labels.join(', ')}.</p>
}
