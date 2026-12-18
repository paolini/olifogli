// Indici di anomalia dei report del raccoglitore (docs/architettura.md,
// «Anomalie»). Ogni indice è una probabilità: quella di ottenere per caso un
// valore almeno altrettanto estremo. Il «caso» è una simulazione: per un
// foglio di N studenti si estraggono N studenti a caso dal riferimento, per un
// distretto di M fogli si estraggono M fogli a caso dagli altri distretti.
// Funzioni pure, senza dipendenze: le prova tests/anomaly-indices.test.cjs.

export type AnomalyStudent = {
    score: number,
    // Per quesito, nella numerazione standard: risposta giusta?
    correct: boolean[],
    // Risposte in bianco.
    blanks: number,
}

export type AnomalySheet = {
    sheetId: string,
    name: string,
    district: string | null,
    students: AnomalyStudent[],
}

export type AnomalyIndices = {
    key: string,
    label: string,
    sheetId: string | null,
    district: string | null,
    sheets: number,
    students: number,
    mean: number,
    meanProbability: number | null,
    highScores: number,
    expectedHighScores: number,
    highScoresProbability: number | null,
    shape: number | null,
    shapeProbability: number | null,
    coherence: number | null,
    coherenceProbability: number | null,
    blanks: number,
    // Solo per i distretti: fogli con probabilità della coda alta ≤ SUSPECT_PROBABILITY.
    suspectSheets: number | null,
}

export type AnomalyResult = {
    students: number,
    mean: number,
    blanks: number,
    highScoreThreshold: number,
    highScoreRate: number,
    simulations: number,
    districts: AnomalyIndices[],
    sheets: AnomalyIndices[],
}

export const HIGH_SCORE_QUANTILE = 0.9
export const BIN_WIDTH = 5
// Frequenza attesa minima per fascia nel χ²: le fasce adiacenti si uniscono.
export const MIN_EXPECTED = 5
// Sotto questo numero di studenti la coerenza dei quesiti non si calcola.
export const MIN_COHERENCE_STUDENTS = 10
export const SUSPECT_PROBABILITY = 0.01
export const DEFAULT_SIMULATIONS = 1000

// Statistiche sufficienti di un gruppo di studenti: si sommano, così un
// distretto simulato si ottiene sommando quelle dei suoi fogli.
type Totals = {
    n: number,
    scoreSum: number,
    high: number,
    blanks: number,
    bins: number[],
    correct: number[],
}

type Reference = {
    threshold: number,
    highRate: number,
    binRates: number[],
    questionRates: number[],
}

type Stats = { mean: number, highRate: number, shape: number | null, coherence: number | null }

// Generatore pseudocasuale con seme (mulberry32): ricaricando la pagina le
// probabilità non cambiano.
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
 * Soglia della coda alta: il punteggio più basso tale che gli studenti con
 * almeno quel punteggio siano al più il 10% del riferimento. I punteggi si
 * concentrano su pochi valori, quindi la quota effettiva può essere minore;
 * se il punteggio massimo da solo supera il 10%, la soglia è il massimo.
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
        // Tolleranza: 1 - 0.9 non è esattamente 0.1.
        if (above > scores.length * (1 - quantile) + 1e-9) break
        threshold = value
    }
    return threshold
}

/** Ranghi con la media per i valori uguali. */
export function ranks(values: number[]): number[] {
    const order = values.map((v, i) => [v, i] as const).sort((a, b) => a[0] - b[0])
    const result = new Array<number>(values.length)
    for (let i = 0; i < order.length;) {
        let j = i
        while (j + 1 < order.length && order[j + 1][0] === order[i][0]) j++
        const rank = (i + j) / 2 + 1
        for (let k = i; k <= j; k++) result[order[k][1]] = rank
        i = j + 1
    }
    return result
}

/** Correlazione di Spearman; null se una delle due serie è costante. */
export function spearman(x: number[], y: number[]): number | null {
    const rx = ranks(x), ry = ranks(y)
    const n = x.length
    if (n < 2) return null
    const mx = rx.reduce((a, b) => a + b, 0) / n
    const my = ry.reduce((a, b) => a + b, 0) / n
    let sxy = 0, sxx = 0, syy = 0
    for (let i = 0; i < n; i++) {
        sxy += (rx[i] - mx) * (ry[i] - my)
        sxx += (rx[i] - mx) ** 2
        syy += (ry[i] - my) ** 2
    }
    if (sxx === 0 || syy === 0) return null
    return sxy / Math.sqrt(sxx * syy)
}

