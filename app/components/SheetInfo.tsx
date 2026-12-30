import Loading from '@/app/components/Loading'
import ReactMarkdown from 'react-markdown'
import { gql, useMutation } from '@apollo/client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Button from './Button'
import Error from './Error'
import {Row, Sheet, User, useDeleteSheetMutation, useRenameSheetMutation } from '@/app/graphql/generated'
import { Data } from '../lib/models'
import { myTimestamp, pluralize } from '../lib/util'
import { schemas } from '../lib/schema'
import { AnswerField, DateField } from '../lib/schema/fields'
import { SHEET_CONTEST_KEY } from '../lib/olimanagerVenueSheetConfig'
import { addCounters, isEmptyRowData, nonEmptyRows, rowCounters, zeroCounters } from '../lib/rowCounters'
import { describeHomonyms, findHomonyms, type Homonyms } from '../lib/homonyms'
import GlobalMessage from './GlobalMessage'
import RowHistory from './RowHistory'

const DELETE_SHEET = gql`
    mutation DeleteSheet($_id: ObjectId!) {
        deleteSheet(_id: $_id)
    }`

const UPDATE_SHEET = gql`
  mutation UpdateSheet($_id: ObjectId!, $permissions: [PermissionInput!], $commonData: Data) {
    updateSheet(_id: $_id, permissions: $permissions, commonData: $commonData)
  }
`

// eslint-disable-next-line @typescript-eslint/no-unused-expressions
gql`
  mutation RenameSheet($_id: ObjectId!, $name: String!) {
    updateSheet(_id: $_id, name: $name)
  }
`

const RECOUNT_SHEET = gql`
  mutation RecountSheet($_id: ObjectId!) {
    recountSheet(_id: $_id)
  }
`

const DELETE_ALL_ROWS = gql`
  mutation DeleteAllRows($sheetId: ObjectId!) {
    deleteAllRows(sheetId: $sheetId)
  }
`

const CLOSE_SHEET = gql`
  mutation CloseSheet($_id: ObjectId!) {
    closeSheet(_id: $_id)
  }
`

const OPEN_SHEET = gql`
  mutation OpenSheet($_id: ObjectId!) {
    openSheet(_id: $_id)
  }
`

const LOCK_SHEET = gql`
  mutation LockSheet($_id: ObjectId!) {
    lockSheet(_id: $_id)
  }
`

const UNLOCK_SHEET = gql`
  mutation UnlockSheet($_id: ObjectId!) {
    unlockSheet(_id: $_id)
  }
`

// Explains the criteria of Field.anomalous for the fields of the sheet's schema.
function AnomaliesExplanation({schemaName}: {schemaName: string}) {
    const fields = schemas[schemaName]?.fields ?? []
    const criteria: string[] = []
    if (fields.some(field => field instanceof AnswerField)) {
        criteria.push('risposte «X» (nulle, per esempio con più caselle annerite): verificare la scansione o la trascrizione. Per una domanda lasciata in bianco va inserito «-», non «X»')
    }
    for (const field of fields) {
        if (!(field instanceof DateField)) continue
        const min = Number.isFinite(field.expectedMinAge) ? field.expectedMinAge : undefined
        const max = Number.isFinite(field.expectedMaxAge) ? field.expectedMaxAge : undefined
        if (min === undefined && max === undefined) continue
        const range = min !== undefined && max !== undefined ? `tra ${min} e ${max} anni`
            : min !== undefined ? `almeno ${min} anni` : `al più ${max} anni`
        criteria.push(`${field.header.toLowerCase()} con età inconsueta: è attesa un'età ${range}, calcolata rispetto all'anno della gara`)
    }
    if (criteria.length === 0) return null
    return <div className="text-sm my-1">
        Le anomalie non impediscono di chiudere il foglio, ma vanno controllate.
        Sono contate solo nelle righe valide e le celle sono evidenziate in giallo:
        <ul className="list-disc ml-6">
            {criteria.map(criterion => <li key={criterion}>{criterion}</li>)}
        </ul>
    </div>
}

