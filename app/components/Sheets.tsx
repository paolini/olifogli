import React, { useState, type Dispatch, type SetStateAction } from 'react';
import { ObjectId } from 'bson';

import Button, { LinkButton } from './Button'
import { DataTableView, useDataTable, type Column, type SortState } from './DataTable'
import Error from '@/app/components/Error'
import { schemas } from '../lib/schema'
import { gql } from '@apollo/client'
import { Sheet, useDeleteSheetsMutation, useRequestOlimanagerCheckMutation, useRequestOlimanagerMatchMutation, GetSheetsQuery, useRequestOlimanagerResultsMutation, useOlimanagerUpdateExtraFieldsMutation } from '../graphql/generated';
import { useMutation } from '@apollo/client';
import SchoolSheetsCreation from './SheetsCreation';
import { useRouter } from 'next/navigation';
import { Lock, Archive, Unlock, X, TriangleAlert } from 'lucide-react';
import MDEditor from '@uiw/react-md-editor';
import SheetsFilter, { filterSheets } from './SheetsFilter';
import { myTimestamp, pluralize } from '../lib/util';
import { useSheetsFilterWithQuerystring } from './SheetsFilterQuery';
import { csvBlob, unparseCsv } from '../lib/csv'
import { SHEET_CONTEST_KEY } from '../lib/olimanagerVenueSheetConfig'
import { nonEmptyRows } from '../lib/rowCounters'

const DELETE_WORKBOOK = gql`
    mutation DeleteWorkbook($_id: ObjectId!) {
        deleteWorkbook(_id: $_id)
    }
`

const VALIDATE_ROWS = gql`
    mutation ValidateRows($sheetId: ObjectId!) {
        validateRows(sheetId: $sheetId)
    }
`

const UPDATE_SHEETS = gql`
    mutation UpdateSheets($sheets: [UpdateSheetInput!]!) {
        updateSheets(sheets: $sheets)
    }
`

const UPDATE_SHEET_PERMISSIONS = gql`
    mutation UpdateSheetPermissions($_id: ObjectId!, $permissions: [PermissionInput!]) {
        updateSheet(_id: $_id, permissions: $permissions)
    }
`

const CRYPT_SHEETS = gql`
    mutation CryptSheets($sheetIds: [ObjectId!]!, $password: String!) {
        cryptSheets(sheetIds: $sheetIds, password: $password)
    }
`

const DECRYPT_SHEETS = gql`
    mutation DecryptSheets($sheetIds: [ObjectId!]!, $password: String!) {
        decryptSheets(sheetIds: $sheetIds, password: $password)
    }
`

// Columns hidden until the user shows them (name, counters, configuration).
const DEFAULT_HIDDEN_COLUMNS = ['__name', SHEET_CONTEST_KEY, '##anomalies', '##nScanJobs', '##nScanSheetJobs', '##nSyncedRows', '##nOlimanagerErrors', '__updatedAt']

// Fino a questo numero di fogli l'elenco non mostra la barra dei filtri.
const COMPACT_MAX_SHEETS = 10