/**
 * Raggruppa le fasce di punteggio, da sinistra, finché ciascun gruppo ha
 * almeno MIN_EXPECTED studenti attesi su n; l'avanzo finale va nell'ultimo
 * gruppo. Restituisce per ogni fascia l'indice del suo gruppo.
 */
export function mergeBins(binRates: number[], n: number, minExpected = MIN_EXPECTED): number[] {
    const groups: number[] = []
    let group = 0, expected = 0
    for (let b = 0; b < binRates.length; b++) {
        groups.push(group)
        expected += binRates[b] * n
        if (expected >= minExpected) { group++; expected = 0 }
    }
    // Avanzo sotto la soglia: unito al gruppo precedente, se c'è.
    if (expected > 0 && expected < minExpected && group > 0) {
        for (let b = groups.length - 1; b >= 0 && groups[b] === group; b--) groups[b] = group - 1
    }
    return groups
}

/** χ² di Pearson dei conteggi per fascia contro le quote del riferimento. */
export function shapeChiSquare(bins: number[], binRates: number[], n: number): number | null {
    if (n === 0) return null
    const groups = mergeBins(binRates, n)
    const nGroups = Math.max(...groups) + 1
    if (nGroups < 2) return null
    const observed = new Array<number>(nGroups).fill(0)
    const expected = new Array<number>(nGroups).fill(0)
    for (let b = 0; b < bins.length; b++) {
        observed[groups[b]] += bins[b]
        expected[groups[b]] += binRates[b] * n
    }
    let chi2 = 0
    for (let g = 0; g < nGroups; g++) {
        if (expected[g] > 0) chi2 += (observed[g] - expected[g]) ** 2 / expected[g]
    }
    return chi2
}

function binOf(score: number, nBins: number): number {
    return Math.max(0, Math.min(nBins - 1, Math.floor(score / BIN_WIDTH)))
}

function emptyTotals(nBins: number, nQuestions: number): Totals {
    return { n: 0, scoreSum: 0, high: 0, blanks: 0, bins: new Array(nBins).fill(0), correct: new Array(nQuestions).fill(0) }
}

function addStudent(totals: Totals, s: AnomalyStudent, threshold: number) {
    totals.n++
    totals.scoreSum += s.score
    if (s.score >= threshold) totals.high++
    totals.blanks += s.blanks
    totals.bins[binOf(s.score, totals.bins.length)]++
    for (let q = 0; q < totals.correct.length; q++) if (s.correct[q]) totals.correct[q]++
}

function addTotals(totals: Totals, other: Totals) {
    totals.n += other.n
    totals.scoreSum += other.scoreSum
    totals.high += other.high
    totals.blanks += other.blanks
    for (let b = 0; b < totals.bins.length; b++) totals.bins[b] += other.bins[b]
    for (let q = 0; q < totals.correct.length; q++) totals.correct[q] += other.correct[q]
}

function stats(t: Totals, ref: Reference): Stats {
    return {
        mean: t.scoreSum / t.n,
        highRate: t.high / t.n,
        shape: shapeChiSquare(t.bins, ref.binRates, t.n),
        coherence: t.n >= MIN_COHERENCE_STUDENTS && t.correct.length >= 2
            ? spearman(t.correct.map(c => c / t.n), ref.questionRates)
            : null,
    }
}

// Probabilità (una coda) con la correzione +1 delle simulazioni: mai zero.
function probability(observed: number | null, simulated: (number | null)[], direction: 1 | -1): number | null {
    if (observed === null) return null
    let extreme = 0, valid = 0
    for (const value of simulated) {
        if (value === null) continue
        valid++
        // Tolleranza per gli arrotondamenti: un valore uguale conta come estremo.
        if (direction * (value - observed) >= -1e-9) extreme++
    }
    if (valid === 0) return null
    return (extreme + 1) / (valid + 1)
}

function indices(base: Pick<AnomalyIndices, 'key' | 'label' | 'sheetId' | 'district' | 'sheets' | 'suspectSheets'>,
    t: Totals, ref: Reference, simulated: Stats[]): AnomalyIndices {
    const s = stats(t, ref)
    return {
        ...base,
        students: t.n,
        mean: s.mean,
        meanProbability: probability(s.mean, simulated.map(x => x.mean), 1),
        highScores: t.high,
        expectedHighScores: ref.highRate * t.n,
        highScoresProbability: probability(s.highRate, simulated.map(x => x.highRate), 1),
        shape: s.shape,
        shapeProbability: probability(s.shape, simulated.map(x => x.shape), 1),
        coherence: s.coherence,
        coherenceProbability: probability(s.coherence, simulated.map(x => x.coherence), -1),
        blanks: t.blanks / t.n,
    }
}

