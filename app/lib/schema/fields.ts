import { __EnumValue } from "graphql"
import { CSSProperties } from "react"
import { RowValidationContext } from "./Context"

type FieldType = 'text' | 'number' | 'date' | 'choice-answer'

export type EditingKeyResult = { value: string, cursor: number, advance: -1 | 0 | 1 } | { rejected: true }

type FieldOptions = {
    header?: string
    alternativeNames?: string[]
    css_class?: string
    css_style?: CSSProperties|((value:string)=>CSSProperties)
    editable?: boolean
    widget?: string
    additionalCssStyle?: string
    hidden?: boolean
    required?: boolean
    type?: FieldType
    titleCase?: boolean
    upperCase?: boolean
    suggestPreviousValue?: boolean
    csv_import_ignore?: boolean
}

type DisplayValue = {
    value: string,
    csv_value: string,
    extra_css: string,
    title: string,
    changed: boolean,
}

export class Field {
    // Editing may allow incomplete rows; subclasses opt into cell-level checks.
    editingError(value: string, context: RowValidationContext): string { return '' }

    // Non-blocking: shown under the cell and in its title, the value is still accepted.
    editingWarning(value: string, context: RowValidationContext): string { return '' }

    // Undefined lets the text input handle the key natively.
    editKey(key: string, value: string, start: number, end: number): EditingKeyResult | undefined {
        return undefined
    }
    name: string // used as key in data structures
    header: string // used as human-readable header in UI
    css_class: string // used in CSS
    css_style: undefined | CSSProperties | ((value: string) => CSSProperties)
    editable: boolean
    alternativeNames: string[] // alternative names for CSV column matching
    required: boolean = true
    hidden: boolean = false
    type: FieldType = 'text'
    titleCase: boolean = false
    upperCase: boolean = false
    suggestPreviousValue: boolean = false
    csv_import_ignore: boolean = false

    constructor(name: string, {header, editable, type, alternativeNames, additionalCssStyle, css_style, hidden, required, titleCase, upperCase, suggestPreviousValue, csv_import_ignore}: FieldOptions = {}) {
        this.name = name
        this.header = header || name
        this.css_class = `field-${this.name}`
        if (additionalCssStyle) {
            this.css_class += ` ${additionalCssStyle}`
        }
        this.css_style = css_style || undefined
        this.editable = editable !== undefined ? editable : true
        this.alternativeNames = alternativeNames || []
        this.type = type || 'text'
        this.hidden = hidden !== undefined ? hidden : this.hidden
        this.required = required !== undefined ? required : true
        this.titleCase = titleCase || false
        this.upperCase = upperCase || false
        this.suggestPreviousValue = suggestPreviousValue || false
        this.csv_import_ignore = csv_import_ignore || false
    }

    // Get all possible names for this field (main name + alternatives)
    getAllNames(): string[] {
        return [this.name, this.header, ...this.alternativeNames]
    }

    // Confronta due valori per l'ordinamento (numerico se type === 'number', altrimenti alfabetico)
    cmp(a: string, b: string): number {
        if (this.type === 'number') {
            const aNum = parseFloat(a)
            const bNum = parseFloat(b)
            const aIsNaN = Number.isNaN(aNum)
            const bIsNaN = Number.isNaN(bNum)
            if (aIsNaN && bIsNaN) return a < b ? -1 : a > b ? 1 : 0
            if (aIsNaN) return 1
            if (bIsNaN) return -1
            return aNum - bNum
        }
        return a < b ? -1 : a > b ? 1 : 0
    }

    clean(value: string): string {
        value = value.trim()
        if (this.titleCase) {
            if (value.toLocaleUpperCase() === value) {
                // era tutto maiuscolo!
                value = value.toLocaleLowerCase()
            }
            if (value.toLocaleLowerCase() === value) {
                // l'utente non ha usato maiuscole/minuscole
                value = value.replace(/\b\w/g, c => c.toLocaleUpperCase())
            }
        }
        if (this.upperCase) {
            value = value.toLocaleUpperCase()
        }
        if (this.type === 'number' && value) {
            const n = parseInt(value, 10)
            if (!isNaN(n)) {
                value = n.toString()
            }   
        }
        return value
    }

