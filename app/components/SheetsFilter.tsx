import { Dispatch, SetStateAction } from "react"
import { GetSheetsQuery, Maybe, SheetState } from "../graphql/generated"
import { schemas } from "../lib/schema"
import { pluralize } from "../lib/util"
import { nonEmptyRows } from "../lib/rowCounters"
import { classifySchoolCode, sheetSchoolCode, MACROAREE, INDIRIZZI, Macroarea, Indirizzo } from "../lib/schoolCode"
import { STATO_LABELS, seriesColor, seriesLabels } from "../lib/reportSeries"

export type SheetsFilterState = {
    schemaFilter: string,
    setSchemaFilter: Dispatch<SetStateAction<string>>,
    distrettoFilter: string,
    setDistrettoFilter: Dispatch<SetStateAction<string>>,
    statoFilter: string,
    setStatoFilter: Dispatch<SetStateAction<string>>,
    // Ricavati dal codice meccanografico della scuola (app/lib/schoolCode.ts).
    macroareaFilter: string,
    setMacroareaFilter: Dispatch<SetStateAction<string>>,
    indirizzoFilter: string,
    setIndirizzoFilter: Dispatch<SetStateAction<string>>,
    // Filtra le righe, non i fogli: lo applicano solo i report che lo supportano.
    classYearFilter: string,
    setClassYearFilter: Dispatch<SetStateAction<string>>,
    // Anche questo filtra le righe: '' prove ordinarie, 'riserva' prove di riserva.
    provaFilter: string,
    setProvaFilter: Dispatch<SetStateAction<string>>,
}

// Variabili comuni alle query dei report del raccoglitore.
export function reportFilterVariables(filterState: SheetsFilterState) {
    return {
        schema: filterState.schemaFilter || null,
        commonData: filterState.distrettoFilter ? { Distretto: filterState.distrettoFilter } : null,
        state: (filterState.statoFilter as SheetState) || null,
        macroarea: filterState.macroareaFilter || null,
        indirizzo: filterState.indirizzoFilter || null,
    }
}

export interface FilterSheetsSheet {
    name?: string|null;
    schema: string;
    commonData?: Maybe<Record<string, unknown>>;
    closed?: boolean|null;
    locked?: boolean|null;
}

export function filterSheets<Sheet extends FilterSheetsSheet>(filterState: SheetsFilterState, sheets: Sheet[]): Sheet[] {
    const { schemaFilter, distrettoFilter, statoFilter, macroareaFilter, indirizzoFilter } = filterState

    if (schemaFilter) {
        sheets = sheets.filter(s => s.schema === schemaFilter);
    }
    if (distrettoFilter) {
        sheets = sheets.filter(s => s.commonData?.Distretto === distrettoFilter);
    }
    if (statoFilter) {
        sheets = sheets.filter(s => {
            if (statoFilter === 'open') return !s.closed && !s.locked;
            if (statoFilter === 'closed_or_locked') return s.closed || s.locked;
            if (statoFilter === 'closed_not_locked') return s.closed && !s.locked;
            if (statoFilter === 'locked') return s.locked;
            return true;
        });
    }
    if (macroareaFilter || indirizzoFilter) {
        sheets = sheets.filter(s => {
            const school = classifySchoolCode(sheetSchoolCode(s))
            return (!macroareaFilter || school.macroarea === macroareaFilter)
                && (!indirizzoFilter || school.indirizzo === indirizzoFilter)
        })
    }
    return sheets
}

// Variabili dei report che separano prove ordinarie e di riserva.
export function reportRowFilterVariables(filterState: SheetsFilterState) {
    return {
        classYear: filterState.classYearFilter || null,
        reserve: filterState.provaFilter === 'riserva',
    }
}

export type SeriesControls = {
    series: SheetsFilterState[],
    addSeries: () => void,
    removeSeries: (index: number) => void,
}

const SELECT_CLASS = "border rounded px-2 py-1"

