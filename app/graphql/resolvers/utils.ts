import type { Permission, SheetPermissionRole } from '@/app/lib/models'

import { getUsersCollection } from '@/app/lib/mongodb'
import { ApolloError, UserInputError, AuthenticationError, ForbiddenError } from 'apollo-server-errors'
import { ObjectId} from 'mongodb'
import { Context } from '../types'

import { User, Sheet, ScanJob, MutationUpdateSheetArgs } from '@/app/graphql/generated'

export function check_authenticated({user_id}: Context): ObjectId {
    if (!user_id) throw new AuthenticationError('autenticazione richiesta')
    return user_id
  }
  
// Every sheet role, checked against SheetPermissionRole by the compiler.
const SHEET_PERMISSION_ROLES: Record<SheetPermissionRole, true> = { manager: true, editor: true, viewer: true }

// Validates sheet permissions received from clients.
export function parse_sheet_permissions(permissions: { email: string, role: string }[] | null | undefined): Permission[] {
  return (permissions || []).map(p => {
    if (!Object.hasOwn(SHEET_PERMISSION_ROLES, p.role)) throw new UserInputError('ruolo non valido')
    return { email: p.email, role: p.role as SheetPermissionRole }
  })
}

export function check_admin(user: User) {
  if (!user?.isAdmin) throw new ForbiddenError('non autorizzato')
}

export function check_admin_or_supervisor(user: User) {
  if (!user?.isAdmin && !user?.isSupervisor) throw new ForbiddenError('non autorizzato')
}
  
export async function get_authenticated_user(context: Context) {
    const user_id = check_authenticated(context)
    const users = await getUsersCollection()
    const user = await users.findOne({ _id: user_id })
    if (!user) throw new ApolloError(`utente non trovato ${user_id}`)
    return user
  }

/**
 * Controlla se l'utente ha un determinato permesso su un foglio
 */
export function getUserPermissionOnSheet(user: User, sheet: Partial<Sheet>): SheetPermissionRole | null {
  if (!sheet) return null
  
  // L'amministratore globale è responsabile di tutti i fogli
  if (user?.isAdmin) return 'manager'

  // Controlla i permessi strutturati
  if (sheet.permissions && Array.isArray(sheet.permissions)) {
    for (const permission of sheet.permissions) {
      let hasPermission = false
      
      if (permission.email && permission.email === user.email) {
        hasPermission = true
      }
      
      if (hasPermission) {
        return permission.role as SheetPermissionRole
      }
    }
  }

  // Il supervisore globale ha sempre accesso di sola lettura
  if (user?.isSupervisor) return 'viewer'
  
  return null
}

/**
 * Controlla se l'utente può visualizzare un foglio
 * Anche gli utenti con permesso 'viewer' possono visualizzare
 */
export function check_user_can_view_sheet(user: User, sheet: Partial<Sheet>|null): asserts sheet is NonNullable<Sheet> {
  if (!sheet) throw new UserInputError('foglio inesistente')
  
  const permission = getUserPermissionOnSheet(user, sheet)
  if (!permission) {
    throw new ForbiddenError('non autorizzato')
  }
}

/**
 * Controlla se l'utente può vedere lo storico delle righe di un foglio:
 * responsabili, aiutanti e amministratori, anche se il foglio è chiuso.
 */
export function check_user_can_view_row_history(user: User, sheet: Partial<Sheet>|null): asserts sheet is NonNullable<Sheet> {
  if (!sheet) throw new UserInputError('foglio inesistente')
  const permission = getUserPermissionOnSheet(user, sheet)
  if (permission !== 'manager' && permission !== 'editor') throw new ForbiddenError('non autorizzato')
}

/**
 * Controlla se l'utente può modificare le righe di un foglio
 * Blocca se il foglio è chiuso o locked (a meno che non sia admin di sistema)
 */
export function check_user_can_edit_rows(user: User, sheet: Partial<Sheet>|null): asserts sheet is NonNullable<Sheet> {
  if (!sheet) throw new UserInputError('foglio inesistente')
  
  if (user?.isAdmin) return // gli admin di sistema possono sempre modificare

  const permission = getUserPermissionOnSheet(user, sheet)
  if (!permission || permission === 'viewer') {
    throw new ForbiddenError('non autorizzato')
  }
  
  // Check if sheet is locked (only system admins can edit locked sheets)
  if (sheet.locked) {
    throw new ForbiddenError('il foglio è finalizzato non può essere modificato')
  }
  
  // Check if sheet is closed (nobody can edit rows when closed)
  if (sheet.closed) {
    throw new ForbiddenError('il foglio è chiuso non può essere modificato')
  }
}

export function check_user_can_update_sheet(user: User, sheet: Partial<Sheet>|null, args: MutationUpdateSheetArgs): asserts sheet is NonNullable<Sheet> {
  if (!sheet) throw new UserInputError('foglio inesistente')
  
  const permission = getUserPermissionOnSheet(user, sheet)
  if (!permission) {
    throw new ForbiddenError('non autorizzato')
  }

  const keys = Object.keys(args).filter(key => key !== '_id')
  if (keys.length === 0) return // non sta modificando niente

  // I responsabili possono modificare tutto
  if (permission === 'manager') {
    return
  }

  // View: nessuna modifica permessa
  if (permission === 'viewer') {
    throw new ForbiddenError('permesso di sola lettura')
  }

  // Editor può modificare solo i dati, non i metadati del foglio
  if (permission === 'editor') {
    const restrictedFields = ['name', 'schema', 'permissions', 'permittedEmails', 'permittedIds']
    const hasRestrictedField = keys.some(key => restrictedFields.includes(key))
    if (hasRestrictedField) {
      throw new UserInputError('puoi modificare solo i dati del foglio, non i metadati')
    }
    return
  }

  throw new ForbiddenError('non autorizzato')
}

// Scan jobs follow the permissions of their sheet: whoever can view the sheet
// sees the results, whoever can edit its rows deletes them. The uploader
// (`createdBy`) has no special rights.
export function check_job_exists(job: ScanJob|null): asserts job is NonNullable<ScanJob> {
  if (!job) throw new UserInputError('job inesistente')
}

export function check_user_is_sheet_admin(user: User, sheet: Partial<Sheet>|null): asserts sheet is NonNullable<Sheet> {
  if (!sheet) throw new UserInputError('foglio inesistente')
  
  const permission = getUserPermissionOnSheet(user, sheet)
  if (permission !== 'manager') {
    throw new ForbiddenError('è richiesto il permesso di amministratore sul foglio')
  }
}

