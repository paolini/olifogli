import { gql } from '@apollo/client'
import { ObjectId } from 'bson'
import { useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

import Error from '@/app/components/Error'
import Loading from '@/app/components/Loading'
import WorkbookSheets from '@/app/components/WorkbookSheets'
import WorkbookRanking from '@/app/components/WorkbookRanking'
import WorkbookDistribution from '@/app/components/WorkbookDistribution'
import WorkbookExerciseDistribution from '@/app/components/WorkbookExerciseDistribution'
import WorkbookTimeDistribution from '@/app/components/WorkbookTimeDistribution'
import WorkbookConfigure from '@/app/components/WorkbookConfigure'
import { useBreadcrumbs } from '@/app/components/BreadcrumbsProvider'
import { useGetWorkbookQuery, User } from '../graphql/generated'
import WorkbookAgeDistribution from './WorkbookAgeDistribution'
import WorkbookAnomalies from './WorkbookAnomalies'

const GET_WORKBOOK = gql`
    query GetWorkbook($workbookId: ObjectId!) {
        workbook(workbookId: $workbookId) {
            _id
            name
            commonData
            sheetsCount
        }
        sheets(workbookId: $workbookId) { _id }
        me {
            _id
            email
            name
            isAdmin
            isSupervisor
        }
    }
`

const DELETE_WORKBOOK = gql`
  mutation DeleteWorkbook($_id: ObjectId!) {
    deleteWorkbook(_id: $_id)
  }
`

export default function Workbook({ workbookId }: { workbookId: ObjectId }) {
    const router = useRouter()
    const searchParams = useSearchParams()
    const { loading, error, data } = useGetWorkbookQuery({variables: { workbookId }})
    const { setBreadcrumbs } = useBreadcrumbs()
    
    const tabParam = searchParams.get('tab')
    const validTabs = ['fogli', 'list', 'distribuzione', 'esercizi', 'età', 'temporale', 'anomalie', 'configura'] as const
    type TabType = typeof validTabs[number]
    
    function isTabType(tab: string | null): tab is TabType {
        return validTabs.includes(tab as TabType)
    }
    
    const activeTab: TabType = isTabType(tabParam) ? tabParam : 'fogli'

    const workbook = data?.workbook
    const profile: User|undefined = data?.me || undefined
    const sheetsCount = data?.sheets?.length || 0
    
    // Imposta i breadcrumbs
    useEffect(() => {
        if (workbook?.name) {
            setBreadcrumbs([
                { label: workbook.name }
            ])
        }
        return () => setBreadcrumbs([])
    }, [workbook?.name, setBreadcrumbs])

    if (loading) return <Loading />
    if (error) return <Error error={error} />
    
    // Funzione per cambiare tab e aggiornare l'URL
    function setActiveTab(newTab: TabType) {
        const params = new URLSearchParams(Array.from(searchParams.entries()))
        if (newTab === 'fogli') {
            params.delete('tab')
        } else {
            params.set('tab', newTab)
        }
        router.replace('?' + params.toString(), { scroll: false })
    }
    
    return <div className="tabbed-page">
        <div className="tab-container">
            <button
                onClick={() => setActiveTab('fogli')}
                className={`tab-button ${activeTab === 'fogli' ? 'tab-button-active' : 'tab-button-inactive'}`}
            >
                Fogli
            </button>
            <button
                onClick={() => setActiveTab('list')}
                className={`tab-button ${activeTab === 'list' ? 'tab-button-active' : 'tab-button-inactive'}`}
            >
                Risultati
            </button>
            <button
                onClick={() => setActiveTab('distribuzione')}
                className={`tab-button ${activeTab === 'distribuzione' ? 'tab-button-active' : 'tab-button-inactive'}`}
            >
                Distribuzione Punteggi
            </button>
            <button
                onClick={() => setActiveTab('esercizi')}
                className={`tab-button ${activeTab === 'esercizi' ? 'tab-button-active' : 'tab-button-inactive'}`}
            >
                Distribuzione Quesiti
            </button>
            <button
                onClick={() => setActiveTab('età')}
                className={`tab-button ${activeTab === 'età' ? 'tab-button-active' : 'tab-button-inactive'}`}
            >
                Partecipanti
            </button>
            { profile?.isAdmin &&
            <button
                onClick={() => setActiveTab('temporale')}
                className={`tab-button ${activeTab === 'temporale' ? 'tab-button-active' : 'tab-button-inactive'}`}
            >
                ⚙ Distribuzione Temporale
            </button>
            }
            { (profile?.isAdmin || profile?.isSupervisor) &&
            <button
                onClick={() => setActiveTab('anomalie')}
                className={`tab-button ${activeTab === 'anomalie' ? 'tab-button-active' : 'tab-button-inactive'}`}
            >
                ⚙ Anomalie
            </button>
            }
            { profile?.isAdmin &&
            <button
                onClick={() => setActiveTab('configura')}
                className={`tab-button ${activeTab === 'configura' ? 'tab-button-active' : 'tab-button-inactive'}`}
            >
                ⚙ Configurazione
            </button>
            }
        </div>

        <div className="tab-content">
        {activeTab === 'fogli' && <WorkbookSheets workbookId={workbookId} profile={profile}/>}
        {activeTab === 'list' && <WorkbookRanking workbookId={workbookId} />}
        {activeTab === 'distribuzione' && <WorkbookDistribution workbookId={workbookId} />}
        {activeTab === 'esercizi' && <WorkbookExerciseDistribution workbookId={workbookId} />}
        {activeTab === 'età' && <WorkbookAgeDistribution workbookId={workbookId} />}
        {activeTab === 'temporale' && <WorkbookTimeDistribution workbookId={workbookId} />}
        {activeTab === 'anomalie' && (profile?.isAdmin || profile?.isSupervisor) && <WorkbookAnomalies workbookId={workbookId} />}
        {activeTab === 'configura' && workbook && <WorkbookConfigure workbook={workbook} profile={profile || null} sheetsCount={sheetsCount} />}
        </div>
    </div>
}