export default function SheetsFilter({ filterState, sheets, filteredSheets, showClassYear = false, showProva = false, seriesControls }: {
    filterState: SheetsFilterState,
    sheets: GetSheetsQuery['sheets'],
    filteredSheets: GetSheetsQuery['sheets'],
    showClassYear?: boolean,
    // Il selettore compare solo se uno schema dei fogli ha prove di riserva.
    showProva?: boolean,
    // Nei report che confrontano serie: una riga di filtri per serie e il
    // pulsante per aggiungerne. `filterState` è la prima serie.
    seriesControls?: SeriesControls,
}) {
    const { schemaFilter, setSchemaFilter, provaFilter, setProvaFilter } = filterState
    const hasReserve = sheets.some(s => {
        const schema = schemas[s.schema] as { reserve_variant_years?: string[] } | undefined
        return !!schema?.reserve_variant_years?.length
    })

    // Calcola gli schemi unici presenti nei fogli
    const availableSchemas = Array.from(new Set(sheets.map(s => s.schema)))
        .sort()

    const commonFilters = <>
        <select value={schemaFilter} onChange={e => setSchemaFilter(e.target.value)} className={SELECT_CLASS}>
            <option value="">Tutti gli schemi</option>
            {availableSchemas.map(schemaKey => (
                <option key={schemaKey} value={schemaKey}>
                    {schemas[schemaKey]?.header || schemaKey}
                </option>
            ))}
        </select>
        {showProva && (hasReserve || !!provaFilter) &&
            <select value={provaFilter} onChange={e => setProvaFilter(e.target.value)} className={SELECT_CLASS}>
                <option value="">Prove ordinarie</option>
                <option value="riserva">Prove di riserva</option>
            </select>
        }
    </>
    const addButton = seriesControls &&
        <button type="button" onClick={seriesControls.addSeries} className="border rounded px-2 py-1 hover:bg-gray-100"
            title="Aggiunge una serie da confrontare, con gli stessi filtri della prima">
            + Aggiungi serie
        </button>

    // Una sola serie: i filtri restano su una riga, come nei report senza confronto.
    if (!seriesControls || seriesControls.series.length < 2) {
        return <div className="mb-2 flex flex-wrap items-center gap-3">
            {commonFilters}
            <SeriesFilters filterState={filterState} sheets={sheets} filteredSheets={filteredSheets} showClassYear={showClassYear} />
            {addButton}
        </div>
    }

    const labels = seriesLabels(seriesControls.series, { classYear: showClassYear })
    return <div className="mb-2 space-y-2">
        <div className="flex flex-wrap items-center gap-3">
            {commonFilters}
        </div>
        {seriesControls.series.map((series, index) =>
            <div key={index} className="flex flex-wrap items-center gap-3">
                <span className="inline-block w-4 h-4 rounded" style={{ backgroundColor: seriesColor(index) }} title={labels[index]} />
                <span className="font-semibold">Serie {index + 1}</span>
                <SeriesFilters filterState={series} sheets={sheets}
                    filteredSheets={index === 0 ? filteredSheets : filterSheets(series, sheets)} showClassYear={showClassYear} />
                {index > 0 &&
                    <button type="button" onClick={() => seriesControls.removeSeries(index)} className="px-2 text-gray-600 hover:text-red-600"
                        title="Togli questa serie" aria-label={`Togli la serie ${index + 1}`}>
                        ×
                    </button>
                }
            </div>
        )}
        {addButton}
    </div>
}

// Filtri che ogni serie sceglie per conto suo, con il conteggio di fogli e righe.
function SeriesFilters({ filterState, sheets, filteredSheets, showClassYear }: {
    filterState: SheetsFilterState,
    sheets: GetSheetsQuery['sheets'],
    filteredSheets: GetSheetsQuery['sheets'],
    showClassYear: boolean,
}) {
    const {
        schemaFilter, distrettoFilter, setDistrettoFilter, statoFilter, setStatoFilter,
        macroareaFilter, setMacroareaFilter, indirizzoFilter, setIndirizzoFilter, classYearFilter, setClassYearFilter,
    } = filterState

    // Calcola i distretti unici presenti nei fogli
    const availableDistretti = Array.from(new Set(
        sheets
            .filter(s => s.commonData?.Distretto)
            .map(s => s.commonData!.Distretto as string)
    )).sort()

    // Macroaree e indirizzi delle scuole dei fogli: i filtri compaiono solo se
    // almeno un foglio ha un codice meccanografico riconosciuto.
    const schools = sheets.map(s => classifySchoolCode(sheetSchoolCode(s)))
    const availableMacroaree = (Object.keys(MACROAREE) as Macroarea[]).filter(m => schools.some(s => s.macroarea === m))
    const availableIndirizzi = (Object.keys(INDIRIZZI) as Indirizzo[]).filter(i => schools.some(s => s.indirizzo === i))
    const showSchoolFilters = availableMacroaree.length > 0 || !!macroareaFilter || !!indirizzoFilter

    // Calcola il totale delle righe
    const totalRows = sheets.reduce((sum, s) => sum + nonEmptyRows(s), 0)
    const filteredRows = filteredSheets.reduce((sum, s) => sum + nonEmptyRows(s), 0)

    return <>
        <select value={distrettoFilter} onChange={e => setDistrettoFilter(e.target.value)} className={SELECT_CLASS}>
            <option value="">Tutti i distretti</option>
            {availableDistretti.map(distretto => (
                <option key={distretto} value={distretto}>
                    {distretto}
                </option>
            ))}
        </select>
        <select value={statoFilter} onChange={e => setStatoFilter(e.target.value)} className={SELECT_CLASS}>
            <option value="">Aperti, chiusi o finalizzati</option>
            {Object.entries(STATO_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        {showSchoolFilters && <>
            <select value={macroareaFilter} onChange={e => setMacroareaFilter(e.target.value)} className={SELECT_CLASS}>
                <option value="">Tutte le macroaree</option>
                {availableMacroaree.map(m => <option key={m} value={m}>{m}: {MACROAREE[m]}</option>)}
            </select>
            <select value={indirizzoFilter} onChange={e => setIndirizzoFilter(e.target.value)} className={SELECT_CLASS}>
                <option value="">Tutti gli indirizzi</option>
                {availableIndirizzi.map(i => <option key={i} value={i}>{i}: {INDIRIZZI[i]}</option>)}
            </select>
        </>}
        {showClassYear &&
            <select value={classYearFilter} onChange={e => setClassYearFilter(e.target.value)} className={SELECT_CLASS}>
                <option value="">Tutti gli anni di corso</option>
                {['1', '2', '3', '4', '5'].map(y => <option key={y} value={y}>{y}° anno</option>)}
            </select>
        }
        <span>{pluralize(filteredSheets.length, "foglio", "fogli")} con {pluralize(filteredRows, "riga", "righe")} {(schemaFilter || distrettoFilter || statoFilter || macroareaFilter || indirizzoFilter) && ` (su ${sheets.length} fogli e ${totalRows} righe)`}</span>
    </>
}