export default function Sheets({ sheets, profile, workbookId, refetch, adminActions }: { 
    sheets: GetSheetsQuery['sheets'], 
    profile?: { isAdmin?: boolean|null, email?: string } | null,
    workbookId: ObjectId,
    refetch: () => void,
    adminActions?: React.ReactNode
}) {
    const [creationId, setCreationId] = useState<ObjectId|null>(null)
    const router = useRouter()
    const [deleteSheets, {loading: deletingSheets, error: deleteSheetsError }] = useDeleteSheetsMutation()
    const [deleteWorkbook, { loading: deletingWorkbook, error: deleteWorkbookError }] = useMutation(DELETE_WORKBOOK)
    const [validateRows, { loading: validatingRows, error: validateRowsError }] = useMutation(VALIDATE_ROWS)
    const [updateSheets, { loading: updatingSheets, error: updateSheetsError }] = useMutation(UPDATE_SHEETS)
    const [updateSheetSingle, { error: updateSheetError }] = useMutation(UPDATE_SHEET_PERMISSIONS)
    const [requestOlimanagerMatch, { loading: matchingOlimanager, error: matchOlimanagerError }] = useRequestOlimanagerMatchMutation({ refetchQueries: ['OlimanagerJobs'] })
    const [requestOlimanagerCheck, { loading: checkingOlimanager, error: checkOlimanagerError }] = useRequestOlimanagerCheckMutation({
        refetchQueries: ['OlimanagerJobs'],
    })
    const [requestOlimanagerResults, { loading: resultsLoading, error: resultsError }] = useRequestOlimanagerResultsMutation({ refetchQueries: ['OlimanagerJobs'] })
    const [olimanagerUpdateExtraFields, { loading: olimanagerUpdateExtraFieldsLoading, error: olimanagerUpdateExtraFieldsError}] = useOlimanagerUpdateExtraFieldsMutation()
    const [cryptSheetsMutation, { loading: cryptSheetsLoading, error: cryptSheetsError }] = useMutation(CRYPT_SHEETS, { refetchQueries: ['OlimanagerJobs'] })
    const [decryptSheetsMutation, { loading: decryptSheetsLoading, error: decryptSheetsError }] = useMutation(DECRYPT_SHEETS, { refetchQueries: ['OlimanagerJobs'] })
    const [selectedIds, setSelectedIds] = useState<string[]>([])
    const [lastClickedId, setLastClickedId] = useState<string|null>(null)
    const { filterState, columnFilters, setColumnFilters, sort, setSort } = useSheetsFilterWithQuerystring();
    // Modulo per le impostazioni in blocco aperto dal menu delle azioni.
    const [bulkPanel, setBulkPanel] = useState<'commonData'|'permission'|null>(null)

    type Sheet = GetSheetsQuery['sheets'][number]

    const allSheets: Sheet[] = sheets;
    // Con pochi fogli la barra dei filtri (e il download CSV) non compare:
    // solo il totale di fogli e righe. I filtri della barra, che non si
    // potrebbero togliere, non si applicano.
    const compact = sheets.length <= COMPACT_MAX_SHEETS
    // Filtri sopra la tabella (schema, stato, …); quelli per colonna li applica la tabella.
    const stateFilteredSheets = compact ? sheets : filterSheets(filterState, sheets);

    // Colonne dei dati comuni presenti nei fogli, più quelle con un filtro attivo.
    const columnsSet = new Set<string>()
    stateFilteredSheets.forEach(sheet => {
        Object.keys(sheet.commonData || {}).forEach(key => { if (key !== 'info') columnsSet.add(key) })
    })
    Object.keys(columnFilters).forEach(key => {
        if (columnFilters[key] && !key.startsWith('__') && !key.startsWith('##')) columnsSet.add(key)
    })
    const columns = Array.from(columnsSet)

    // Le chiavi delle colonne sono quelle già usate nell'URL (sortField,
    // columnFilter_…): "__campo" attributo del foglio, "##campo" attributo
    // numerico (al primo clic il più grande in cima), "campo" dato comune.
    const number = (key: string, header: string, value: (sheet: Sheet) => number | null | undefined): Column<Sheet> =>
        ({ key, header, value, descendingFirst: true })
    const stateOf = (sheet: Sheet) => sheet.locked ? 'finalizzato' : sheet.closed ? 'chiuso' : 'aperto'
    const tableColumns: Column<Sheet>[] = [
        { key: '_open', header: 'Azione', sortable: false, hideable: false, value: () => '',
            render: sheet => <LinkButton className="px-3" href={`/sheet/${sheet._id}`}>Apri</LinkButton> },
        { key: '__name', header: 'Nome', value: sheet => sheet.name, long: true },
        { key: '__schema', header: 'Schema', value: sheet => sheet.schema && schemas[sheet.schema]?.header || 'unknown schema', long: true },
        ...columns.map((header): Column<Sheet> => ({
            key: header, header: header.replace('_', ' '), value: sheet => sheet.commonData?.[header] ?? '',
            // Gli attributi dei fogli sono sempre a sinistra, intestazione compresa;
            // contatori, data e stato restano al centro. Le celle hanno la classe
            // attr-<attributo> (spazi sostituiti da _), per lo stile di singole
            // colonne in globals.css.
            long: true,
            className: `attr-${header.replace(/\s+/g, '_')}`,
        })),
        number('##nRows', 'righe', nonEmptyRows),
        number('##nValidRows', 'valide', sheet => sheet.nValidRows),
        number('##nEmptyRows', 'vuote', sheet => sheet.nEmptyRows),
        number('##anomalies', 'anomalie', sheet => sheet.anomalies),
        number('##nScanJobs', 'scansioni', sheet => sheet.nScanJobs),
        number('##nScanSheetJobs', 'scan sheets', sheet => sheet.nScanSheetJobs),
        ...(profile?.isAdmin ? [{ ...number('##nSyncedRows', 'sincronizzate', sheet => sheet.nSyncedRows), render: (sheet: Sheet) => sheet.nSyncedRows ?? '?' }] : []),
        // Rows whose last Olimanager transfer failed (red cloud in the sheet table).
        ...(profile?.isAdmin ? [{ ...number('##nOlimanagerErrors', 'errori o-s', sheet => sheet.nOlimanagerErrors),
            render: (sheet: Sheet) => sheet.nOlimanagerErrors == null ? '?'
                : sheet.nOlimanagerErrors > 0 ? <b className="text-red-700">{sheet.nOlimanagerErrors}</b> : 0 }] : []),
        { key: '__updatedAt', header: 'aggiornato', value: sheet => sheet.updatedAt ? new Date(sheet.updatedAt).getTime() : null,
            render: sheet => sheet.updatedAt ? myTimestamp(sheet.updatedAt) : '' },
        // Only the icon; the state in words is its tooltip, and what the filter matches.
        { key: '__stato', header: 'stato', value: stateOf, render: sheet => <span className="inline-flex" title={stateOf(sheet)} aria-label={stateOf(sheet)}>
            {sheet.locked
                ? <Lock size={16} className="text-red-600" />
                : sheet.closed
                    ? <Archive size={16} className="text-orange-500" />
                    : <Unlock size={16} className="text-green-600" />}
        </span> },
    ]
    const table = useDataTable(stateFilteredSheets, tableColumns, {
        sort: [sort as SortState, setSort as Dispatch<SetStateAction<SortState>>],
        filters: [columnFilters, setColumnFilters],
        storageKey: 'workbook.sheets',
        defaultHidden: DEFAULT_HIDDEN_COLUMNS,
    })
    const filteredSheets = table.filtered
    const displayedSheets = table.shown

    // Gestione selezione. La selezione sopravvive ai cambi di filtro: si può
    // selezionare con un filtro, cambiarlo e aggiungere altri fogli. Le azioni
    // agiscono su tutti i fogli selezionati, anche se non visibili; le conferme
    // segnalano quanti sono.
    const selectedIdSet = new Set(selectedIds)
    const selectedSheets = allSheets.filter(sheet => selectedIdSet.has(sheet._id.toString()))
    const selectedSheetIds = selectedSheets.map(sheet => sheet._id.toString())
    const displayedIdSet = new Set(displayedSheets.map(sheet => sheet._id.toString()))
    const hiddenSelectedCount = selectedSheetIds.filter(id => !displayedIdSet.has(id)).length
    const allSelected = filteredSheets.length > 0 && filteredSheets.every(s => selectedIdSet.has(s._id.toString()));
    const toggleAll = () => {
        const filteredIds = filteredSheets.map(s => s._id.toString())
        if (allSelected) setSelectedIds(prev => prev.filter(id => !filteredIds.includes(id)))
        else setSelectedIds(prev => Array.from(new Set([...prev, ...filteredIds])))
    }
    // removed old single-toggle helper (now handled in handleCheckboxClick)

    // Escludi colonne non desiderate/duplicate nella tabella dei fogli
    // colonne già calcolate sopra (columns)

    function downloadCSV() {
        const headers = ['Nome', 'Schema', ...columns, 'righe', 'valide', 'vuote', 'anomalie', 'scansioni', 'scan sheets'];
        if (profile?.isAdmin) headers.push('sincronizzate', 'errori o-s');
        headers.push('aggiornato', 'stato');

        const data = filteredSheets.map(sheet => ({
            'Nome': sheet.name,
            'Schema': sheet.schema && schemas[sheet.schema]?.header || 'unknown schema',
            ...Object.fromEntries(columns.map(col => [col, sheet.commonData?.[col] ?? ''])),
            'righe': nonEmptyRows(sheet),
            'valide': sheet.nValidRows,
            'vuote': sheet.nEmptyRows,
            'anomalie': sheet.anomalies,
            'scansioni': sheet.nScanJobs,
            'scan sheets': sheet.nScanSheetJobs,
            ...(profile?.isAdmin ? {'sincronizzate': sheet.nSyncedRows ?? '?', 'errori o-s': sheet.nOlimanagerErrors ?? '?'} : {}),
            'aggiornato': sheet.updatedAt ? myTimestamp(sheet.updatedAt) : '',
            'stato': sheet.locked ? 'finalizzato' : sheet.closed ? 'chiuso' : 'aperto'
        }));

        const csv = unparseCsv(data);
        const blob = csvBlob(csv);
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'sheets.csv';
        link.click();
    }

    const selectedSheetsActions: { key: string, label: string, disabled: boolean, run: () => void }[] = [
        { key: 'delete', label: 'Elimina', disabled: deletingSheets, run: deleteSelectedSheets },
        { key: 'validate', label: 'Rivalida', disabled: validatingRows, run: validateSelectedSheets },
        { key: 'lock', label: 'Finalizza', disabled: updatingSheets, run: lockSelectedSheets },
        { key: 'unlock', label: 'Sblocca', disabled: updatingSheets, run: unlockSelectedSheets },
        { key: 'olimanagerCheck', label: 'Verifica collegamenti olimanager', disabled: checkingOlimanager, run: async () => {
            try {
                await requestOlimanagerCheck({ variables: { sheetIds: selectedSheetIds.map(id => new ObjectId(id)) } })
            } catch { /* Apollo exposes the error above. */ }
        } },
        { key: 'olimanagerMatch', label: 'Crea/abbina partecipanti su olimanager', disabled: matchingOlimanager, run: handleOlimanagerCreateParticipantsForSheets },
        { key: 'olimanagerResults', label: 'Invia risultati su olimanager', disabled: resultsLoading, run: handleOlimanagerBulkUpdateResults },
        { key: 'crypt', label: 'Cripta', disabled: cryptSheetsLoading, run: cryptSelectedSheets },
        { key: 'decrypt', label: 'Decripta', disabled: decryptSheetsLoading, run: decryptSelectedSheets },
        { key: 'commonData', label: 'Modifica dati comuni…', disabled: false, run: () => setBulkPanel('commonData') },
        { key: 'permission', label: 'Concedi permesso…', disabled: false, run: () => setBulkPanel('permission') },
    ]

    if (creationId) return <SchoolSheetsCreation sheetId={creationId} workbookId={workbookId} done={() => {setCreationId(null);refetch()}} />

    return <>
        {allSheets.length === 0 ? (
            <div className="bg-alert">Nessun foglio disponibile</div>
        ) : (
            <>
            {compact
                ? <div className="mb-2">
                    {pluralize(sheets.length, 'foglio', 'fogli')} con {pluralize(sheets.reduce((sum, s) => sum + nonEmptyRows(s), 0), 'riga', 'righe')}
                </div>
                : <div className="flex justify-between mb-2 items-start">
                    <SheetsFilter filterState={filterState} sheets={sheets} filteredSheets={filteredSheets}/>
                    <Button onClick={downloadCSV}>download CSV</Button>
                </div>}
            <DataTableView table={table} rowKey={sheet => sheet._id.toString()} unit="fogli" className="sheets-table" highlightChanges
                lead={{
                    header: <input type="checkbox" checked={allSelected} onChange={toggleAll} />,
                    cell: sheet => <input type="checkbox" checked={selectedIdSet.has(sheet._id.toString())} onChange={e => handleCheckboxClick(sheet._id, e)} />,
                }}
                rowExtra={sheet =>
                    // Obsolete: entry point of SheetsCreation.
                    sheet.schema === 'scuole' && profile?.isAdmin && selectedIdSet.has(sheet._id.toString()) && <td>
                        <Button disabled={creationId !== null} onClick={() => setCreationId(sheet._id)}>⚙ crea fogli</Button>
                    </td>} />
            </>
        )}
        <Error error={deleteWorkbookError} />
        <Error error={deleteSheetsError} />
        <Error error={validateRowsError} />
        <Error error={updateSheetError} />
        <Error error={checkOlimanagerError} />
        <Error error={matchOlimanagerError} />

        <Error error={resultsError} />
        { profile?.isAdmin &&
            <fieldset className="my-2 p-2 border bg-gray-100">
                <legend className="px-1 font-bold">⚙ admin</legend>
                <div className="flex items-center gap-3">
                    <select
                        className="p-1 border"
                        value=""
                        disabled={selectedSheetIds.length === 0}
                        onChange={e => {
                            const action = selectedSheetsActions.find(a => a.key === e.target.value)
                            if (action && !action.disabled) action.run()
                        }}
                    >
                        <option value="" disabled>
                            {pluralize(selectedSheetIds.length, 'agisci su un foglio selezionato', 'agisci su % fogli selezionati')}
                        </option>
                        {selectedSheetsActions.map(action =>
                            <option key={action.key} value={action.key} disabled={action.disabled}>
                                {action.label}
                            </option>
                        )}
                    </select>
                    { hiddenSelectedCount > 0 &&
                        <span className="flex items-center gap-1 text-orange-600" title="Nascosti dai filtri o oltre i fogli mostrati">
                            <TriangleAlert size={16} />
                            {pluralize(hiddenSelectedCount, 'un foglio selezionato non è visibile', '% fogli selezionati non sono visibili')}
                        </span>
                    }
                </div>
                <Error error={updateSheetsError} />
                { selectedSheetIds.length > 0 && bulkPanel === 'commonData' &&
                    <BulkCommonDataSetter sheets={selectedSheets} hiddenCount={hiddenSelectedCount} onApply={applyBulkCommonData} onClose={() => setBulkPanel(null)} />
                }
                { selectedSheetIds.length > 0 && bulkPanel === 'permission' &&
                    <BulkPermissionSetter sheets={selectedSheets} hiddenCount={hiddenSelectedCount} onApply={applyBulkPermission} onClose={() => setBulkPanel(null)} />
                }
                <div className="mt-2 flex flex-wrap items-start gap-2">
                    {adminActions}
                    <Button variant="danger" disabled={filteredSheets.length > 0 || deletingWorkbook} onClick={onDelete}>
                        ⚙ Elimina raccolta
                    </Button>
                </div>
            </fieldset>
        }
    </>

    function hiddenSelectedNote() {
        if (hiddenSelectedCount === 0) return ''
        return '\n\nAttenzione: ' + pluralize(hiddenSelectedCount,
            'un foglio selezionato non è visibile',
            '% fogli selezionati non sono visibili') +
            ' (nascosti dai filtri o oltre quelli mostrati).'
    }

    async function deleteSelectedSheets() {
      if (!confirm(`Sei sicuro di voler eliminare ${pluralize(selectedSheetIds.length, 'foglio selezionato', 'fogli selezionati')}?` + hiddenSelectedNote())) return
      await deleteSheets({ variables: { ids: selectedSheetIds.map(id => new ObjectId(id)) } })
      setSelectedIds([])
      refetch()
    }

    async function validateSelectedSheets() {
      if (!confirm(`Sei sicuro di voler validare ${pluralize(selectedSheetIds.length, 'foglio selezionato', 'fogli selezionati')}?` + hiddenSelectedNote())) return

      for (const id of selectedSheetIds) {
        const result = await validateRows({ variables: { sheetId: new ObjectId(id) } })

      }

      refetch()
    }

    async function lockSelectedSheets() {
        if (!confirm(`Sei sicuro di voler finalizzare ${pluralize(selectedSheetIds.length, 'foglio selezionato', 'fogli selezionati')}?` + hiddenSelectedNote())) return
        const updates = selectedSheetIds.map(id => ({
            _id: new ObjectId(id),
            locked: true
        }))
        await updateSheets({ variables: { sheets: updates } })
        refetch()
    }

    async function unlockSelectedSheets() {
        if (!confirm(`Sei sicuro di voler sbloccare (definalizzare) ${pluralize(selectedSheetIds.length, 'foglio selezionato', 'fogli selezionati')}?` + hiddenSelectedNote())) return
        const updates = selectedSheetIds.map(id => ({
            _id: new ObjectId(id),
            locked: false
        }))
        await updateSheets({ variables: { sheets: updates } })
        refetch()
    }

    async function cryptSelectedSheets() {
        if (!profile?.isAdmin) return
        if (!confirm(`Applicare la crittografia a ${pluralize(selectedSheetIds.length, 'foglio selezionato', 'fogli selezionati')}?` + hiddenSelectedNote())) return
        const password = prompt('Password per crittografia') || ''
        const confirmPassword = prompt('Conferma password') || ''
        if (password !== confirmPassword) {
            alert('Le password non corrispondono')
            return
        }
        if (!password) return
        try {
            await cryptSheetsMutation({ variables: { sheetIds: selectedSheetIds.map(id => new ObjectId(id)), password } })
            alert('Crittografia accodata al worker. Puoi seguirne lo stato nelle operazioni in background.')
        } catch (e) {
            alert(e instanceof globalThis.Error ? e.message : 'Errore durante la richiesta di crittografia')
        }
        refetch()
    }

    async function decryptSelectedSheets() {
        if (!profile?.isAdmin) return
        if (!confirm(`Rimuovere la crittografia da ${pluralize(selectedSheetIds.length, 'foglio selezionato', 'fogli selezionati')}?` + hiddenSelectedNote())) return
        const pw1 = prompt('Password per decrittazione') || ''
        if (!pw1) return
        const pw2 = prompt('Ripeti la password per conferma') || ''
        if (pw1 !== pw2) {
            alert('Le password non corrispondono')
            return
        }
        const password = pw1
        try {
            await decryptSheetsMutation({ variables: { sheetIds: selectedSheetIds.map(id => new ObjectId(id)), password } })
            alert('Decrittazione accodata al worker. Puoi seguirne lo stato nelle operazioni in background.')
        } catch (e) {
            alert(e instanceof globalThis.Error ? e.message : 'Errore durante la richiesta di decrittazione')
        }
        refetch()
    }

    async function onDelete() {
      if (!workbookId) return
      if (!confirm(`Sei sicuro di voler eliminare la raccolta?`)) return
      await deleteWorkbook({ 
        variables: { _id: workbookId },
        refetchQueries: ['GetWorkbooks'],
        awaitRefetchQueries: true
      })
      router.push('/')
    }

    async function applyBulkCommonData(field: string, value: string) {
        if (!profile?.isAdmin) return
        const updates = selectedSheets.map(sheet => ({
            _id: sheet._id,
            commonData: { ...sheet.commonData, [field]: value }
        }))
        await updateSheets({ variables: { sheets: updates } })
        refetch()
    }

    async function applyBulkPermission(email: string, role: 'manager' | 'editor' | 'viewer') {
        if (!profile?.isAdmin) return
        const emailTrimmed = (email || '').trim()
        if (!emailTrimmed || !emailTrimmed.includes('@')) return
        // Aggiorna i permessi su ciascun foglio: sostituisce eventuale entry per la stessa email
        await Promise.all(selectedSheets.map(async (sheet) => {
            const existing = (sheet.permissions || [])
            type PermInput = { email: string; role: 'manager'|'editor'|'viewer' }
            // Rimuovi l'eventuale permesso per la stessa email e pulisci i campi per l'input GraphQL (niente __typename)
            const kept: PermInput[] = existing
                .filter(p => p.email !== emailTrimmed)
                .map(p => ({ email: p.email, role: p.role as 'manager'|'editor'|'viewer' }))
            const nextPermissions: PermInput[] = [
                ...kept,
                { email: emailTrimmed, role }
            ]
            // Assicurati che gli oggetti rispettino PermissionInput
            const cleanPermissions = nextPermissions.map(p => ({
                email: p.email,
                role: p.role
            }))
            await updateSheetSingle({ variables: { _id: sheet._id, permissions: cleanPermissions } })
        }))
        refetch()
    }

    async function handleOlimanagerCreateParticipantsForSheets() {
        if (!confirm(`Creare/abbinare partecipanti su Olimanager per ${pluralize(selectedSheetIds.length, 'foglio selezionato', 'fogli selezionati')}? Il lavoro proseguirà in background.` + hiddenSelectedNote())) return
        try {
            await requestOlimanagerMatch({ variables: { sheetIds: selectedSheetIds.map(id => new ObjectId(id)) } })
        } catch { /* Apollo exposes the error above. */ }
    }

    async function handleOlimanagerBulkUpdateResults() {
        if (!confirm(`Inviare i risultati a Olimanager per ${pluralize(selectedSheetIds.length, 'foglio selezionato', 'fogli selezionati')}? Il lavoro proseguirà in background.` + hiddenSelectedNote())) return
        try {
            await requestOlimanagerResults({ variables: { sheetIds: selectedSheetIds.map(id => new ObjectId(id)) } })
        } catch { /* Apollo exposes the error above. */ }
    }

    function handleCheckboxClick(id: ObjectId, e: React.ChangeEvent<HTMLInputElement>) {
        // nativeEvent può essere MouseEvent o InputEvent, ma shiftKey è solo su MouseEvent
        const native = e.nativeEvent
        const shift = 'shiftKey' in native && typeof native.shiftKey === 'boolean' ? native.shiftKey : false
        const checked = e.currentTarget.checked
        const idStr = id.toString()
        setSelectedIds(prev => {
            if (shift && lastClickedId) {
                const anchorIndex = displayedSheets.findIndex(s => s._id.toString() === lastClickedId)
                const currentIndex = displayedSheets.findIndex(s => s._id.toString() === idStr)
                if (anchorIndex !== -1 && currentIndex !== -1) {
                    const start = Math.min(anchorIndex, currentIndex)
                    const end = Math.max(anchorIndex, currentIndex)
                    const idsInRange = displayedSheets.slice(start, end + 1).map(s => s._id.toString())
                    if (checked) {
                        const set = new Set(prev)
                        idsInRange.forEach(i => set.add(i))
                        return Array.from(set)
                    } else {
                        return prev.filter(i => !idsInRange.includes(i))
                    }
                }
                // se l'ancora non è visibile/valida, ricadi su toggle singolo
            }
            if (checked) {
                if (prev.includes(idStr)) return prev
                return [...prev, idStr]
            } else {
                return prev.filter(i => i !== idStr)
            }
        })
        setLastClickedId(idStr)
       }
    }

