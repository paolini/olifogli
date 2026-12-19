// Indice di anomalia dei report del raccoglitore (docs/architettura.md,
// «Anomalie»): la coda alta di un foglio o di un distretto è più pesante di
// quella prevista dal suo livello? Il livello è la mediana; la coda prevista
// è quella del riferimento spostato fino ad avere la stessa mediana. Una
// scuola che allena gli studenti sposta tutta la distribuzione e ha la coda
// prevista; una con un secondo gruppo di punteggi alti sopra un corpo normale
// no. Funzioni pure, senza dipendenze: le prova tests/anomaly-indices.test.cjs.

export type AnomalySheet = {
    sheetId: string,
    name: string,
    district: string | null,
    scores: number[],
}

export type AnomalyIndices = {
    key: string,
    label: string,
    sheetId: string | null,
    district: string | null,
    sheets: number,
    students: number,
    mean: number,
    median: number,
    // Studenti con punteggio ≥ soglia, osservati e previsti dalla mediana.
    highScores: number,
    expectedHighScores: number,
    // highScores / expectedHighScores; null se non se ne prevede nessuno.
    ratio: number | null,
    // Probabilità di almeno highScores studenti in coda per caso.
    probability: number | null,
    // Solo distretti: fogli con probabilità ≤ SUSPECT_PROBABILITY.
    suspectSheets: number | null,
    // Studenti per fascia di BIN_WIDTH punti (l'ultima fascia contiene il massimo).
    histogram: number[],
}

export type AnomalyResult = {
    students: number,
    mean: number,
    median: number,
    highScoreThreshold: number,
    highScoreRate: number,
    binWidth: number,
    simulations: number,
    districts: AnomalyIndices[],
    sheets: AnomalyIndices[],
}

// La coda è il 3% migliore del riferimento (al più: i punteggi sono discreti).
export const HIGH_SCORE_QUANTILE = 0.97
export const BIN_WIDTH = 5
// Sotto questo numero di studenti la mediana è troppo incerta: niente probabilità.
export const MIN_STUDENTS = 10
export const SUSPECT_PROBABILITY = 0.01
export const DEFAULT_SIMULATIONS = 1000

