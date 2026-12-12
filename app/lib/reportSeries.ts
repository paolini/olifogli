// Colori delle serie nei report del raccoglitore: la prima mantiene il blu
// dei grafici a serie singola.
export const SERIES_COLORS = ['#3b82f6', '#f97316', '#8b5cf6', '#14b8a6', '#ec4899', '#eab308', '#64748b', '#84cc16']

export function seriesColor(index: number): string {
    return SERIES_COLORS[index % SERIES_COLORS.length]
}

export const STATO_LABELS: Record<string, string> = {
    open: 'Aperti',
    closed_not_locked: 'Chiusi',
    locked: 'Finalizzati',
    closed_or_locked: 'Chiusi o finalizzati',
}

export type SeriesFilterValues = {
    distrettoFilter: string,
    statoFilter: string,
    macroareaFilter: string,
    indirizzoFilter: string,
    classYearFilter: string,
}

// Etichetta della serie ricavata dai filtri attivi, ad esempio «Pisa · LS · 2° anno».
// `classYear` è falso nei report che non filtrano per anno di corso.
export function seriesLabel(filter: SeriesFilterValues, { classYear = true } = {}): string {
    const parts = [
        filter.distrettoFilter,
        filter.macroareaFilter,
        filter.indirizzoFilter,
        classYear && filter.classYearFilter && `${filter.classYearFilter}° anno`,
        filter.statoFilter && (STATO_LABELS[filter.statoFilter] || filter.statoFilter).toLowerCase(),
    ].filter(Boolean)
    return parts.length ? parts.join(' · ') : 'Tutti'
}

// Etichette di tutte le serie: due serie con gli stessi filtri si distinguono
// con il numero.
export function seriesLabels(filters: SeriesFilterValues[], options: { classYear?: boolean } = {}): string[] {
    const labels = filters.map(filter => seriesLabel(filter, options))
    return labels.map((label, index) => labels.indexOf(label) !== labels.lastIndexOf(label) ? `${label} (serie ${index + 1})` : label)
}

// Mette insieme i report delle serie schema per schema: per ogni schema
// presente in almeno una serie, `reports[i]` è il report della serie `i`, o
// `undefined` se quella serie non ha dati per lo schema.
export function groupBySchema<Report extends { schema: string }>(seriesReports: Report[][]): { schema: string, reports: (Report | undefined)[] }[] {
    const schemas: string[] = []
    for (const reports of seriesReports) for (const report of reports) if (!schemas.includes(report.schema)) schemas.push(report.schema)
    return schemas.map(schema => ({ schema, reports: seriesReports.map(reports => reports.find(r => r.schema === schema)) }))
}
