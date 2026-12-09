'use client'
import { Dispatch, ReactNode, SetStateAction, useEffect, useRef, useState } from 'react'
import { ChevronDown, Eye, EyeOff, X } from 'lucide-react'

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
export function ColumnHeader({ header, sortDirection, onSort, filter, onFilter, filterOpen, onToggleFilter, onHide, className }: {
    header: string
    sortDirection?: number
    onSort: () => void
    filter: string
    onFilter: (value: string) => void
    filterOpen: boolean
    onToggleFilter: () => void
    // Absent: the column cannot be hidden.
    onHide?: () => void
    className?: string
}) {
    const isFiltered = !!filter
    const clear = () => { onFilter(''); if (filterOpen) onToggleFilter() }
    // The icons take no width: they show over the header on mouse over. Only
    // the active ones (sort direction, filter) stay next to the title.
    return <th className={['column-header', className].filter(Boolean).join(' ')} style={{ position: 'relative' }}>
        <span className="flex items-center justify-center gap-1">
            <span>{header}</span>
            {sortDirection !== undefined && <SheetsSortIcon direction={sortDirection} />}
            {isFiltered && <FilterIcon active />}
        </span>
        <span className="column-icons items-center gap-1">
            <span style={{ cursor: 'pointer' }} title="Ordina" onClick={onSort}>
                <SheetsSortIcon direction={sortDirection} />
            </span>
            <span style={{ cursor: 'pointer' }} title="Filtra" onClick={onToggleFilter}>
                <FilterIcon active={isFiltered} />
            </span>
            {onHide && <span style={{ cursor: 'pointer' }} title="Nascondi la colonna" onClick={onHide}>
                <EyeOff size={16} color="#888" />
            </span>}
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

// A single button «3 colonne nascoste ▾» opening the list of the hidden
// columns: a click on one shows it again. Nothing when no column is hidden.
export function HiddenColumns<T>({ table }: { table: DataTableState<T> }) {
    const [open, setOpen] = useState(false)
    const ref = useRef<HTMLSpanElement>(null)
    useEffect(() => {
        if (!open) return
        const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
        const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
        document.addEventListener('mousedown', close)
        document.addEventListener('keydown', escape)
        return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', escape) }
    }, [open])
    const hidden = table.columns.filter(c => table.hidden.includes(c.key))
    if (!hidden.length) return null
    return <span ref={ref} className="relative inline-block text-sm">
        <button className="inline-flex items-center gap-1 px-2 py-0.5 border rounded text-gray-700 hover:bg-gray-100"
            aria-expanded={open} onClick={() => setOpen(o => !o)}>
            <EyeOff size={14} /> {hidden.length === 1 ? '1 colonna nascosta' : `${hidden.length} colonne nascoste`} <ChevronDown size={14} />
        </button>
        {open && <div className="absolute left-0 z-10 mt-1 min-w-48 p-1 border rounded shadow" style={{ backgroundColor: 'var(--background)' }}>
            {hidden.map(column => <button key={column.key} className="flex w-full items-center gap-2 px-2 py-1 text-left rounded hover:bg-gray-100"
                title="Mostra la colonna" onClick={() => { table.show(column.key); if (hidden.length === 1) setOpen(false) }}>
                <Eye size={14} /> {column.header}
            </button>)}
            {hidden.length > 1 && <button className="w-full px-2 py-1 mt-1 border-t text-left underline"
                onClick={() => { table.showAll(); setOpen(false) }}>mostra tutte</button>}
        </div>}
    </span>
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
    // false: the column cannot be hidden.
    hideable?: boolean
}

export const INITIAL_ROWS = 20

type Filters = Record<string, string>

// Hidden columns remembered in this browser, per table (storageKey); the
// defaults until the user changes them.
function useStoredList(storageKey: string | undefined, defaults: string[]): [string[], Dispatch<SetStateAction<string[]>>] {
    const key = storageKey && `olifogli.hiddenColumns.${storageKey}`
    const [list, setList] = useState<string[]>(() => {
        if (!key || typeof window === 'undefined') return defaults
        try {
            const stored = window.localStorage.getItem(key)
            if (stored === null) return defaults
            const value = JSON.parse(stored)
            return Array.isArray(value) ? value.filter(v => typeof v === 'string') : defaults
        } catch { return defaults }
    })
    const set: Dispatch<SetStateAction<string[]>> = next => setList(current => {
        const value = typeof next === 'function' ? next(current) : next
        if (key) try { window.localStorage.setItem(key, JSON.stringify(value)) } catch { /* private mode */ }
        return value
    })
    return [list, set]
}

export function useDataTable<T>(rows: T[], columns: Column<T>[], controlled: {
    sort?: [SortState, Dispatch<SetStateAction<SortState>>]
    filters?: [Filters, Dispatch<SetStateAction<Filters>>]
    hidden?: [string[], Dispatch<SetStateAction<string[]>>]
    // Remembers the hidden columns in this browser (when not controlled).
    storageKey?: string
    // Columns hidden until the user shows them.
    defaultHidden?: string[]
} = {}) {
    const ownSort = useState<SortState>(null)
    const ownFilters = useState<Filters>({})
    const ownHidden = useStoredList(controlled.hidden ? undefined : controlled.storageKey, controlled.defaultHidden ?? [])
    const [sort, setSort] = controlled.sort ?? ownSort
    const [filters, setFilters] = controlled.filters ?? ownFilters
    const [hidden, setHidden] = controlled.hidden ?? ownHidden
    const [filterOpen, setFilterOpen] = useState<string | null>(null)
    const [limit, setLimit] = useState(INITIAL_ROWS)
    // Hiding a column drops its filter and sort: the table must not stay
    // filtered or sorted by something that cannot be seen.
    const hide = (key: string) => {
        setHidden(h => h.includes(key) ? h : [...h, key])
        if (filters[key]) setFilters(f => ({ ...f, [key]: '' }))
        if (sort?.field === key) setSort(null)
        if (filterOpen === key) setFilterOpen(null)
    }

    let filtered = rows
    for (const column of columns) {
        const filter = filters[column.key]?.toLowerCase()
        if (filter) filtered = filtered.filter(row => String(column.value(row) ?? '').toLowerCase().includes(filter))
    }
    const sortColumn = sort && columns.find(c => c.key === sort.field)
    if (sort && sortColumn) filtered = [...filtered].sort((a, b) => compareValues(sortColumn.value(a), sortColumn.value(b)) * sort.direction)

    return {
        rows, columns, filtered, shown: filtered.slice(0, limit), limit, hidden,
        visibleColumns: columns.filter(c => !hidden.includes(c.key)),
        show: (key: string) => setHidden(h => h.filter(k => k !== key)),
        showAll: () => setHidden([]),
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
            onHide: column.hideable === false ? undefined : () => hide(column.key),
        }),
    }
}