function BulkCommonDataSetter({sheets, hiddenCount, onApply, onClose}:{
    sheets: Partial<Sheet>[],
    hiddenCount: number,
    onApply: (field: string, value: string) => Promise<void>,
    onClose: () => void
}) {
    const [field, setField] = useState('')
    const [value, setValue] = useState('')
    const [loading, setLoading] = useState(false)
    const [useTextarea, setUseTextarea] = useState(false)

    const handleApply = async () => {
        if (!field.trim()) return
        setLoading(true)
        try {
            await onApply(field, value)
            alert(`Campo "${field}" impostato su ${sheets.length} fogli`)
            onClose()
        } finally {
            setLoading(false)
        }
    }

    return <div className="p-4 border rounded bg-gray-50 mt-2">
        <BulkPanelHeader title="⚙ Modifica dati comuni" onClose={onClose} />
        <div className="mb-2">
            <label className="flex items-center gap-2">
                <input type="checkbox" checked={useTextarea} onChange={e => setUseTextarea(e.target.checked)} />
                Usa editor markdown per il valore
            </label>
        </div>
        <table className="commondata">
            <tbody>
            <tr>
                <th><input className="p-1" placeholder="campo" value={field} onChange={e => setField(e.target.value)}/></th>
                <td>
                    {useTextarea ? (
                        <MDEditor
                            value={value}
                            onChange={(val) => setValue(val || '')}
                            preview="edit"
                            hideToolbar={false}
                            visibleDragbar={false}
                            height={150}
                        />
                    ) : (
                        <input 
                            className="p-1" 
                            placeholder="valore" 
                            value={value} 
                            onChange={e => setValue(e.target.value)}
                        />
                    )}
                </td>
            </tr>
            </tbody>
        </table>
        <Button disabled={loading || !field.trim()} onClick={handleApply}>
            ⚙ Applica
        </Button> su {pluralize(sheets.length, 'foglio', 'fogli')}<HiddenCount count={hiddenCount} />
    </div>
}

