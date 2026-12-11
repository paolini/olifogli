import type { ApolloServerPlugin } from '@apollo/server'
import { GraphQLError } from 'graphql'
import type { Context } from './types'

/*
 * A read-only API token may run queries only (docs/api-token.md). Checked
 * once the operation is known, before any resolver runs.
 */
export const apiTokenPlugin: ApolloServerPlugin<Context> = {
    async requestDidStart() {
        return {
            async didResolveOperation({ contextValue, operation }) {
                if (contextValue.apiToken?.readOnly && operation?.operation !== 'query') {
                    throw new GraphQLError('token in sola lettura: operazione non consentita', {
                        extensions: { code: 'FORBIDDEN', http: { status: 403 } },
                    })
                }
            },
        }
    },
}
