import { logOlimanagerEvent } from './logging'
import { getToken } from "next-auth/jwt"
import { ObjectId } from "mongodb"
import { getAccountsCollection } from "./mongodb"
import { getOlimanagerAccessToken, OlimanagerLoginRequired, OlimanagerTokenUnavailable } from "./olimanagerToken"
import { bearerToken } from "./apiToken"
import type { NextRequest } from "next/server"
const OLIMANAGER_GRAPHQL_URL = `${process.env.OLIMANAGER_GRAPHQL_ENDPOINT}`

interface GraphQLResponse<T> {
  data?: T
  errors?: { message: string; extensions?: Record<string, unknown> }[]
}

export class OlimanagerGraphQLError extends Error {
  status: number
  isAuthError: boolean

  constructor(status: number, message: string) {
    super(message)
    this.name = "OlimanagerGraphQLError"
    this.status = status
    this.isAuthError = status === 401 || status === 403
  }
}

async function sessionUserId(req: NextRequest): Promise<ObjectId> {
  // Olimanager is called with the OAuth token of a browser login only, never
  // on behalf of an API token (docs/api-token.md).
  if (bearerToken(req.headers.get('authorization')) !== null) {
    throw new OlimanagerGraphQLError(403, 'Le operazioni su olimpiadi-scientifiche non sono disponibili con un token API.')
  }
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET })
  if (typeof token?.user_id !== 'string' || !ObjectId.isValid(token.user_id)) {
    throw new OlimanagerGraphQLError(401, 'Sessione di olimpiadi-scientifiche assente: esci e accedi nuovamente.')
  }
  return new ObjectId(token.user_id)
}

/** The user's access token, refreshed if needed (olimanagerToken.ts), or an error to show. */
async function accessToken(userId: ObjectId, rejected?: string): Promise<string> {
  try {
    return await getOlimanagerAccessToken(await getAccountsCollection(), userId, { rejected })
  } catch (error) {
    if (error instanceof OlimanagerLoginRequired) throw new OlimanagerGraphQLError(401, error.message)
    if (error instanceof OlimanagerTokenUnavailable) throw new OlimanagerGraphQLError(503, error.message)
    throw error
  }
}

/** Checks that Olimanager can be read on behalf of the user of the session, refreshing the token if needed. */
export async function requireOlimanagerApiSession(req: NextRequest): Promise<ObjectId> {
  const userId = await sessionUserId(req)
  await accessToken(userId)
  return userId
}

export async function queryOlimanager<T = unknown>(
  req: NextRequest,
  query: string,
  variables?: Record<string, unknown>
): Promise<T> {
  // Tokens are read on the server only, never exposed in the public session.
  const userId = await sessionUserId(req)
  const endpointOrigin = (value: string | undefined) => {
    try { return new URL(value || '').origin } catch { return null }
  }
  const graphqlOrigin = endpointOrigin(process.env.OLIMANAGER_GRAPHQL_ENDPOINT)
  const providerOrigin = endpointOrigin(process.env.OLIMANAGER_URL)
  // Allowlisted metadata only: never log tokens, cookies, queries or response bodies.
  logOlimanagerEvent('graphql_auth', {
    hasSession: true,
    graphqlOrigin,
    providerOrigin,
    sameOrigin: graphqlOrigin && providerOrigin ? graphqlOrigin === providerOrigin : null,
  })

  const request = (token: string) => fetch(OLIMANAGER_GRAPHQL_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ query, variables }),
    cache: "no-store", // dati autenticati, evita cache di default di fetch in RSC
  })
  const token = await accessToken(userId)
  let res = await request(token)
  // A refresh elsewhere revokes the previous token at once: retry once with a new one.
  if (res.status === 401) res = await request(await accessToken(userId, token))
  logOlimanagerEvent('graphql_response', {
    status: res.status,
    redirected: res.redirected,
  })

  const rawBody = await res.text()
  let parsedBody: GraphQLResponse<T> | null = null
  try {
    parsedBody = rawBody ? JSON.parse(rawBody) : null
  } catch {}

  if (!res.ok) {
    const detail = parsedBody?.errors ? JSON.stringify(parsedBody.errors) : rawBody
    throw new OlimanagerGraphQLError(res.status, detail)
  }

  if (parsedBody?.errors) {
    logOlimanagerEvent('graphql_errors', { errors: parsedBody.errors })
    throw new Error(parsedBody.errors.map((e) => e.message).join(", "))
  }

  if (!parsedBody || parsedBody.data === undefined) {
    throw new Error("Risposta GraphQL di Olimanager priva di dati")
  }

  return parsedBody.data
}
