import { logDiagnostic } from '../lib/logging'
import { useState, useEffect } from 'react'
import { gql, useApolloClient, useQuery, useSubscription } from '@apollo/client'
import { csvBlob, unparseCsv } from '../lib/csv'
import { useRouter, useSearchParams } from 'next/navigation'
import { ObjectId } from 'bson'

import Error from './Error'
import Loading from './Loading'
import Table from './Table'
import CsvImport from './CsvImport'
import ScansImport from './ScansImport'
import { schemas } from '../lib/schema'
import { myTimestamp } from '../lib/util'
import useProfile from '../lib/useProfile'
import {Row, Sheet, User, useGetSheetQuery} from '@/app/graphql/generated'
import { useBreadcrumbs } from './BreadcrumbsProvider'
import SheetInfo from './SheetInfo'
import ScansSheetExport from './ScansSheetExport'
import GlobalMessage from './GlobalMessage'
import { getTabId } from '../lib/tabId'

const _ = gql`
    query getSheet($sheetId: ObjectId!) {
        sheet(sheetId: $sheetId) {
            _id
            name
            schema
            permissions {
                email
                role
            }
            workbook {
                _id
                name
                commonData
            }
            commonData
            nRows
            nValidRows
            nEmptyRows
            anomalies
            nSyncedRows
            nOlimanagerErrors
            nScanJobs
            nScanSheetJobs
            closed
            closedBy
            closedOn
            locked
            lockedBy
            lockedOn
        }
    }
`

export default function SheetElement({sheetId}: {
    sheetId: ObjectId
}) {
    const { data, error } = useGetSheetQuery({ variables: { sheetId } })
    const profile = useProfile()
    const { setBreadcrumbs } = useBreadcrumbs()

    // Imposta i breadcrumbs
    useEffect(() => {
        if (data?.sheet) {
            const sheet = data.sheet
            const schema = schemas[sheet.schema]
            setBreadcrumbs([
                { label: sheet.workbook.name || '?', href: `/workbook/${sheet.workbook._id}` },
                { label: `${sheet.name} ‒ ${schema?.header_essential}` }
            ])
        }
        return () => setBreadcrumbs([])
    }, [data?.sheet, setBreadcrumbs])

    if (error) return <Error error={error} />;
    if (!data || profile===undefined) return <Loading />;

    const { sheet } = data
    if (!sheet || error) return <Error error={error} /> 

    return <div className="sheet-wrapper">
        <SheetBody sheet={sheet} profile={profile} />
    </div>
}

const GET_ROWS = gql`
  query GetRows($sheetId: ObjectId!) {
    rows(sheetId: $sheetId) {
      _id
      error
      anomalies
      data
      createdOn
      createdBy
      updatedOn
      updatedBy
      olimanager {
        participantId
        contestId
        resultsUpdatedOn
        error
        }
    }
  }
`

const ROW_CHANGED_SUBSCRIPTION = gql`
  subscription OnRowChanged($sheetId: ObjectId!) {
    rowChanged(sheetId: $sheetId) {
      _id
      error
      anomalies
      data
      createdOn
      createdBy
      updatedOn
      updatedBy
      olimanager {
        participantId
        contestId
        resultsUpdatedOn
        error
      }
      sourceTabId
    }
  }
`

// Signal only: bulk changes (CSV import, revalidation, recount, settings)
// are refetched over HTTP.
const SHEET_UPDATED_SUBSCRIPTION = gql`
  subscription OnSheetUpdated($sheetId: ObjectId!) {
    sheetUpdated(sheetId: $sheetId) {
      _id
    }
  }
`

const ROWS_DELETED_SUBSCRIPTION = gql`
  subscription OnRowsDeleted($sheetId: ObjectId!) {
    rowsDeleted(sheetId: $sheetId)
  }
`

const CURSOR_CHANGED_SUBSCRIPTION = gql`
  subscription OnCursorChanged($sheetId: ObjectId!) {
    cursorChanged(sheetId: $sheetId) {
      email
      lineKey
      fieldName
      tabId
    }
  }
`

const CURSORS_QUERY = gql`
  query GetActiveCursors($sheetId: ObjectId!) {
    cursors(sheetId: $sheetId) {
      email
      lineKey
      fieldName
      tabId
    }
  }
`

