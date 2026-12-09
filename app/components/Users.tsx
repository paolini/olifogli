"use client"
import { gql, useQuery, useMutation } from '@apollo/client'
import DataTable, { type Column } from './DataTable'
import UserSheetsButton from './UserSheets'

import { User } from "@/app/lib/models"
import Loading from "../components/Loading"
import Error from "../components/Error"
import useProfile from '../lib/useProfile'
import { myTimestamp } from '../lib/util'

const USERS_QUERY = gql`
    query GetUsers {
        users {
            _id
            email
            isAdmin
            isSupervisor
            name
            createdAt
            lastLogin
        }
    }
`

const ME_QUERY = gql`
    query Me {
        me {
            _id
            email
            isAdmin
        }
    }
`

const UPDATE_USER_ROLE_MUTATION = gql`
    mutation UpdateUserRole($userId: ID!, $isAdmin: Boolean!, $isSupervisor: Boolean!) {
        updateUserRole(userId: $userId, isAdmin: $isAdmin, isSupervisor: $isSupervisor) {
            _id
            isAdmin
            isSupervisor
        }
    }
`

const time = (value: Date | string | undefined) => value ? new Date(value).getTime() : null
const date = (value: Date | string | undefined) => value ? myTimestamp(value) : ''
const roleOf = (user: User) => user.isAdmin ? 'admin' : user.isSupervisor ? 'supervisor' : ''

export default function Users() {
    const profile = useProfile()
    const { data: usersData, loading, error } = useQuery<{ users: User[] }>(USERS_QUERY)
    const { data: meData, loading: meLoading, error: meError } = useQuery(ME_QUERY)
    const [updateUserRole] = useMutation(UPDATE_USER_ROLE_MUTATION, {
        refetchQueries: [{ query: USERS_QUERY }],
    })

    if (loading || meLoading) return <Loading />
    if (error || meError) return <Error error={error || meError} />

    const currentUserId = meData?.me?._id?.toString() || null
    const columns: Column<User>[] = [
        { key: 'email', header: 'email', value: u => u.email ?? '', long: true,
            render: u => u.email ? <>{u.email} <UserSheetsButton email={u.email} /></> : '' },
        { key: 'name', header: 'nome', value: u => u.name ?? '', long: true },
        { key: 'lastLogin', header: 'ultimo accesso', value: u => time(u.lastLogin), render: u => date(u.lastLogin) },
        { key: 'createdAt', header: 'primo accesso', value: u => time(u.createdAt), render: u => date(u.createdAt) },
        { key: 'role', header: 'ruolo', value: roleOf, render: user => profile?.isAdmin
            ? <select
                disabled={user._id.toString() === String(currentUserId)}
                value={roleOf(user)}
                onChange={e => {
                    const value = e.target.value
                    updateUserRole({ variables: { userId: user._id, isAdmin: value === 'admin', isSupervisor: value === 'supervisor' } })
                }}
            >
                <option value=""></option>
                <option value="admin">admin</option>
                <option value="supervisor">supervisor</option>
            </select>
            : roleOf(user) },
    ]
    return <DataTable rows={usersData?.users || []} columns={columns} rowKey={u => u._id.toString()} unit="utenti" storageKey="users" />
}