    // controlla se il valore è valido per questo campo, eventualmente usando il contesto della riga
    // restituisce '' se è valido, altrimenti un messaggio di errore
    checkValid(value: string, context: RowValidationContext): string {
        if (this.required && !value) return 'valore richiesto'
        if (this.type === 'number' && value) {
            const n = parseInt(value, 10)
            if (isNaN(n)) return `"${value}" non è un numero valido`
        }
        return ''
    }

    display(value: string, old_value: string, showStandardAnswers: boolean): DisplayValue {
        return {
            value: value,
            csv_value: value,
            extra_css: '',
            title: value,
            changed: value !== old_value
        }
    }

    compare(value1: string, value2: string): number {
        if (this.type === 'number') {
            const n1 = parseFloat(value1) || 0
            const n2 = parseFloat(value2) || 0
            const r = ((n1 > n2) ? 1 : (n1 < n2) ? -1 : 0)

            return r
        } else {
            const v1 = value1.toLowerCase()
            const v2 = value2.toLowerCase()
            return ((v1 > v2) ? 1 : (v1 < v2) ? -1 : 0)
        }
    }

    // valore anomalo anche se valido
    anomalous(value: string, context: RowValidationContext): boolean {
        return false
    }
}

export class VariantField extends Field {
    constructor(name: string, options: FieldOptions) {
        super(name, options)
    }

    display(value: string, old_value: string, showStandardAnswers: boolean): DisplayValue {
        if (showStandardAnswers) {
            let standard_code = ''
            // mostra il codice della variante standard

            // attenzione che il codice '0' o '000' indica studente 
            // assente e non va modificato

            if (value.length === 3) {
                // archimede
                // 323 => 311
                const c = value.charAt(0)
                if (c !== '0') standard_code = `${c}11` 
            }
            if (value.length === 1) {
                // gara delle prime
                // 3 => 1
                const c = value.charAt(0)
                if (c !== '0') standard_code = `1` 
            }
            if (standard_code !== '') {
                // solo se il codice non indica assenza
                return super.display(standard_code, standard_code, showStandardAnswers)
            }
        }
        return super.display(value, old_value, showStandardAnswers)
    }
}    

export class AbsentField extends Field {
    constructor(name: string, options: FieldOptions) {
        super(name, options)
    }

    checkValid(value: string, context: RowValidationContext): string {
        if (value !== '1' && value !== '') return 'inserisci 1 se lo studente è assente, altrimenti lascia vuoto'
        return ''
    }
}    

export class OptionsField extends Field {
    choices: string[]
    constructor(name: string, choices: string[], options: FieldOptions = {}) {
        super(name, options) 
        this.choices = choices
    }

    checkValid(value: string, context: RowValidationContext): string {
        const s = super.checkValid(value, context)
        if (s) return s
        if (value === '') return '' // non richiesto e vuoto
        if (this.choices.includes(value)) return ''
        return `valore non valido, deve essere uno di: ${this.choices.join(', ')}`
    }
}

export class AnswerField extends Field {
    anomalous(value: string, context: RowValidationContext): boolean {
        // Scored answers retain the original answer before the bracketed correction.
        const answer = value?.match(/^(.*)\s\[(.*)\]$/)?.[1] ?? value
        return answer === 'X'
    }

    editingWarning(value: string, context: RowValidationContext): string {
        return this.anomalous(value, context)
            ? 'Risposta nulla (X): verificare che sia corretta; per una risposta in bianco inserire «-»'
            : ''
    }

    checkValid(value: string, context: RowValidationContext): string {
        if (context.absent) {
            if (value !== '') return 'se lo studente è assente, il campo deve essere vuoto'
            return ''
        }
        const m = value.match(/^(.*)\s\[(.*)\]$/)
        if (m) {
            value = m[1] // se è nel formato "VALORE [CORRETTO]", prendi solo VALORE per la validazione
        }
        if (value === '-') return '' // trattino è considerato valido (studente presente ma senza risposta)
        if (value === 'X') return '' // X è considerato valido (studente presente ma risposta non valutabile)
        return super.checkValid(value, context)
    }
}

/**
 * Risposta data e risposta giusta di una cella già valutata, «DATA [GIUSTA]».
 * Le scelte multiple con varianti hanno «A [BCD]»: si usano C e D, cioè data e
 * giusta nella numerazione standard dei quesiti e delle risposte, così le
 * varianti si possono confrontare. Senza parentesi la giusta è ''.
 */
