'use client'

import { useEffect, useState } from 'react'
import { useApolloClient, type DocumentNode, type OperationVariables } from '@apollo/client'

type Result<TData> = { key: string, data?: TData[], error?: Error }

// Esegue la stessa query di un report una volta per serie, con le variabili
// di ciascuna; `data[i]` è il risultato della serie `i`. Durante `refetch` i
// dati precedenti restano visibili: `loading` vale solo quando cambiano le
// serie o i loro filtri.
export function useSeriesReports<TData, TVariables extends OperationVariables>(query: DocumentNode, variablesList: TVariables[]) {
    const client = useApolloClient()
    // Le variabili sono oggetti nuovi a ogni render: l'effetto dipende dal loro JSON.
    const key = JSON.stringify(variablesList)
    const [version, setVersion] = useState(0)
    const [result, setResult] = useState<Result<TData> | null>(null)

    useEffect(() => {
        let cancelled = false
        const list = JSON.parse(key) as TVariables[]
        Promise.all(list.map(variables => client.query<TData, TVariables>({
            query,
            variables,
            // Il primo caricamento può usare la cache; gli aggiornamenti la scavalcano.
            fetchPolicy: version ? 'network-only' : 'cache-first',
        }))).then(
            results => { if (!cancelled) setResult({ key, data: results.map(r => r.data) }) },
            error => { if (!cancelled) setResult({ key, error }) },
        )
        return () => { cancelled = true }
    }, [client, query, key, version])

    const current = result?.key === key ? result : null
    return {
        loading: !current,
        error: current?.error,
        data: current?.data,
        refetch: () => setVersion(v => v + 1),
    }
}
