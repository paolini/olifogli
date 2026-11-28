// Pure rules of the competition documents (docs/documenti.md): no database,
// filesystem or Olimanager here, so they can be tested directly.

export type DocumentRuleKind = 'ri'
export const DOCUMENT_RULE_KINDS: Record<DocumentRuleKind, string> = {
    ri: 'RI di un’iscrizione valida all’edizione',
}

export function parseDocumentRules(rules: { kind: string }[] | null | undefined): { kind: DocumentRuleKind }[] {
    const kinds = new Set<DocumentRuleKind>()
    for (const rule of rules || []) {
        if (!Object.hasOwn(DOCUMENT_RULE_KINDS, rule.kind)) throw new Error(`regola non valida: ${rule.kind}`)
        kinds.add(rule.kind as DocumentRuleKind)
    }
    return [...kinds].map(kind => ({ kind }))
}

// Without an opening date the file is not available; without a closing date it
// never closes.
export function isDocumentOpen(file: { opensAt?: Date | null, closesAt?: Date | null }, now: Date): boolean {
    if (!file.opensAt || now < file.opensAt) return false
    return !file.closesAt || now < file.closesAt
}

export function normalizeSchoolCode(code: string): string {
    return code.trim().toUpperCase()
}

type RoleSchool = { editionId: string, code: string, valid: boolean }

// School codes for which the user may download the file: those of the valid
// subscriptions to the file's edition of which the user is the contact (RI).
export function documentSchoolCodes(file: { editionId: string, rules: { kind: string }[] }, schools: RoleSchool[]): string[] {
    if (!file.rules.some(rule => rule.kind === 'ri')) return []
    const codes = schools
        .filter(school => school.editionId === file.editionId && school.valid)
        .map(school => normalizeSchoolCode(school.code))
        .filter(Boolean)
    return [...new Set(codes)].sort()
}

// The least assigned alternative; ties broken at random.
export function chooseAlternative<T>(fileIds: T[], counts: Map<string, number>, random: () => number = Math.random): T {
    if (!fileIds.length) throw new Error('nessun file nel gruppo')
    const count = (id: T) => counts.get(String(id)) ?? 0
    const least = Math.min(...fileIds.map(count))
    const candidates = fileIds.filter(id => count(id) === least)
    return candidates[Math.min(candidates.length - 1, Math.floor(random() * candidates.length))]
}

// Name of the downloaded file: the school code in front, for the RI's archive.
export function downloadFilename(filename: string, schoolCode?: string): string {
    const safe = filename.replace(/[^\w.\- ]+/g, '_')
    return schoolCode ? `${schoolCode}-${safe}` : safe
}

// Default title of an uploaded file: its name without the extension.
export function titleFromFilename(filename: string): string {
    return filename.replace(/\.pdf$/i, '').trim() || filename
}

// Default title of a group of alternatives: the common beginning of the
// titles, without trailing separators («Testo gruppo 1», «Testo gruppo 2» →
// «Testo gruppo»); the first title if they have nothing in common.
export function commonTitle(titles: string[]): string {
    if (!titles.length) return ''
    let prefix = titles[0]
    for (const title of titles.slice(1)) {
        let i = 0
        while (i < prefix.length && i < title.length && prefix[i] === title[i]) i++
        prefix = prefix.slice(0, i)
    }
    prefix = prefix.replace(/[\s\-_.,;:(]+$/, '').replace(/[\s\-_]*\d+$/, '').replace(/[\s\-_.,;:(]+$/, '')
    return titles.length === 1 ? titles[0] : prefix || titles[0]
}
