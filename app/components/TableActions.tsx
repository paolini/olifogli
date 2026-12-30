import { ObjectId } from "bson"
import { CreateSheetsMutation, DeleteRowsMutation, PatchRowMutation, RequestScanSheetGenerationMutation, Row, Sheet, useDeleteRowsMutation, useRequestOlimanagerResultsMutation, useRequestOlimanagerCheckMutation, useRequestOlimanagerMatchMutation, useCreateSheetsMutation, usePatchRowMutation, useRequestScanSheetGenerationMutation, useOlimanagerUpdateExtraFieldsMutation, useRestoreRowHistoryMutation, useGenerateStudentIdsMutation, useDeleteStudentIdsMutation, GenerateStudentIdsMutation, DeleteStudentIdsMutation, MutationGenerateStudentIdsArgs, MutationDeleteStudentIdsArgs, MutationRequestOlimanagerCheckArgs, MutationRequestOlimanagerMatchArgs, MutationCreateSheetsArgs, MutationRequestOlimanagerResultsArgs, MutationRequestScanSheetGenerationArgs, MutationPatchRowArgs, MutationDeleteRowsArgs, MutationOlimanagerUpdateExtraFieldsArgs } from "../graphql/generated"
import Schema from "../lib/schema/Schema"
import { ChoiceAnswerField } from "../lib/schema/fields"
import { Data } from "../lib/models"
import Checkboxes, { CheckboxesState } from "./TableCheckboxes"
import { TableState } from "./Table"
import { Dispatch, SetStateAction, useState } from "react"
import { gql, ApolloError, FetchResult } from "@apollo/client"
import ErrorElement from "./Error"
import { pluralize } from "../lib/util"
import Button from "./Button"
import GlobalMessage from "./GlobalMessage"

const _GENERATE_STUDENT_IDS = gql`
  mutation GenerateStudentIds($sheetId: ObjectId!, $rowIds: [ObjectId!]) {
    generateStudentIds(sheetId: $sheetId, rowIds: $rowIds)
  }
`

const _DELETE_STUDENT_IDS = gql`
  mutation DeleteStudentIds($sheetId: ObjectId!, $rowIds: [ObjectId!]) {
    deleteStudentIds(sheetId: $sheetId, rowIds: $rowIds)
  }
`


type TableActionInput = {
  profile?: { isAdmin: boolean, email: string},
  sheet: Sheet,
  edit: boolean,
  standardAnswers: boolean,
  schema: Schema,
  checkboxesState: CheckboxesState, setCheckboxesState: Dispatch<SetStateAction<CheckboxesState>>,
  userHasSheetAdminPrivileges: boolean,
  tableState: TableState,
  setTableState: Dispatch<SetStateAction<TableState>>,
  csvDownload: (rows: Row[]) => void, // se rows non specificato, scarica tutte le righe
  setCsvImport: Dispatch<SetStateAction<boolean>>,
}

export default function TableActions(input: TableActionInput,) {
    const ctx = useTableActionsContext(input)

    return <>
        <GlobalMessage className={input.standardAnswers ? `table-message-standard` : `table-message`} title="istruzioni" name={input.standardAnswers ? `table_instructions_standard_${ctx.sheet.schema}` : `table_instructions_${ctx.sheet.schema}`} collapsed={true} />
        <TableActionsErrors ctx={ctx} />
        <DeletedRowsNotice ctx={ctx} />
        <Checkboxes schema={ctx.schema} state={ctx.checkboxesState} setState={ctx.setCheckboxesState} />
        <select
            className={`ml-2 border rounded px-2 py-1 ${ctx.tableState.selectedLineKeys.size > 0 ? 'bg-yellow-200' : ''}`}
            onChange={(e) => actions[e.target.value].handler(ctx)}
            value="none"
        >
            <option value="none" disabled>
            {pluralize(ctx.tableState.selectedLineKeys.size, 'riga selezionata', 'righe selezionate')}
            </option>
            {Object.entries(actions).map(([key, action]) => {
            if (action.hidden(ctx)) return null
            return <option 
                key={key} 
                value={key} 
                disabled={action.disabled(ctx)}
            >
                {action.label}
            </option>
            })}
      </select>
      {ctx.edit && <Button onClick={() => ctx.setCsvImport(true)} className="ml-4 px-4">
        Importa CSV
      </Button>}
      <Button onClick={() => handleCsvDownload()} className="ml-4 px-4">
        Scarica CSV
      </Button>
    </>

    function handleCsvDownload() {
        if (!ctx.csvDownload) throw new Error('csvDownload non definito nel contesto TableActions')
        const rows = ctx.tableState.lines
            .filter(line => line.row)
            .map(line => (line.row as Row))
          
        ctx.csvDownload(rows)
    }
}

