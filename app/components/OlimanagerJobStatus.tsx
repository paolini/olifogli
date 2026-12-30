'use client'
import { useState } from 'react'
import { gql, useQuery, useMutation } from '@apollo/client'
import { Check, ChevronDown, ChevronUp, Copy, Link2, Lock, LockOpen, RefreshCw, Send, ShieldCheck, UserPlus, Users } from 'lucide-react'
import type { ObjectId } from 'bson'
import Button from './Button'
import ErrorElement from './Error'

const GET_JOBS = gql`
  query OlimanagerJobs($sheetIds: [ObjectId!]) {
    olimanagerJobs(sheetIds: $sheetIds) {
      _id operation checkMode status totalRows succeededRows failedRows skippedRows createdAt error
    }
  }
`
const GET_WORKER_STATUS = gql`
  query OlifogliWorkerStatus {
    olifogliWorkerStatus { running activeWorkers lastSeenAt }
  }
`
const GET_ITEMS = gql`
  query OlimanagerJobItems($jobId: ObjectId!, $after: ObjectId, $failedOnly: Boolean, $limit: Int) {
    olimanagerJobItems(jobId: $jobId, after: $after, failedOnly: $failedOnly, limit: $limit) {
      _id rowId rowSurname sheetId sheetName status attempts error checkResult differences participantId competitorId competitorCreated participantCreated multipleCompetitorsMatched
      resultDifferences { field localValue remoteValue }
    }
  }
`
const RESUME_JOB = gql`
  mutation ResumeOlimanagerCheck($jobId: ObjectId!) {
    resumeOlimanagerCheck(jobId: $jobId) { _id status }
  }
`
const statusLabels: Record<string, string> = {
  queued: 'In attesa del worker', preparing: 'Preparazione', running: 'In corso',
  completed: 'Completato', completed_with_errors: 'Completato con errori', failed: 'Fallito',
  pending: 'In attesa', succeeded: 'Completata', skipped: 'Saltata', needs_login: 'In attesa di nuovo login OAuth',
  matched: 'Collegamento valido e anagrafica corrispondente', unmatched: 'Non abbinata', different: 'Anagrafica diversa',
  not_found: 'Partecipante non trovato nella gara prevista', wrong_contest: 'Gara diversa', wrong_school: 'Scuola diversa',
  unverifiable: 'Operazione non riuscita', created: 'Partecipante creato', linked: 'Partecipante trovato e collegato',
  results_updated: 'Risultati inviati', results_unchanged: 'Risultati già corrispondenti', results_conflict: 'Disallineamento nei risultati da risolvere',
  already_linked: 'Collegamento già presente e verificato', absent: 'Assente: operazione saltata',
  not_linked: 'Non collegata a Olimanager: invio saltato',
  awaiting_confirmation: 'Anteprima in attesa di conferma', cancelled: 'Annullato',
  imported: 'Riga creata', already_present: 'Partecipante già presente: riga non creata',
}
type Job = { _id: string, operation: string, checkMode?: string | null, skippedRows?: number | null, status: string, totalRows: number, succeededRows: number, failedRows: number, createdAt: string, error?: string }
type Item = { _id: string, resultDifferences?: { field: string, localValue: string, remoteValue: string }[] | null, competitorCreated?: boolean, multipleCompetitorsMatched?: boolean, checkResult?: string | null, differences?: string[], participantId?: string, competitorId?: string, rowId: string, rowSurname?: string | null, sheetId?: string, sheetName?: string | null, status: string, attempts: number, error?: string }