export function parseAnswerValue(field: AnswerField, value: string): { given: string, correct: string } {
    const m = value.match(/^(.*)\s\[(.*)\]$/)
    if (!m) return { given: value, correct: '' }
    if (field instanceof ChoiceAnswerField && m[2].length === 3) return { given: m[2][1], correct: m[2][2] }
    return { given: m[1], correct: m[2] }
}

export class ChoiceAnswerField extends AnswerField {
    editKey(key: string): EditingKeyResult | undefined {
        if (key === 'Delete' || key === 'Backspace') {
            return { value: '', cursor: 0, advance: key === 'Backspace' ? -1 : 0 }
        }
        if (key.length !== 1) return
        const shortcuts: Record<string, string> = { '0': '-', ' ': '-', '1': 'A', '2': 'B', '3': 'C', '4': 'D', '5': 'E' }
        const value = shortcuts[key] ?? key.toUpperCase()
        const accepted = 'ABCDEX-'.includes(value)
        return accepted ? { value, cursor: 1, advance: 1 } : { rejected: true }
    }
    constructor(name: string, options: FieldOptions) {
        super(name, options)
        this.css_class += ` field-ChoiceAnswer`
        this.type = 'choice-answer'
    }

    display(value: string, old_value: string, showStandardAnswers: boolean): DisplayValue {
        if (value?.length === 7) {
            // value = "A [BCD]"
            const changed = value.charAt(0) !== old_value.charAt(0);
            // showStandardAnswers decides whether to show 
            // the corresponding answers in the standard permutation (211/311)
            const correct_value = showStandardAnswers ? value.charAt(5) : value.charAt(3)
            value = showStandardAnswers ? value.charAt(4) : value.charAt(0);
            const extra_css = value === correct_value
                ? "correct"
                : value === '-' 
                ? "empty" 
                    : ["A", "B", "C", "D", "E"].includes(value) 
                    ? "incorrect" 
                    : "invalid";
            const title = (value === correct_value) ? value : `${value} (invece di ${correct_value})`;
            return {
                value: value,
                csv_value: value,
                extra_css: extra_css,
                title: title,
                changed: changed,
            }
        } else if (value?.length === 5) {
            // value = "A [B]"
            const answer = value.charAt(0);
            const correctAnswer = value.charAt(3);
            const extra_css = answer === correctAnswer
                ? "correct"
                : answer === '-'
                ? "empty"
                : ["A", "B", "C", "D", "E"].includes(answer)
                ? "incorrect"
                : "invalid";
            const title = (answer === correctAnswer) ? answer : `${answer} (invece di ${correctAnswer})`;
            return {
                value: answer,
                csv_value: answer,
                extra_css: extra_css,
                title: title,
                changed: answer !== old_value.charAt(0),
            }
        } else {
            if (showStandardAnswers) {
                super.display('?', '', showStandardAnswers);
            }
            return super.display(value, old_value, showStandardAnswers);
        }
    }
}

export class NumericAnswerField extends AnswerField {
    constructor(name: string, options: FieldOptions) {
        super(name, {
            required: true,
            type: 'number',
            ...options
        })
        this.css_class += ` field-NumericAnswer`
    }

    display(value: string, old_value: string, showStandardAnswers: boolean): DisplayValue {
        // Formato atteso: "VALORE [CORRETTO]" es: "10 [10]" oppure "5 [10]"

        // Helper to extract parts
        const parse = (v: string) => {
            const m = v?.match(/^(.*)\s\[(.*)\]$/);
            if (m) return { val: m[1], corr: m[2] };
            return { val: v, corr: undefined };
        }

        const current = parse(value);
        // Se non troviamo il valore corretto nel valore corrente, proviamo a recuperarlo dal vecchio valore
        // Questo serve per mantenere la colorazione durante l'editing
        const original = parse(old_value);

        const displayValue = current.val;
        const correctValue = current.corr !== undefined ? current.corr : original.corr;

        let extra_css = '';
        let title = displayValue;

        if (correctValue !== undefined) {
             // Abbiamo un riferimento per la correzione
             const numVal = parseFloat(displayValue);
             const numCorr = parseFloat(correctValue);

             if (!isNaN(numVal) && !isNaN(numCorr)) {
                // Confronto numerico con tolleranza
                if (Math.abs(numVal - numCorr) < 0.000001) { 
                    extra_css = 'correct';
                } else {
                    extra_css = 'incorrect';
                    title = `${displayValue} (invece di ${correctValue})`;
                }
             } else {
                // Confronto stringhe (fallback)
                if (displayValue === '' || displayValue === '-') {
                     extra_css = 'empty';
                } else if (displayValue === correctValue) {
                     extra_css = 'correct';
                } else {
                     extra_css = 'incorrect';
                     title = `${displayValue} (invece di ${correctValue})`;
                }
             }
        }

        const changed = (value !== old_value);

        return {
            value: displayValue, 
            csv_value: displayValue,
            extra_css: extra_css,
            title: title,
            changed
        }
    }
}

