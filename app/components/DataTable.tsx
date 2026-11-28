'use client'
import { ReactNode, useState } from 'react'
import { X } from 'lucide-react'

import Button from './Button'
import SheetsSortIcon from './SheetsSortIcon'
import FilterIcon from './FilterIcon'

// Tables in the style of the sheets of a workbook (Sheets.tsx): every column
// can be sorted and filtered, and only the first rows are shown, with
// «Mostra più» multiplying them by ten. Rows are filtered and sorted in the
// browser: fine for a few thousand rows.

export type SortState = { field: string, direction: 1 | -1 } | null

// The next state of a click on the sort icon: ascending, descending, none.
export function nextSort(sort: SortState, field: string): SortState {
    if (!sort || sort.field !== field) return { field, direction: 1 }
    if (sort.direction === 1) return { field, direction: -1 }
    return null
}

// Numbers before strings; strings in Italian order, ignoring case and accents.
export function compareValues(a: string | number | null | undefined, b: string | number | null | undefined): number {
    if (typeof a === 'number' && typeof b === 'number') return a - b
    return String(a ?? '').localeCompare(String(b ?? ''), 'it', { sensitivity: 'base', numeric: true })
}

/**
 * Header cell with the sort icon and the filter: the filter field opens with
 * a click on the funnel and stays open while it is not empty; Escape or the X
 * clears it.
 */
export function ColumnHeader({ header, sortDirection, onSort, filter, onFilter, filterOpen, onToggleFilter }: {
    header: string
    sortDirection?: number
    onSort: () => void
    filter: string
    onFilter: (value: string) => void
    filterOpen: boolean
    onToggleFilter: () => void
}) {
    const isFiltered = !!filter
    const clear = () => { onFilter(''); if (filterOpen) onToggleFilter() }
    return <th style={{ position: 'relative', textAlign: 'center' }}>
        <span className="flex items-center justify-center gap-2">
            <span>{header}</span>
            <span className="flex items-center gap-1">
                <span style={{ cursor: 'pointer' }} onClick={onSort}>
                    <SheetsSortIcon direction={sortDirection} />
                </span>
                <span style={{ cursor: 'pointer' }} onClick={onToggleFilter}>
                    <FilterIcon active={isFiltered} />
                </span>
            </span>
        </span>
        {(isFiltered || filterOpen) && (
            <div className="flex items-center gap-1">
                <input
                    type="text"
                    value={filter}
                    onChange={e => onFilter(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Escape') clear() }}
                    placeholder={`Filtra ${header}`}
                    className="border rounded px-2 py-1 w-full min-w-0"
                    autoFocus={filterOpen}
                />
                <button className="p-1 border rounded" title="Togli il filtro" onClick={clear}>
                    <X size={14} />
                </button>
            </div>
        )}
    </th>
}

// «12 / 340 righe mostrate» with the buttons to show ten times more, or fewer.
export function MoreRows({ shown, total, unit, onMore, onLess }: {
    shown: number, total: number, unit: string, onMore: () => void, onLess: () => void,
}) {
    if (total <= shown) return null
    return <div className="my-2">
        {shown} / {total} {unit} mostrati
        <Button variant="secondary" className="ml-2" onClick={onMore}>Mostra più</Button>
        <Button variant="secondary" className="ml-2" onClick={onLess}>Mostra meno</Button>
    </div>
}

export type Column<T> = {
    key: string
    header: string
    // Used to filter (as text) and to sort.
    value: (row: T) => string | number | null | undefined
    // What the cell shows; the value as text if absent.
    render?: (row: T) => ReactNode
    className?: string
    // Long text (names, e-mails, file names): aligned left, the rest is centered.
    long?: boolean
}

export const INITIAL_ROWS = 20

export default function DataTable<T>({ rows, columns, rowKey, unit = 'righe', empty }: {
    rows: T[]
    columns: Column<T>[]
    rowKey: (row: T) => string
    // Plural noun of the rows, masculine: «12 / 340 download mostrati».
    unit?: string
    empty?: ReactNode
}) {
    const [sort, setSort] = useState<SortState>(null)
    const [filters, setFilters] = useState<Record<string, string>>({})
    const [filterOpen, setFilterOpen] = useState<string | null>(null)
    const [limit, setLimit] = useState(INITIAL_ROWS)

    let shown = rows
    for (const column of columns) {
        const filter = filters[column.key]?.toLowerCase()
        if (filter) shown = shown.filter(row => String(column.value(row) ?? '').toLowerCase().includes(filter))
    }
    const sortColumn = sort && columns.find(c => c.key === sort.field)
    if (sort && sortColumn) shown = [...shown].sort((a, b) => compareValues(sortColumn.value(a), sortColumn.value(b)) * sort.direction)

    if (!rows.length) return <>{empty ?? null}</>
    return <>
        <table>
            <thead><tr>{columns.map(column => <ColumnHeader key={column.key} header={column.header}
                sortDirection={sort?.field === column.key ? sort.direction : undefined}
                onSort={() => setSort(s => nextSort(s, column.key))}
                filter={filters[column.key] || ''}
                onFilter={value => { setFilters(f => ({ ...f, [column.key]: value })); setLimit(INITIAL_ROWS) }}
                filterOpen={filterOpen === column.key}
                onToggleFilter={() => setFilterOpen(open => open === column.key ? null : column.key)} />)}</tr></thead>
            <tbody>{shown.slice(0, limit).map(row => <tr key={rowKey(row)}>
                {columns.map(column => <td key={column.key} className={[column.className, column.long && 'long'].filter(Boolean).join(' ') || undefined}>
                    {column.render ? column.render(row) : column.value(row) ?? ''}
                </td>)}
            </tr>)}</tbody>
        </table>
        {!shown.length && <p className="text-gray-600">Nessuna riga corrisponde ai filtri.</p>}
        <MoreRows shown={limit} total={shown.length} unit={unit}
            onMore={() => setLimit(l => l * 10)} onLess={() => setLimit(INITIAL_ROWS)} />
    </>
}
