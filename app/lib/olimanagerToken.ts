import type { Collection, ObjectId, WithoutId } from 'mongodb'
import type { Account } from './models'
import { logOlimanagerEvent } from './logging'

// OAuth tokens of olimanager, one set per user, kept only on the server in
// `accounts` (docs/olimanager.md, «Rinnovo del token»). The access token lasts
// a few hours; it is refreshed with the refresh token, which olimanager
// rotates: the old refresh token and the old access token stop working at
// once. A lock in the account serializes refreshes across app instances and
// the worker, because two refreshes with the same refresh token would make
// the second one fail and lose the chain.

export class OlimanagerLoginRequired extends Error {}
/** The refresh failed for a temporary reason (network, olimanager down): retry later. */
export class OlimanagerTokenUnavailable extends Error {}

export type AccountsCollection = Pick<Collection<WithoutId<Account>>, 'findOne' | 'findOneAndUpdate' | 'updateOne'>

export type TokenOptions = {
    /** A token olimanager rejected with 401: never return it again without refreshing. */
    rejected?: string
    url?: string, clientId?: string, clientSecret?: string
    request?: typeof fetch
    now?: () => number
    wait?: (ms: number) => Promise<void>
}

const PROVIDER = 'olimanager'
const MIN_VALIDITY_MS = 2 * 60_000
const LOCK_MS = 30_000
const POLL_MS = 250
const MAX_WAIT_MS = 35_000

export function hasApiScope(scope: unknown): boolean | null {
    return typeof scope === 'string' ? scope.split(/\s+/).includes('api') : null
}

export function findOlimanagerAccount(accounts: AccountsCollection, userId: ObjectId) {
    return accounts.findOne({ provider: PROVIDER, userId }, { sort: { updatedAt: -1 } })
}

/**
 * Whether olimanager can be read on behalf of the user, without contacting
 * it: the scope must include api (unknown for accounts saved before the scope
 * was stored: `fallbackScope`, from the session) and there must be a valid
 * access token or a refresh token.
 */
export function olimanagerAccountStatus(account: Account | null, fallbackScope: boolean | null = null, now = Date.now()) {
    const scope = (account ? hasApiScope(account.scope) : null) ?? fallbackScope
    const valid = !!account?.accessToken && !!account.expiresAt && account.expiresAt.getTime() > now
    return { scope, ready: scope === true && (valid || !!account?.refreshToken) }
}

export async function getOlimanagerAccessToken(accounts: AccountsCollection, userId: ObjectId, options: TokenOptions = {}): Promise<string> {
    const now = options.now ?? Date.now
    const wait = options.wait ?? ((ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms)))
    const deadline = now() + MAX_WAIT_MS
    for (;;) {
        const account = await findOlimanagerAccount(accounts, userId)
        if (!account) throw new OlimanagerLoginRequired('Sessione di olimpiadi-scientifiche assente: esci e accedi nuovamente.')
        const scope = hasApiScope(account.scope)
        if (scope === false) throw new OlimanagerLoginRequired('Questa sessione non ha lo scope api. Esci e accedi nuovamente.')
        const fresh = !!account.accessToken && account.accessToken !== options.rejected
            && !!account.expiresAt && account.expiresAt.getTime() > now() + MIN_VALIDITY_MS
        // An unknown scope (account saved before it was stored) is learnt from the refresh.
        if (fresh && scope === true) return account.accessToken!
        if (!account.refreshToken) throw new OlimanagerLoginRequired('La sessione di olimpiadi-scientifiche è scaduta. Esci e accedi nuovamente.')
        const locked = await accounts.findOneAndUpdate(
            { _id: account._id, refreshToken: account.refreshToken,
                $or: [{ refreshLockedUntil: { $exists: false } }, { refreshLockedUntil: { $lte: new Date(now()) } }] },
            { $set: { refreshLockedUntil: new Date(now() + LOCK_MS) } })
        if (locked) return refresh(accounts, account, options, now)
        // Another process is refreshing: wait for its token.
        if (now() > deadline) throw new OlimanagerTokenUnavailable('Rinnovo del token di olimpiadi-scientifiche in corso: riprovare.')
        await wait(POLL_MS)
    }
}

async function refresh(accounts: AccountsCollection, account: Account, options: TokenOptions, now: () => number): Promise<string> {
    const url = options.url ?? process.env.OLIMANAGER_URL
    const clientId = options.clientId ?? process.env.OLIMANAGER_OAUTH_CLIENT_ID
    const clientSecret = options.clientSecret ?? process.env.OLIMANAGER_OAUTH_CLIENT_SECRET
    const current = { _id: account._id, refreshToken: account.refreshToken }
    const unlock = () => accounts.updateOne(current, { $unset: { refreshLockedUntil: '' } })
    if (!url || !clientId || !clientSecret) {
        await unlock()
        throw new Error('Configurare OLIMANAGER_URL, OLIMANAGER_OAUTH_CLIENT_ID e OLIMANAGER_OAUTH_CLIENT_SECRET.')
    }
    let response: Response
    let body: { access_token?: unknown, refresh_token?: unknown, expires_in?: unknown, scope?: unknown, id_token?: unknown, error?: unknown } = {}
    try {
        response = await (options.request ?? fetch)(`${url.replace(/\/$/, '')}/o/token/`, {
            method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(15_000),
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                Authorization: `Basic ${Buffer.from(`${encodeURIComponent(clientId)}:${encodeURIComponent(clientSecret)}`).toString('base64')}`,
            },
            body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: account.refreshToken! }).toString(),
        })
        body = await response.json().catch(() => ({}))
    } catch {
        await unlock()
        logOlimanagerEvent('oauth_refresh', { outcome: 'unavailable' })
        throw new OlimanagerTokenUnavailable('olimpiadi-scientifiche non raggiungibile: riprovare.')
    }
    if (response.ok && typeof body.access_token === 'string' && body.access_token && typeof body.refresh_token === 'string'
        && body.refresh_token && typeof body.expires_in === 'number' && body.expires_in > 0) {
        await accounts.updateOne(current, {
            $set: {
                accessToken: body.access_token, refreshToken: body.refresh_token,
                expiresAt: new Date(now() + body.expires_in * 1000),
                ...(typeof body.scope === 'string' ? { scope: body.scope } : {}),
                ...(typeof body.id_token === 'string' ? { idToken: body.id_token } : {}),
                updatedAt: new Date(now()),
            },
            $unset: { refreshLockedUntil: '' },
        })
        logOlimanagerEvent('oauth_refresh', { outcome: 'refreshed', status: response.status, hasApiScope: hasApiScope(body.scope), expiresInSeconds: body.expires_in })
        if (hasApiScope(body.scope) === false) throw new OlimanagerLoginRequired('Questa sessione non ha lo scope api. Esci e accedi nuovamente.')
        return body.access_token
    }
    if (response.status === 400 && body.error === 'invalid_grant') {
        // Refresh token revoked or expired, or the user disabled: only a new login helps.
        await accounts.updateOne(current, { $unset: { refreshToken: '', refreshLockedUntil: '' } })
        logOlimanagerEvent('oauth_refresh', { outcome: 'login_required', status: response.status })
        throw new OlimanagerLoginRequired('La sessione di olimpiadi-scientifiche è scaduta. Esci e accedi nuovamente.')
    }
    await unlock()
    logOlimanagerEvent('oauth_refresh', { outcome: 'unavailable', status: response.status })
    throw new OlimanagerTokenUnavailable(`olimpiadi-scientifiche ha risposto HTTP ${response.status} al rinnovo del token: riprovare.`)
}