function BulkPermissionSetter({sheets, hiddenCount, onApply, onClose}:{
    sheets: Partial<Sheet>[],
    hiddenCount: number,
    onApply: (email: string, role: 'manager'|'editor'|'viewer') => Promise<void>,
    onClose: () => void
}) {
    const [email, setEmail] = useState('')
    const [role, setRole] = useState<'manager'|'editor'|'viewer'>('editor')
    const [loading, setLoading] = useState(false)

    const ROLE_LABELS: Record<'manager'|'editor'|'viewer', string> = {
        manager: 'responsabile',
        editor: 'aiutante',
        viewer: 'osservatore'
    }

    const handleApply = async () => {
        const e = email.trim()
        if (!e || !e.includes('@')) return
        setLoading(true)
        try {
            await onApply(e, role)
            alert(`Permesso "${ROLE_LABELS[role]}" assegnato a ${e} su ${sheets.length} fogli`)
            onClose()
        } finally {
            setLoading(false)
        }
    }

    return <div className="p-4 border rounded bg-gray-50 mt-2">
        <BulkPanelHeader title="⚙ Concedi permesso in blocco" onClose={onClose} />
        <table className="commondata">
            <tbody>
            <tr>
                <th>
                    <input 
                        className="p-1" 
                        type="email"
                        placeholder="email utente"
                        value={email} 
                        onChange={e => setEmail(e.target.value)}
                    />
                </th>
                <td>
                    <select className="p-1" value={role} onChange={e => setRole(e.target.value as 'manager'|'editor'|'viewer')}>
                        {(['manager','editor','viewer'] as const).map(r => (
                            <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                        ))}
                    </select>
                </td>
            </tr>
            </tbody>
        </table>
        <Button disabled={loading || !email.trim()} onClick={handleApply}>
            ⚙ Concedi
        </Button> su {pluralize(sheets.length, 'foglio', 'fogli')}<HiddenCount count={hiddenCount} />
    </div>
}

function HiddenCount({ count }: { count: number }) {
    if (count === 0) return null
    return <> ({pluralize(count, 'uno non visibile', '% non visibili')})</>
}

function BulkPanelHeader({ title, onClose }: { title: string, onClose: () => void }) {
    return <div className="flex items-center justify-between mb-2">
        <h2 className="font-bold">{title}</h2>
        <button className="p-1 border rounded" title="Chiudi" onClick={onClose}>
            <X size={14} />
        </button>
    </div>
}
