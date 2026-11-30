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

// Without an opening date the folder is not available; without a closing date
// it never closes.
export function isDocumentOpen(file: { opensAt?: Date | null, closesAt?: Date | null }, now: Date): boolean {
    if (!file.opensAt || now < file.opensAt) return false
    return !file.closesAt || now < file.closesAt
}

export function normalizeSchoolCode(code: string): string {
    return code.trim().toUpperCase()
}

type RoleSchool = { editionId: string, code: string, valid: boolean }

// Which schools the rule admits: all of them, only the listed ones, or all
// except the listed ones. Saving 'all' clears the list.
export type DocumentSchoolMode = 'all' | 'only' | 'except'
export const DOCUMENT_SCHOOL_MODES: Record<DocumentSchoolMode, string> = {
    all: 'tutte',
    only: 'solo quelle elencate',
    except: 'tutte tranne quelle elencate',
}

export function parseSchoolMode(mode: string | null | undefined): DocumentSchoolMode {
    if (!mode) return 'all'
    if (!Object.hasOwn(DOCUMENT_SCHOOL_MODES, mode)) throw new Error(`scelta delle scuole non valida: ${mode}`)
    return mode as DocumentSchoolMode
}

// The listed schools of a folder, as the administrator writes them: codes
// separated by spaces, commas, semicolons or new lines; normalized, without
// duplicates, sorted.
export function parseSchoolCodes(codes: string[] | string | null | undefined): string[] {
    const list = typeof codes === 'string' ? [codes] : codes || []
    const normalized = list.flatMap(code => code.split(/[\s,;]+/)).map(normalizeSchoolCode).filter(Boolean)
    for (const code of normalized) {
        if (!/^[A-Z0-9]+$/.test(code)) throw new Error(`codice meccanografico non valido: ${code}`)
    }
    return [...new Set(normalized)].sort()
}

// School codes for which the user may open the folder: those of the valid
// subscriptions to the folder's edition of which the user is the contact (RI),
// filtered by the folder's school mode and list.
export function documentSchoolCodes(
    file: { editionId: string, rules: { kind: string }[], schoolMode?: string | null, schoolCodes?: string[] | null },
    schools: RoleSchool[],
): string[] {
    if (!file.rules.some(rule => rule.kind === 'ri')) return []
    const mode = file.schoolMode || 'all'
    const listed = new Set((file.schoolCodes || []).map(normalizeSchoolCode))
    const admitted = (code: string) => mode === 'only' ? listed.has(code) : mode === 'except' ? !listed.has(code) : true
    const codes = schools
        .filter(school => school.editionId === file.editionId && school.valid)
        .map(school => normalizeSchoolCode(school.code))
        .filter(code => code && admitted(code))
    return [...new Set(codes)].sort()
}

// The least assigned alternative (variant); ties broken at random.
export function chooseAlternative<T>(fileIds: T[], counts: Map<string, number>, random: () => number = Math.random): T {
    if (!fileIds.length) throw new Error('nessuna alternativa')
    const count = (id: T) => counts.get(String(id)) ?? 0
    const least = Math.min(...fileIds.map(count))
    const candidates = fileIds.filter(id => count(id) === least)
    return candidates[Math.min(candidates.length - 1, Math.floor(random() * candidates.length))]
}

// Variant names are free text chosen by the administrator; '' means "for
// every school".
export function normalizeVariant(variant: string | null | undefined): string {
    return (variant ?? '').trim()
}

// The variants of a folder: the distinct non-empty variants of its files.
export function folderVariants(files: { variant: string }[]): string[] {
    return [...new Set(files.map(f => f.variant).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'it', { numeric: true }))
}

// The files a school receives: those of its variant and those without one.
export function filesForVariant<T extends { variant: string }>(files: T[], variant: string | null): T[] {
    return files.filter(f => !f.variant || f.variant === variant)
}

// Content-Disposition of a download: an ASCII fallback plus the exact name
// in UTF-8 (RFC 6266), so accents and spaces survive.
export function contentDisposition(name: string): string {
    const fallback = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.\- ]+/g, '_') || 'documento.pdf'
    return `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(name)}`
}