export type DataTableState<T> = ReturnType<typeof useDataTable<T>>

function cellClass<T>(column: Column<T>, row: T) {
    const className = typeof column.className === 'function' ? column.className(row) : column.className
    return [className, column.long && 'long'].filter(Boolean).join(' ') || undefined
}

// A cell that, with `highlight`, flashes when its value changes (a live
// update), then fades back (td.cell-changed in globals.css). Not on the first
// render: rows that appear, or come back after a filter, do not flash.
function Cell({ value, className, highlight, children }: {
    value: unknown, className?: string, highlight?: boolean, children: ReactNode
}) {
    const ref = useRef<HTMLTableCellElement>(null)
    const previous = useRef(value)
    useEffect(() => {
        if (Object.is(previous.current, value)) return
        previous.current = value
        const td = ref.current
        if (!highlight || !td) return
        // Restarts the animation if the cell was already fading.
        td.classList.remove('cell-changed')
        void td.offsetWidth
        td.classList.add('cell-changed')
    }, [value, highlight])
    return <td ref={ref} className={className}>{children}</td>
}

export function DataTableView<T>({ table, rowKey, unit = 'righe', empty, rowExtra, lead, hiddenColumnsAbove = true, className, highlightChanges }: {
    table: DataTableState<T>
    rowKey: (row: T) => string
    // Plural noun of the rows, masculine: «12 / 340 download mostrati».
    unit?: string
    empty?: ReactNode
    // Cells appended to a row, outside the columns.
    rowExtra?: (row: T) => ReactNode
    // A first column outside the sortable ones (e.g. selection checkboxes).
    lead?: { header: ReactNode, cell: (row: T) => ReactNode }
    // false: the caller shows <HiddenColumns> elsewhere (e.g. next to its filters).
    hiddenColumnsAbove?: boolean
    // Class of the <table>, for styles of a single table (globals.css).
    className?: string
    // Cells whose value changes (live updates) flash for a few seconds.
    highlightChanges?: boolean
}) {
    if (!table.rows.length) return <>{empty ?? null}</>
    return <>
        {hiddenColumnsAbove && table.hidden.length > 0 && <div className="mb-1"><HiddenColumns table={table} /></div>}
        <table className={className}>
            <thead><tr>{lead && <th>{lead.header}</th>}{table.visibleColumns.map(column => column.sortable === false
                ? <th key={column.key} className={column.long ? 'long' : undefined}>{column.headerContent ?? column.header}</th>
                : <ColumnHeader key={column.key} {...table.headerProps(column)} />)}</tr></thead>
            <tbody>{table.shown.map(row => <tr key={rowKey(row)}>
                {lead && <td>{lead.cell(row)}</td>}
                {table.visibleColumns.map(column => <Cell key={column.key} className={cellClass(column, row)}
                    value={column.value(row)} highlight={highlightChanges}>
                    {column.render ? column.render(row) : column.value(row) ?? ''}
                </Cell>)}
                {rowExtra?.(row)}
            </tr>)}</tbody>
        </table>
        {!table.filtered.length && <p className="text-gray-600">Nessuna riga corrisponde ai filtri.</p>}
        <MoreRows shown={table.limit} total={table.filtered.length} unit={unit} onMore={table.more} onLess={table.less} />
    </>
}

export default function DataTable<T>({ rows, columns, storageKey, ...props }: {
    rows: T[]
    columns: Column<T>[]
    // Remembers the hidden columns in this browser.
    storageKey?: string
    rowKey: (row: T) => string
    unit?: string
    empty?: ReactNode
    rowExtra?: (row: T) => ReactNode
    lead?: { header: ReactNode, cell: (row: T) => ReactNode }
}) {
    const table = useDataTable(rows, columns, { storageKey })
    return <DataTableView table={table} {...props} />
}
