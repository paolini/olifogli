const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const { test } = require('node:test');
function load(file, dependencies) {
  const exports = {};
  const source = ts.transpileModule(readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  vm.runInNewContext(source, { exports, Date, Map, URL, Error, AbortSignal, setTimeout, process: { env: {} }, require(id) {
    if (Object.hasOwn(dependencies, id)) return dependencies[id];
    throw new Error('Unexpected dependency: ' + id);
  } });
  return exports;
}
const endpoint = 'https://staging.example.invalid/graphql/';
// The delegated token of the job; `expired` stands for a delegation that only a new login can renew.
const access = Object.assign(async () => 'synthetic-private-token', { accessToken: 'synthetic-private-token' });
const job = { endpoint, operation: 'update_results' };
const row = () => ({ data: { name: 'Ada', surname: 'Lovelace', birthDate: '05/01/2010', classYear: '3', classSection: 'B', score: '10' },
  olimanager: { participantId: '326', contestId: '10' }, error: '' });
const scores = () => [5, 0, null, 5].map((score, index) => ({ participantId: 326, problemIndex: index + 1, score, disqualified: index === 1 }));
const node = () => ({ pk: 326, problemResults: [], totalScore: null, officialVenue: { contest: { id: 10 } }, competitor: { pk: 88, school: { externalId: 'TEST0001' },
  members: [{ name: 'Ada', surname: 'Lovelace', birthDate: '2010-01-05', classYear: 11, section: 'B' }] } });
const success = { data: { participants: { bulkUpdateResults: { __typename: 'BulkUpdateResultsSuccess', nothing: null } } } };
function fixture({ results = scores(), participant = node(), allowed = true, respond, credential = access, mutation = success, nodes } = {}) {
  const schema = { fields: [{ name: 'classYear' }], extract_olimanager_results: value => typeof results === 'function' ? results(value) : results,
    validationContext: sheetData => ({ contest_id: sheetData.contest ?? 10, school_external_id: () => 'TEST0001', absent: data => data.variant === '000' }) };
  const dependencies = { './schema': { schemas: { test: schema } } };
  const remote = load('app/lib/olimanagerRemoteCheck.ts', dependencies);
  if (credential === 'expired') credential = async () => { throw new remote.LoginRequired(); };
  const validation = load('app/lib/olimanagerJobValidation.ts', dependencies);
  const { createResultsSender } = load('app/lib/olimanagerResultsTransfer.ts', {
    ...dependencies, './olimanagerRemoteCheck': remote, './olimanagerJobValidation': validation,
    './olimanagerRejection': load('app/lib/olimanagerRejection.ts', {}),
  });
  let time = Date.now();
  const calls = [], waits = [];
  const options = { endpoint, now: () => time, wait: async ms => { waits.push(ms); time += ms; }, request: async (url, options) => {
    const body = JSON.parse(options.body);
    assert.equal(url, endpoint); assert.equal(options.redirect, 'error');
    assert.equal(options.headers.Authorization, 'Bearer ' + access.accessToken);
    calls.push(body);
    if (respond) { const response = respond(body); if (response) return response; }
    const find = pk => nodes ? nodes(pk) : participant;
    const data = body.query.includes('Permissions')
      ? { users: { me: { isStaff: allowed } }, contests: { contests: [10, 11].map(id => ({ id, edition: { olympiad: { admin: null } } })) } }
      : body.query.startsWith('query OlimanagerCheckParticipants(')
      ? { participants: Object.fromEntries(Object.keys(body.variables).filter(name => /^p\d+$/.test(name)).map(name => {
        const found = find(body.variables[name]);
        return [name, { edges: found ? [{ node: found }] : [] }];
      })) }
      : { participants: { participants: { edges: find(body.variables.participantId) ? [{ node: find(body.variables.participantId) }] : [] } } };
    return new Response(JSON.stringify(body.query.startsWith('mutation ') ? mutation : { data }));
  } };
  const send = createResultsSender(job, credential, options);
  const sheet = (commonData = {}) => ({ schema: 'test', commonData });
  // Results come from another realm: compare them as plain JSON.
  const many = async (values, keepAlive) => JSON.parse(JSON.stringify(await send.many(values.map(value =>
    ({ row: value, sheet: sheet(value.sheetData), workbook: { commonData: {} } })), keepAlive)));
  return { calls, waits, schema, send: value => send(value, sheet(), { commonData: {} }), many, remote, createResultsSender, options };
}

test('checks link and sends exact absolute scores using OAuth, with shared request pacing', async () => {
  const f = fixture(), value = row(), before = JSON.stringify(value);
  const result = await f.send(value);
  assert.equal(result.result, 'results_updated'); assert.equal(result.participantId, '326'); assert.equal(result.contestId, '10');
  assert.equal(f.calls.length, 3);
  assert.match(f.calls[0].query, /^query OlimanagerCheckPermissions/);
  assert.match(f.calls[1].query, /^query OlimanagerCheckParticipant/);
  assert.match(f.calls[2].query, /^mutation BulkUpdateResults/);
  assert.deepEqual(f.calls[2].variables, { contestId: 10, problemResults: scores() });
  assert.deepEqual(f.waits, [250, 250]);
  assert.equal(JSON.stringify(value), before, 'the worker persists success only after receiving the result');
  await f.send(value);
  assert.deepEqual(f.calls.at(-1).variables, f.calls[2].variables, 'replay overwrites with the same absolute scores');
  assert.equal(f.calls.filter(call => call.query.includes('Permissions')).length, 1);
});

test('absent rows are skipped without a remote request', async () => {
  const f = fixture();
  assert.equal((await f.send({ data: { variant: '000' } })).result, 'absent');
  assert.equal(f.calls.length, 0);
});

test('rows without a link are skipped without a remote request, even if invalid', async () => {
  for (const value of [{ ...row(), olimanager: {} }, { ...row(), olimanager: undefined },
    { ...row(), olimanager: { error: 'Anagrafica diversa' }, error: 'invalid' }]) {
    const f = fixture();
    const result = await f.send(value);
    assert.equal(result.result, 'not_linked'); assert.equal(result.error, undefined); assert.equal(f.calls.length, 0);
  }
  const f = fixture();
  const results = await f.many([{ ...row(), olimanager: {} }, row()]);
  assert.deepEqual(results.map(result => result.result), ['not_linked', 'results_updated']);
});

test('invalid rows, links, totals and problem payloads are rejected before any remote call', async () => {
  for (const value of [{ ...row(), encrypted_data: 'PRIVATE' }, { ...row(), error: 'invalid' },
    { ...row(), olimanager: { participantId: '326bad' } },
    { ...row(), data: { ...row().data, score: '10bad' } }, { ...row(), data: { ...row().data, score: '11' } }]) {
    const f = fixture();
    assert.equal((await f.send(value)).result, 'unverifiable'); assert.equal(f.calls.length, 0);
  }
  const wrongContest = fixture();
  assert.equal((await wrongContest.send({ ...row(), olimanager: { participantId: '326', contestId: '99' } })).result, 'wrong_contest');
  assert.equal(wrongContest.calls.length, 0);
  for (const results of [[], [{ ...scores()[0], participantId: 999 }], [{ ...scores()[0], problemIndex: 0 }],
    [scores()[0], scores()[0]], [{ ...scores()[0], score: NaN }], [{ ...scores()[0], score: 1.5 }],
    [{ ...scores()[0], disqualified: 'false' }]]) {
    const f = fixture({ results });
    assert.equal((await f.send(row())).result, 'unverifiable'); assert.equal(f.calls.length, 0);
  }
  const unsupported = fixture(); unsupported.schema.extract_olimanager_results = undefined;
  assert.equal((await unsupported.send(row())).result, 'unverifiable'); assert.equal(unsupported.calls.length, 0);
});

test('missing, unauthorized or mismatched participants never receive results', async () => {
  for (const [settings, outcome] of [[{ allowed: false }, 'unverifiable'], [{ participant: null }, 'not_found'],
    [{ participant: { ...node(), officialVenue: { contest: { id: 99 } } } }, 'wrong_contest'],
    [{ participant: { ...node(), competitor: { ...node().competitor, school: { externalId: 'WRONG' } } } }, 'wrong_school'],
    [{ participant: { ...node(), competitor: { ...node().competitor, members: [{ ...node().competitor.members[0], surname: 'PRIVATE' }] } } }, 'different']]) {
    const f = fixture(settings);
    assert.equal((await f.send(row())).result, outcome);
    assert.ok(f.calls.every(call => !call.query.startsWith('mutation ')));
  }
});

for (const stage of ['read', 'mutation']) test(`HTTP 401 during ${stage} requests another login without reporting a successful transfer`, async () => {
  const f = fixture({ respond: body => {
    if (stage === 'read' || body.query.startsWith('mutation ')) return new Response('PRIVATE', { status: 401 });
    return new Response(JSON.stringify({ data: body.query.includes('Permissions')
      ? { users: { me: { isStaff: true } }, contests: { contests: [{ id: 10, edition: { olympiad: { admin: null } } }] } }
      : { participants: { participants: { edges: [{ node: node() }] } } } }));
  } });
  const result = await f.send(row());
  assert.equal(result.result, 'needs_login'); assert.ok(!JSON.stringify(result).includes('PRIVATE'));
});

test('expired credentials and changed destinations cannot send results', async () => {
  const f = fixture({ credential: 'expired' });
  assert.equal((await f.send(row())).result, 'needs_login'); assert.equal(f.calls.length, 0);
  assert.throws(() => f.createResultsSender(job, access, { ...f.options, endpoint: 'https://other.invalid/graphql/' }), /endpoint/);
});

test('provider validation errors, malformed successes and GraphQL errors never claim synchronization', async () => {
  for (const mutation of [{ data: {} }, { errors: [{ message: 'PRIVATE' }] }]) {
    const result = await fixture({ mutation }).send(row());
    assert.equal(result.result, 'unverifiable'); assert.ok(!JSON.stringify(result).includes('PRIVATE'));
  }
  const rejected = await fixture({ mutation: { data: { participants: { bulkUpdateResults: { __typename: 'OperationInfo', messages: [{ message: 'Motivo sconosciuto' }] } } } } }).send(row());
  assert.equal(rejected.result, 'unverifiable');
  assert.equal(rejected.error, 'Olimanager ha rifiutato i risultati: verificare la configurazione degli esercizi e i permessi sulla gara. Messaggio di Olimanager: «Motivo sconosciuto»');
});

function snapshot(results = scores(), totalScore = 10) {
  return { endpoint, contestId: '10', participantId: '326',
    scores: results.map(({ problemIndex, score, disqualified }) => ({ problemIndex, score, disqualified })), totalScore };
}
function withRemoteResults(results = scores(), totalScore = 10) {
  return { ...node(), problemResults: results.map(({ problemIndex, score, disqualified }) => ({ problem: { index: problemIndex }, score, disqualified })),
    totalScore };
}

test('matching results use the existing participant read and skip the mutation, establishing a legacy baseline', async () => {
  const f = fixture({ participant: withRemoteResults([...scores()].reverse()) });
  const result = await f.send(row());
  assert.equal(result.result, 'results_unchanged');
  assert.equal(f.calls.length, 2);
  assert.equal(f.calls[1].variables.includeResults, true);
  assert.match(f.calls[1].query, /problemResults @include/);
  assert.match(f.calls[1].query, /^ *totalScore @include/m);
  assert.doesNotMatch(f.calls[1].query, /\bresult\b/, 'olimanager removed ParticipantType.result: asking for it rejects the whole query');
  assert.equal(JSON.stringify(result.resultsSnapshot), JSON.stringify(snapshot()));
});

test('a different first remote result is reported with local/remote values, without a write', async () => {
  const remote = scores(); remote[0].score = 4;
  const f = fixture({ participant: withRemoteResults(remote, 9) });
  const result = await f.send(row());
  assert.equal(result.result, 'results_conflict'); assert.equal(f.calls.length, 2);
  assert.deepEqual(JSON.parse(JSON.stringify(result.resultDifferences)), [
    { field: 'Esercizio 1', localValue: '5', remoteValue: '4' }, { field: 'Totale', localValue: '10', remoteValue: '9' },
  ]);
  assert.equal(result.resultsSnapshot, undefined);
});

test('only a local change may update an unchanged remote baseline', async () => {
  const updated = scores(); updated[0].score = 4;
  const value = row(); value.data.score = '9'; value.olimanager.resultsSnapshot = snapshot();
  const f = fixture({ results: updated, participant: withRemoteResults() });
  const result = await f.send(value);
  assert.equal(result.result, 'results_updated'); assert.equal(f.calls.length, 3);
  assert.deepEqual(f.calls[2].variables.problemResults, updated);
  assert.equal(JSON.stringify(result.resultsSnapshot), JSON.stringify(snapshot(updated, 9)));
});

test('remote-only and divergent simultaneous changes preserve the shared baseline and never overwrite remote results', async () => {
  const remote = scores(); remote[0].score = 4;
  for (const changeLocal of [false, true]) {
    const local = scores(); if (changeLocal) local[3].score = 3;
    const value = row(); value.data.score = changeLocal ? '8' : '10'; value.olimanager.resultsSnapshot = snapshot();
    const before = JSON.stringify(value);
    const f = fixture({ results: local, participant: withRemoteResults(remote, 9) });
    const result = await f.send(value);
    assert.equal(result.result, 'results_conflict'); assert.equal(f.calls.length, 2);
    assert.equal(JSON.stringify(value), before);
  }
});

test('converging local and remote changes accept a new shared baseline without a mutation', async () => {
  const changed = scores(); changed[0].score = 4;
  const value = row(); value.data.score = '9'; value.olimanager.resultsSnapshot = snapshot();
  const f = fixture({ results: changed, participant: withRemoteResults(changed, 9) });
  const result = await f.send(value);
  assert.equal(result.result, 'results_unchanged'); assert.equal(f.calls.length, 2);
  assert.equal(result.resultsSnapshot.totalScore, 9);
});

test('a baseline for a different endpoint, contest or participant cannot authorize an overwrite', async () => {
  const local = scores(); local[0].score = 4;
  for (const binding of [{ endpoint: 'https://other.invalid/graphql/' }, { contestId: '99' }, { participantId: '999' }]) {
    const value = row(); value.data.score = '9'; value.olimanager.resultsSnapshot = { ...snapshot(), ...binding };
    const f = fixture({ results: local, participant: withRemoteResults() });
    assert.equal((await f.send(value)).result, 'results_conflict'); assert.equal(f.calls.length, 2);
  }
});

test('manual totals, disqualification, missing or extra exercises and zero versus null are not treated as equivalent', async () => {
  const disqualified = scores(); disqualified[0].disqualified = true;
  const zero = scores(); zero[2].score = 0;
  const swapped = scores(); swapped[0].score = 0; swapped[1].score = 5;
  for (const participant of [withRemoteResults(scores(), 99), withRemoteResults(disqualified), withRemoteResults(zero),
    withRemoteResults(scores().slice(0, -1), 5), withRemoteResults([...scores(), { participantId: 326, problemIndex: 99, score: 0, disqualified: false }]),
    withRemoteResults(swapped)]) {
    const f = fixture({ participant });
    const result = await f.send(row());
    assert.equal(result.result, 'results_conflict'); assert.ok(result.resultDifferences.length > 0);
    assert.equal(f.calls.length, 2);
  }
});

test('remote deletion after a synchronization is a conflict even when the remote is now empty', async () => {
  const value = row(); value.olimanager.resultsSnapshot = snapshot();
  const f = fixture();
  assert.equal((await f.send(value)).result, 'results_conflict'); assert.equal(f.calls.length, 2);
});

test('incomplete or malformed remote scores never permit a write', async () => {
  const duplicate = withRemoteResults(); duplicate.problemResults.push(duplicate.problemResults[0]);
  for (const participant of [{ ...node(), problemResults: undefined }, { ...node(), totalScore: undefined }, duplicate,
    { ...node(), totalScore: '10' }, { ...node(), problemResults: [{ problem: { index: 1 }, score: 5, disqualified: 'false' }] }]) {
    const f = fixture({ participant });
    assert.equal((await f.send(row())).result, 'unverifiable'); assert.equal(f.calls.length, 2);
  }
});

test('a removed local exercise cannot leave an unnoticed remote score even if the baseline matches', async () => {
  const local = scores().slice(0, -1), value = row(); value.data.score = '5'; value.olimanager.resultsSnapshot = snapshot();
  const f = fixture({ results: local, participant: withRemoteResults() });
  assert.equal((await f.send(value)).result, 'results_conflict'); assert.equal(f.calls.length, 2);
});

test('known provider rejections are explained and quote the provider text', async () => {
  const reject = (...messages) => ({ data: { participants: { bulkUpdateResults: { __typename: 'OperationInfo',
    messages: messages.map(message => ({ message, kind: 'VALIDATION' })) } } } });
  for (const message of ['No problem found with index 1', 'Il problema numero 1 non esiste.']) {
    const result = await fixture({ mutation: reject(message) }).send(row());
    assert.equal(result.result, 'unverifiable');
    assert.match(result.error, /^Su Olimanager la gara non ha l’esercizio 1: .*configurare gli esercizi/);
    assert.ok(result.error.endsWith(`Messaggio di Olimanager: «${message}»`));
  }
  const both = await fixture({ mutation: reject('Altro', 'The resulting score must be between the minimum and the maximum score allowed for that problem.', 'Altro') }).send(row());
  assert.match(both.error, /^Su Olimanager un punteggio è fuori dall’intervallo consentito/);
  assert.match(both.error, /«Altro»; «The resulting score/); assert.equal(both.error.split('«Altro»').length, 2);
  const long = await fixture({ mutation: reject('x'.repeat(400)) }).send(row());
  assert.ok(long.error.includes('x'.repeat(300) + '…»')); assert.ok(!long.error.includes('x'.repeat(301)));
});

// Batched sending: rows of participants 326, 327, ... with matching remote participants.
const rowFor = (pk, contest = 10) => ({ ...row(), sheetData: contest === 10 ? undefined : { contest },
  olimanager: { participantId: String(pk), contestId: String(contest) } });
const scoresFor = value => scores().map(result => ({ ...result, participantId: Number(value.olimanager.participantId) }));
const nodeFor = (pk, contest = 10) => ({ ...node(), pk, officialVenue: { contest: { id: contest } } });
const kinds = calls => calls.map(call => call.query.match(/^(?:query|mutation) (\w+)/)[1]);

test('many reads the participants in one request and writes all results with one mutation', async () => {
  const f = fixture({ results: scoresFor, nodes: nodeFor });
  const results = await f.many([326, 327, 328].map(pk => rowFor(pk)));
  assert.deepEqual(results.map(result => [result.result, result.participantId]),
    [['results_updated', '326'], ['results_updated', '327'], ['results_updated', '328']]);
  assert.deepEqual(kinds(f.calls), ['OlimanagerCheckPermissions', 'OlimanagerCheckParticipants', 'BulkUpdateResults']);
  assert.deepEqual(f.calls[1].variables, { includeResults: true, c0: 10, p0: 326, c1: 10, p1: 327, c2: 10, p2: 328 });
  assert.match(f.calls[1].query, /p2: participants\(contestId: \$c2, participantId: \$p2\)/);
  assert.match(f.calls[1].query, /problemResults @include/);
  assert.deepEqual(f.calls[2].variables, { contestId: 10, problemResults: [326, 327, 328].flatMap(pk => scoresFor(rowFor(pk))) });
  assert.equal(JSON.stringify(results[1].resultsSnapshot), JSON.stringify({ ...snapshot(), participantId: '327' }));
});

test('many keeps the order and per-row outcomes, and writes only the rows that need it', async () => {
  const unchanged = 327, conflict = 328, missing = 329;
  const f = fixture({ results: scoresFor, nodes: pk => pk === missing ? null
    : pk === unchanged ? { ...withRemoteResults(scoresFor(rowFor(pk))), pk }
    : pk === conflict ? { ...withRemoteResults(scoresFor(rowFor(pk)).map(result => ({ ...result, score: 1 })), 4), pk }
    : nodeFor(pk) });
  const results = await f.many([rowFor(326), { data: { variant: '000' } }, rowFor(unchanged), { ...rowFor(330), error: 'invalid' },
    rowFor(conflict), rowFor(missing), rowFor(331)]);
  assert.deepEqual(results.map(result => result.result),
    ['results_updated', 'absent', 'results_unchanged', 'unverifiable', 'results_conflict', 'not_found', 'results_updated']);
  const mutations = f.calls.filter(call => call.query.startsWith('mutation '));
  assert.equal(mutations.length, 1);
  assert.deepEqual([...new Set(mutations[0].variables.problemResults.map(result => result.participantId))], [326, 331]);
  assert.deepEqual(f.calls.find(call => call.query.startsWith('query OlimanagerCheckParticipants(')).variables,
    { includeResults: true, c0: 10, p0: 326, c1: 10, p1: 327, c2: 10, p2: 328, c3: 10, p3: 329, c4: 10, p4: 331 });
});

test('many retries a rejected write row by row, so that the error stays on its row', async () => {
  const keepAlive = []; let calls;
  const f = fixture({ results: scoresFor, nodes: nodeFor, respond: body => {
    if (!body.query.startsWith('mutation ') || !body.variables.problemResults.some(result => result.participantId === 327)) return;
    return new Response(JSON.stringify({ data: { participants: { bulkUpdateResults: { __typename: 'OperationInfo',
      messages: [{ message: 'Il punteggio assegnato ad un problema dev\'essere tra il minimo e il massimo', kind: 'VALIDATION' }] } } } }));
  } });
  calls = f.calls;
  const results = await f.many([326, 327, 328].map(pk => rowFor(pk)), async () => keepAlive.push(calls.length));
  assert.deepEqual(results.map(result => result.result), ['results_updated', 'unverifiable', 'results_updated']);
  assert.match(results[1].error, /^Su Olimanager un punteggio è fuori dall’intervallo consentito/);
  const mutations = f.calls.filter(call => call.query.startsWith('mutation '));
  assert.deepEqual(mutations.map(call => [...new Set(call.variables.problemResults.map(result => result.participantId))]),
    [[326, 327, 328], [326], [327], [328]]);
  assert.equal(keepAlive.length, 3, 'the lease is renewed before each single write');
});

test('many sends one mutation per contest', async () => {
  const f = fixture({ results: scoresFor, nodes: pk => nodeFor(pk, pk >= 400 ? 11 : 10) });
  const results = await f.many([rowFor(326), rowFor(400, 11), rowFor(327), rowFor(401, 11)]);
  assert.ok(results.every(result => result.result === 'results_updated'));
  assert.deepEqual(f.calls.filter(call => call.query.startsWith('mutation ')).map(call =>
    [call.variables.contestId, [...new Set(call.variables.problemResults.map(result => result.participantId))]]),
  [[10, [326, 327]], [11, [400, 401]]]);
  assert.equal(kinds(f.calls).filter(kind => kind === 'OlimanagerCheckParticipants').length, 1, 'both contests in one read');
});

test('many reads at most 50 participants per request', async () => {
  const f = fixture({ results: scoresFor, nodes: nodeFor });
  const results = await f.many(Array.from({ length: 60 }, (_, i) => rowFor(1000 + i)));
  assert.ok(results.every(result => result.result === 'results_updated'));
  const reads = f.calls.filter(call => call.query.startsWith('query OlimanagerCheckParticipants('));
  assert.deepEqual(reads.map(call => Object.keys(call.variables).filter(name => /^p\d+$/.test(name)).length), [50, 10]);
  assert.equal(f.calls.filter(call => call.query.startsWith('mutation ')).length, 1);
});

test('a failed batched read falls back to reading each row, renewing the lease', async () => {
  const keepAlive = [];
  const f = fixture({ results: scoresFor, nodes: nodeFor, respond: body => body.query.startsWith('query OlimanagerCheckParticipants(')
    ? new Response(JSON.stringify({ errors: [{ message: 'PRIVATE' }] })) : undefined });
  const results = await f.many([326, 327].map(pk => rowFor(pk)), async () => keepAlive.push(true));
  assert.deepEqual(results.map(result => result.result), ['results_updated', 'results_updated']);
  assert.deepEqual(kinds(f.calls), ['OlimanagerCheckPermissions', 'OlimanagerCheckParticipants',
    'OlimanagerCheckParticipant', 'OlimanagerCheckParticipant', 'BulkUpdateResults']);
  assert.equal(keepAlive.length, 2);
});

for (const stage of ['read', 'mutation']) test(`HTTP 401 during the batched ${stage} asks for a new login for the whole batch`, async () => {
  const f = fixture({ results: scoresFor, nodes: nodeFor, respond: body =>
    (stage === 'read' ? body.query.startsWith('query OlimanagerCheckParticipants(') : body.query.startsWith('mutation '))
      ? new Response('PRIVATE', { status: 401 }) : undefined });
  const results = await f.many([326, 327].map(pk => rowFor(pk)));
  assert.deepEqual(results.map(result => result.result), ['needs_login', 'needs_login']);
  assert.ok(!JSON.stringify(results).includes('PRIVATE'));
  // One mutation, sent twice by the requester with a renewed token, and no row-by-row retry.
  assert.equal(f.calls.filter(call => call.query.startsWith('mutation ')).length, stage === 'read' ? 0 : 2);
});

test('the link check alone also reads many participants in one request', async () => {
  const f = fixture({ nodes: nodeFor });
  const inspect = f.remote.createRemoteInspector({ endpoint, operation: 'check_participants' }, access, f.options);
  const results = JSON.parse(JSON.stringify(await inspect.many([326, 327].map(pk =>
    ({ row: rowFor(pk), sheet: { schema: 'test', commonData: {} }, workbook: { commonData: {} } })))));
  assert.deepEqual(results.map(result => [result.result, result.participantId]), [['matched', '326'], ['matched', '327']]);
  assert.deepEqual(kinds(f.calls), ['OlimanagerCheckPermissions', 'OlimanagerCheckParticipants']);
  assert.equal(f.calls[1].variables.includeResults, undefined);
  assert.equal(results[0].remoteResults, undefined);
});

test('rows of a batch linked to the same participant are not sent', async () => {
  const f = fixture({ results: scoresFor, nodes: nodeFor });
  const results = await f.many([rowFor(326), rowFor(327), rowFor(326), rowFor(328)]);
  assert.deepEqual(results.map(result => result.result), ['unverifiable', 'results_updated', 'unverifiable', 'results_updated']);
  assert.match(results[0].error, /stesso partecipante/); assert.equal(results[2].participantId, '326');
  const mutations = f.calls.filter(call => call.query.startsWith('mutation '));
  assert.deepEqual(mutations.map(call => [...new Set(call.variables.problemResults.map(result => result.participantId))]), [[327, 328]]);
  assert.ok(!JSON.stringify(f.calls.find(call => call.query.startsWith('query OlimanagerCheckParticipants(')).variables).includes('326'));
});
