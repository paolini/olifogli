import { useEffect, useRef, useState, type SetStateAction } from 'react';
import { useSearchParams, usePathname, useRouter } from 'next/navigation';
import type { SheetsFilterState } from './SheetsFilter';

type Sort = { field: string, direction: number } | null;
type ColumnFilters = Record<string, string>;

const COLUMN_FILTER_PREFIX = 'columnFilter_';
// Attesa prima di scrivere i filtri per colonna nell'URL mentre si digita.
const COLUMN_FILTERS_DEBOUNCE_MS = 300;

// Filtri che ogni serie sceglie per conto suo; schema e prova sono comuni.
export const SERIES_FILTER_KEYS = ['distrettoFilter', 'statoFilter', 'macroareaFilter', 'indirizzoFilter', 'classYearFilter'] as const;
type SeriesFilterKey = typeof SERIES_FILTER_KEYS[number];
// Numero di serie; assente vuol dire una sola. Serve perché una serie con
// tutti i filtri vuoti non lascia altri parametri nell'URL.
const SERIES_PARAM = 'series';

// La prima serie usa i parametri di sempre, le altre `s2_…`, `s3_…`.
export function seriesParam(index: number, key: SeriesFilterKey): string {
    return index === 0 ? key : `s${index + 1}_${key}`;
}

export function readSeriesCount(params: URLSearchParams): number {
    const count = Number.parseInt(params.get(SERIES_PARAM) || '', 10);
    return Number.isFinite(count) && count > 1 ? count : 1;
}

function setSeriesCount(params: URLSearchParams, count: number) {
    if (count > 1) params.set(SERIES_PARAM, String(count)); else params.delete(SERIES_PARAM);
}

function setOrDelete(params: URLSearchParams, key: string, value: string | null) {
    if (value) params.set(key, value); else params.delete(key);
}

// Aggiunge in fondo una serie con gli stessi filtri della prima.
export function addSeriesParams(params: URLSearchParams) {
    const count = readSeriesCount(params);
    for (const key of SERIES_FILTER_KEYS) setOrDelete(params, seriesParam(count, key), params.get(seriesParam(0, key)));
    setSeriesCount(params, count + 1);
}

// Toglie la serie `index` e rinumera le successive: togliendo la prima, la
// seconda passa ai parametri senza prefisso. L'ultima serie rimasta non si toglie.
export function removeSeriesParams(params: URLSearchParams, index: number) {
    const count = readSeriesCount(params);
    if (count < 2 || index < 0 || index >= count) return;
    for (let i = index; i < count; i++) {
        for (const key of SERIES_FILTER_KEYS) {
            setOrDelete(params, seriesParam(i, key), i + 1 < count ? params.get(seriesParam(i + 1, key)) : null);
        }
    }
    setSeriesCount(params, count - 1);
}

function readColumnFilters(params: URLSearchParams): ColumnFilters {
    return Object.fromEntries(Array.from(params.entries())
        .filter(([key]) => key.startsWith(COLUMN_FILTER_PREFIX))
        .map(([key, value]) => [key.slice(COLUMN_FILTER_PREFIX.length), value]));
}

function columnFiltersKey(filters: ColumnFilters): string {
    return JSON.stringify(Object.entries(filters).filter(([, value]) => value).sort());
}

