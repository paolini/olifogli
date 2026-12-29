// Explains why Olimanager rejected a mutation (an `OperationInfo` reply).
//
// The messages known to Olifogli, in English and in Italian (Olimanager answers
// in Italian unless asked otherwise), get a fixed Italian explanation with what
// to do. Olimanager's own text always follows, quoted, so that unknown messages
// are readable too: the maintainer stated that it holds nothing sensitive. The
// result goes to the job items, not to the logs.

export type OlimanagerMessages = { message?: unknown }[] | undefined | null

type Rule = { pattern: RegExp, describe: (match: RegExpMatchArray) => string }

const RULES: Rule[] = [
    {
        pattern: /^(?:No problem found with index|Il problema numero) (\d{1,4})\b/,
        describe: match => `Su Olimanager la gara non ha l’esercizio ${Number(match[1])}: un amministratore dell’edizione deve configurare gli esercizi della gara, poi si può ripetere l’invio.`,
    },
    {
        pattern: /^(?:The resulting score must be between the minimum and the maximum score|Il punteggio assegnato ad un problema dev'essere tra il minimo e il massimo)/,
        describe: () => 'Su Olimanager un punteggio è fuori dall’intervallo consentito per l’esercizio: controllare punteggio minimo e massimo degli esercizi della gara.',
    },
    {
        pattern: /^(?:Participant with id \d+ is not in the contest with id \d+|Il partecipante con id \d+ non appartiene alla gara con id \d+)/,
        describe: () => 'Su Olimanager il partecipante collegato non appartiene a questa gara: eseguire Verifica collegamenti.',
    },
    {
        pattern: /^(?:You don't have permission to edit participants for this contest|Non hai il permesso di modificare i partecipanti di questa gara)/,
        describe: () => 'Su Olimanager mancano i permessi per modificare i partecipanti della gara: serve un amministratore dell’edizione non in sola lettura, e la gara non deve essere finalizzata.',
    },
    {
        pattern: /^(?:No school found with the given external id|Non esiste una scuola con il codice meccanografico fornito)/,
        describe: () => 'Su Olimanager non esiste una scuola con questo codice meccanografico.',
    },
    {
        pattern: /^(?:The given school is not subscribed to the current olympiad edition|La scuola non è iscritta a questa edizione)/,
        describe: () => 'Su Olimanager la scuola non è iscritta a questa edizione.',
    },
    {
        pattern: /^(?:The class year is not valid|L'anno di corso non è valido)/,
        describe: () => 'Su Olimanager l’anno di corso non è valido per il tipo di scuola.',
    },
]

const MAX_MESSAGE_LENGTH = 300

export function describeOlimanagerRejection(messages: OlimanagerMessages, fallback: string): string {
    const descriptions: string[] = []
    const texts: string[] = []
    for (const item of Array.isArray(messages) ? messages : []) {
        const text = typeof item?.message === 'string' ? item.message.trim().replace(/\s+/g, ' ') : ''
        if (!text) continue
        const quoted = text.length > MAX_MESSAGE_LENGTH ? `${text.slice(0, MAX_MESSAGE_LENGTH)}…` : text
        if (!texts.includes(quoted)) texts.push(quoted)
        for (const rule of RULES) {
            const match = text.match(rule.pattern)
            if (!match) continue
            const description = rule.describe(match)
            if (!descriptions.includes(description)) descriptions.push(description)
            break
        }
    }
    const explanation = descriptions.length ? descriptions.join(' ') : fallback
    return texts.length ? `${explanation} Messaggio di Olimanager: ${texts.map(text => `«${text}»`).join('; ')}` : explanation
}