export default function SheetInfo({sheet,data,profile}:{
    sheet: Sheet
    data?: {rows: Row[]}
    profile: User | null
}) {
    const [recountSheet, {loading: recounting, error: recountError, reset: recountReset}] = useMutation(RECOUNT_SHEET)
    const [showRowHistory, setShowRowHistory] = useState(false)
    // Managers and editors (and admins) see the row history; restoring is
    // editing the sheet (check_user_can_edit_rows on the server).
    const canEdit = !!profile && sheet.permissions?.some(p => p.email === profile.email && (p.role === 'editor' || p.role === 'manager'))
    const canSeeRowHistory = !!profile?.isAdmin || canEdit
    const canRestoreRowHistory = !!profile?.isAdmin || (canEdit && !sheet.closed && !sheet.locked)
    const rows = data?.rows
    // Counted from the loaded rows: the counters in `sheet` are not refetched
    // at every row change, so they may be out of date while the page is open.
    const { nRows, nValidRows: n_valid_rows, nEmptyRows: n_empty_rows, anomalies } = (rows ?? []).reduce((total, row) =>
        addCounters(total, rowCounters({ data: row.data, error: row.error ?? '', anomalies: row.anomalies })), zeroCounters())
    const currentSheet = { ...sheet, nRows, nValidRows: n_valid_rows, nEmptyRows: n_empty_rows, anomalies }
    const n_olimanager_errors = (rows ?? []).filter(row => row.olimanager?.error).length

    if (rows === undefined) return <Loading />
    const sheetContainsErrors = !!(data?.rows.filter(row => row.error!=='').length)

    return <>
        <GlobalMessage name={`panel_instructions_${sheet.schema}`} title="istruzioni" collapsed={true} />
        {profile?.isAdmin && <SheetName sheet={sheet} />}
        <SheetInfoPanel sheet={sheet} profile={profile} />
        <div>
              <span><b>{pluralize(rows.length - n_empty_rows, "riga", "righe")}</b></span>
              {' • '}
              <span><b>{pluralize(n_valid_rows, "valida", "valide")}</b></span>
              {n_empty_rows > 0 && <>{' • '}<span><b>{pluralize(n_empty_rows, "vuota", "vuote")}</b></span></>}
              {anomalies > 0 && <>{' • '}<span><b>{pluralize(anomalies, "anomalia", "anomalie")}</b></span></>}
              {n_valid_rows < rows.length - n_empty_rows && <>{' • '}<span>non è possibile chiudere il foglio</span></>}
              {profile?.isAdmin && n_olimanager_errors > 0 && <>{' • '}<span className="text-red-700"
                title="Righe con l'ultimo trasferimento a Olimanager fallito: nuvola rossa nella tabella, motivo nel tooltip">
                <b>{pluralize(n_olimanager_errors, "errore", "errori")} Olimanager</b></span></>}
              <br />
              {(sheet.nRows !== rows.length || sheet.nValidRows !== n_valid_rows || sheet.nEmptyRows !== n_empty_rows ||
                (sheet.nOlimanagerErrors != null && sheet.nOlimanagerErrors !== n_olimanager_errors)) && profile?.isAdmin && <>
                <span className="error">attenzione: dati disallineati: </span>
                <Button disabled={recounting} onClick={() => syncNormalizedData()}>⚙ Sincronizza</Button>
                <br /></>}
              <Error error={recountError} dismiss={recountReset} />
              {anomalies > 0 && <AnomaliesExplanation schemaName={sheet.schema} />}
        </div>
        
        <SheetConfigure sheet={currentSheet} profile={profile} sheetContainsErrors={sheetContainsErrors}
            homonyms={findHomonyms(rows.filter(row => !isEmptyRowData(row.data)))} />
        {canSeeRowHistory && <div className="my-4">
            <Button variant="secondary" onClick={() => setShowRowHistory(show => !show)}>
                {showRowHistory ? 'Nascondi lo storico delle righe' : 'Apri lo storico delle righe (cancellate e modificate)'}
            </Button>
            {showRowHistory && <RowHistory sheet={sheet} rows={rows} canRestore={canRestoreRowHistory} />}
        </div>}
    </>

    async function syncNormalizedData() {
        // The server recomputes the counters from the stored rows.
        await recountSheet({ variables: { _id: sheet._id }, refetchQueries: ['getSheet'] })
            .catch(() => { /* shown by recountError */ })
    }
}