export class ScoreAnswerField extends AnswerField {
    constructor(name: string, options: FieldOptions) {
        super(name, {            
            ...options,
            css_style: (score) => score_to_color_style(score, 15)
        })
        this.css_class += ` field-ScoreAnswer`
        this.type = 'number'
    }

    display(value: string, old_value: string, showStandardAnswers: boolean): DisplayValue {
        return super.display(value, old_value, showStandardAnswers)
    }
}

export class NumericField extends Field {
    constructor(name: string, options: FieldOptions) {
        super(name, options)
        this.css_class += ` field-Numeric`
        this.type = 'number'
    }
}

export class DateField extends Field {
    editingError(value: string, context: RowValidationContext): string {
        if (value.trim().replaceAll('/', '') === '') return ''
        if (!/^[\d\s/.-]+$/.test(value)) return 'Inserire una data valida nel formato gg/mm/aaaa'
        const cleaned = this.clean(value)
        const error = this.checkValid(cleaned, context)
        if (!cleaned || error) return error || 'Inserire una data valida nel formato gg/mm/aaaa'
        return ''
    }

    // An unusual age can be real (a repeated or skipped year): it is flagged, not blocked.
    editingWarning(value: string, context: RowValidationContext): string {
        // Wait for a four-digit year: while it is being typed, "12/05/2" would
        // read as 2002 and the warning would flicker.
        if (!/(^\d{4}-|\d{4}$)/.test(value.trim())) return ''
        const cleaned = this.clean(value)
        if (!this.anomalous(cleaned, context)) return ''
        const year = context.context.contest_year
        const first = year - this.expectedMaxAge
        const last = year - this.expectedMinAge
        if (Number.isFinite(first) && Number.isFinite(last)) {
            return `Età inconsueta: data attesa tra 01/01/${first} e 31/12/${last}`
        }
        return Number.isFinite(first)
            ? `Età inconsueta: data attesa dal 01/01/${first}`
            : `Età inconsueta: data attesa entro il 31/12/${last}`
    }

    editKey(key: string, value: string, start: number, end: number): EditingKeyResult | undefined {
        if (key === ' ' || key === '.') key = '/'
        if (!/^[0-9/]$/.test(key)) return
        let text = value.replace(/\|/g, '/')
        text = (text.slice(0, start) + key + '|' + text.slice(end))
            .replace(/\/+/g, '/').replace(/\/\|\//g, '/|')
        if (/^\d{2}\|$/.test(text) || /^\d{2}\/\d{2}\|$/.test(text)) text = text.replace('|', '/|')
        return { value: text.replace('|', ''), cursor: text.indexOf('|'), advance: 0 }
    }
    expectedMinAge: number = NaN
    expectedMaxAge: number = NaN

    constructor(name: string, options: FieldOptions & {expectedMinAge?: number, expectedMaxAge?: number}) {
        super(name, options)
        this.css_class += ` field-Date`
        this.type = 'date'
        this.expectedMinAge = options.expectedMinAge ?? Number.NEGATIVE_INFINITY
        this.expectedMaxAge = options.expectedMaxAge ?? Number.POSITIVE_INFINITY
    }

    // normalizza la data in formato gg/mm/aaaa
    clean(value: string): string {
        value = value.trim()

        // se è nel formato yyyy-mm-dd la converte in dd/mm/yyyy
        const iso_date_match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/)
        if (iso_date_match) {
            const year = iso_date_match[1]
            const month = iso_date_match[2]
            const day = iso_date_match[3]
            return `${day}/${month}/${year}`
        }

        // rimpiazza tutti i caratteri non numerici con /
        value = value.split('').map(c => (c >= '0' && c <= '9' ? c : '/')).join('')

        // rimpiazza doppie barre con una sola barra
        value = value.replace(/\/+/g, '/')

        // aggiunge padding di 0 se ci sono meno di due cifre
        const parts = value.split('/').map((part, index) =>
        (part.length === 1 && (index < 2)) 
            ? '0' + part 
            : part)

        // aggiunge secolo 20 se ho tre elementi e il terzo ha due cifre
        if (parts.length === 3 && 2===parts[2].length) {
        parts[2] = '20' + parts[2]
        }

        // aggiunge 200 se l'anno ha una sola cifra
        if (parts.length === 3 && 1 === parts[2].length) {
        parts[2] = '200' + parts[2]
        }

        value = parts.join('/')

        if (value === '/' || value === '//') value=''
        return value
    }

