import type { Data, Row } from './models'

// An empty row has no non-blank value. Encryption keeps the initials of the
// sensitive fields in `data`, so it does not change whether a row is empty.
export function isEmptyRowData(data: Data | null | undefined): boolean {
    return Object.values(data ?? {}).every(value => !value?.trim())
}

// Contributions of a row to the denormalized counters of its sheet.
// Empty rows are counted in nRows and nEmptyRows, never in nValidRows.
export function rowCounters(row: Pick<Row, 'data' | 'error' | 'anomalies' | 'olimanager'>) {
    const empty = isEmptyRowData(row.data)
    return {
        nRows: 1,
        nValidRows: !row.error && !empty ? 1 : 0,
        nEmptyRows: empty ? 1 : 0,
        nSyncedRows: row.olimanager?.resultsUpdatedOn ? 1 : 0,
        anomalies: row.anomalies || 0,
    }
}

export type RowCounters = ReturnType<typeof rowCounters>

export function zeroCounters(): RowCounters {
    return { nRows: 0, nValidRows: 0, nEmptyRows: 0, nSyncedRows: 0, anomalies: 0 }
}

// Adds sign × counters to total (a counters object or a sheet), in place.
export function addCounters<T extends RowCounters>(total: T, counters: RowCounters, sign: 1 | -1 = 1): T {
    for (const key of Object.keys(counters) as (keyof RowCounters)[]) total[key] = (total[key] ?? 0) + sign * counters[key] as T[keyof RowCounters]
    return total
}

// Difference of the counters of a row after and before a change.
export function counterDelta(before: Parameters<typeof rowCounters>[0], after: Parameters<typeof rowCounters>[0]): RowCounters {
    return addCounters(addCounters(zeroCounters(), rowCounters(after)), rowCounters(before), -1)
}

// MongoDB $group accumulators computing the same counters from the rows
// (recountSheet; scripts/consistency-check.js repeats them).
const EMPTY_ROW_EXPR = { $allElementsTrue: [{ $map: {
    input: { $objectToArray: { $ifNull: ['$data', {}] } },
    in: { $eq: [{ $trim: { input: { $toString: { $ifNull: ['$$this.v', ''] } } } }, ''] },
} }] }

export const COUNTER_ACCUMULATORS = {
    nRows: { $sum: 1 },
    nValidRows: { $sum: { $cond: [{ $and: [{ $eq: [{ $ifNull: ['$error', ''] }, ''] }, { $not: [EMPTY_ROW_EXPR] }] }, 1, 0] } },
    nEmptyRows: { $sum: { $cond: [EMPTY_ROW_EXPR, 1, 0] } },
    nSyncedRows: { $sum: { $cond: [{ $ifNull: ['$olimanager.resultsUpdatedOn', false] }, 1, 0] } },
    anomalies: { $sum: { $ifNull: ['$anomalies', 0] } },
}

// The rows shown as «righe» in the UI: the empty ones are counted apart.
export function nonEmptyRows(sheet: { nRows: number, nEmptyRows?: number | null }): number {
    return sheet.nRows - (sheet.nEmptyRows ?? 0)
}