// Renaming is for system admins only (updateSheet checks it), whatever the
// state of the sheet.
function SheetName({sheet}: {sheet: Sheet}) {
    const savedName = sheet.name ?? ''
    const [name, setName] = useState(savedName)
    const [renameSheet, {loading, error, reset}] = useRenameSheetMutation({
        refetchQueries: ['getSheet', 'GetSheets']
    })
    const trimmed = name.trim()
    const changed = trimmed !== '' && trimmed !== savedName

    return <div className="mb-4">
        <label htmlFor="sheet-name" className="block mb-2 font-medium">⚙ Nome</label>
        <div className="flex flex-wrap items-center gap-2">
            <input
                id="sheet-name"
                className="p-1 border rounded w-96 max-w-full"
                value={name}
                disabled={loading}
                onChange={e => { setName(e.target.value); reset() }}
                onKeyDown={e => { if (e.key === 'Enter' && changed) void save() }}
            />
            <Button onClick={save} disabled={loading || !changed}>Salva</Button>
            {changed && <Button variant="secondary" disabled={loading} onClick={() => { setName(savedName); reset() }}>Annulla</Button>}
        </div>
        <Error error={error} dismiss={reset}/>
    </div>

    async function save() {
        try {
            await renameSheet({variables: {_id: sheet._id, name: trimmed}})
            setName(trimmed)
        } catch {
            // The mutation error is displayed below the field.
        }
    }
}

function SheetInfoPanel({sheet,profile}:{
    sheet: Sheet
    profile: User | null
}) {
    const [edit,setEdit] = useState(false)
    const schema = schemas[sheet.schema]
    const canModifySensibleData = !!profile?.isAdmin

    if (!edit) {
        return <>
            <PanelDisplay sheet={sheet} isAdmin={!!profile?.isAdmin} />
            {canModifySensibleData && 
            <Button className="mb-4" onClick={() => setEdit(true)}>⚙ modifica</Button>}
        </>
    } else {
        return <>
            <PanelEdit sheet={sheet} profile={profile} onClose={() => setEdit(false)} />
        </>
    }
}

function PanelDisplay({sheet, isAdmin}: {
    sheet: Sheet
    isAdmin: boolean
}) {
    const schema = schemas[sheet.schema]
    // The Olimanager contest is configuration for administrators only.
    const commonData = isAdmin ? sheet.commonData : Object.fromEntries(Object.entries(sheet.commonData || {}).filter(([key]) => key !== SHEET_CONTEST_KEY))

    const { tabular, cards } = schema.customized_common_data(commonData)

    return <>
        <table className="commondata">
            <tbody>
                { tabular.map(([Key,value]) => 
                    <tr key={Key}>
                        <th>{Key === SHEET_CONTEST_KEY ? '⚙ Contest id Olimanager' : Key}</th>
                        <td>{value}</td>
                    </tr>
                )}
            </tbody>
        </table>
        { cards.map(([key,value]) => 
                <div key={key} className="relative border border-gray-600 rounded-lg my-4 p-4 max-w-2xl bg-gray-50 shadow-md">
                    {key && <div className="absolute -top-3 left-4 px-2 py-0.5 bg-white text-sm font-semibold text-gray-700">{key}</div>}
                    <ReactMarkdown>{value}</ReactMarkdown>
                </div>
        )}
    </>
}

