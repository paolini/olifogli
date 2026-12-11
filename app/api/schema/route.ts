import { NextRequest, NextResponse } from 'next/server'

import { get_context } from '@/app/graphql/types'
import { get_authenticated_user } from '@/app/graphql/resolvers/utils'
import { typeDefs } from '@/app/graphql/typedefs'

/*
 * GET /api/schema: the GraphQL schema (SDL) for authenticated users, with the
 * session or an API token. Introspection is disabled in production, and an
 * agent needs the schema to write its queries (docs/api-token.md).
 */
export async function GET(req: NextRequest) {
    const user = await get_authenticated_user(await get_context({ req })).catch(() => null)
    if (!user) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })
    return new NextResponse(typeDefs, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } })
}
