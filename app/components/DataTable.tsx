'use client'
import { Dispatch, ReactNode, SetStateAction, useState } from 'react'
import { X } from 'lucide-react'

import Button from './Button'
import SheetsSortIcon from './SheetsSortIcon'
import FilterIcon from './FilterIcon'

// Tables in the style of the sheets of a workbook: every column can be sorted
// and filtered, and only the first rows are shown, with «Mostra più»
// multiplying them by ten. Rows are filtered and sorted in the browser: fine
// for a few thousand rows.
//
// useDataTable holds the logic, with its own state or with state kept by the
// caller (the sheets of a workbook keep sort and filters in the URL), and
// returns the filtered rows too (for CSV export, selection). DataTableView
// draws it; DataTable is the two together.

export type SortState = { field: string, direction: number } | null

// The next state of a click on the sort icon: first direction, the opposite,
// none. Numbers usually start descending (largest first).
export function nextSort(sort: SortState, field: string, first: 1 | -1 = 1): SortState {
    if (!sort || sort.field !== field) return { field, direction: first }
    if (sort.direction === first) return { field, direction: -first }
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
export function ColumnHeader({ header, sortDirection, onSort, filter, onFilter, filterOpen, onToggleFilter, className }: {
    header: string
    sortDirection?: number
    onSort: () => void
    filter: string
    onFilter: (value: string) => void
    filterOpen: boolean
    onToggleFilter: () => void
    className?: string
}) {
    const isFiltered = !!filter
    const clear = () => { onFilter(''); if (filterOpen) onToggleFilter() }
    return <th className={className} style={{ position: 'relative' }}>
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
    className?: string | ((row: T) => string | undefined)
    // Long text (names, e-mails, file names): aligned left, the rest is centered.
    long?: boolean
    // false: a plain header (headerContent, or the header text), no sort nor filter.
    sortable?: boolean
    headerContent?: ReactNode
    // The first click sorts descending (numbers: largest first).
    descendingFirst?: boolean
}

export const INITIAL_ROWS = 20

type Filters = Record<string, string>

export function useDataTable<T>(rows: T[], columns: Column<T>[], controlled: {
    sort?: [SortState, Dispatch<SetStateAction<SortState>>]
    filters?: [Filters, Dispatch<SetStateAction<Filters>>]
} = {}) {
    const ownSort = useState<SortState>(null)
    const ownFilters = useState<Filters>({})
    const [sort, setSort] = controlled.sort ?? ownSort
    const [filters, setFilters] = controlled.filters ?? ownFilters
    const [filterOpen, setFilterOpen] = useState<string | null>(null)
    const [limit, setLimit] = useState(INITIAL_ROWS)

    let filtered = rows
    for (const column of columns) {
        const filter = filters[column.key]?.toLowerCase()
        if (filter) filtered = filtered.filter(row => String(column.value(row) ?? '').toLowerCase().includes(filter))
    }
    const sortColumn = sort && columns.find(c => c.key === sort.field)
    if (sort && sortColumn) filtered = [...filtered].sort((a, b) => compareValues(sortColumn.value(a), sortColumn.value(b)) * sort.direction)

    return {
        rows, columns, filtered, shown: filtered.slice(0, limit), limit,
        more: () => setLimit(l => l * 10),
        less: () => setLimit(INITIAL_ROWS),
        headerProps: (column: Column<T>) => ({
            header: column.header,
            className: column.long ? 'long' : undefined,
            sortDirection: sort?.field === column.key ? sort.direction : undefined,
            onSort: () => setSort(s => nextSort(s, column.key, column.descendingFirst ? -1 : 1)),
            filter: filters[column.key] || '',
            onFilter: (value: string) => { setFilters(f => ({ ...f, [column.key]: value })); setLimit(INITIAL_ROWS) },
            filterOpen: filterOpen === column.key,
            onToggleFilter: () => setFilterOpen(open => open === column.key ? null : column.key),
        }),
    }
}

export type DataTableState<T> = ReturnType<typeof useDataTable<T>>

function cellClass<T>(column: Column<T>, row: T) {
    const className = typeof column.className === 'function' ? column.className(row) : column.className
    return [className, column.long && 'long'].filter(Boolean).join(' ') || undefined
}

export function DataTableView<T>({ table, rowKey, unit = 'righe', empty, rowExtra, lead }: {
    table: DataTableState<T>
    rowKey: (row: T) => string
    // Plural noun of the rows, masculine: «12 / 340 download mostrati».
    unit?: string
    empty?: ReactNode
    // Cells appended to a row, outside the columns.
    rowExtra?: (row: T) => ReactNode
    // A first column outside the sortable ones (e.g. selection checkboxes).
    lead?: { header: ReactNode, cell: (row: T) => ReactNode }
}) {
    if (!table.rows.length) return <>{empty ?? null}</>
    return <>
        <table>
            <thead><tr>{lead && <th>{lead.header}</th>}{table.columns.map(column => column.sortable === false
                ? <th key={column.key} className={column.long ? 'long' : undefined}>{column.headerContent ?? column.header}</th>
                : <ColumnHeader key={column.key} {...table.headerProps(column)} />)}</tr></thead>
            <tbody>{table.shown.map(row => <tr key={rowKey(row)}>
                {lead && <td>{lead.cell(row)}</td>}
                {table.columns.map(column => <td key={column.key} className={cellClass(column, row)}>
                    {column.render ? column.render(row) : column.value(row) ?? ''}
                </td>)}
                {rowExtra?.(row)}
            </tr>)}</tbody>
        </table>
        {!table.filtered.length && <p className="text-gray-600">Nessuna riga corrisponde ai filtri.</p>}
        <MoreRows shown={table.limit} total={table.filtered.length} unit={unit} onMore={table.more} onLess={table.less} />
    </>
}

export default function DataTable<T>({ rows, columns, ...props }: {
    rows: T[]
    columns: Column<T>[]
    rowKey: (row: T) => string
    unit?: string
    empty?: ReactNode
    rowExtra?: (row: T) => ReactNode
    lead?: { header: ReactNode, cell: (row: T) => ReactNode }
}) {
    const table = useDataTable(rows, columns)
    return <DataTableView table={table} {...props} />
}
