#!/usr/bin/env node
import { isJobDelegated } from './app/lib/olimanagerJobCredentials'
import { getOlimanagerAccessToken, OlimanagerLoginRequired } from './app/lib/olimanagerToken'
import { createResultsSender } from './app/lib/olimanagerResultsTransfer'
import { createParticipantMatcher } from './app/lib/olimanagerParticipantMatch'
import { CheckFailed, createOlimanagerRequester, createRemoteInspector, LoginRequired, type OlimanagerAccess } from './app/lib/olimanagerRemoteCheck'
import { createParticipantImportRunner, fetchContestParticipants } from './app/lib/olimanagerParticipantImport'
import { loadEnvConfig } from '@next/env'
import { MongoClient } from 'mongodb'
import { randomUUID } from 'node:crypto'
import { hostname } from 'node:os'
import { parseArgs } from 'node:util'
import { setTimeout as delay } from 'node:timers/promises'
import { ensureJobIndexes, runNextOlimanagerJob, type Transaction } from './app/lib/olimanagerJobs'
import { validateOlimanagerJobRow } from './app/lib/olimanagerJobValidation'
import { logDiagnostic, serverLog, setLogSource } from './app/lib/logging'
import { publishAppLogsToRedis, stopPublishingAppLogs } from './app/lib/appLogPublisher'
import { createSheetEncryptor, openSheetEncryptionKey, createSheetDecryptor, openSheetDecryptionPassword } from './app/lib/sheetEncryption'
import { receiveSheetEncryptionKeys } from './app/lib/sheetEncryptionTransport'
import { ObjectId } from 'mongodb'
import { startWorkerHeartbeat } from './app/lib/workerHeartbeat'
import { runWorkerLoop } from './app/lib/workerLoop'
import { checkSessionSecret } from './app/lib/sessionSecret'

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== 'production')
setLogSource('worker')
const { values } = parseArgs({ options: { once: { type: 'boolean', default: false }, help: { type: 'boolean', default: false } } })
let stopping = false
process.on('SIGINT', () => { stopping = true })
process.on('SIGTERM', () => { stopping = true })

