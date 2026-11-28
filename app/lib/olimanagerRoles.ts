import type { NextRequest } from 'next/server'
import { queryOlimanager } from './olimanager'
import { districtName } from './olimanagerVenueNames'

// Roles of the requesting user in an olympiad, as Olimanager records them:
// OA (olympiad admin) and CD/RD (zone admins, primary or not) belong to the
// olympiad and have no history; RI (contact of a school subscription) belongs
// to an edition.

export type OlympiadRoles = {
    olympiadAdmin: { readOnly: boolean } | null
    zoneAdmins: { isPrimary: boolean, zone: { id: number, name: string } }[]
}
export type MySubscription = {
    isValid: boolean
    edition: { id: string, olympiad: { id: string } }
    school: { externalId: string | null, name: string, location: { city: { name: string } | null } | null }
}
export type MyRoles = {
    olympiadAdmin: boolean
    olympiadAdminReadOnly: boolean
    districts: { id: number, name: string, primary: boolean }[]
    schools: { editionId: string, code: string, name: string, city: string, valid: boolean }[]
}

const collator = new Intl.Collator('it')

export function buildMyRoles(olympiadId: string, olympiad: OlympiadRoles | undefined, subscriptions: MySubscription[]): MyRoles {
    const districts = (olympiad?.zoneAdmins || [])
        .map(admin => ({ id: admin.zone.id, name: districtName(admin.zone), primary: admin.isPrimary }))
        .sort((a, b) => Number(b.primary) - Number(a.primary) || collator.compare(a.name, b.name))
    const schools = subscriptions
        .filter(s => s.edition.olympiad.id === olympiadId)
        .map(s => ({
            editionId: s.edition.id, code: s.school.externalId?.trim() || '', name: s.school.name,
            city: s.school.location?.city?.name || '', valid: s.isValid,
        }))
        .sort((a, b) => collator.compare(a.code, b.code) || collator.compare(a.name, b.name))
    return {
        olympiadAdmin: !!olympiad?.olympiadAdmin,
        olympiadAdminReadOnly: !!olympiad?.olympiadAdmin?.readOnly,
        districts, schools,
    }
}

export async function loadMyRoles(req: NextRequest, olympiadId: string): Promise<MyRoles> {
    const result = await queryOlimanager<{
        olympiads: { olympiads: OlympiadRoles[] }
        schools: { mySubscriptions: MySubscription[] }
    }>(req, `query($olympiad: String!) {
        olympiads { olympiads(filters: {id: {exact: $olympiad}}) {
            olympiadAdmin: admin { readOnly }
            zoneAdmins: myZoneAdmins { isPrimary zone { id name } }
        } }
        schools { mySubscriptions {
            isValid edition { id olympiad { id } }
            school { externalId name location { city { name } } }
        } }
    }`, { olympiad: olympiadId })
    return buildMyRoles(olympiadId, result.olympiads.olympiads[0], result.schools.mySubscriptions)
}