// Jobs still running or waiting for someone: shown first, under «In corso».
const ACTIVE = ['queued', 'preparing', 'running', 'needs_login', 'awaiting_confirmation']
// Finished jobs shown before «Mostra lavori precedenti».
const RECENT_JOBS = 5
const ITEMS_PAGE = 100
const badges: Record<string, [string, string]> = {
  queued: ['In attesa', 'bg-gray-100 text-gray-700'], preparing: ['Preparazione', 'bg-blue-100 text-blue-800'],
  running: ['In corso', 'bg-blue-100 text-blue-800'], completed: ['Completato', 'bg-green-100 text-green-800'],
  completed_with_errors: ['Con errori', 'bg-amber-100 text-amber-800'], failed: ['Fallito', 'bg-red-100 text-red-800'],
  needs_login: ['Serve un nuovo login', 'bg-amber-100 text-amber-800'], awaiting_confirmation: ['Da confermare', 'bg-blue-100 text-blue-800'],
  cancelled: ['Annullato', 'bg-gray-100 text-gray-700'],
}
const smallButton = 'inline-flex items-center gap-1 rounded border border-gray-300 bg-white px-2 py-0.5 text-sm text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:text-gray-400'

function jobTitle(job: Job): [string, typeof Send] {
  switch (job.operation) {
    case 'import_participants': return ['Importazione partecipanti', UserPlus]
    case 'decrypt_sheets': return ['Decrittazione fogli', LockOpen]
    case 'crypt_sheets': return ['Crittografia fogli', Lock]
    case 'update_results': return ['Invio risultati', Send]
    case 'match_or_create_participants': return ['Crea/abbina partecipanti', Users]
    default: return job.checkMode === 'remote' ? ['Verifica collegamenti', Link2] : ['Verifica locale', ShieldCheck]
  }
}

function when(iso: string) {
  const date = new Date(iso)
  const time = date.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })
  const day = new Date(date), today = new Date()
  day.setHours(0, 0, 0, 0); today.setHours(0, 0, 0, 0)
  const days = Math.round((today.getTime() - day.getTime()) / 86_400_000)
  return days === 0 ? `oggi ${time}` : days === 1 ? `ieri ${time}` : `${date.toLocaleDateString('it-IT')} ${time}`
}