function PanelEdit({sheet,profile,onClose}: {
    sheet: Sheet
    profile: User | null
    onClose: () => void
}) {
    const [updateSheet, {loading: updating, error: updateError, reset: updateReset}] = useMutation(UPDATE_SHEET)
    const [newFields, setNewFields] = useState<{id: number, key: string, value: string}[]>([])
    const [validationError, setValidationError] = useState<string | null>(null)
    const [commonData, setCommonData] = useState<Data>(sheet.commonData || {})
    // questi utenti possono modificare i commondata del foglio oltre 
    // che tutto il resto
    const canModifySensibleData = !!profile?.isAdmin


    return <>
        <table className="my-2">
            <thead>
                <tr>
                    <th className="bg-gray-200">campo</th>
                    <th className="bg-gray-200">valore</th>
                </tr>
            </thead>
            <tbody>
                {Object.entries(commonData as Data).map(([key,value])=> <tr key={key}>
                    <th className="bg-gray-200">{key.replace('_',' ')}</th>
                    {canModifySensibleData ? (
                        <td>
                            <input
                                type="text"
                                value={value as string ?? ''}
                                onChange={e => updateCommonDataField(key, e.target.value)}
                                disabled={updating}
                            />
                        </td>
                    ) : (
                        <td>{value}</td>
                    )}
                    {canModifySensibleData && 
                        <td>
                            <Button variant="danger" disabled={updating} onClick={() => removeCommonDataField(key)}>
                                rimuovi
                            </Button>
                        </td>
                    }
                </tr>)}
                {canModifySensibleData && newFields.map(field => (
                    <tr key={`new-${field.id}`}>
                        <td>
                            <input
                                type="text"
                                value={field.key}
                                disabled={updating}
                                placeholder="nome campo"
                                aria-label="Nome del nuovo campo"
                                onChange={e => updateNewField(field.id, 'key', e.target.value)}
                            />
                        </td>
                        <td>
                            <input
                                type="text"
                                value={field.value}
                                disabled={updating}
                                placeholder="valore"
                                aria-label="Valore del nuovo campo"
                                onChange={e => updateNewField(field.id, 'value', e.target.value)}
                            />
                        </td>
                        <td>
                            <Button variant="danger" disabled={updating} onClick={() => {
                                setNewFields(previous => previous.filter(row => row.id !== field.id))
                                setValidationError(null)
                            }}>
                                rimuovi
                            </Button>
                        </td>
                    </tr>
                ))}
                {canModifySensibleData && (
                    <tr>
                        <td colSpan={2}></td>
                        <td>
                            <Button disabled={updating} onClick={addCommonDataField}>Aggiungi</Button>
                        </td>
                    </tr>
                )}
            </tbody>
        </table>
        {validationError && <p role="alert" className="my-2 text-red-600">{validationError}</p>}
        <Error error={updateError} dismiss={updateReset}/>
        <div className="mb-4 flex gap-2">
            {canModifySensibleData && <Button disabled={updating} onClick={save}>Salva</Button>}
            <Button variant="secondary" disabled={updating} onClick={onClose}>Annulla</Button>
        </div>
    </>

    async function save() {
        let data = { ...commonData }
        for (const field of newFields) {
            const key = field.key.trim()
            if (!key) {
                setValidationError('Inserisci il nome di ogni nuovo campo oppure rimuovi la riga vuota.')
                return
            }
            if (Object.hasOwn(data, key)) {
                setValidationError(`Il campo "${key}" è già presente. Usa nomi diversi per ogni campo.`)
                return
            }
            data = { ...data, [key]: field.value }
        }
        setValidationError(null)
        try {
            await updateSheet({
                variables: { _id: sheet._id, commonData: data },
                refetchQueries: ['getSheet'],
                awaitRefetchQueries: true
            })
            onClose()
        } catch {
            // Keep the draft available for correction or retry.
        }
    }

    function updateCommonDataField(key: string, value: string) {
        setCommonData(previous => ({ ...previous, [key]: value }))
    }

    function addCommonDataField() {
        setNewFields(previous => [...previous, {
            id: (previous.at(-1)?.id ?? -1) + 1,
            key: '',
            value: ''
        }])
    }

    function updateNewField(id: number, field: 'key' | 'value', value: string) {
        setNewFields(previous => previous.map(row => row.id === id ? { ...row, [field]: value } : row))
        setValidationError(null)
    }

    function removeCommonDataField(key: string) {
        setCommonData(previous => {
            const newData = { ...previous }
            delete newData[key]
            return newData
        })
    }
}