// After a deletion: «3 righe eliminate [Ripristina]», until restored, closed or
// replaced by another deletion. The rows are restored from the row history.
function DeletedRowsNotice({ctx}: {ctx: TableActionContext}) {
  const notice = ctx.deletedRows
  if (!notice) return null
  return <div className="my-1 flex items-center gap-2" role="status">
    <span>{pluralize(notice.historyIds.length, 'riga eliminata', 'righe eliminate')}</span>
    {/* Closing is the usual choice (blue); restoring stands out (red). */}
    <Button variant="danger" disabled={ctx.mutations.restoring} onClick={restore}>Ripristina</Button>
    <Button className="px-2" title="Chiudi" onClick={() => ctx.setDeletedRows(null)}>✕</Button>
  </div>

  async function restore() {
    const n = notice!.historyIds.length
    if (!confirm(`Sei sicuro di voler reinserire ${n === 1 ? 'la riga appena eliminata' : `le ${n} righe appena eliminate`}?`)) return
    try {
      await ctx.mutations.restoreRowHistory({ variables: { sheetId: ctx.sheet._id, ids: notice!.historyIds } })
      ctx.setDeletedRows(null)
    } catch (error) {
      alert(`Errore durante il ripristino: ${error instanceof Error ? error.message : error}`)
    }
  }
}

export function TableActionsErrors({ctx}: {ctx: TableActionContext}) {
    return ctx.mutations.errors.map((error,i) => <ErrorElement key={i} error={error} />)
}

type TableActionContext = TableActionInput & {
  // History entries of the last deletion, which can be restored at once.
  deletedRows: { historyIds: ObjectId[] } | null,
  setDeletedRows: Dispatch<SetStateAction<{ historyIds: ObjectId[] } | null>>,
  mutations: {
    deleteRows: (args: { variables: MutationDeleteRowsArgs }) => Promise<FetchResult<DeleteRowsMutation>>,
    restoreRowHistory: (args: { variables: { sheetId: ObjectId, ids: ObjectId[] } }) => Promise<unknown>,
    restoring: boolean,
    patchRow: (args: { variables: MutationPatchRowArgs }) => Promise<FetchResult<PatchRowMutation>>,
    generateStudentIds: (args: { variables: MutationGenerateStudentIdsArgs }) => Promise<FetchResult<GenerateStudentIdsMutation>>,
    deleteStudentIds: (args: { variables: MutationDeleteStudentIdsArgs }) => Promise<FetchResult<DeleteStudentIdsMutation>>,
    requestScanSheetGeneration: (args: { variables: MutationRequestScanSheetGenerationArgs }) => Promise<FetchResult<RequestScanSheetGenerationMutation>>,
    requestOlimanagerMatch: (args: { variables: MutationRequestOlimanagerMatchArgs }) => Promise<unknown>,
    requestOlimanagerCheck: (args: { variables: MutationRequestOlimanagerCheckArgs }) => Promise<unknown>,
    createSheets: (args: { variables: MutationCreateSheetsArgs }) => Promise<FetchResult<CreateSheetsMutation>>,
    requestOlimanagerResults: (args: { variables: MutationRequestOlimanagerResultsArgs }) => Promise<unknown>,
    olimanagerUpdateExtraFields: (args: { variables: MutationOlimanagerUpdateExtraFieldsArgs }) => Promise<unknown>,
    loading: boolean,
    errors: ApolloError[],
  }
}

