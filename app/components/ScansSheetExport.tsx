import { gql } from "@apollo/client";
import { useState } from "react";
import { useSubscription } from "@apollo/client";
import { Row, ScanSheetJob, Sheet, useDeleteScanSheetJobMutation, useRequestScanSheetGenerationMutation, useScanSheetJobsQuery } from "../graphql/generated"
import Error from "./Error"
import { ObjectId } from "bson"
import Loading from "./Loading"
import OmrWorkerStatus from "./OmrWorkerStatus"
import Button from "./Button"
import { myTimestamp } from "../lib/util";
import useProfile from "../lib/useProfile";
import { schemas } from "../lib/schema";
import { classOrderLabel, hasStudentId, isValidStudentId, maxStudentId, ScanSheetOrder } from "../lib/scanSheetOrder";

const _ = gql`
    query scanSheetJobs($sheetId: ObjectId!) {
        scanSheetJobs(sheetId: $sheetId) {
            _id
            sheetId
            createdBy
            timestamp
            status
            message
            nRows
            nBlankSheets
        }
    }
`;

const __ = gql`
    mutation deleteScanSheetJob($jobId: ObjectId!) {
        deleteScanSheetJob(jobId: $jobId)
    }
`;

const SCAN_SHEET_JOB_UPDATED_SUBSCRIPTION = gql`
    subscription OnScanSheetJobUpdated($sheetId: ObjectId!) {
        scanSheetJobUpdated(sheetId: $sheetId)
    }
`;

function jobContent(job: Pick<ScanSheetJob, 'nRows' | 'nBlankSheets'>) {
    const { nRows, nBlankSheets } = job
    if (nRows == null || nBlankSheets == null) return '—'
    const blank = nBlankSheets === 1 ? '1 foglio vuoto' : `${nBlankSheets} fogli vuoti`
    if (nRows === 0) return nBlankSheets === 1 ? 'Solo foglio vuoto' : `Solo ${blank}`
    const students = nRows === 1 ? '1 studente' : `${nRows} studenti`
    return nBlankSheets === 0 ? students : `${students} + ${blank}`
}

