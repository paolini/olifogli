import { ObjectId } from 'mongodb'
import { ForbiddenError, UserInputError } from 'apollo-server-errors'

import type { Context } from '../types'
import { check_admin_or_supervisor, get_authenticated_user } from './utils'
import { getApiTokensCollection } from '@/app/lib/mongodb'
import {
    API_TOKEN_MAX_PER_USER, apiTokenInputError, ensureApiTokenIndexes, generateApiToken,
} from '@/app/lib/apiToken'
import type { ApiToken } from '@/app/lib/models'
import { appLog } from '@/app/lib/appLog'

// Tokens are managed from the browser session only: a token cannot create
// other tokens or extend its own life.
async function sessionUser(context: Context) {
    if (context.apiToken) throw new ForbiddenError('i token API si gestiscono solo dal browser')
    return get_authenticated_user(context)
}

const publicFields = { hash: 0 } as const

export async function apiTokens(_: unknown, __: unknown, context: Context) {
    const user = await sessionUser(context)
    const tokens = await getApiTokensCollection()
    return tokens.find({ userId: user._id, expiresAt: { $gt: new Date() } }, { projection: publicFields })
        .sort({ createdAt: -1 }).toArray()
}

export async function createApiToken(_: unknown,
    { name, readOnly, expiresInDays }: { name: string, readOnly: boolean, expiresInDays: number },
    context: Context) {
    const user = await sessionUser(context)
    // Admins create any token, supervisors only read-only ones; everyone can
    // still list and revoke their own.
    check_admin_or_supervisor(user)
    if (!user.isAdmin && !readOnly) throw new ForbiddenError('puoi creare solo token in sola lettura')
    const error = apiTokenInputError(name, expiresInDays)
    if (error) throw new UserInputError(error)
    const tokens = await getApiTokensCollection()
    await ensureApiTokenIndexes(tokens)
    const now = new Date()
    if (await tokens.countDocuments({ userId: user._id, expiresAt: { $gt: now } }) >= API_TOKEN_MAX_PER_USER) {
        throw new UserInputError(`al massimo ${API_TOKEN_MAX_PER_USER} token: revocane qualcuno`)
    }
    const { token, hash, hint } = generateApiToken()
    const apiToken: ApiToken = {
        _id: new ObjectId(),
        userId: user._id,
        name: name.trim(),
        hash,
        hint,
        readOnly,
        createdAt: now,
        expiresAt: new Date(now.getTime() + expiresInDays * 86_400_000),
    }
    await tokens.insertOne(apiToken)
    appLog('api_token.created', { tokenId: apiToken._id.toString(), readOnly, expiresInDays }, { userId: user._id })
    const { hash: _hash, ...shown } = apiToken
    return { token, apiToken: shown }
}

export async function deleteApiToken(_: unknown, { _id }: { _id: ObjectId }, context: Context) {
    const user = await sessionUser(context)
    const tokens = await getApiTokensCollection()
    const { deletedCount } = await tokens.deleteOne({ _id, userId: user._id })
    if (deletedCount) appLog('api_token.deleted', { tokenId: _id.toString() }, { userId: user._id })
    return deletedCount > 0
}