export function useTableActionsContext({profile, sheet, schema, checkboxesState, setCheckboxesState, userHasSheetAdminPrivileges, tableState, setTableState, csvDownload, setCsvImport, edit, standardAnswers}: TableActionInput): TableActionContext {
  // Refetched here too, in case the rowsDeleted subscription is not connected.
  const [deleteRows, { loading: deleteLoading }] = useDeleteRowsMutation({ refetchQueries: ['GetRows', 'getSheet'] })
  // The restored rows come back with the refetch (and with sheetUpdated).
  const [restoreRowHistory, { loading: restoring }] = useRestoreRowHistoryMutation({ refetchQueries: ['GetRows', 'getSheet'] })
  const [deletedRows, setDeletedRows] = useState<{ historyIds: ObjectId[] } | null>(null)
  const [patchRow, { loading: patchLoading }] = usePatchRowMutation()
  // The changed rows come back with the refetch (and with sheetUpdated).
  const [generateStudentIds, { loading: generateIdsLoading }] = useGenerateStudentIdsMutation({ refetchQueries: ['GetRows', 'getSheet'] })
  const [deleteStudentIds, { loading: deleteIdsLoading }] = useDeleteStudentIdsMutation({ refetchQueries: ['GetRows', 'getSheet'] })

  const [requestScanSheetGeneration, { loading: scanSheetLoading, error: scanSheetError }] = useRequestScanSheetGenerationMutation({
    refetchQueries: ['ScanSheetJobs']
  })
  const [requestOlimanagerMatch, { loading: matchLoading, error: matchError }] = useRequestOlimanagerMatchMutation({ refetchQueries: ['OlimanagerJobs'] })
  const [requestOlimanagerCheck, { loading: checkLoading, error: checkError }] = useRequestOlimanagerCheckMutation({ refetchQueries: ['OlimanagerJobs'] })
  const [createSheets, { loading: createSheetsLoading, error: createSheetsError }] = useCreateSheetsMutation()
  const [requestOlimanagerResults, { loading: resultsLoading, error: resultsError }] = useRequestOlimanagerResultsMutation({ refetchQueries: ['OlimanagerJobs'] })
  const [olimanagerUpdateExtraFields, { loading: olimanagerUpdateExtraFieldsLoading, error: olimanagerUpdateExtraFieldsError }] = useOlimanagerUpdateExtraFieldsMutation()

  return {
      profile, sheet, schema,
      checkboxesState, setCheckboxesState, userHasSheetAdminPrivileges, 
      tableState, setTableState,
      deletedRows, setDeletedRows,
      mutations: {
            deleteRows,
            restoreRowHistory,
            restoring,
            patchRow,
            generateStudentIds,
            deleteStudentIds,
            requestScanSheetGeneration,
            createSheets,
            requestOlimanagerCheck,
            requestOlimanagerMatch,
            requestOlimanagerResults,
            olimanagerUpdateExtraFields,
            loading: matchLoading || checkLoading || scanSheetLoading || createSheetsLoading || resultsLoading || olimanagerUpdateExtraFieldsLoading || patchLoading || deleteLoading || generateIdsLoading || deleteIdsLoading,
            errors: [matchError,checkError,resultsError,olimanagerUpdateExtraFieldsError,scanSheetError,createSheetsError].filter(e => e !== undefined),
        },

        csvDownload,
        setCsvImport,
        edit,
        standardAnswers,
    }
}

type Action = {
  label: string,
  hidden: (ctx: TableActionContext) => boolean,
  disabled: (ctx: TableActionContext) => boolean,
  handler: (ctx: TableActionContext) => Promise<void> | void
}

