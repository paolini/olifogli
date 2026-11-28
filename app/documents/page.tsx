"use client"
import { Suspense } from 'react'
import Page from '@/app/components/Page'
import Loading from '@/app/components/Loading'
import { PageBreadcrumb } from '@/app/components/BreadcrumbsProvider'
import Documents from '@/app/components/Documents'

export default function DocumentsPage() {
    // Documents reads the selected set from the URL with useSearchParams.
    return <Page requireApiScope>
        <PageBreadcrumb label="documenti" title="documenti di gara" />
        <Suspense fallback={<Loading />}>
            <Documents />
        </Suspense>
    </Page>
}
