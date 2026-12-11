import { createHash, randomBytes } from 'node:crypto'
import type { Collection, ObjectId } from 'mongodb'
import type { ApiToken } from './models'

/*
 * Personal API tokens (docs/api-token.md). A token is `olf_` followed by 43
 * base64url characters (32 random bytes); only its SHA-256 hash is stored, so
 * a token is shown once, when it is created.
 */
export const API_TOKEN_PREFIX = 'olf_'
export const API_TOKEN_MAX_DAYS = 365
export const API_TOKEN_MAX_PER_USER = 20
export const API_TOKEN_NAME_MAX_LENGTH = 100
// lastUsedAt is written at most once a minute per token.
const LAST_USED_RESOLUTION_MS = 60_000

export function hashApiToken(token: string): string {
    return createHash('sha256').update(token).digest('hex')
}

export function generateApiToken(): { token: string, hash: string, hint: string } {
    const token = API_TOKEN_PREFIX + randomBytes(32).toString('base64url')
    return { token, hash: hashApiToken(token), hint: token.slice(0, API_TOKEN_PREFIX.length + 4) }
}

/**
 * The token of an `Authorization: Bearer …` header, or null without the
 * header. Any bearer value counts as an attempt: an invalid one must not fall
 * back to the session cookie.
 */
export function bearerToken(authorization: string | null | undefined): string | null {
    if (!authorization) return null
    const match = /^Bearer\s+(\S*)\s*$/i.exec(authorization)
    return match ? match[1] : ''
}

/** Validates a name and a duration chosen by the user; returns an Italian message on error. */
export function apiTokenInputError(name: string, expiresInDays: number): string | null {
    const trimmed = name.trim()
    if (!trimmed) return 'il nome è obbligatorio'
    if (trimmed.length > API_TOKEN_NAME_MAX_LENGTH) return `il nome può avere al massimo ${API_TOKEN_NAME_MAX_LENGTH} caratteri`
    if (!Number.isInteger(expiresInDays) || expiresInDays < 1 || expiresInDays > API_TOKEN_MAX_DAYS) {
        return `la durata deve essere tra 1 e ${API_TOKEN_MAX_DAYS} giorni`
    }
    return null
}

const indexesReady = new WeakMap<Collection<ApiToken>, Promise<void>>()

/** Unique hash and TTL on expiresAt: MongoDB removes expired tokens. */
export function ensureApiTokenIndexes(tokens: Collection<ApiToken>): Promise<void> {
    let ready = indexesReady.get(tokens)
    if (!ready) {
        ready = (async () => {
            await tokens.createIndex({ hash: 1 }, { unique: true })
            await tokens.createIndex({ userId: 1, createdAt: -1 })
            await tokens.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
        })()
        indexesReady.set(tokens, ready)
        // A failed attempt is retried on the next call.
        ready.catch(() => indexesReady.delete(tokens))
    }
    return ready
}

/**
 * The valid token matching `token`, or null. The TTL monitor runs about once
 * a minute, so expiry is checked here as well. Updates lastUsedAt.
 */
export async function findApiToken(tokens: Collection<ApiToken>, token: string,
    now: Date = new Date()): Promise<ApiToken | null> {
    if (!token.startsWith(API_TOKEN_PREFIX)) return null
    const found = await tokens.findOne({ hash: hashApiToken(token) })
    if (!found || found.expiresAt.getTime() <= now.getTime()) return null
    if (!found.lastUsedAt || now.getTime() - found.lastUsedAt.getTime() >= LAST_USED_RESOLUTION_MS) {
        await tokens.updateOne({ _id: found._id }, { $set: { lastUsedAt: now } })
    }
    return found
}

export type ApiTokenContext = { _id: ObjectId, readOnly: boolean }
