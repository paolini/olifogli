"use client"
import Page from '@/app/components/Page'
import { PageBreadcrumb } from '@/app/components/BreadcrumbsProvider'
import ApiTokens from '@/app/components/ApiTokens'

export default function ApiTokensPage() {
    return <Page>
        <PageBreadcrumb label="token API" />
        <div className="p-4"><ApiTokens /></div>
    </Page>
}