async function main() {
    if (values.help) {
        console.log('Uso: npm run olifogli:worker -- [--once]\nVerifica collegamenti, crea/abbina partecipanti, importa partecipanti, invia risultati su Olimanager o cifra/decifra i fogli secondo il lavoro accodato. --once elabora al massimo un lavoro.')
        return
    }
    checkSessionSecret()
    publishAppLogsToRedis()
    const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://localhost:27017/olifogli')
    const encryptionKeys = new Map<string, ReturnType<typeof createSheetEncryptor> | ReturnType<typeof createSheetDecryptor>>()
    const disposeSecrets = new Map<string, () => void>()
    let stopHeartbeat: (() => Promise<void>) | undefined
    let stopReceiving: (() => void) | undefined
    let heartbeat: ReturnType<typeof setInterval> | undefined
    try {
        await client.connect()
        const db = client.db()
        await ensureJobIndexes(db)
        const transaction: Transaction = async fn => {
            const session = client.startSession()
            try { return await session.withTransaction(() => fn(session)) }
            finally { await session.endSession() }
        }
        stopReceiving = await receiveSheetEncryptionKeys(async (jobId, envelope) => {
            const job = await db.collection('olimanager_jobs').findOne({ _id: new ObjectId(jobId), operation: { $in: ['crypt_sheets', 'decrypt_sheets'] }, status: 'queued',
                cryptKeyExpiresAt: { $gt: new Date() } })
            if (!job || stopping) return false
            if (job.operation === 'decrypt_sheets') {
                const decrypt = createSheetDecryptor(openSheetDecryptionPassword(jobId, envelope))
                disposeSecrets.get(jobId)?.()
                encryptionKeys.set(jobId, decrypt)
                disposeSecrets.set(jobId, decrypt.dispose)
            } else {
                const material = openSheetEncryptionKey(jobId, envelope)
                disposeSecrets.get(jobId)?.()
                encryptionKeys.set(jobId, createSheetEncryptor(material))
                disposeSecrets.set(jobId, () => { material.key.fill(0) })
            }
            return true
        })
        let renewing = false
        heartbeat = setInterval(() => {
            if (renewing) return
            renewing = true
            void (async () => {
                for (const id of encryptionKeys.keys()) {
                    const result = await db.collection('olimanager_jobs').updateOne({ _id: new ObjectId(id),
                        operation: { $in: ['crypt_sheets', 'decrypt_sheets'] }, status: { $in: ['queued', 'preparing', 'running'] }, cryptKeyExpiresAt: { $gt: new Date() } },
                    { $set: { cryptKeyExpiresAt: new Date(Date.now() + 60_000) } })
                    if (!result.matchedCount) {
                        disposeSecrets.get(id)?.()
                        disposeSecrets.delete(id)
                        encryptionKeys.delete(id)
                    }
                }
            })().catch(() => { /* Expired keys fail their jobs; never log material. */ }).finally(() => { renewing = false })
        }, 10_000)
        const workerId = `${hostname()}:${process.pid}:${randomUUID()}`
        stopHeartbeat = await startWorkerHeartbeat(db, workerId, error => logDiagnostic('olifogli.worker.heartbeat_failed', error))
        serverLog('info', 'worker.started')
        const processed = await runWorkerLoop({ once: values.once, shouldStop: () => stopping, delay,
            onError: (error, failures) => logDiagnostic('olifogli.worker.iteration_failed', error, failures > 1 ? 'warn' : 'error'),
            iteration: async () => {
                // The tokens of the administrator who queued the job, refreshed when needed.
                const delegatedAccess = async (job: import('./app/lib/models').OlimanagerJob): Promise<OlimanagerAccess | null> => {
                    const credential = await db.collection<import('./app/lib/models').OlimanagerJobCredential>('olimanager_job_credentials').findOne({ _id: job._id })
                    if (!isJobDelegated(job, credential)) return null
                    const accounts = db.collection<Omit<import('./app/lib/models').Account, '_id'>>('accounts')
                    return async rejected => {
                        try {
                            return await getOlimanagerAccessToken(accounts, job.createdBy, { rejected })
                        } catch (error) {
                            if (error instanceof OlimanagerLoginRequired) throw new LoginRequired()
                            throw new CheckFailed('Rinnovo del token di olimpiadi-scientifiche non riuscito: esito non verificabile.')
                        }
                    }
                }
                const processed = await runNextOlimanagerJob(db, transaction, {
                    workerId, encryptionKeys, validate: validateOlimanagerJobRow, shouldStop: () => stopping,
                    // The preview reads Olimanager with the delegated token; creating rows does not.
                    runImport: async context => createParticipantImportRunner(async job =>
                        fetchContestParticipants(createOlimanagerRequester(job, await delegatedAccess(job)), job.importContestId!))(context),
                    createInspector: async job => {
                        const access = await delegatedAccess(job)
                        if (job.operation === 'update_results') return createResultsSender(job, access)
                        return job.operation === 'match_or_create_participants' ? createParticipantMatcher(job, access) : createRemoteInspector(job, access)
                    },
                })
                // Discard completed jobs' keys immediately, without waiting for the heartbeat.
                for (const id of encryptionKeys.keys()) {
                    const active = await db.collection('olimanager_jobs').findOne({ _id: new ObjectId(id),
                        status: { $in: ['queued', 'preparing', 'running'] } }, { projection: { _id: 1 } })
                    if (!active) {
                        disposeSecrets.get(id)?.()
                        disposeSecrets.delete(id)
                        encryptionKeys.delete(id)
                    }
                }
                return processed
            },
        })
        if (values.once) serverLog('info', processed ? 'worker.once_processed' : 'worker.once_idle')
    } finally {
        clearInterval(heartbeat)
        stopReceiving?.()
        for (const dispose of disposeSecrets.values()) dispose()
        encryptionKeys.clear()
        try { await stopHeartbeat?.() }
        catch (error) { logDiagnostic('olifogli.worker.heartbeat_stop_failed', error) }
        finally {
            await client.close()
            await stopPublishingAppLogs().catch(error => logDiagnostic('olifogli.worker.redis_close_failed', error, 'warn'))
            serverLog('info', 'worker.stopped')
        }
    }
}
main().catch(error => { logDiagnostic('olifogli.worker.failed', error); process.exitCode = 1 })
