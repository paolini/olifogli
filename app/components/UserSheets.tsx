'use client'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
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
 * The list is rendered in document.body with a fixed position under the
 * button: inside the table it would be clipped by the cells' overflow: hidden.
 * Scrolling or resizing closes it, since it would no longer follow the button.
 * Its width depends on the sheet names, known only after the query: whenever
 * it changes the list is moved left so that it stays inside the window.
 */
export default function UserSheetsButton({ email }: { email: string }) {
    const [position, setPosition] = useState<{ top: number, left: number } | null>(null)
    const open = position !== null
    const button = useRef<HTMLButtonElement>(null)
    const popup = useRef<HTMLDivElement>(null)

    function toggle() {
        if (open || !button.current) return setPosition(null)
        const rect = button.current.getBoundingClientRect()
        setPosition({ top: rect.bottom + 4, left: rect.left })
    }

    useLayoutEffect(() => {
        const element = popup.current
        if (!position || !element) return
        const fit = () => {
            const left = Math.max(4, Math.min(position.left, window.innerWidth - element.offsetWidth - 4))
            element.style.left = `${left}px`
        }
        fit()
        const observer = new ResizeObserver(fit)
        observer.observe(element)
        return () => observer.disconnect()
    }, [position])

    useEffect(() => {
        if (!open) return
        const close = () => setPosition(null)
        function onPointerDown(event: PointerEvent) {
            const target = event.target as Node
            if (!button.current?.contains(target) && !popup.current?.contains(target)) close()
        }
        function onKeyDown(event: KeyboardEvent) {
            if (event.key !== 'Escape') return
            close()
            button.current?.focus()
        }
        function onScroll(event: Event) {
            if (!popup.current?.contains(event.target as Node)) close()
        }
        document.addEventListener('pointerdown', onPointerDown)
        document.addEventListener('keydown', onKeyDown)
        window.addEventListener('scroll', onScroll, true)
        window.addEventListener('resize', close)
        return () => {
            document.removeEventListener('pointerdown', onPointerDown)
            document.removeEventListener('keydown', onKeyDown)
            window.removeEventListener('scroll', onScroll, true)
            window.removeEventListener('resize', close)
        }
    }, [open])

    return <span className="inline-block align-middle">
        <button ref={button} type="button" aria-expanded={open} title={`Fogli di ${email}`} aria-label={`Fogli di ${email}`}
            className="cursor-pointer border-0 bg-transparent p-0.5 text-gray-500 hover:text-blue-600"
            onClick={toggle}>
            <SheetIcon size={14} aria-hidden="true" />
        </button>
        {position && createPortal(<div ref={popup} style={position}
            className="fixed z-50 min-w-[16rem] max-w-[calc(100vw-8px)] max-h-80 overflow-y-auto rounded border bg-white p-2 text-left shadow-lg">
            <UserSheetsList email={email} onNavigate={() => setPosition(null)} />
        </div>, document.body)}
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
