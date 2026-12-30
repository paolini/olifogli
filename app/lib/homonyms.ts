// Homonyms in a sheet: rows that Olimanager would take for the same student.
// Same rule as CompetitorMember.match in Olimanager: same name and surname (up
// to case, accents, spaces and swapping them), same class year, and the same
// section or the same birth date. A section matches also when it starts with
// the class year («4D» and «D» in 4th year).
// No runtime imports: closeSheet, SheetInfo and the tests load it as it is.

export type HomonymRow = {
    _id: unknown
    data?: Record<string, string | undefined> | null
    encrypted_data?: string | null
}

export type Homonyms = {
    rowIds: unknown[] // the rows of the group, in sheet order
    label: string // «Morgana Giorgia, 4ª D»
}

const normalize = (value: string | undefined) => (value || '').normalize('NFD').replace(/\p{M}/gu, '')
    .toLowerCase().replace(/\s+/g, ' ').trim()

function section(value: string | undefined, classYear: string) {
    const section = normalize(value).replace(/[\s°ª.]/g, '')
    return classYear && section.startsWith(classYear) ? section.slice(classYear.length) : section
}

export function findHomonyms(rows: HomonymRow[]): Homonyms[] {
    // Rows with the same names and class year; encrypted rows keep only the
    // initials, so they are not compared.
    const byName = new Map<string, HomonymRow[]>()
    for (const row of rows) {
        if (row.encrypted_data || !row.data) continue
        const name = normalize(row.data.name), surname = normalize(row.data.surname)
        if (!name || !surname) continue
        const key = [[name, surname].sort().join('\u0000'), normalize(row.data.classYear)].join('\u0001')
        byName.set(key, [...byName.get(key) || [], row])
    }
    const groups: Homonyms[] = []
    for (const candidates of byName.values()) {
        if (candidates.length < 2) continue
        // Union-find over the pairs that match: A–B by section and B–C by birth date is one group.
        const parent = candidates.map((_, i) => i)
        const root = (i: number): number => parent[i] === i ? i : (parent[i] = root(parent[i]))
        const classYear = normalize(candidates[0].data!.classYear)
        for (let i = 0; i < candidates.length; i++) for (let j = i + 1; j < candidates.length; j++) {
            const a = candidates[i].data!, b = candidates[j].data!
            const birthDate = normalize(a.birthDate)
            if (section(a.classSection, classYear) === section(b.classSection, classYear) ||
                (birthDate && birthDate === normalize(b.birthDate))) parent[root(j)] = root(i)
        }
        const clusters = new Map<number, HomonymRow[]>()
        candidates.forEach((row, i) => clusters.set(root(i), [...clusters.get(root(i)) || [], row]))
        for (const cluster of clusters.values()) {
            if (cluster.length < 2) continue
            const first = cluster[0].data!
            const year = first.classYear?.trim()
            const sections = [...new Set(cluster.map(row => row.data!.classSection?.trim()).filter(Boolean))]
            const where = [year && `${year}ª`, sections.join('/')].filter(Boolean).join(' ')
            groups.push({ rowIds: cluster.map(row => row._id),
                label: `${first.surname?.trim()} ${first.name?.trim()}${where ? `, ${where}` : ''}` })
        }
    }
    return groups
}

// «Morgana Giorgia, 4ª D (2 righe); Rossi Luca, 3ª (3 righe)»
export function describeHomonyms(groups: Homonyms[]): string {
    return groups.map(group => `${group.label} (${group.rowIds.length} righe)`).join('; ')
}
