"use client"

import { logDiagnostic } from '../lib/logging'
import Error from './Error'
import Loading from './Loading'
import { gql, useMutation } from '@apollo/client'
import { useGetWorkbooksQuery } from '../graphql/generated'
import useProfile from '../lib/useProfile'
import Button, { LinkButton } from './Button'
import { useState } from 'react'

// eslint-disable-next-line @typescript-eslint/no-unused-expressions
gql`query GetWorkbooks {
    workbooks {
      _id
      name
      sheetsCount
    }
  }
`

const ADD_WORKBOOK = gql`
  mutation AddWorkbook($name: String!) {
    addWorkbook(name: $name) {
      _id
      name
    }
  }
`

const DELETE_WORKBOOK = gql`
  mutation DeleteWorkbook($_id: ObjectId!) {
    deleteWorkbook(_id: $_id)
  }
`

export default function Workbooks() {
  const profile = useProfile()
  const { loading, error, data, refetch } = useGetWorkbooksQuery()
  const [deleteWorkbook] = useMutation(DELETE_WORKBOOK, {
    refetchQueries: ['GetWorkbooks']
  })

  if (loading) return <Loading />
  if (error) return <Error error={error.message} />

  const workbooks = data?.workbooks ?? []

  const handleDeleteWorkbook = async (workbookId: string | null | undefined, workbookName: string | null | undefined) => {
    if (!workbookId || !workbookName) return

    if (confirm(`Sei sicuro di voler cancellare la raccolta "${workbookName}"?`)) {
      try {
        await deleteWorkbook({ variables: { _id: workbookId } })
      } catch (error) {
        logDiagnostic('app/components/Workbooks.errore_durante_la_cancellazione', error)
      }
    }
  }

  if (workbooks.length === 0 && !profile?.isAdmin) {
    return <div className="p-4">
      <p>Non hai accesso a nessun foglio.</p>
    </div>
  }

  const sortedWorkbooks = [...workbooks].reverse()

  return <div className="p-4 space-y-4">
    <h1>Partecipanti e correzione</h1>
    <table className="table-auto">
      <thead>
        <tr className="border-b">
          <th className="text-center p-2">Azione</th>
          <th className="text-center p-2 px-4">Gara</th>
          <th className="text-center p-2 px-4">Fogli</th>
          { profile?.isAdmin && <th className="text-center p-2"></th>}
        </tr>
      </thead>
      <tbody>
      {sortedWorkbooks.map((workbook) => (
        workbook && (
          <tr key={workbook._id?.toString()}>
            <td className="p-2">
              <LinkButton className="px-3" href={`/workbook/${workbook._id}`}>Apri</LinkButton>
            </td>
            <td className="p-2 px-4 long">
              {workbook.name}
            </td>
            <td className="p-2 px-4 text-gray-600 text-center">
              {workbook.sheetsCount}
            </td>
            { profile?.isAdmin &&
            <td className="p-2">
              {workbook.sheetsCount === 0 && workbook._id && workbook.name && (
                <Button
                  onClick={() => handleDeleteWorkbook(workbook._id?.toString(), workbook.name)}
                  className="bg-red-500 hover:bg-red-600 text-white text-sm px-2 py-1"
                >
                  Elimina
                </Button>
              )}
            </td>}
          </tr>
        )
      ))}
      </tbody>
    </table>
    {profile?.isAdmin && <NewWorkbookForm />}
  </div>
}

function NewWorkbookForm() {
  const [name, setName] = useState('')
  const [addWorkbook, { loading, error }] = useMutation(ADD_WORKBOOK, {
    refetchQueries: ['GetWorkbooks']
  })

  return <div className="flex items-center gap-2">
    <input value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && createWorkbook()} />
    <Button disabled={!name || loading} onClick={createWorkbook}>⚙ Nuova raccolta</Button>
    <Error error={error} />
  </div>

  async function createWorkbook() {
    await addWorkbook({ variables: { name } })
    setName('')
  }
}
