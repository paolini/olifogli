import type { OlimanagerJob, OlimanagerJobCredential } from './models'

// OAuth delegation of a job (docs/worker.md): the worker reads olimanager with
// the tokens of the administrator who queued the job, refreshed when needed
// (olimanagerToken.ts), while the delegation exists. It is deleted when the
// job ends and expires on its own after DELEGATION_DAYS.
export const DELEGATION_DAYS = 7

export function delegateJobAccess(job: OlimanagerJob, now = Date.now()): OlimanagerJobCredential {
    return { _id: job._id, userId: job.createdBy, expiresAt: new Date(now + DELEGATION_DAYS * 86_400_000) }
}

/** Whether the credential delegates the job to its creator (older encrypted ones do not). */
export function isJobDelegated(job: OlimanagerJob, credential: Partial<OlimanagerJobCredential> | null, now = Date.now()): boolean {
    return !!credential?._id?.equals(job._id) && !!credential.userId?.equals(job.createdBy)
        && !!credential.expiresAt && credential.expiresAt.getTime() > now
}
