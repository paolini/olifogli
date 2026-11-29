import { ObjectId } from 'mongodb'
import type { Data, Row, RowHistoryEntry } from './models'
import type { Field } from './schema/fields'

// Row history (`row_history`, docs/architettura.md): a snapshot of the row is
// stored when it is deleted, or when a change overwrites or clears a value that
// was already entered. Filling empty cells and recomputed values (score,
// corrections attached to answers) do not create snapshots.

export function rowHistoryEntry(row: Row, reason: RowHistoryEntry['reason'], at: Date, by: string): RowHistoryEntry {
    const { _id, ...fields } = row
    return { ...fields, _id: new ObjectId(), rowId: _id, reason, at, by }
}

export function overwritesData(fields: Field[] | undefined, previous: Data | undefined, next: Data | undefined): boolean {
    const byName = new Map((fields ?? []).map(field => [field.name, field]))
    return Object.entries(previous ?? {}).some(([name, value]) => {
        if (!value) return false
        const field = byName.get(name)
        if (field && !field.editable) return false
        // Compare the values as the user sees and edits them.
        const shown = (v: string) => field ? field.display(v, v, false).value : v
        return shown(value) !== shown(next?.[name] ?? '')
    })
}
