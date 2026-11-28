"use client"
import { Suspense } from 'react'
import Page from '@/app/components/Page'
import Loading from '@/app/components/Loading'
import Documents from '@/app/components/Documents'

export default function DocumentsPage() {
    // Documents reads the folder from the URL with useSearchParams, and sets
    // the breadcrumbs of each of its views.
    return <Page requireApiScope>
        <Suspense fallback={<Loading />}>
            <Documents />
        </Suspense>
    </Page>
}