    checkValid(value: string, context: RowValidationContext): string {
        // se non è richiesto e il valore è vuoto, è valido
        if (!this.required && value === '') return ''

        // deve essere della forma gg/mm/yyyy ed estrae i valori
        const match = value.match(/^([0-9]{2})\/([0-9]{2})\/([0-9]{4})$/)
        if (!match) return 'valore non valido, deve essere della forma gg/mm/yyyy'

        const day = parseInt(match[1], 10)
        const month = parseInt(match[2], 10)
        const year = parseInt(match[3], 10)

        // Verifica che il giorno sia valido per il mese/anno
        const date = new Date(year, month - 1, day)

        // Verifica che la data creata corrisponda ai valori inseriti
        // (questo gestisce automaticamente anni bisestili e giorni per mese)
        if (date.getDate() !== day || date.getMonth() !== month - 1 || date.getFullYear() !== year) {
            return 'valore non valido, giorno, mese o anno non valido'
        }
        return '';
    }

    compare(value1: string, value2: string): number {
        const v1 = value1.length === 10 
            ? `${value1.substring(6,10)}-${value1.substring(3,5)}-${value1.substring(0,2)}` 
            : value1;
        const v2 = value2.length === 10 
            ? `${value2.substring(6,10)}-${value2.substring(3,5)}-${value2.substring(0,2)}` 
            : value2;
        return (
            (v1 > v2) ? 1 :
            (v1 < v2) ? -1 : 0
        )
    }

    anomalous(value: string, context: RowValidationContext): boolean {
        if (this.checkValid(value, context) === '') {
            const contest_year = context.context?.contest_year || NaN;
            if (isNaN(contest_year)) return false;
            const year = parseInt(value.substring(6,10), 10)
            const age = contest_year - year
            return age < this.expectedMinAge || age > this.expectedMaxAge
        }
        return false
    }

    // Approssimazione della funzione errore (erf) per x >= 0
    private erf(x: number): number {
        const a1 = 0.254829592
        const a2 = -0.284496736
        const a3 = 1.421413741
        const a4 = -1.453152027
        const a5 = 1.061405429
        const p = 0.3275911
        const t = 1 / (1 + p * x)
        return 1 - (a1 * t + a2 * t * t + a3 * t * t * t + a4 * t * t * t * t + a5 * t * t * t * t * t) * Math.exp(-x * x)
    }
}

export class ScoreField extends Field {
    max_score: number

    constructor(name: string, max_score: number, options: FieldOptions = {}) {
        super(name, {header: 'Punti', type: 'number', editable: false, required: false, css_style: (scoreStr: string) => score_to_color_style(scoreStr, max_score), ...options})
        this.max_score = max_score
        this.css_class += ` field-Score`
        this.type = 'number'
    }
}

export function score_to_color_style(scoreStr: string, max_score: number = 80): React.CSSProperties {
    // Clamp del valore tra 0 e 80
    let score = parseFloat(scoreStr)
    if (isNaN(score) || score < 0) return {}
    if (score > max_score) score = max_score
    score = score / max_score

    let r, g, b;

    if (score <= 0.5) {
        // Fase 1: Da Rosso (#DE9D9B) a Giallo (#FBE6A3)
        // Score 0 -> 40
        const t = 2*score;
        r = Math.round(0xDE + (0xFB - 0xDE) * t);
        g = Math.round(0x9D + (0xE6 - 0x9D) * t);
        b = Math.round(0x9B + (0xA3 - 0x9B) * t);
    } else {
        // Fase 2: Da Giallo (#FBE6A3) a Verde (#BBD6AB)
        // Score 40 -> 80
        const t = (score - 0.5) * 2;
        r = Math.round(0xFB + (0xBB - 0xFB) * t);
        g = Math.round(0xE6 + (0xD6 - 0xE6) * t);
        b = Math.round(0xA3 + (0xAB - 0xA3) * t);
    }

    return { backgroundColor: `rgb(${r},${g},${b})` };
}