function SheetBody({sheet,profile}: {
    sheet: Sheet
    profile: User|null
}) {
    const searchParams = useSearchParams();
    const router = useRouter();
    const apolloClient = useApolloClient();
    const tabParam = searchParams.get('tab');
    const validTabs = ['info','table', 'standardAnswers', 'scans', 'edit'] as const;
    type TabType = typeof validTabs[number];
    function isTabType(tab: string | null): tab is TabType {
        return validTabs.includes(tab as TabType);
    }
    const initialTab: TabType = isTabType(tabParam) ? tabParam : 'info';
    const [tab, setTabState] = useState<TabType>(initialTab);
    const canEdit: boolean = profile && sheet.permissions?.some(p => p.email === profile.email && (p.role === 'editor' || p.role === 'manager')) || false;
    const { loading, error, data, subscribeToMore, refetch } = useQuery<{rows:Row[]}>(GET_ROWS, {
        variables: {sheetId: sheet._id},
    });
    const [lastCsvDownload, setLastCsvDownload] = useState<Date|undefined>(undefined);
    const [csvImport, setCsvImport] = useState<boolean>(false)
    const tabId = getTabId()
    const [otherCursors, setOtherCursors] = useState<Record<string, { email: string, lineKey: string | null, fieldName: string | null }>>({})

    // Carica i cursori attivi al montaggio del componente
    const { data: cursorData } = useQuery<{ cursors: { email: string, lineKey: string | null, fieldName: string | null, tabId: string }[] }>(CURSORS_QUERY, {
        variables: { sheetId: sheet._id },
    })

    useEffect(() => {
        if (!cursorData) return
        const initial: Record<string, { email: string, lineKey: string | null, fieldName: string | null }> = {}
        for (const c of cursorData.cursors) {
            if (c.tabId === tabId) continue
            if (c.lineKey !== null || c.fieldName !== null) {
                initial[c.tabId] = { email: c.email, lineKey: c.lineKey, fieldName: c.fieldName }
            }
        }
        setOtherCursors(prev => ({ ...initial, ...prev }))
    }, [cursorData, tabId])

    useSubscription(CURSOR_CHANGED_SUBSCRIPTION, {
        variables: { sheetId: sheet._id },
        onData: ({ data }) => {
            const cursor = data.data?.cursorChanged
            if (!cursor || cursor.tabId === tabId) return
            setOtherCursors(prev => {
                if (cursor.lineKey === null && cursor.fieldName === null) {
                    const { [cursor.tabId]: _, ...rest } = prev
                    return rest
                }
                return {
                    ...prev,
                    [cursor.tabId]: { email: cursor.email, lineKey: cursor.lineKey ?? null, fieldName: cursor.fieldName ?? null }
                }
            })
        },
        onError: (err) => {
            logDiagnostic('app/components/Sheet.cursorchanged_subscription_error', err)
        },
    })

    // Configura la sottoscrizione WebSocket
    useEffect(() => {
        const unsubscribe = subscribeToMore({
            document: ROW_CHANGED_SUBSCRIPTION,
            variables: { sheetId: sheet._id },
            onError: err => logDiagnostic('app/components/Sheet.rowchanged_subscription_error', err),
            updateQuery: (prev, { subscriptionData }) => {
                if (!subscriptionData.data) return prev;
                const newRow = (subscriptionData.data as unknown as { rowChanged: Row }).rowChanged;
                if (newRow.sourceTabId === tabId) return prev;

                const exists = prev.rows.find(r => r._id.toString() === newRow._id.toString());
                if (exists) {
                    return {
                        ...prev,
                        rows: prev.rows.map(r => r._id.toString() === newRow._id.toString() ? newRow : r)
                    };
                } else {
                    return {
                        ...prev,
                        rows: [...prev.rows, newRow]
                    };
                }
            }
        });
        return () => unsubscribe();
    }, [subscribeToMore, sheet._id]);

    useSubscription(ROWS_DELETED_SUBSCRIPTION, {
        variables: { sheetId: sheet._id },
        onError: err => logDiagnostic('app/components/Sheet.rowsdeleted_subscription_error', err),
        onData: ({ client, data }) => {
            const deletedIds: string[] = (data.data?.rowsDeleted ?? []).map((id: unknown) => id!.toString())
            if (deletedIds.length === 0) return
            if (deletedIds.length > 20) {
                refetch()
            } else {
                client.cache.updateQuery<{ rows: Row[] }>(
                    { query: GET_ROWS, variables: { sheetId: sheet._id } },
                    (prev) => prev ? { rows: prev.rows.filter(r => !deletedIds.includes(r._id.toString())) } : prev
                )
            }
        },
    })

    useSubscription(SHEET_UPDATED_SUBSCRIPTION, {
        variables: { sheetId: sheet._id },
        onError: err => logDiagnostic('app/components/Sheet.sheetupdated_subscription_error', err),
        onData: ({ client }) => {
            refetch()
            client.refetchQueries({ include: ['getSheet'] })
        },
    })

    if (error) return <Error error={error}/>
    if (loading || !data) return <Loading />

    const schema = schemas[sheet.schema]

    return <div className="sheet-body-wrapper">
        <div className="tab-container hide-print">
            <button
                className={`tab-button ${tab === 'info' ? 'tab-button-active' : 'tab-button-inactive'}`}
                onClick={() => setTab('info')}
            >
                PANNELLO
            </button>
            <button
                className={`tab-button ${tab === 'table' ? 'tab-button-active' : 'tab-button-inactive'}`}
                onClick={() => setTab('table')}
            >
                {canEdit && !sheet.closed && !sheet.locked
                ? "INSERIMENTO DATI"
                : "VISUALIZZAZIONE DATI"}
            </button>
            { sheet.nValidRows>0 && <button 
                className={`tab-button ${tab === 'standardAnswers' ? 'tab-button-active' : 'tab-button-inactive'}`}
                onClick={() => setTab('standardAnswers')}
            >
                RISPOSTE DEPERMUTATE
            </button>}
            { profile?.isAdmin && !(canEdit && !sheet.closed && !sheet.locked) && <button
                className={`tab-button ${tab === 'edit' ? 'tab-button-active' : 'tab-button-inactive'}`}
                onClick={() => setTab('edit')}
            >
                ⚙ MODIFICA DATI
            </button> }
            { schema.has_scan_functionality() &&
                <button 
                    className={`tab-button ${tab === 'scans' ? 'tab-button-active' : 'tab-button-inactive'}`}
                    onClick={() => setTab('scans')}>
                    GESTIONE LETTURA OTTICA
                </button>
            }
        </div>
        <div className="flex-1 flex flex-col min-h-0 overflow-auto">
        { tab === 'info' && 
        <div className="mx-2">
            <SheetInfo sheet={sheet} data={data} profile={profile} />
        </div>
        }
        { tab === 'table' && !csvImport &&
            <Table 
                edit={canEdit && !sheet.closed && !sheet.locked} 
                sheet={sheet} 
                rows={data.rows} 
                lastCsvDownload={lastCsvDownload}
                csvDownload={csvDownload}
                setCsvImport={setCsvImport}
                standardAnswers={false}
                adminEditMode={false}
                otherCursors={otherCursors}
                tabId={tabId}
            />
        }
        { tab === 'edit' &&
            <Table 
                edit={true} 
                sheet={sheet} 
                rows={data.rows} 
                lastCsvDownload={lastCsvDownload}
                csvDownload={csvDownload}
                setCsvImport={setCsvImport}
                standardAnswers={false}
                adminEditMode={true}
                otherCursors={otherCursors}
                tabId={tabId}
            />
        }
        { tab === 'standardAnswers' && !csvImport &&
            <Table 
                edit={false} 
                sheet={sheet} 
                rows={data.rows} 
                lastCsvDownload={lastCsvDownload}
                csvDownload={csvDownload}
                setCsvImport={setCsvImport}
                standardAnswers={true}
                adminEditMode={false}
                otherCursors={otherCursors}
                tabId={tabId}
            />
        }
        { (tab === 'table' || tab === 'edit') && csvImport &&
            <CsvImport sheetId={sheet._id} schemaName={sheet.schema} done={() => setCsvImport(false)}/>
        }
        { tab === 'scans' && <div className="mx-2 pb-16">
            <GlobalMessage name={`scan_info_${sheet.schema}`} title="istruzioni" collapsed={true} />
            <ScansSheetExport sheet={sheet} rows={data.rows} />
            <div className="my-8"/>
            <ScansImport sheet={sheet} data_rows={data.rows} />
          </div>
        }
        </div>
    </div>

    // Aggiorna la query string quando cambia il tab
    function setTab(newTab: typeof validTabs[number]) {
        setTabState(newTab);
        // Row changes do not refetch the sheet: update its counters for the panel.
        if (newTab === 'info') {
            apolloClient.refetchQueries({ include: ['getSheet'] })
                .catch(err => logDiagnostic('app/components/Sheet.counters_refetch_error', err, 'warn'))
        }
        const params = new URLSearchParams(Array.from(searchParams.entries()));
        params.set('tab', newTab);
        router.replace('?' + params.toString(), { scroll: false });
    }

    async function csvDownload(rows?: Row[], standardAnswers: boolean = false) {
        if (!rows) rows = data?.rows
        if (!rows) return
        const filename = `${sheet.name}_${schema.name.replace(' ', '_')}_${myTimestamp(new Date()).replace(':', '-').replace(' ', '_')}.csv`

        await downloadCSVWithPapa(
            schema.csv_header(),
            rows.map(row => schema.csv_row(row.data, standardAnswers)),
            filename
        )
        setLastCsvDownload(new Date())
    }
}

function downloadCSVWithPapa(fields: string[], rows: string[][], filename = "dati.csv") {
    const csv = unparseCsv({
        fields: fields,
        data: rows
    }); // converte array di oggetti o array di array

    const blob = csvBlob(csv);
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}