// Student ids of the rows: how many have one, how many olisheet would reject
// (more than 4 digits) and which are repeated (compared as numbers, as the scan matching does).
function studentIdStats(rows: Row[]) {
    const withId = rows.filter(row => hasStudentId(row.data?.id))
    const invalid = withId.filter(row => !isValidStudentId(row.data?.id)).length
    const counts = new Map<string, number>()
    for (const row of withId) {
        const key = isValidStudentId(row.data?.id) ? String(Number(row.data.id)) : String(row.data.id).trim()
        counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    const duplicates = [...counts].filter(([, n]) => n > 1).map(([id]) => id)
    return { nWithId: withId.length, invalid, duplicates }
}

function StudentIdSummary({ rows }: { rows: Row[] }) {
    const { nWithId, invalid, duplicates } = studentIdStats(rows)
    return <div className="my-2">
        <p>ID studente: {nWithId} {rows.length === 1 ? 'riga' : 'righe'} su {rows.length}</p>
        {invalid > 0 && <p className="text-red-700">
            {invalid === 1 ? 'Un ID studente non è valido' : `${invalid} ID studente non sono validi`}: devono essere numeri di al massimo 4 cifre.
        </p>}
        {duplicates.length > 0 && <p className="text-red-700">
            ID studente ripetuti: {duplicates.slice(0, 10).join(', ')}{duplicates.length > 10 ? '…' : ''}.
        </p>}
    </div>
}

export default function ScansPdfExport({sheet, rows}:{
    sheet: Sheet
    rows: Row[]
}) {
    const { data: jobsData, loading: jobsLoading, error: jobsError, refetch: refetchJobs } = useScanSheetJobsQuery({
        variables: { sheetId: new ObjectId(sheet._id) },
        fetchPolicy: 'cache-and-network',
    })
    const { error: subscriptionError } = useSubscription(SCAN_SHEET_JOB_UPDATED_SUBSCRIPTION, {
        variables: { sheetId: new ObjectId(sheet._id) },
        onData: () => { refetchJobs() },
    });
    const profile = useProfile()
    const canManage = !!profile && (profile.isAdmin
        || sheet.permissions.some(p => p.email && p.email === profile.email && p.role === 'manager'))
    const [deleteJob, { loading: deleteLoading, error: deleteError }] = useDeleteScanSheetJobMutation()
    const [requestGeneration, { loading: requestLoading, error: requestError }] = useRequestScanSheetGenerationMutation()

    const [options, setOptions] = useState<ScanSheetOrder | null>(null)
    const classLabel = classOrderLabel(schemas[sheet.schema]?.fields.map(field => field.name) ?? [])
    const nWithoutId = rows.filter(row => !hasStudentId(row.data?.id)).length

    async function handleAllRows(order: ScanSheetOrder) {
        setOptions(null)
        // senza selectedRowIds il server prende tutte le righe del foglio
        await requestGeneration({ variables: { sheetId: new ObjectId(sheet._id), order } })
        await refetchJobs()
    }

    async function handleBlankSheet() {
        // nessuna riga: il PDF contiene solo il foglio bianco che viene sempre aggiunto in fondo
        await requestGeneration({ variables: { sheetId: new ObjectId(sheet._id), selectedRowIds: [] } })
        await refetchJobs()
    }

    async function handleDelete(jobId: ObjectId) {
        if (!window.confirm('Eliminare il PDF dei fogli-risposta?')) return
        await deleteJob({ variables: { jobId } })
        await refetchJobs()
    }

    return <div>
        {canManage && <>
            <h2>Generazione fogli-risposta a lettura ottica</h2>
            <OmrWorkerStatus type="olisheet" />
            <Error error={requestError} />
            <StudentIdSummary rows={rows} />
            <div className="flex items-center gap-2 mt-2">
                <Button disabled={requestLoading || rows.length === 0 || options !== null} onClick={() => setOptions({ by: 'name', idFirst: false })}>
                    Genera fogli-risposta…
                </Button>
                <span>Per tutti gli studenti: prima di generarli si potrà scegliere l&apos;ordine dei fogli</span>
            </div>
            {options && <div className="my-2 p-3 border border-gray-300 rounded space-y-2" role="group" aria-label="Ordine dei fogli-risposta">
                <p>
                    {rows.length === 1 ? 'Il PDF conterrà il foglio-risposta dell\'unico studente del foglio.'
                        : `Il PDF conterrà i fogli-risposta di tutti i ${rows.length} studenti del foglio, in questo ordine:`}
                </p>
                <label className="block">
                    <input type="radio" name="scan-sheet-order" checked={options.by === 'name'}
                        onChange={() => setOptions({ ...options, by: 'name' })} /> cognome e nome
                </label>
                {classLabel && <label className="block">
                    <input type="radio" name="scan-sheet-order" checked={options.by === 'class'}
                        onChange={() => setOptions({ ...options, by: 'class' })} /> {classLabel}
                </label>}
                <label className="block">
                    <input type="checkbox" checked={options.idFirst}
                        onChange={e => setOptions({ ...options, idFirst: e.target.checked })} /> prima gli studenti che hanno già l&apos;ID studente, in ordine di ID
                </label>
                {nWithoutId > 0 && <p>
                    {nWithoutId === 1 ? 'Uno studente non ha l\'ID studente: riceverà' : `${nWithoutId} studenti non hanno l'ID studente: riceveranno`} automaticamente
                    {nWithoutId === 1 ? ` l'ID ${maxStudentId(rows) + 1}` : ` nuovi ID, da ${maxStudentId(rows) + 1} in poi, nell'ordine scelto`}.
                    Gli ID già presenti non cambiano.
                </p>}
                <div className="flex gap-2">
                    <Button disabled={requestLoading} onClick={() => handleAllRows(options)}>Genera</Button>
                    <Button variant="secondary" onClick={() => setOptions(null)}>Annulla</Button>
                </div>
            </div>}
            <p className="my-2">
                Se si desidera generare i fogli-risposta solo per alcuni studenti, nella
                pagina INSERIMENTO DATI selezionare gli studenti interessati e scegliere
                la voce di menu &laquo;Genera fogli-risposta per la selezione&raquo;.
            </p>
            <div className="flex items-center gap-2">
                <Button disabled={requestLoading} onClick={handleBlankSheet}>
                    Genera foglio vuoto
                </Button>
                <span>(Per avere alcune copie di riserva)</span>
            </div>
            <div className="my-8"/>
        </>}

        <h2>Fogli-risposta generati</h2>
        {!canManage && <OmrWorkerStatus type="olisheet" />}
        {jobsLoading && <Loading />}
        <Error error={jobsError} />
        <Error error={subscriptionError} />
        <Error error={deleteError} />
        {jobsData?.scanSheetJobs && jobsData.scanSheetJobs.length > 0 ? (
            <table className="border-collapse border border-gray-300 w-auto">
                <thead>
                    <tr className="bg-gray-100">
                        <th className="border border-gray-300 px-4 py-2 text-center">Data</th>
                        <th className="border border-gray-300 px-4 py-2 text-center">Contenuto</th>
                        <th className="border border-gray-300 px-4 py-2 text-center">Stato</th>
                        <th className="border border-gray-300 px-4 py-2 text-center">File</th>
                        {canManage && <th className="border border-gray-300 px-4 py-2"></th>}
                    </tr>
                </thead>
                <tbody>
                    {jobsData.scanSheetJobs.map(job => {
                        return (
                            <tr key={job._id.toString()}>
                                <td className="border border-gray-300 px-4 py-2 whitespace-nowrap">
                                    {myTimestamp(job.timestamp)}
                                </td>
                                <td className="border border-gray-300 px-4 py-2 whitespace-nowrap long">
                                    {jobContent(job)}
                                </td>
                                <td className="border border-gray-300 px-4 py-2">
                                    <span className={`px-2 py-1 rounded text-sm ${
                                        job.status === 'completed' 
                                            ? 'bg-green-100 text-green-800' 
                                            : job.status === 'pending'
                                            ? 'bg-yellow-100 text-yellow-800'
                                            : 'bg-gray-100 text-gray-800'
                                    }`}>
                                        {job.status || 'unknown'}
                                    </span>
                                </td>
                                <td className="border border-gray-300 px-4 py-2">
                                    { job.status === 'completed' 
                                        ?    <a 
                                                href={`/scansheet/${job._id}/pdf`}
                                                className="text-blue-600 hover:text-blue-800 underline"
                                                download
                                            >
                                                Scarica PDF
                                            </a>
                                        : (job.message || '???')
                                    }
                                </td>
                                {canManage && <td className="border border-gray-300 px-4 py-2">
                                    {job.status !== 'processing' &&
                                        <Button variant="danger" disabled={deleteLoading} onClick={() => handleDelete(job._id)}>
                                            elimina
                                        </Button>}
                                </td>}
                            </tr>
                        )
                    })}
                </tbody>
            </table>
        ) : (
            !jobsLoading && <p className="text-gray-500">Non è ancora stato generato nessun foglio-risposta.</p>
        )}
        <p className="mt-2">
            In fondo a ogni PDF viene sempre aggiunto un foglio vuoto da fotocopiare
            per i partecipanti non registrati.
        </p>
    </div>
}