export function useSheetsFilterWithQuerystring() {
    const searchParams = useSearchParams();
    const pathname = usePathname();
    const router = useRouter();

    // Read directly from the URL; mounting a tab must never rewrite its URL.
    const schemaFilter = searchParams.get('schemaFilter') || '';
    const provaFilter = searchParams.get('provaFilter') || '';
    const sortField = searchParams.get('sortField');
    const sort: Sort = sortField ? { field: sortField, direction: Number(searchParams.get('sortDirection') || 1) } : null;
    const urlColumnFilters = readColumnFilters(searchParams);
    const urlColumnFiltersKey = columnFiltersKey(urlColumnFilters);

    // While typing, column filters live in a local draft: the URL is updated
    // asynchronously, so reading the input value from it would drop keystrokes.
    // `flushedFrom` is the URL key when the draft was written to the URL: once
    // the URL changes from it (our write, or a navigation) the URL wins again.
    const [draft, setDraft] = useState<{ values: ColumnFilters, flushedFrom: string | null } | null>(null);
    if (draft && draft.flushedFrom !== null && draft.flushedFrom !== urlColumnFiltersKey) setDraft(null);
    const columnFilters = draft?.values ?? urlColumnFilters;
    const flushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => () => { if (flushTimer.current) clearTimeout(flushTimer.current); }, []);
    // The debounced write must start from the latest URL: other parameters may
    // have changed while the user was typing.
    const latestSearchParams = useRef(searchParams);
    useEffect(() => { latestSearchParams.current = searchParams; }, [searchParams]);

    function replaceQuery(current: URLSearchParams, change: (params: URLSearchParams) => void) {
        const params = new URLSearchParams(current.toString());
        change(params);
        if (params.toString() === current.toString()) return;
        router.replace(`${pathname}${params.size ? '?' + params.toString() : ''}`, { scroll: false });
    }

    function updateQuery(change: (params: URLSearchParams) => void) {
        replaceQuery(searchParams, change);
    }

    function setFilter(key: string, current: string, next: SetStateAction<string>) {
        const value = typeof next === 'function' ? next(current) : next;
        updateQuery(params => { if (value) params.set(key, value); else params.delete(key); });
    }

    function setColumnFilters(next: SetStateAction<ColumnFilters>) {
        const values = typeof next === 'function' ? next(columnFilters) : next;
        setDraft({ values, flushedFrom: null });
        if (flushTimer.current) clearTimeout(flushTimer.current);
        flushTimer.current = setTimeout(() => {
            flushTimer.current = null;
            const current = latestSearchParams.current;
            const currentKey = columnFiltersKey(readColumnFilters(current));
            if (currentKey === columnFiltersKey(values)) {
                setDraft(null);
                return;
            }
            setDraft({ values, flushedFrom: currentKey });
            replaceQuery(current, params => {
                for (const key of Array.from(params.keys())) if (key.startsWith(COLUMN_FILTER_PREFIX)) params.delete(key);
                for (const [key, value] of Object.entries(values)) if (value) params.set(`${COLUMN_FILTER_PREFIX}${key}`, value);
            });
        }, COLUMN_FILTERS_DEBOUNCE_MS);
    }

    function setSort(next: SetStateAction<Sort>) {
        const value = typeof next === 'function' ? next(sort) : next;
        updateQuery(params => {
            if (value?.field) {
                params.set('sortField', value.field);
                params.set('sortDirection', String(value.direction));
            } else {
                params.delete('sortField');
                params.delete('sortDirection');
            }
        });
    }

    function seriesFilterState(index: number): SheetsFilterState {
        const value = (key: SeriesFilterKey) => searchParams.get(seriesParam(index, key)) || '';
        const setter = (key: SeriesFilterKey) => (next: SetStateAction<string>) => setFilter(seriesParam(index, key), value(key), next);
        return {
            schemaFilter,
            setSchemaFilter: (next: SetStateAction<string>) => setFilter('schemaFilter', schemaFilter, next),
            provaFilter,
            setProvaFilter: (next: SetStateAction<string>) => setFilter('provaFilter', provaFilter, next),
            distrettoFilter: value('distrettoFilter'),
            setDistrettoFilter: setter('distrettoFilter'),
            statoFilter: value('statoFilter'),
            setStatoFilter: setter('statoFilter'),
            macroareaFilter: value('macroareaFilter'),
            setMacroareaFilter: setter('macroareaFilter'),
            indirizzoFilter: value('indirizzoFilter'),
            setIndirizzoFilter: setter('indirizzoFilter'),
            classYearFilter: value('classYearFilter'),
            setClassYearFilter: setter('classYearFilter'),
        };
    }

    // Le serie da confrontare; la prima, con i filtri comuni, è `filterState`
    // e la usano da sola i componenti che non confrontano serie.
    const series = Array.from({ length: readSeriesCount(searchParams) }, (_, index) => seriesFilterState(index));
    const filterState = series[0];
    const seriesControls = {
        series,
        addSeries: () => updateQuery(addSeriesParams),
        removeSeries: (index: number) => updateQuery(params => removeSeriesParams(params, index)),
    };

    return { filterState, seriesControls, columnFilters, setColumnFilters, sort, setSort };
}