const actions: Record<string, Action> = {
  'delete': {
    label: 'Elimina righe selezionate',
    hidden: ctx => !ctx.edit,
    disabled: ctx => ctx.tableState.selectedLineKeys.size === 0,
    handler: handleDeleteSelectedRows
  },
  'scan': {
    label: 'Genera fogli-risposta per la selezione',
    hidden: ctx => !ctx.edit,
    disabled: ctx => ctx.tableState.selectedLineKeys.size === 0 || !ctx.userHasSheetAdminPrivileges,
    handler: handleGenerateScanSheet
  },
  'gen_ids': {
    label: 'Genera ID studenti',
    hidden: ctx => !ctx.edit || !ctx.schema.fields.some(field => field.name === 'id'),
    disabled: ctx => false, //ctx => !ctx.checkboxesState.showHiddenColumns,
    handler: handleGenerateStudentIds
  },
  'delete_ids':
  {
    label: 'Elimina ID studenti',
    hidden: ctx => !ctx.edit || !ctx.schema.fields.some(field => field.name === 'id'),
    disabled: ctx => false, //ctx => !ctx.checkboxesState.showHiddenColumns,
    handler: handleDeleteStudentIds,
  },
  'x_to_dash': {
    label: 'Converti risposte «X» in «-»',
    hidden: ctx => !ctx.edit || !ctx.schema.fields.some(field => field instanceof ChoiceAnswerField),
    disabled: ctx => ctx.tableState.selectedLineKeys.size === 0 || ctx.mutations.loading,
    handler: handleConvertXToDash,
  },
  // Obsolete: see the createSheets mutation.
  'create_sheets': {
    hidden: ctx => !ctx.schema.row_to_sheet,
    label: 'Genera fogli',
    disabled: ctx => !ctx.profile?.isAdmin,
    handler: handleCreateSheets
  },
  'csv_download': {
    hidden: ctx => false,
    label: 'Scarica CSV righe selezionate',
    disabled: ctx => ctx.tableState.selectedLineKeys.size === 0,
    handler: handleCsvDownload
  },
  'check_olimanager': {
    hidden: ctx => !ctx.profile?.isAdmin,
    label: '⚙ Verifica collegamenti olimanager',
    disabled: ctx => ctx.tableState.selectedLineKeys.size === 0 || ctx.mutations.loading,
    handler: async ctx => {
      const lines = ctx.tableState.lines.filter(line => ctx.tableState.selectedLineKeys.has(line.key))
      if (lines.some(line => !line.row || line.saving || Object.keys(line.data).length > 0)) {
        alert('Salva le righe selezionate prima di accodare la verifica.')
        return
      }
      try {
        await ctx.mutations.requestOlimanagerCheck({ variables: { rowIds: lines.map(line => new ObjectId(line.row!._id)) } })
      } catch { /* Apollo exposes the error in TableActionsErrors. */ }
    },
  },
  'olimanager': {
    hidden: ctx => !ctx.profile?.isAdmin,
    label: '⚙ Crea/abbina partecipanti su olimanager',
    disabled: ctx => ctx.tableState.selectedLineKeys.size === 0 || ctx.mutations.loading,
    handler: handleOlimanagerCreateParticipants
  },
  'update_scores': {
    hidden: ctx => !ctx.profile?.isAdmin,
    label: '⚙ Invia risultati su olimanager',
    disabled: ctx => ctx.tableState.selectedLineKeys.size === 0 || ctx.mutations.loading,
    handler: handleOlimanagerUpdateScores
  },
  'udpate_extra_fields': {
    hidden: ctx => !ctx.profile?.isAdmin,
    label: '⚙ Aggiorna extra fields su olimanager',
    disabled: ctx => ctx.tableState.selectedLineKeys.size === 0,
    handler: handleOlimanagerUpdateExtraFields,
  },
  'anonymize': {
    hidden: ctx => !ctx.edit || !ctx.profile?.isAdmin,
    label: '⚙ Anonimizza nomi',
    disabled: ctx => ctx.tableState.selectedLineKeys.size === 0,
    handler: handleAnonymizeNames
  },
}