function SheetConfigure({sheet, profile, sheetContainsErrors, homonyms}: {
    sheet: Sheet
    profile: User | null
    sheetContainsErrors: boolean
    homonyms: Homonyms[] // same rule as closeSheet
}) {
    const router = useRouter()
    const [deleteSheet, {loading: deleting, error: deleteError, reset: deleteReset}] = useDeleteSheetMutation()
    const [permissions, setPermissions] = useState(sheet.permissions || [])
    const [newEmail, setNewEmail] = useState('')
    const [newRole, setNewRole] = useState<'manager' | 'editor' | 'viewer'>('editor')
    const [updateSheet, {loading: updating, error: updateError, reset: updateReset}] = useMutation(UPDATE_SHEET)
    const [deleteAllRows, {loading: clearingSheet, error: clearError, reset: clearReset}] = useMutation(DELETE_ALL_ROWS)
    const [closeSheet, {loading: closing, error: closeError, reset: closeReset}] = useMutation(CLOSE_SHEET)
    const [openSheet, {loading: opening, error: openError, reset: openReset}] = useMutation(OPEN_SHEET)
    const [lockSheet, {loading: locking, error: lockError, reset: lockReset}] = useMutation(LOCK_SHEET)
    const [unlockSheet, {loading: unlocking, error: unlockError, reset: unlockReset}] = useMutation(UNLOCK_SHEET)
    // questi utenti possono modificare i commondata del foglio oltre 
    // che tutto il resto
    const canModifySensibleData = !!profile?.isAdmin
    // questi utenti possono aprire/chiudere ma non finalizzare.
    // possono anche gestire i permessi di acceso al foglio (altri utenti)
    const canConfigureSheet = profile?.isAdmin || (profile && sheet.permissions.some(p => (p.email && p.email === profile.email) && p.role === 'manager'))

    const schema = schemas[sheet.schema]
    // Same conditions as the closeSheet resolver.
    const nInvalidRows = nonEmptyRows(sheet) - sheet.nValidRows
    const closeBlockedReason = profile?.isAdmin ? ''
        : !canConfigureSheet ? 'solo un responsabile può chiudere il foglio'
        : nInvalidRows > 0 ? `per chiudere il foglio correggi o elimina ${pluralize(nInvalidRows, 'riga non valida', 'righe non valide')}`
        : homonyms.length ? `per chiudere il foglio correggi o elimina i duplicati: righe omonime nella stessa classe (${describeHomonyms(homonyms)}); se sono studenti diversi, rivolgiti agli amministratori`
        : ''
    const countSheetAdmins = sheet.permissions.filter(p => p.role === 'manager').length
    const myEmail = profile?.email || ''

    if (deleteError) return <Error error={deleteError} dismiss={deleteReset }/>
    if (updateError) return <Error error={updateError} dismiss={updateReset }/>
    if (clearError) return <Error error={clearError} dismiss={clearReset }/>
    if (closeError) return <Error error={closeError} dismiss={closeReset }/>
    if (openError) return <Error error={openError} dismiss={openReset }/>
    if (lockError) return <Error error={lockError} dismiss={lockReset }/>
    if (unlockError) return <Error error={unlockError} dismiss={unlockReset }/>

    const ROLE_LABELS: Record<string, string> = {
        'manager': 'responsabile',
        'editor': 'aiutante',
        'viewer': 'osservatore'
    }

    const locked = sheet.locked
    const closed = !sheet.locked && sheet.closed
    const open = !sheet.locked && !sheet.closed

    return <>
            <table className="my-2 commondata"><tbody><tr>
                <th>Stato del foglio {schema?.header_essential}</th>
                { locked && 
                    <td><span className="text-red-600 font-semibold">
                        {sheet.closed && "chiuso e "}
                        finalizzato    
                    </span></td>
                }
                { closed &&
                    <td><span className="text-orange-600 font-semibold">
                        chiuso
                    </span></td>
                }
                { open &&
                    <td><span className="text-green-600 font-semibold">
                        aperto
                    </span></td>
                }
                { closed && profile?.isAdmin && <td>
                        ⚙ <span className="text-sm text-gray-600 ml-2">
                        chiuso da {sheet.closedBy || 'sconosciuto'} 
                        {} il {myTimestamp(sheet.closedOn)}
                    </span></td>
                }
                { locked && profile?.isAdmin && <td>
                    <span className="text-sm text-gray-600 ml-2">
                    ⚙ finalizzato da {sheet.lockedBy || 'sconosciuto'} 
                    {} il {myTimestamp(sheet.lockedOn)}
                    </span></td> }
                { closed && 
                    <td><Button disabled={!canConfigureSheet} className="mx-4" onClick={doOpenSheet}>
                        apri
                    </Button></td>
                }
                { !locked && profile?.isAdmin && 
                    <td>
                        <Button className="mx-4" variant="danger" disabled={locking} onClick={doLockSheet}>
                            ⚙ finalizza
                        </Button>
                    </td>
                }
                { locked && profile?.isAdmin && 
                    <td>
                        <Button className="mx-4" variant="danger" disabled={locking} onClick={doUnlockSheet}>
                            ⚙ sblocca
                        </Button>
                    </td>
                }
                { open &&
                    <td><Button className="mx-4" variant="danger" disabled={closing || !!closeBlockedReason} onClick={doCloseSheet}>
                        chiudi
                        </Button>
                        {closeBlockedReason && <span className="text-sm text-gray-600">{closeBlockedReason}</span>}
                        {profile?.isAdmin && homonyms.length > 0 && <span className="text-sm text-amber-700">
                            ⚙ righe omonime nella stessa classe ({describeHomonyms(homonyms)}): Olimanager le prenderebbe per lo stesso studente</span>}
                    </td>
                }
                </tr></tbody>
            </table>

        <table className="commondata">
        <thead>
            <tr>
                <th>email</th><th>permessi</th><th></th>
            </tr>
        </thead>
        <tbody>
          {permissions.map((permission, index) => (
              <tr key={index}>
              <td>{permission.email}</td>
              <td>{ROLE_LABELS[permission.role]}</td>
                <td>{<Button variant="danger" disabled={updating || (profile?.email===permission.email && !profile?.isAdmin)} onClick={() => removePermission(index)}>
                    rimuovi
                </Button>}</td>
            </tr>
          ))}
          {permissions.length === 0 && 
            <tr><td>Nessun permesso configurato</td></tr>
          }
          <tr>
            <td>
            <input
              type="email"
              value={newEmail}
              placeholder="nuova email"
              onChange={e => setNewEmail(e.target.value)}
              />
            </td><td>
              {} <select value={newRole} onChange={e => setNewRole(e.target.value as 'manager' | 'editor' | 'viewer')}>
                {Object.entries(ROLE_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </td>
            <td>
                <Button disabled={updating || !newEmail || !newEmail.includes('@') 
                    || (newEmail===myEmail && countSheetAdmins===1 && !profile?.isAdmin)} 
                    onClick={addPermission}>
                    Aggiungi
                </Button>
            </td>
          </tr>
        </tbody>
        </table>
        <div className="mb-4">
            Legenda:
            <ul className="list-disc list-inside">
                <li><b>responsabile</b>: può dare/togliere i permessi di accesso e chiudere il foglio</li>
                <li><b>aiutante</b>: può aggiungere/modificare/rimuovere righe nel foglio</li>
                <li><b>osservatore</b>: può solo visualizzare le righe del foglio</li>
            </ul>
        </div>
        <div>
        { canModifySensibleData && 
            <Button className="mx-2" variant="danger" disabled={clearingSheet || sheet.nRows===0 || !!sheet.closed || !!sheet.locked} onClick={() => {
                if (confirm(`Sei sicuro di voler svuotare questo foglio? Verranno eliminate ${sheet.nRows} righe.`)) {
                    doClearSheet()
                }
                }}>
                ⚙ Svuota questo foglio ({sheet.nRows} righe)
            </Button>
        }
        { canModifySensibleData && 
            <Button className="mx-2" variant="danger" disabled={deleting || sheet.nRows>0} onClick={() => {
                if (confirm("Sei sicuro di voler eliminare questo foglio? Questa operazione è irreversibile.")) {
                    doDelete()
                }
                }}>
                ⚙ Elimina questo foglio
            </Button>
        }
        </div>
    </>

    async function persistPermissions(next: typeof permissions) {
      setPermissions(next)
      // Keep only the fields defined in PermissionInput
      const cleanPermissions = next.map(permission => ({
        email: permission.email,
        role: permission.role
      }))
      await updateSheet({ variables: { _id: sheet._id, permissions: cleanPermissions },
        refetchQueries: ['getSheet']
      })
    }

    async function addPermission() {
      const email = newEmail.trim()
      if (!email) return
      await persistPermissions([...permissions.filter(p => p.email !== email), { email, role: newRole }])
      setNewEmail('')
      setNewRole('editor')
    }

    async function removePermission(index: number) {
        if (!confirm(`Sei sicuro di voler rimuovere i permessi per ${permissions[index].email}?`)) return
        await persistPermissions(permissions.filter((_, i) => i !== index))
    }

    async function doDelete() {
        await deleteSheet({variables: {_id: sheet._id}})
        router.push('/')
    }

    async function doClearSheet() {
        await deleteAllRows({
            variables: {sheetId: sheet._id},
            refetchQueries: ['getSheet', 'GetRows']
        })
    }

    async function doCloseSheet() {
        if (sheet.anomalies && !confirm("Ci sono delle anomalie nelle righe valide di questo foglio. Sei sicuro di volerlo chiudere lo stesso?")) return
        const emptyRows = sheet.nEmptyRows > 0 ? ` Le righe vuote (${sheet.nEmptyRows}) verranno cancellate.` : ''
        if (!confirm(`Se chiudi il foglio nessuno potrà modificarne le righe e permetterai la finalizzazione dei dati. Finché non verrà finalizzato dagli amministratori potrai riaprirlo se necessario.${emptyRows}`)) return
        await closeSheet({
            variables: {_id: sheet._id},
            refetchQueries: ['getSheet', 'GetRows']
        })
    }

    async function doOpenSheet() {
        if (!confirm("Sei sicuro di voler riaprire questo foglio? Gli aiutanti potranno nuovamente modificarlo, e impedirai la finalizzazione dati.")) return
        await openSheet({
            variables: {_id: sheet._id},
            refetchQueries: ['getSheet']
        })
    }

    async function doLockSheet() {
        if (!confirm("Sei sicuro di voler finalizzare questo foglio? Solo gli amministratori di sistema potranno sbloccarlo.")) return
        await lockSheet({
            variables: {_id: sheet._id},
            refetchQueries: ['getSheet']
        })
    }

    async function doUnlockSheet() {
        await unlockSheet({
            variables: {_id: sheet._id},
            refetchQueries: ['getSheet']
        })
    }
}
