'use client'
import { gql, useMutation, useQuery } from '@apollo/client'
import { useState } from 'react'

import Button from './Button'
import Error from './Error'
import Loading from './Loading'
import { Column, DataTableView, useDataTable } from './DataTable'
import { Row, RowHistoryEntry, Sheet } from '@/app/graphql/generated'
import { schemas } from '../lib/schema'
import { unparseCsv } from '../lib/csv'
import { myTimestamp, pluralize } from '../lib/util'

const ROW_HISTORY = gql`
    query RowHistory($sheetId: ObjectId!) {
        rowHistory(sheetId: $sheetId) {
            _id
            rowId
            reason
            at
            by
            error
            data
            encrypted
            restoredOn
            restoredBy
        }
    }
`

const RESTORE_ROW_HISTORY = gql`
    mutation RestoreRowHistory($sheetId: ObjectId!, $ids: [ObjectId!]!) {
        restoreRowHistory(sheetId: $sheetId, ids: $ids)
    }
`

const REASONS: Record<string, string> = { deleted: 'cancellata', modified: 'modificata' }

// Row history of a sheet (docs/architettura.md) at the bottom of the panel:
// deleted rows and previous versions of modified rows, with CSV download and
// restore. Shown to managers, editors and admins; restoring needs the sheet to
// be editable (canRestore).
export default function RowHistory({ sheet, rows, canRestore }: {
    sheet: Sheet
    rows: Row[]
    canRestore: boolean
}) {
    const { data, loading, error, refetch } = useQuery<{ rowHistory: RowHistoryEntry[] }>(ROW_HISTORY, {
        variables: { sheetId: sheet._id },
        fetchPolicy: 'network-only',
    })
    const [restore, { loading: restoring, error: restoreError, reset: restoreReset }] = useMutation(RESTORE_ROW_HISTORY, {
        refetchQueries: ['getSheet', 'GetRows'],
    })
    // Only the latest entry of each row: the change to undo, and a selection
    // that can be restored in one go (one entry per row).
    const [latestOnly, setLatestOnly] = useState(false)
    const schema = schemas[sheet.schema]
    const fields = schema.fields.filter(field => !field.hidden)
    const current = new Map(rows.map(row => [row._id.toString(), row]))
    const shown = (value: string | undefined, field: typeof fields[number]) => field.display(value ?? '', value ?? '', false).value
    // A cell of a previous version that differs from the current row.
    const changed = (entry: RowHistoryEntry, field: typeof fields[number]) => {
        if (entry.reason !== 'modified') return false
        const row = current.get(entry.rowId.toString())
        return !!row && shown(entry.data?.[field.name], field) !== shown(row.data?.[field.name], field)
    }

    const columns: Column<RowHistoryEntry>[] = [
        { key: '_reason', header: 'operazione', value: entry => REASONS[entry.reason] ?? entry.reason, hideable: false },
        { key: '_at', header: 'data', value: entry => myTimestamp(entry.at), descendingFirst: true, hideable: false },
        { key: '_by', header: 'autore', value: entry => entry.by, long: true },
        { key: '_state', header: 'stato', value: entry => state(entry) },
        ...fields.map(field => ({
            key: field.name,
            header: field.header,
            value: (entry: RowHistoryEntry) => shown(entry.data?.[field.name], field),
            render: (entry: RowHistoryEntry) => {
                const value = shown(entry.data?.[field.name], field)
                if (!changed(entry, field)) return value
                const now = shown(current.get(entry.rowId.toString())?.data?.[field.name], field)
                return <span className="bg-yellow-200" title={`valore attuale: ${now || '(vuoto)'}`}>{value || '∅'}</span>
            },
        })),
        ...(canRestore ? [{
            key: '_restore', header: '', sortable: false, hideable: false, value: () => '',
            render: (entry: RowHistoryEntry) => <Button disabled={restoring || !restorable(entry)} title={restoreTitle(entry)}
                onClick={() => doRestore([entry])}>Ripristina</Button>,
        }] : []),
    ]
    const entries = data?.rowHistory ?? []
    // The server sorts the entries latest first.
    const listed = latestOnly
        ? entries.filter((entry, i) => entries.findIndex(e => e.rowId.toString() === entry.rowId.toString()) === i)
        : entries
    const table = useDataTable(listed, columns, { storageKey: `rowHistory.${sheet.schema}` })
    const restorableShown = table.filtered.filter(restorable)
    const sameRow = new Set(restorableShown.map(entry => entry.rowId.toString())).size < restorableShown.length

    if (error) return <Error error={error} />
    if (loading && !data) return <Loading />

    return <div className="my-4">
        <p className="mb-2">
            {entries.length === 0
                ? 'Nessuna riga cancellata o modificata.'
                : <>
                    {pluralize(entries.filter(e => e.reason === 'deleted').length, 'riga cancellata', 'righe cancellate')} e{' '}
                    {pluralize(entries.filter(e => e.reason === 'modified').length, 'versione precedente', 'versioni precedenti')} di righe modificate, dalla più recente.
                    Nelle versioni precedenti sono evidenziati i valori diversi da quelli attuali.
                </>}
            {entries.some(entry => entry.encrypted) && ' Nelle righe cifrate i dati sensibili sono troncati.'}
        </p>
        <Error error={restoreError} dismiss={restoreReset} />
        {entries.length > 0 && <div className="mb-2 flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1">
                <input type="checkbox" checked={latestOnly} onChange={e => setLatestOnly(e.target.checked)} />
                solo l&apos;ultima voce di ogni riga
            </label>
            <Button onClick={() => csvDownload(table.filtered)}>Scarica CSV</Button>
            {canRestore && restorableShown.length > 1 && <Button variant="alert" disabled={restoring || sameRow}
                title={sameRow ? 'Ci sono più voci della stessa riga: filtrare o mostrare solo l\'ultima voce di ogni riga' : undefined}
                onClick={() => doRestore(restorableShown)}>
                Ripristina le {restorableShown.length} voci mostrate
            </Button>}
            {canRestore && sameRow && <span className="text-sm text-gray-600">
                per ripristinare in blocco serve una sola voce per riga
            </span>}
        </div>}
        <DataTableView table={table} rowKey={entry => entry._id.toString()} unit="voci" />
    </div>

    function state(entry: RowHistoryEntry) {
        if (entry.restoredOn) return `ripristinata il ${myTimestamp(entry.restoredOn)} da ${entry.restoredBy ?? '?'}`
        if (entry.reason === 'modified' && !current.has(entry.rowId.toString())) return 'riga cancellata'
        return ''
    }

    function restorable(entry: RowHistoryEntry) {
        if (entry.reason === 'deleted') return !current.has(entry.rowId.toString())
        const row = current.get(entry.rowId.toString())
        return !!row && !entry.encrypted
    }

    function restoreTitle(entry: RowHistoryEntry) {
        if (entry.reason === 'deleted') return current.has(entry.rowId.toString()) ? 'La riga è già nel foglio' : 'Rimette la riga nel foglio'
        if (!current.has(entry.rowId.toString())) return 'La riga è stata cancellata: ripristinare prima la riga cancellata'
        if (entry.encrypted) return 'Versione cifrata: decifrare prima il foglio'
        return 'Riporta la riga a questa versione; la versione attuale resta nello storico'
    }

    async function doRestore(selected: RowHistoryEntry[]) {
        const message = selected.length > 1
            ? `Ripristinare ${selected.length} voci? Le righe cancellate tornano nel foglio, le righe modificate tornano alla versione indicata.`
            : selected[0].reason === 'modified' ? 'Riportare la riga a questa versione?' : null
        if (message && !confirm(message)) return
        await restore({ variables: { sheetId: sheet._id, ids: selected.map(entry => entry._id) } })
            .then(() => refetch())
            .catch(() => { /* shown by restoreError */ })
    }

    function csvDownload(selected: RowHistoryEntry[]) {
        const csv = unparseCsv({
            fields: ['operazione', 'data', 'autore', 'stato', ...schema.csv_header()],
            data: selected.map(entry => [REASONS[entry.reason] ?? entry.reason, myTimestamp(entry.at), entry.by, state(entry),
                ...schema.csv_row(entry.data ?? {}, false)]),
        })
        const link = document.createElement('a')
        link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
        link.download = `${sheet.name}_storico_righe_${myTimestamp(new Date()).replace(':', '-').replace(' ', '_')}.csv`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(link.href)
    }
}