// Generatore pseudocasuale con seme (mulberry32): ricaricando la pagina le
// probabilità dei distretti non cambiano.
export function seededRandom(seed: number): () => number {
    let a = seed >>> 0
    return () => {
        a = (a + 0x6D2B79F5) >>> 0
        let t = a
        t = Math.imul(t ^ (t >>> 15), t | 1)
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

/**
 * Soglia della coda: il punteggio più basso tale che gli studenti con almeno
 * quel punteggio siano al più il (1 - quantile) del riferimento. Se il
 * punteggio massimo da solo supera quella quota, la soglia è il massimo.
 */
export function highScoreThreshold(scores: number[], quantile = HIGH_SCORE_QUANTILE): number {
    if (scores.length === 0) return 0
    const counts = new Map<number, number>()
    for (const s of scores) counts.set(s, (counts.get(s) || 0) + 1)
    const values = [...counts.keys()].sort((a, b) => b - a)
    let threshold = values[0]
    let above = 0
    for (const value of values) {
        above += counts.get(value)!
        // Tolleranza: 1 - 0.97 non è esattamente 0.03.
        if (above > scores.length * (1 - quantile) + 1e-9) break
        threshold = value
    }
    return threshold
}

/** Mediana di valori già ordinati. */
export function sortedMedian(sorted: number[]): number {
    const n = sorted.length
    if (n === 0) return 0
    return n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2
}

/** Quanti valori ordinati sono ≥ x (ricerca binaria). */
export function countAtLeast(sorted: number[], x: number): number {
    let lo = 0, hi = sorted.length
    while (lo < hi) {
        const mid = (lo + hi) >> 1
        if (sorted[mid] < x - 1e-9) lo = mid + 1
        else hi = mid
    }
    return sorted.length - lo
}

/** P(X ≥ k) per X binomiale(n, p), sommando in scala logaritmica. */
export function binomialAtLeast(k: number, n: number, p: number): number {
    if (k <= 0) return 1
    if (k > n || p <= 0) return 0
    if (p >= 1) return 1
    const logRatio = Math.log(p) - Math.log(1 - p)
    let logPmf = n * Math.log(1 - p)
    const logs: number[] = []
    for (let i = 0; i < n; i++) {
        if (i >= k) logs.push(logPmf)
        logPmf += Math.log((n - i) / (i + 1)) + logRatio
    }
    logs.push(logPmf) // i = n
    const max = Math.max(...logs)
    const sum = logs.reduce((s, l) => s + Math.exp(l - max), 0)
    return Math.min(1, Math.exp(max) * sum)
}

/**
 * Calcola l'indice per tutti i fogli e tutti i distretti. Il riferimento sono
 * tutti i punteggi dei fogli dati (cioè quelli scelti dal filtro).
 */
export function computeAnomalies(sheets: AnomalySheet[], { simulations = DEFAULT_SIMULATIONS, seed = 1 } = {}): AnomalyResult {
    const random = seededRandom(seed)
    const reference = sheets.flatMap(s => s.scores).sort((a, b) => a - b)
    const n = reference.length
    const refMedian = sortedMedian(reference)
    const threshold = highScoreThreshold(reference)
    const maxScore = n ? reference[n - 1] : 0
    const nBins = Math.floor(maxScore / BIN_WIDTH) + 1
    const binOf = (score: number) => Math.max(0, Math.min(nBins - 1, Math.floor(score / BIN_WIDTH)))

    // Quota prevista in coda per una mediana: il riferimento spostato di
    // (mediana - mediana del riferimento) ha punteggio ≥ soglia.
    const rateCache = new Map<number, number>()
    function expectedRate(median: number): number {
        let rate = rateCache.get(median)
        if (rate === undefined) {
            rate = n ? countAtLeast(reference, threshold - (median - refMedian)) / n : 0
            rateCache.set(median, rate)
        }
        return rate
    }

    function describe(scores: number[]) {
        const sorted = [...scores].sort((a, b) => a - b)
        const median = sortedMedian(sorted)
        const highScores = countAtLeast(sorted, threshold)
        const expectedHighScores = expectedRate(median) * sorted.length
        const histogram = new Array<number>(nBins).fill(0)
        for (const s of sorted) histogram[binOf(s)]++
        return {
            students: sorted.length,
            mean: sorted.reduce((a, b) => a + b, 0) / sorted.length,
            median,
            highScores,
            expectedHighScores,
            ratio: expectedHighScores > 0 ? highScores / expectedHighScores : null,
            histogram,
        }
    }

    // Fogli: probabilità binomiale di almeno quegli studenti in coda.
    const sheetRows: AnomalyIndices[] = []
    for (const sheet of sheets) {
        if (sheet.scores.length === 0) continue
        const d = describe(sheet.scores)
        sheetRows.push({
            key: sheet.sheetId, label: sheet.name, sheetId: sheet.sheetId, district: sheet.district,
            sheets: 1, suspectSheets: null, ...d,
            probability: d.students >= MIN_STUDENTS
                ? binomialAtLeast(d.highScores, d.students, d.expectedHighScores / d.students)
                : null,
        })
    }

    // Distretti: gli studenti di un distretto non sono indipendenti (le scuole
    // differiscono davvero), quindi niente binomiale. Si estraggono M fogli a
    // caso dagli altri distretti e si guarda quante volte il loro rapporto
    // osservati/previsti è almeno quello del distretto. I fogli si
    // rappresentano con l'istogramma dei punteggi interi: mediana e coda di un
    // campione si ottengono sommandoli.
    const counted = sheets.filter(s => s.scores.length > 0)
    const districts = [...new Set(counted.map(s => s.district).filter((d): d is string => !!d))].sort()
    const districtRows: AnomalyIndices[] = []
    if (districts.length >= 2) {
        const integer = reference.every(s => Number.isInteger(s) && s >= 0)
        const size = integer ? maxScore + 1 : 0
        const counts = new Map(counted.map(s => {
            const c = new Array<number>(size).fill(0)
            for (const score of s.scores) if (integer) c[score]++
            return [s.sheetId, c]
        }))
        const sampleRatio = (pooled: number[], total: number): number | null => {
            let cumulative = 0, lower = -1, upper = -1
            for (let score = 0; score < size; score++) {
                cumulative += pooled[score]
                if (lower < 0 && cumulative >= Math.floor((total + 1) / 2)) lower = score
                if (upper < 0 && cumulative >= Math.floor(total / 2) + 1) { upper = score; break }
            }
            const median = total % 2 ? upper : (lower + upper) / 2
            const expected = expectedRate(median) * total
            if (expected <= 0) return null
            let high = 0
            for (let score = Math.ceil(threshold - 1e-9); score < size; score++) high += pooled[score]
            return high / expected
        }

        for (const district of districts) {
            const own = counted.filter(s => s.district === district)
            const d = describe(own.flatMap(s => s.scores))
            let probability: number | null = null
            const others = counted.filter(s => s.district !== district)
            if (integer && d.ratio !== null && others.length >= own.length) {
                const pool = others.map(s => ({ counts: counts.get(s.sheetId)!, n: s.scores.length }))
                let extreme = 0, valid = 0
                for (let i = 0; i < simulations; i++) {
                    const pooled = new Array<number>(size).fill(0)
                    let total = 0
                    // Fisher–Yates parziale: i primi M elementi sono il campione.
                    for (let k = 0; k < own.length; k++) {
                        const j = k + Math.floor(random() * (pool.length - k));
                        [pool[k], pool[j]] = [pool[j], pool[k]]
                        const c = pool[k].counts
                        for (let score = 0; score < size; score++) pooled[score] += c[score]
                        total += pool[k].n
                    }
                    const ratio = sampleRatio(pooled, total)
                    if (ratio === null) continue
                    valid++
                    if (ratio >= d.ratio - 1e-9) extreme++
                }
                // Correzione +1 delle simulazioni: mai zero.
                if (valid > 0) probability = (extreme + 1) / (valid + 1)
            }
            const suspectSheets = sheetRows.filter(r => r.district === district
                && r.probability !== null && r.probability <= SUSPECT_PROBABILITY).length
            districtRows.push({
                key: district, label: district, sheetId: null, district,
                sheets: own.length, suspectSheets, ...d, probability,
            })
        }
    }

    return {
        students: n,
        mean: n ? reference.reduce((a, b) => a + b, 0) / n : 0,
        median: refMedian,
        highScoreThreshold: threshold,
        highScoreRate: n ? countAtLeast(reference, threshold) / n : 0,
        binWidth: BIN_WIDTH,
        simulations,
        districts: districtRows,
        sheets: sheetRows,
    }
}