async function handleDeleteSelectedRows(ctx: TableActionContext) {
  if (ctx.tableState.selectedLineKeys.size === 0) return

  const nLines = ctx.tableState.selectedLineKeys.size

  /* disabilitato
  if (nLines > 1 && (!ctx.tableState.lastCsvDownload || (new Date().getTime() - ctx.tableState.lastCsvDownload.getTime()) > 60*1000)) {
    alert(`L'eliminazione delle righe è una operazione irreversibile. Prima di procedere, usa la funzione "scarica CSV" per archiviare i dati inseriti.`)
    return
  }
  */

  const confirmed = confirm(
    `Sei sicuro di voler eliminare ${pluralize(nLines, 'riga', 'righe')}?`
  )
  
  if (!confirmed) return
  
  try {
    const selected_lines = ctx.tableState.lines.filter(line => ctx.tableState.selectedLineKeys.has(line.key))
    const ids = selected_lines
      .filter(line => line?.row?._id)
      .map(line => new ObjectId(line?.row?._id))
    const selectedLineKeys = ctx.tableState.selectedLineKeys
    const currentFocusLineKey = ctx.tableState.focusLineKey
    const result = await ctx.mutations.deleteRows({ variables: { ids } })
    const historyIds = result.data?.deleteRows ?? []
    ctx.setDeletedRows(historyIds.length ? { historyIds } : null)
    // Rimuovi subito tutte le righe selezionate dallo stato locale,
    // senza aspettare la subscription WebSocket (che potrebbe non essere attiva)
    ctx.setTableState(prev => ({
      ...prev,
      lines: prev.lines.filter(line => !selectedLineKeys.has(line.key)),
      focusLineKey: selectedLineKeys.has(currentFocusLineKey) ? '' : prev.focusLineKey,
      focusFieldName: selectedLineKeys.has(currentFocusLineKey) ? '' : prev.focusFieldName,
      selectedLineKeys: new Set(),
    }))
  } catch (error) {
    alert(`Errore durante l'eliminazione: ${error}`)
  }
}

function handleGenerateScanSheet(ctx: TableActionContext) {
  const sheetId = ctx.sheet._id
  const selectedLineKeys = ctx.tableState.selectedLineKeys
  const selectedRowIds: ObjectId[] = ctx.tableState.lines
      .filter(line => (selectedLineKeys.size === 0 || selectedLineKeys.has(line.key)) && line.row?._id)
      .map(line => line.row?._id as ObjectId)

  if (selectedRowIds.length === 0) {
      alert('Nessuna riga valida selezionata per la generazione dei fogli-risposta.')
      return
  }

  if (ctx.tableState.lines.filter(line => selectedLineKeys.has(line.key) && !line?.row?.data["id"]).length > 0) {
      if (!confirm('Alcune righe selezionate non hanno un ID studente valido. Vuoi comunque procedere?')) {
          return
      }
  }

  ctx.mutations.requestScanSheetGeneration({variables: {sheetId, selectedRowIds}})

  alert(`Hai richiesto la generazione di ${selectedRowIds.length === 1 ? 'un foglio-risposta' : `${selectedRowIds.length} fogli-risposta`}. Vai sulla scheda GESTIONE LETTURA OTTICA per scaricare i PDF generati.`)
}

// Rows involved in the student id actions: the selected ones, or all of them,
// in the order shown in the table (the ids are assigned in this order).
function studentIdLines(ctx: TableActionContext) {
  const { lines, selectedLineKeys } = ctx.tableState
  return lines.filter(line => line.row && (selectedLineKeys.size === 0 || selectedLineKeys.has(line.key)))
}

