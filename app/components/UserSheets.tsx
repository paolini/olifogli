'use client'
import { useEffect, useRef, useState } from 'react'
import { gql } from '@apollo/client'
import Link from 'next/link'
import { Sheet as SheetIcon } from 'lucide-react'
import { useUserSheetsQuery } from '../graphql/generated'
import ErrorElement from './Error'

const USER_SHEETS = gql`
    query UserSheets($email: String!) {
        sheets(email: $email) { _id name permissions { email role } workbook { _id name } }
    }
`

/*
 * «fogli» button next to a user's email (users and logs tables): it opens the
 * list of the sheets on which the user has a permission. The query runs only
 * when the list is opened: the logs table is rendered many times a second.
 */
export default function UserSheetsButton({ email }: { email: string }) {
    const [open, setOpen] = useState(false)
    const container = useRef<HTMLSpanElement>(null)
    const button = useRef<HTMLButtonElement>(null)

    useEffect(() => {
        if (!open) return
        function onPointerDown(event: PointerEvent) {
            if (!container.current?.contains(event.target as Node)) setOpen(false)
        }
        function onKeyDown(event: KeyboardEvent) {
            if (event.key !== 'Escape') return
            setOpen(false)
            button.current?.focus()
        }
        document.addEventListener('pointerdown', onPointerDown)
        document.addEventListener('keydown', onKeyDown)
        return () => {
            document.removeEventListener('pointerdown', onPointerDown)
            document.removeEventListener('keydown', onKeyDown)
        }
    }, [open])

    return <span ref={container} className="relative inline-block align-middle">
        <button ref={button} type="button" aria-expanded={open} title={`Fogli di ${email}`} aria-label={`Fogli di ${email}`}
            className="cursor-pointer border-0 bg-transparent p-0.5 text-gray-500 hover:text-blue-600"
            onClick={() => setOpen(value => !value)}>
            <SheetIcon size={14} aria-hidden="true" />
        </button>
        {open && <div className="absolute left-0 z-50 mt-1 min-w-[16rem] max-h-80 overflow-y-auto rounded border bg-white p-2 text-left shadow-lg">
            <UserSheetsList email={email} onNavigate={() => setOpen(false)} />
        </div>}
    </span>
}

function UserSheetsList({ email, onNavigate }: { email: string, onNavigate: () => void }) {
    const { data, loading, error } = useUserSheetsQuery({ variables: { email }, fetchPolicy: 'cache-and-network' })
    if (error) return <ErrorElement error={error} />
    if (loading && !data) return <span className="text-gray-600">Caricamento…</span>
    const sheets = [...(data?.sheets ?? [])].sort((a, b) =>
        (a.workbook.name ?? '').localeCompare(b.workbook.name ?? '') ||a.name.localeCompare(b.name))
    if (!sheets.length) return <span className="text-gray-600">Nessun foglio.</span>
    return <ul className="space-y-1">
        {sheets.map(sheet => {
            const role = sheet.permissions.find(p => p.email === email)?.role
            return <li key={String(sheet._id)} className="whitespace-nowrap">
                <span className="text-gray-600">{sheet.workbook.name ?? '?'} › </span>
                <Link prefetch={false} className="text-blue-600 hover:underline" href={`/sheet/${sheet._id}`} onClick={onNavigate}>{sheet.name}</Link>
                {role && <span className="text-gray-500"> ({role})</span>}
            </li>
        })}
    </ul>
}
