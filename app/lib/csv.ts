import Papa from 'papaparse'

/**
 * Text cells starting with one of these characters are prefixed with an
 * apostrophe on export, so that spreadsheets show them as text instead of
 * evaluating them as formulas. Match the prefix only: a formula may also
 * contain embedded newlines. A leading `+` or `-` is escaped only when the
 * value is not a plain number (`-3`, `+2`, `-3,5`) or a lone sign: the lone
 * `-` is the empty answer, and negative scores must stay numbers.
 */
const FORMULA_PREFIX = /^(?:[=@\t\r\n]|[+\-](?!\d*[.,]?\d*$))/

/** Serialize CSV while forcing formula-like text (including headers) to text. */
export function unparseCsv<T>(data: T[] | Papa.UnparseObject<T>): string {
    return Papa.unparse(data, {
        escapeFormulae: FORMULA_PREFIX,
    })
}

/**
 * Undo the apostrophe that `unparseCsv` adds to formula-like text. Also
 * accepts `'-`, which earlier versions produced for the empty answer.
 */
const ESCAPED_PREFIX = /^'[=+\-@\t\r\n]/

export function unescapeCsvValue(value: string): string {
    if (ESCAPED_PREFIX.test(value)) {
        return value.substring(1)
    }
    return value
}

/**
 * A downloadable CSV file. The UTF-8 byte order mark lets Excel recognize the
 * encoding (accented letters); other programs and `CsvImport` ignore it.
 * The separator stays `,` (RFC 4180).
 */
export function csvBlob(csv: string): Blob {
    return new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
}