// The ids are assigned by the server in one transaction: either all rows get
// their id or none does.
async function handleGenerateStudentIds(ctx: TableActionContext) {
  ctx.setCheckboxesState(prev => ({...prev, showHiddenColumns: true}))

  const maxId = ctx.tableState.lines.reduce((max, line) => {
    const idValue = parseInt(line.row?.data.id || '0', 10)
    return isNaN(idValue) ? max : Math.max(max, idValue)
  }, 0)

  const rowsWithEmptyId = studentIdLines(ctx).filter(line => !line.row?.data.id)

  if (rowsWithEmptyId.length === 0) {
    alert('Non ci sono righe con id vuoto tra quelle selezionate')
    return
  }

  const confirmed = confirm(
    `Vuoi generare ${pluralize(rowsWithEmptyId.length, 'ID studente', 'ID studenti')} a partire da ${maxId + 1}?`
  )
  if (!confirmed) return

  try {
    const result = await ctx.mutations.generateStudentIds({ variables: {
      sheetId: ctx.sheet._id,
      rowIds: rowsWithEmptyId.map(line => line.row!._id),
    } })
    const count = result.data?.generateStudentIds ?? 0
    alert(count === 0 ? 'Nessun ID studente generato: le righe hanno già un ID' : pluralize(count, 'generato un ID studente', 'generati % ID studenti'))
  } catch (error) {
    alert(`Errore durante la generazione degli ID, nessun ID è stato assegnato: ${error instanceof Error ? error.message : error}`)
  }
}

function filterValidRowsAndConfirm(ctx: TableActionContext): Row[] | null  {
  const lines = ctx.tableState.lines
  const selectedLineKeys = ctx.tableState.selectedLineKeys
  const valid_lines = lines
    .filter(line => line?.row?._id && selectedLineKeys.has(line.key))
    .filter(line => line?.row && !line.row.error)

  if (valid_lines.length !== selectedLineKeys.size
    && !confirm(`Solo ${valid_lines.length} righe su ${selectedLineKeys.size} selezionate sono valide. Procedo con le righe valide?`)) {
      return null
    }

  return valid_lines.map(line => line.row as Row)
}

async function handleCreateSheets(ctx: TableActionContext) {
  const allLines = ctx.tableState.lines
  const selectedLineKeys = ctx.tableState.selectedLineKeys
  const selectedLines = allLines
    .filter(line => selectedLineKeys.has(line.key))
  const rows = selectedLines
    .map(line => line?.row)
    .filter(row => row) as Row[]
  const res = await ctx.mutations.createSheets({ variables: { 
    sheetId: ctx.sheet._id, 
    rowIds: (rows.length > 0 
      ? rows.map(row => new ObjectId(row._id)) 
      : undefined)
  }});
  if (!res.data?.createSheets) {
    alert('Errore durante la creazione dei fogli: '+JSON.stringify(res))
  } else {
    alert(`Responso: ${res.data.createSheets}`)
  }
}

async function handleOlimanagerCreateParticipants(ctx: TableActionContext) {
  const lines = ctx.tableState.lines.filter(line => ctx.tableState.selectedLineKeys.has(line.key))
  if (lines.some(line => !line.row || line.saving || Object.keys(line.data).length > 0)) {
    alert('Salva le righe selezionate prima di accodare la creazione/abbinamento.')
    return
  }
  if (!lines.length || !confirm(`Creare/abbinare partecipanti su Olimanager per ${lines.length} righe? Il lavoro proseguirà in background.`)) return
  try {
    await ctx.mutations.requestOlimanagerMatch({ variables: { rowIds: lines.map(line => new ObjectId(line.row!._id)) } })
  } catch { /* Apollo exposes the error in TableActionsErrors. */ }
}

async function handleOlimanagerUpdateScores(ctx: TableActionContext) {
  const lines = ctx.tableState.lines.filter(line => ctx.tableState.selectedLineKeys.has(line.key))
  if (lines.some(line => !line.row || line.saving || Object.keys(line.data).length > 0)) {
    alert('Salva le righe selezionate prima di accodare l’invio dei risultati.')
    return
  }
  if (!lines.length || !confirm(`Inviare i risultati a Olimanager per ${lines.length} righe? Il lavoro proseguirà in background.`)) return
  try {
    await ctx.mutations.requestOlimanagerResults({ variables: { rowIds: lines.map(line => new ObjectId(line.row!._id)) } })
  } catch { /* Apollo exposes the error in TableActionsErrors. */ }
}