export default function OlimanagerJobStatus({ sheetIds }: { sheetIds?: ObjectId[] }) {
  const [selected, setSelected] = useState<string | null>(null)
  // Only the failed rows of the selected job, without scrolling through the others.
  const [failedOnly, setFailedOnly] = useState(false)
  const [showOlder, setShowOlder] = useState(false)
  const { data, error, loading, refetch } = useQuery<{ olimanagerJobs: Job[] }>(GET_JOBS, {
    variables: { sheetIds }, fetchPolicy: 'network-only',
  })
  const worker = useQuery<{ olifogliWorkerStatus: { running: boolean, activeWorkers: number, lastSeenAt?: string | null } }>(GET_WORKER_STATUS, {
    fetchPolicy: 'network-only', pollInterval: 10_000,
  })
  const items = useQuery<{ olimanagerJobItems: Item[] }>(GET_ITEMS, {
    variables: { jobId: selected, failedOnly, limit: ITEMS_PAGE }, skip: !selected, fetchPolicy: 'network-only',
  })
  const [resume, resumeState] = useMutation(RESUME_JOB, { refetchQueries: ['OlimanagerJobs'] })
  const jobs = data?.olimanagerJobs || []
  const active = jobs.filter(job => ACTIVE.includes(job.status))
  const finished = jobs.filter(job => !ACTIVE.includes(job.status))
  const recent = showOlder ? finished : finished.slice(0, RECENT_JOBS)
  const status = worker.data?.olifogliWorkerStatus
  const workerBadge: [string, string] = worker.error ? ['Stato non verificabile', 'bg-amber-100 text-amber-800']
    : !status ? ['Verifica in corso…', 'bg-gray-100 text-gray-700']
    : status.running ? [`In esecuzione${status.activeWorkers > 1 ? ` (${status.activeWorkers} istanze)` : ''}`, 'bg-green-100 text-green-800']
    : ['Nessun worker attivo', 'bg-gray-100 text-gray-700']
  const lastSeen = !worker.error && status && !status.running && status.lastSeenAt
    ? `Ultimo segnale: ${new Date(status.lastSeenAt).toLocaleString('it-IT')}` : ''

  function open(jobId: string, onlyFailed: boolean) {
    setSelected(selected === jobId && failedOnly === onlyFailed ? null : jobId)
    setFailedOnly(onlyFailed)
  }

  function renderJob(job: Job) {
    const [title, Icon] = jobTitle(job)
    const [badge, badgeClass] = badges[job.status] || [statusLabels[job.status] || job.status, 'bg-gray-100 text-gray-700']
    const done = job.succeededRows + job.failedRows + (job.skippedRows || 0)
    const running = ['preparing', 'running'].includes(job.status)
    const isOpen = selected === job._id
    return <li key={job._id} className="border-t border-gray-200 py-2">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 font-medium"><Icon size={16} aria-hidden="true" className="text-gray-500" />{title}</div>
          {running && job.totalRows > 0 && <div className="my-1 h-1 rounded bg-gray-200" role="progressbar"
            aria-valuemin={0} aria-valuemax={job.totalRows} aria-valuenow={done} aria-label={`${title}: avanzamento`}>
            <div className="h-1 rounded bg-blue-600" style={{ width: `${Math.round(100 * done / job.totalRows)}%` }} />
          </div>}
          <div className="text-sm text-gray-600">
            {when(job.createdAt)}
            {' · '}{running || job.status === 'queued' ? `${done}/${job.totalRows} righe` : `${job.succeededRows} ok`}
            {job.failedRows > 0 && <>{' · '}<button type="button" className="text-red-700 underline"
              onClick={() => open(job._id, true)}>{job.failedRows} {job.failedRows === 1 ? 'errore' : 'errori'}</button></>}
            {(job.skippedRows || 0) > 0 && ` · ${job.skippedRows} ${job.operation === 'check_participants' ? 'non abbinate' : 'saltate'}`}
          </div>
          {job.error && <p className="text-sm text-red-700">{job.error}</p>}
          {job.status === 'needs_login' && <Button className="mt-1 text-sm" disabled={resumeState.loading} onClick={async () => {
            try { await resume({ variables: { jobId: job._id } }) } catch { /* Apollo exposes the error above. */ }
          }}>Riprendi con la sessione attuale</Button>}
        </div>
        <span className={`whitespace-nowrap rounded px-2 py-0.5 text-xs ${badgeClass}`}>{badge}</span>
        <button type="button" className={smallButton} aria-expanded={isOpen} onClick={() => open(job._id, isOpen ? failedOnly : false)}>
          {isOpen ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}Dettagli
        </button>
      </div>
      {isOpen && renderItems(job)}
    </li>
  }

  function renderItems(job: Job) {
    const entries = items.data?.olimanagerJobItems || []
    const expected = failedOnly ? job.failedRows : job.totalRows
    const filter = (onlyFailed: boolean, label: string) => <button type="button" aria-pressed={failedOnly === onlyFailed}
      className={`rounded border px-2 py-0.5 text-xs ${failedOnly === onlyFailed ? 'border-blue-300 bg-blue-50 text-blue-800' : 'border-gray-300 text-gray-700 hover:bg-gray-100'}`}
      onClick={() => setFailedOnly(onlyFailed)}>{label}</button>
    return <div className="mt-2 rounded border border-gray-200 bg-gray-50 p-2">
      <div className="mb-2 flex gap-2" role="group" aria-label="Righe da mostrare">
        {filter(false, `Tutte (${job.totalRows})`)}
        {filter(true, `Solo errori (${job.failedRows})`)}
      </div>
      {items.error && <ErrorElement error={items.error} />}
      {!items.loading && !items.error && entries.length === 0 && <p className="text-sm text-gray-600">{failedOnly ? 'Nessuna riga con errori.' : 'Nessuna riga.'}</p>}
      {entries.length > 0 && <table className="w-full text-sm">
        <thead><tr className="text-left text-gray-600"><th className="pr-2 font-normal">Foglio</th><th className="pr-2 font-normal">Riga</th><th className="font-normal">Esito</th></tr></thead>
        <tbody>{entries.map(item => <tr key={item._id} className="border-t border-gray-200 align-top">
          <td className="py-1 pr-2">{item.sheetId ? <a className="underline" href={`/sheet/${item.sheetId}`}>{item.sheetName || 'Foglio'}</a> : '—'}</td>
          <td className="whitespace-nowrap py-1 pr-2">{item.rowSurname || 'Riga'} <CopyRowId rowId={String(item.rowId)} /></td>
          <td className="py-1">
            <span className={item.status === 'failed' && !item.error ? 'text-red-700' : undefined}>{statusLabels[item.checkResult || item.status] || item.status}</span>
            {item.participantId && <span className="text-gray-600"> — partecipante {item.participantId}</span>}
            {item.competitorCreated && <span className="text-gray-600"> — nuova anagrafica</span>}
            {item.multipleCompetitorsMatched && <span className="text-amber-700"> — Più anagrafiche compatibili: verificare l’abbinamento.</span>}
            {item.error && <div className="text-red-700">{item.error}</div>}
            {!!item.resultDifferences?.length && <ul className="ml-4 list-disc">
              {item.resultDifferences.map(difference => <li key={difference.field}>
                {difference.field}: Olifogli {difference.localValue}; Olimanager {difference.remoteValue}
              </li>)}
            </ul>}
          </td>
        </tr>)}</tbody>
      </table>}
      {entries.length > 0 && entries.length < expected && <button type="button" className={`${smallButton} mt-2`} disabled={items.loading} onClick={async () => {
        await items.fetchMore({ variables: { after: entries.at(-1)!._id },
          updateQuery: (previous, { fetchMoreResult }) => ({ olimanagerJobItems: [
            ...previous.olimanagerJobItems, ...(fetchMoreResult?.olimanagerJobItems || []),
          ] }),
        })
      }}>Mostra altre righe ({entries.length} di {expected})</button>}
    </div>
  }

  return <section className="my-2 hide-print">
    <div className="flex items-center gap-2">
      <span role="status" className={`rounded px-2 py-0.5 text-xs ${workerBadge[1]}`}>Worker: {workerBadge[0]}</span>
      <span className="flex-1" />
      <button type="button" className={smallButton} disabled={loading || items.loading} onClick={async () => {
          // Each query displays its own error; a failed presence check must not block queue refreshes.
          await Promise.allSettled([
            refetch(), worker.refetch(),
            ...(selected ? [items.refetch({ jobId: selected, after: null, failedOnly, limit: ITEMS_PAGE })] : []),
          ])
        }}><RefreshCw size={14} aria-hidden="true" />Aggiorna</button>
    </div>
    {lastSeen && <p className="mt-1 text-xs text-gray-600">{lastSeen}</p>}
    {resumeState.error && <ErrorElement error={resumeState.error} />}
    {error && <ErrorElement error={error} />}
    {!loading && !error && jobs.length === 0 && <p className="mt-3 text-gray-600">Nessun lavoro: qui compaiono verifiche, trasferimenti Olimanager e crittografia dei fogli.</p>}
    {active.length > 0 && <>
      <h3 className="mt-3 text-sm text-gray-600">In corso</h3>
      <ul>{active.map(renderJob)}</ul>
    </>}
    {finished.length > 0 && <>
      <h3 className="mt-3 text-sm text-gray-600">Recenti</h3>
      <ul>{recent.map(renderJob)}</ul>
      {finished.length > RECENT_JOBS && <div className="border-t border-gray-200 pt-2 text-center">
        <button type="button" className={smallButton} onClick={() => setShowOlder(!showOlder)}>
          {showOlder ? 'Nascondi lavori precedenti' : `Mostra lavori precedenti (${finished.length - RECENT_JOBS})`}
        </button>
      </div>}
    </>}
  </section>
}

function CopyRowId({ rowId }: { rowId: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  return <>
    <button type="button" className="inline-flex items-center gap-1 rounded p-1 text-gray-600 hover:bg-gray-100"
      title="Copia ID riga" aria-label="Copia ID riga" onClick={async () => {
        try {
          await navigator.clipboard.writeText(rowId)
          setStatus('copied')
        } catch {
          setStatus('failed')
        }
      }}>
      {status === 'copied' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
    </button>
    <span role="status" className="text-xs">
      {status === 'copied' && 'Copiato'}
      {status === 'failed' && <>Copia non riuscita: <code className="select-all">{rowId}</code></>}
    </span>
  </>
}
