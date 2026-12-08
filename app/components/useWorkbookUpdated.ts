'use client'

import { useRef, useEffect } from 'react'
import { gql, useSubscription } from '@apollo/client'
import type { ObjectId } from 'bson'

const WORKBOOK_UPDATED_SUBSCRIPTION = gql`
    subscription WorkbookUpdated($workbookId: ObjectId!) {
        workbookUpdated(workbookId: $workbookId)
    }
`

export function useWorkbookUpdated(workbookId: ObjectId, onUpdate: () => void, delay = 500) {
    useScheduledWorkbookUpdated(workbookId, onUpdate, delay, 'debounce')
}

export function useWorkbookReportUpdated(workbookId: ObjectId, onUpdate: () => void) {
    useScheduledWorkbookUpdated(workbookId, onUpdate, 10_000, 'throttle')
}

function useScheduledWorkbookUpdated(
    workbookId: ObjectId,
    onUpdate: () => void,
    delay: number,
    mode: 'debounce' | 'throttle',
) {
    const workbookKey = workbookId.toHexString()
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const onUpdateRef = useRef(onUpdate)

    useEffect(() => {
        onUpdateRef.current = onUpdate
    })

    useEffect(() => () => {
        if (timerRef.current !== null) clearTimeout(timerRef.current)
        timerRef.current = null
    }, [workbookKey, delay, mode])

    useSubscription(WORKBOOK_UPDATED_SUBSCRIPTION, {
        variables: { workbookId },
        onData: () => {
            if (timerRef.current !== null) {
                // In throttle mode the first signal sets the deadline for the whole batch.
                if (mode === 'throttle') return
                clearTimeout(timerRef.current)
            }
            timerRef.current = setTimeout(() => {
                timerRef.current = null
                onUpdateRef.current()
            }, delay)
        },
    })
}