async function handleOlimanagerUpdateExtraFields(ctx: TableActionContext) {
  const valid_rows = filterValidRowsAndConfirm(ctx)
  if (!valid_rows || !confirm(`Aggiornare gli extra fields su Olimanager per ${valid_rows.length} righe selezionate?`)) {
    return
  }
  const ids = valid_rows.map(row => new ObjectId(row._id))

  const res = await ctx.mutations.olimanagerUpdateExtraFields({ variables: { rowIds: ids } }) as {data?: {olimanagerUpdateExtraFields?: {success: boolean, skipped: boolean, error: string}[]}}
  const arr = res.data?.olimanagerUpdateExtraFields || []
  
  const totalSuccess = arr.filter(r => r.success).length
  const skipped = arr.filter(r => r.skipped).length
  const ok = totalSuccess - skipped
  const ko = arr.length - totalSuccess
  
  const errorMessages = arr.filter(r => !r.success).map(r => r.error).filter(Boolean)
  
  let msg = `Esito Olimanager: ${ok} extra-fields aggiornati con successo`
  if (skipped > 0) msg += `, ${skipped} saltati`
  msg += `, ${ko} errori`
  
  if (errorMessages.length > 0) {
      msg += '\n\nErrori:\n' + errorMessages.join('\n')
  }
  
  alert(msg)
}

async function handleCsvDownload(ctx: TableActionContext) {
  const selectedLineKeys = ctx.tableState.selectedLineKeys
  const rows = ctx.tableState.lines
    .filter(line => line.row && selectedLineKeys.has(line.key))
    .map(line => (line.row as Row))
  if (ctx.csvDownload) {
    await ctx.csvDownload(rows)
  }
}

async function handleDeleteStudentIds(ctx: TableActionContext) {
  const rowsWithId = studentIdLines(ctx).filter(line => line.row?.data.id)

  if (rowsWithId.length === 0) {
    alert('Non ci sono righe con ID studente tra quelle selezionate')
    return
  }

  const confirmed = confirm(
    `Vuoi eliminare gli ID studenti da ${pluralize(rowsWithId.length, 'una riga', '% righe')}?`
  )
  if (!confirmed) return

  try {
    const result = await ctx.mutations.deleteStudentIds({ variables: {
      sheetId: ctx.sheet._id,
      rowIds: rowsWithId.map(line => line.row!._id),
    } })
    const count = result.data?.deleteStudentIds ?? 0
    alert(`Eliminati ID studenti da ${pluralize(count, 'una riga', '% righe')}`)
  } catch (error) {
    alert(`Errore durante l'eliminazione degli ID, nessun ID è stato eliminato: ${error instanceof Error ? error.message : error}`)
  }
}

// In the multiple-choice answers of the selected rows, replaces the null answer
// «X» with the blank answer «-»: many enter X for a question left blank. A value
// in the form "X [ABCD]" keeps its bracketed part.
async function handleConvertXToDash(ctx: TableActionContext) {
  const lines = ctx.tableState.lines.filter(line => ctx.tableState.selectedLineKeys.has(line.key))
  if (lines.some(line => !line.row || line.saving || Object.keys(line.data).length > 0)) {
    alert('Salva le righe selezionate prima di convertire le risposte.')
    return
  }
  const fields = ctx.schema.fields.filter(field => field instanceof ChoiceAnswerField)
  const patches = lines.flatMap(line => {
    const row = line.row!
    const data: Data = {}
    for (const field of fields) {
      const value = row.data[field.name] ?? ''
      const m = value.match(/^X(\s\[.*\])?$/)
      if (m) data[field.name] = `-${m[1] ?? ''}`
    }
    return Object.keys(data).length > 0 ? [{ row, data }] : []
  })
  const nAnswers = patches.reduce((n, patch) => n + Object.keys(patch.data).length, 0)
  if (nAnswers === 0) {
    alert('Non ci sono risposte «X» nelle righe selezionate.')
    return
  }
  if (!confirm(`Convertire ${pluralize(nAnswers, 'una risposta «X»', '% risposte «X»')} in «-» in ${pluralize(patches.length, 'una riga', '% righe')}?`)) return

  const results = await Promise.allSettled(patches.map(({ row, data }) =>
    ctx.mutations.patchRow({ variables: { _id: row._id, updatedOn: row.updatedOn, data } })))
  const failures = results.filter(result => result.status === 'rejected')
  if (failures.length > 0) {
    const reason = (failures[0] as PromiseRejectedResult).reason
    alert(`Non è stato possibile aggiornare ${pluralize(failures.length, 'una riga', '% righe')} su ${patches.length}: ${reason instanceof Error ? reason.message : reason}`)
  }
}

