'use client'
import { signIn, signOut } from 'next-auth/react'
import Button from './Button'

// Every login asks for the api scope too: pages reading olimpiadi-scientifiche
// (address book, documents) and transfers need it.
const API_SCOPE = 'openid email profile api'

// Olimanager login. Olimanager is a code name: users know the service as
// «olimpiadi-scientifiche» (oli-sci). With returnHere the user comes back to
// the current page after the login (the home page does not need it).
export function LoginForm({ returnHere = false }: { returnHere?: boolean }) {
    return <div className="m-5">
        <Button className="px-10 py-5 rounded text-lg" onClick={async () => {
            await signIn('olimanager', returnHere ? { callbackUrl: window.location.href } : undefined, { scope: API_SCOPE })
        }}><b>LOGIN</b></Button>
    </div>
}

// Shown by Page instead of a page that needs a login; after the login the
// user is back on the same page.
export function LoginRequired() {
    return <div className="p-2">
        <p className="mx-2 my-2">Per vedere questa pagina devi fare login.</p>
        <LoginForm returnHere />
    </div>
}

// Asks to log in again when Olimanager cannot be read: the token has expired,
// or the session comes from a login that did not ask for the api scope yet.
// Logs out and in again, back to the same page.
export function OlimanagerLogin({ expired, intro }: { expired: boolean, intro: string }) {
    return <div className="space-y-2">
        <p>{intro} {expired
            ? 'La sessione di olimpiadi-scientifiche è scaduta: devi rifare il login.'
            : 'Devi rifare il login.'}</p>
        <Button onClick={async () => {
            const callbackUrl = window.location.href
            await signOut({ redirect: false })
            await signIn('olimanager', { callbackUrl }, { scope: API_SCOPE })
        }}>Rientra</Button>
    </div>
}

// Shown by Page instead of a page that reads Olimanager when it cannot.
export function ApiScopeRequired({ expired }: { expired: boolean }) {
    return <div className="p-4">
        <OlimanagerLogin expired={expired} intro="Questa pagina legge i dati di olimpiadi-scientifiche." />
    </div>
}