/**
 * Calcola gli indici di tutti i fogli e di tutti i distretti. Il riferimento
 * sono tutti gli studenti dei fogli dati (cioè quelli scelti dal filtro).
 */
export function computeAnomalies(sheets: AnomalySheet[], { simulations = DEFAULT_SIMULATIONS, seed = 1 } = {}): AnomalyResult {
    const random = seededRandom(seed)
    const all = sheets.flatMap(s => s.students)
    const n = all.length
    const nQuestions = all.reduce((m, s) => Math.max(m, s.correct.length), 0)
    const maxScore = all.reduce((m, s) => Math.max(m, s.score), 0)
    const nBins = Math.max(1, Math.ceil(maxScore / BIN_WIDTH))
    const threshold = highScoreThreshold(all.map(s => s.score))

    const studentTotals = all.map(s => { const t = emptyTotals(nBins, nQuestions); addStudent(t, s, threshold); return t })
    const total = emptyTotals(nBins, nQuestions)
    for (const t of studentTotals) addTotals(total, t)

    const ref: Reference = {
        threshold,
        highRate: n ? total.high / n : 0,
        binRates: total.bins.map(b => n ? b / n : 0),
        questionRates: total.correct.map(c => n ? c / n : 0),
    }

    // Fogli: N studenti estratti (con ripetizione) da tutto il riferimento.
    // Le simulazioni dipendono solo da N: i fogli con lo stesso N le
    // condividono. Ogni simulazione cresce uno studente alla volta e si
    // fotografa a ogni N presente: il costo dipende dal foglio più grande, non
    // dalla somma delle dimensioni.
    const sizes = [...new Set(sheets.map(s => s.students.length).filter(size => size > 0))].sort((a, b) => a - b)
    const bySize = new Map<number, Stats[]>(sizes.map(size => [size, []]))
    for (let i = 0; i < simulations; i++) {
        const t = emptyTotals(nBins, nQuestions)
        for (const size of sizes) {
            while (t.n < size) addTotals(t, studentTotals[Math.floor(random() * n)])
            bySize.get(size)!.push(stats(t, ref))
        }
    }

    const sheetTotals = new Map<string, Totals>()
    const sheetRows: AnomalyIndices[] = []
    for (const sheet of sheets) {
        if (sheet.students.length === 0) continue
        const t = emptyTotals(nBins, nQuestions)
        for (const s of sheet.students) addStudent(t, s, threshold)
        sheetTotals.set(sheet.sheetId, t)
        sheetRows.push(indices({ key: sheet.sheetId, label: sheet.name, sheetId: sheet.sheetId, district: sheet.district, sheets: 1, suspectSheets: null },
            t, ref, bySize.get(t.n)!))
    }

    // Distretti: M fogli estratti (senza ripetizione) dai fogli degli altri distretti.
    const counted = sheets.filter(s => sheetTotals.has(s.sheetId))
    const districts = [...new Set(counted.map(s => s.district).filter((d): d is string => !!d))].sort()
    const districtRows: AnomalyIndices[] = []
    if (districts.length >= 2) {
        for (const district of districts) {
            const own = counted.filter(s => s.district === district).map(s => sheetTotals.get(s.sheetId)!)
            const others = counted.filter(s => s.district !== district).map(s => sheetTotals.get(s.sheetId)!)
            const t = emptyTotals(nBins, nQuestions)
            for (const o of own) addTotals(t, o)
            const simulated: Stats[] = []
            if (others.length >= own.length) {
                const pool = [...others]
                for (let i = 0; i < simulations; i++) {
                    const sample = emptyTotals(nBins, nQuestions)
                    // Fisher–Yates parziale: i primi M elementi sono il campione.
                    for (let k = 0; k < own.length; k++) {
                        const j = k + Math.floor(random() * (pool.length - k));
                        [pool[k], pool[j]] = [pool[j], pool[k]]
                        addTotals(sample, pool[k])
                    }
                    simulated.push(stats(sample, ref))
                }
            }
            const suspectSheets = sheetRows.filter(r => r.district === district
                && r.highScoresProbability !== null && r.highScoresProbability <= SUSPECT_PROBABILITY).length
            districtRows.push(indices({ key: district, label: district, sheetId: null, district, sheets: own.length, suspectSheets },
                t, ref, simulated))
        }
    }

    return {
        students: n,
        mean: n ? total.scoreSum / n : 0,
        blanks: n ? total.blanks / n : 0,
        highScoreThreshold: threshold,
        highScoreRate: ref.highRate,
        simulations,
        districts: districtRows,
        sheets: sheetRows,
    }
}