async function handleAnonymizeNames(ctx: TableActionContext) {
  const selectedLineKeys = ctx.tableState.selectedLineKeys
  const rowsToAnonymize = ctx.tableState.lines
    .filter(line => line.row && selectedLineKeys.has(line.key))
    .map(line => line.row as Row)

  if (rowsToAnonymize.length === 0) {
    alert('Nessuna riga selezionata per l\'anonimizzazione.')
    return
  }

  const confirmed = confirm(
    `Sei sicuro di voler anonimizzare i nomi in ${rowsToAnonymize.length} righe? Questa operazione è irreversibile.`
  )

  if (!confirmed) return

  // Liste di nomi e cognomi italiani comuni
  const firstNames = [
    'Marco', 'Giovanni', 'Luca', 'Alessandro', 'Andrea', 'Matteo', 'Davide', 'Simone', 'Federico', 'Antonio',
    'Francesco', 'Roberto', 'Paolo', 'Mario', 'Luigi', 'Giuseppe', 'Salvatore', 'Vincenzo', 'Angelo', 'Carlo',
    'Domenico', 'Michele', 'Stefano', 'Nicola', 'Fabio', 'Massimo', 'Giorgio', 'Pietro', 'Enrico', 'Leonardo', 
    'Johnny',
  ]
  const surnames = [
    'Rossi', 'Bianchi', 'Verdi', 'Russo', 'Ferrari', 'Esposito', 'Romano', 'Colombo', 'Ricci', 'Marino',
    'Greco', 'Bruno', 'Gallo', 'Conti', 'De Luca', 'Mancini', 'Costa', 'Giordano', 'Rizzo', 'Lombardi',
    'Moretti', 'Barbieri', 'Fontana', 'Santoro', 'Mariani', 'Rinaldi', 'Caruso', 'Ferrara', 'Galli', 'Martini',
    'Walker',
  ]

  try {
    await Promise.all(
      rowsToAnonymize.map(row => {
        const updatedData = { ...row.data }
        // Trova i campi nome basati sullo schema
        const nameFields = ctx.schema.fields.filter(field => 
          ['nome', 'cognome', 'name', 'surname', 'Nome_referente', 'Cognome_referente'].includes(field.name)
        )
        nameFields.forEach(field => {
          if (updatedData[field.name]) {
            if (['nome', 'name'].includes(field.name)) {
              updatedData[field.name] = firstNames[Math.floor(Math.random() * firstNames.length)]
            } else if (['cognome', 'surname'].includes(field.name)) {
              updatedData[field.name] = surnames[Math.floor(Math.random() * surnames.length)]
            }
          }
        })
        return ctx.mutations.patchRow({
          variables: {
            _id: row._id,
            updatedOn: row.updatedOn,
            data: updatedData
          }
        })
      })
    )
    alert(`Anonimizzati i nomi in ${rowsToAnonymize.length} righe.`)
  } catch (error) {
    alert(`Errore durante l'anonimizzazione: ${error}`)
  }
}

const REQUEST_OLIMANAGER_MATCH = gql`
  mutation RequestOlimanagerMatch($rowIds: [ObjectId!], $sheetIds: [ObjectId!]) {
    requestOlimanagerMatch(rowIds: $rowIds, sheetIds: $sheetIds) { _id operation status }
  }
`

const REQUEST_OLIMANAGER_RESULTS = gql`
  mutation RequestOlimanagerResults($rowIds: [ObjectId!], $sheetIds: [ObjectId!]) {
    requestOlimanagerResults(rowIds: $rowIds, sheetIds: $sheetIds) { _id operation status }
  }
`
