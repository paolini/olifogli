const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const { MongoClient, ObjectId } = require('mongodb');
const ts = require('typescript');

function load(file, dependencies = {}) {
  const exports = {};
  const source = ts.transpileModule(readFileSync(path.resolve(__dirname, '..', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  vm.runInNewContext(source, { exports, Date, Map, URL, Error, fetch() { assert.fail('No remote calls during checks'); }, require(id) {
    if (Object.hasOwn(dependencies, id)) return dependencies[id];
    if (id === 'mongodb') return require(id);
    throw new Error('Unexpected dependency: ' + id);
  } });
  return exports;
}
const appLogs = [];
const core = load('app/lib/olimanagerJobs.ts', { './rowHistory': load('app/lib/rowHistory.ts'), './rowCounters': load('app/lib/rowCounters.ts'), './appLog': { appLog: (event, fields, options) => appLogs.push({ event, fields, options }) } });

test('queue rejects non-admin users and empty selections before accessing MongoDB', async () => {
  const db = { collection() { assert.fail('Unexpected database access'); } };
  await assert.rejects(core.queueOlimanagerCheck(db, null, { isAdmin: false }, {}, 'https://provider.invalid/graphql/'), /non autorizzato/);
  await assert.rejects(core.queueOlimanagerCheck(db, null, { isAdmin: true }, {}, 'https://provider.invalid/graphql/'), /Selezionare/);
});

test('local validation checks configuration, identity availability and existing row errors', () => {
  let contest = 10, school = 'TEST0001';
  const { validateOlimanagerJobRow } = load('app/lib/olimanagerJobValidation.ts', {
    './schema': { schemas: { test: { validationContext() { return { contest_id: contest, school_external_id: () => school }; } } } },
  });
  const row = { data: {}, error: '' }, sheet = { schema: 'test', commonData: {} }, workbook = { commonData: {} };
  assert.doesNotThrow(() => validateOlimanagerJobRow(row, sheet, workbook));
  contest = NaN;
  assert.throws(() => validateOlimanagerJobRow(row, sheet, workbook), /ID gara/);
  contest = 10; school = '';
  assert.throws(() => validateOlimanagerJobRow(row, sheet, workbook), /meccanografico/);
  school = 'TEST0001';
  assert.throws(() => validateOlimanagerJobRow({ ...row, encrypted_data: 'private' }, sheet, workbook), /criptata/);
  assert.throws(() => validateOlimanagerJobRow({ ...row, error: 'campo mancante' }, sheet, workbook), /campo mancante/);
});

test('active job prevents reopening a sheet', async () => {
  let writes = 0;
  const { default: openSheet } = load('app/graphql/resolvers/openSheet.ts', {
    '@/app/lib/mongodb': { async getSheetsCollection() { return {
      async findOne() { return { _id: new ObjectId(), olimanagerJobId: new ObjectId() }; },
      async updateOne() { writes++; },
    }; } },
    './utils': { async get_authenticated_user() { return { isAdmin: true }; }, check_user_is_sheet_admin() {} },
  });
  await assert.rejects(openSheet(null, { _id: new ObjectId() }, {}), /sincronizzazione con olimpiadi-scientifiche/);
  assert.equal(writes, 0);
});

for (const name of ['requestOlimanagerCheck', 'requestOlimanagerMatch', 'requestOlimanagerResults', 'resumeOlimanagerCheck', 'olimanagerJobs', 'olimanagerJobItems']) test(`${name} requires administrator privileges before domain access`, async () => {
  const resolver = load('app/graphql/resolvers/olimanagerJobs.ts', {
    '@/app/lib/mongodb': {}, '@/app/lib/olimanagerJobs': {}, '@/app/lib/olimanager': {}, '@/app/lib/olimanagerJobCredentials': {},
    './utils': { async get_authenticated_user() { return { isAdmin: false }; },
      check_admin(user) { if (!user.isAdmin) throw new Error('non autorizzato'); } },
  });
  await assert.rejects(resolver[name](null, {}, {}), /non autorizzato/);
});

test('updateSheets records who locks a sheet and when, and clears it on unlock', async () => {
  const run = async (sheet, locked) => {
    const calls = [];
    const { default: updateSheets } = load('app/graphql/resolvers/updateSheets.ts', {
      '@/app/lib/mongodb': { async getSheetsCollection() { return {
        async findOne() { return sheet; },
        async updateOne(filter, update) { calls.push({ filter, update }); return { acknowledged: true, matchedCount: 1 }; },
      }; } },
      './utils': { async get_authenticated_user() { return { isAdmin: true, email: 'admin@example.invalid' }; } },
    });
    await updateSheets(null, { sheets: [{ _id: sheet._id, locked }] }, {});
    assert.equal(calls.length, 1);
    return calls[0];
  };
  const _id = new ObjectId();

  const { update: lock } = await run({ _id }, true);
  assert.equal(lock.$set.locked, true);
  assert.equal(lock.$set.lockedBy, 'admin@example.invalid');
  assert.ok(lock.$set.lockedOn instanceof Date);
  assert.equal(lock.$unset, undefined);

  // Un foglio già finalizzato conserva autore e data originali.
  const { update: relock } = await run({ _id, locked: true, lockedBy: 'other@example.invalid', lockedOn: new Date(0) }, true);
  assert.deepEqual(Object.keys(relock.$set), []);
  assert.equal(relock.$unset, undefined);

  const { filter, update: unlock } = await run({ _id, locked: true, lockedBy: 'other@example.invalid', lockedOn: new Date(0) }, false);
  assert.deepEqual(Object.keys(unlock.$unset).sort(), ['locked', 'lockedBy', 'lockedOn']);
  assert.deepEqual(Object.keys(unlock.$set), []);
  assert.equal(filter.olimanagerJobId.$exists, false);
});

for (const bulk of [false, true]) test(`active job prevents unlocking through ${bulk ? 'updateSheets' : 'unlockSheet'}`, async () => {
  let writes = 0;
  const id = new ObjectId();
  const dependencies = {
    '@/app/lib/mongodb': { async getSheetsCollection() { return {
      async findOne() { return { _id: id, locked: true, olimanagerJobId: new ObjectId() }; },
      async updateOne() { writes++; },
    }; } },
    './utils': { async get_authenticated_user() { return { isAdmin: true }; } },
  };
  const resolver = load(`app/graphql/resolvers/${bulk ? 'updateSheets' : 'unlockSheet'}.ts`, dependencies).default;
  await assert.rejects(resolver(null, bulk ? { sheets: [{ _id: id, locked: false }] } : { _id: id }, {}), /sincronizzazione con olimpiadi-scientifiche/);
  assert.equal(writes, 0);
});

// Opt-in integration suite. Every fixture creates and drops only its own uniquely named test database.
const integrationUri = process.env.OLIMANAGER_WORKER_TEST_URI;
test('MongoDB worker integration', { skip: !integrationUri }, async t => {
  assert.match(integrationUri, /^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//, 'Only local MongoDB is allowed');
  const client = new MongoClient(integrationUri, { serverSelectionTimeoutMS: 4000 });
  await client.connect();
  t.after(() => client.close());
  async function fixture(t, count = 3) {
    const db = client.db('olifogli_worker_test_' + new ObjectId());
    t.after(() => db.dropDatabase());
    const user = { _id: new ObjectId(), email: 'admin@example.invalid', isAdmin: true };
    const workbook = { _id: new ObjectId(), commonData: {} };
    const sheet = { _id: new ObjectId(), name: 'Test', closed: true, locked: true, workbookId: workbook._id, schema: 'test' };
    const rows = Array.from({ length: count }, () => ({ _id: new ObjectId(), sheetId: sheet._id, data: {}, error: '' }));
    await db.collection('users').insertOne(user);
    await db.collection('workbooks').insertOne(workbook);
    await db.collection('sheets').insertOne(sheet);
    await db.collection('rows').insertMany(rows);
    const transaction = async fn => {
      const session = client.startSession();
      try { return await session.withTransaction(() => fn(session)); }
      finally { await session.endSession(); }
    };
    const queue = targets => core.queueOlimanagerCheck(db, transaction, user, targets, 'https://provider.invalid/graphql/');
    const run = options => core.runNextOlimanagerCheck(db, transaction, { workerId: 'test', validate() {}, ...options });
    return { db, user, sheet, rows, queue, run, transaction };
  }
  await t.test('queued work persists while worker is stopped; union deduplicates rows and releases locks', async t => {
    const f = await fixture(t);
    const job = await f.queue({ rowIds: [f.rows[0]._id, f.rows[0]._id], sheetIds: [f.sheet._id] });
    assert.equal((await f.db.collection('olimanager_jobs').findOne()).status, 'queued');
    assert.equal(await f.db.collection('olimanager_job_items').countDocuments(), 0);
    assert.ok((await f.db.collection('sheets').findOne()).olimanagerJobId.equals(job._id));
    await assert.rejects(f.queue({ sheetIds: [f.sheet._id] }), /già un lavoro/);
    let checked = 0;
    assert.equal(await f.run({ validate() { checked++; } }), true);
    const finished = await f.db.collection('olimanager_jobs').findOne();
    assert.equal(finished.status, 'completed');
    assert.equal(finished.totalRows, 3); assert.equal(finished.succeededRows, 3);
    assert.equal(checked, 3);
    assert.equal(await f.db.collection('olimanager_job_items').countDocuments(), 3);
    assert.equal((await f.db.collection('sheets').findOne()).olimanagerJobId, undefined);
    assert.equal(await f.run(), false);
    assert.equal(await f.db.collection('rows').countDocuments({ olimanager: { $exists: true } }), 0);
  });
  await t.test('explicit selection excludes other rows and reports errors on exact items', async t => {
    const f = await fixture(t);
    await f.queue({ rowIds: [f.rows[1]._id] });
    await f.run({ validate() { throw new Error('Configurazione di prova mancante'); } });
    const job = await f.db.collection('olimanager_jobs').findOne(), item = await f.db.collection('olimanager_job_items').findOne();
    assert.equal(job.status, 'completed_with_errors'); assert.equal(job.totalRows, 1); assert.equal(job.failedRows, 1);
    assert.ok(item.rowId.equals(f.rows[1]._id));
    assert.match(item.error, /Configurazione/);
  });
  await t.test('closed but unfinalized sheets and missing rows are rejected without leaving jobs or reservations', async t => {
    const f = await fixture(t);
    await f.db.collection('sheets').updateOne({}, { $set: { locked: false } });
    await assert.rejects(f.queue({ rowIds: [f.rows[0]._id] }), /Finalizzare/);
    await assert.rejects(f.queue({ rowIds: [new ObjectId()] }), /righe/);
    assert.equal(await f.db.collection('olimanager_jobs').countDocuments(), 0);
    assert.equal((await f.db.collection('sheets').findOne()).olimanagerJobId, undefined);
  });
  await t.test('two workers cannot process the same job concurrently', async t => {
    const f = await fixture(t);
    await f.queue({ sheetIds: [f.sheet._id] });
    let checked = 0;
    await Promise.all([f.run({ workerId: 'a', validate() { checked++; } }), f.run({ workerId: 'b', validate() { checked++; } })]);
    assert.equal(checked, 3);
  });
  await t.test('worker resumes interrupted preparation without duplicate items', async t => {
    const f = await fixture(t);
    await f.queue({ rowIds: [f.rows[0]._id], sheetIds: [f.sheet._id] });
    let stops = 0;
    await f.run({ shouldStop: () => ++stops === 2 });
    assert.equal((await f.db.collection('olimanager_jobs').findOne()).status, 'preparing');
    await f.run();
    assert.equal(await f.db.collection('olimanager_job_items').countDocuments(), 3);
    assert.equal((await f.db.collection('olimanager_jobs').findOne()).succeededRows, 3);
  });
  await t.test('worker resumes after a committed batch without repeating successful rows', async t => {
    const f = await fixture(t, 205);
    await f.queue({ sheetIds: [f.sheet._id] });
    let checked = 0;
    await f.run({ validate() { checked++; }, shouldStop: () => checked >= 200 });
    assert.equal((await f.db.collection('olimanager_jobs').findOne()).succeededRows, 200);
    await f.run({ validate() { checked++; } });
    assert.equal(checked, 205);
    assert.equal((await f.db.collection('olimanager_jobs').findOne()).succeededRows, 205);
  });
  await t.test('expired lease cannot commit outcomes or release another worker’s reservation', async t => {
    const f = await fixture(t);
    await f.queue({ sheetIds: [f.sheet._id] });
    const start = Date.now(); let time = start;
    await f.run({ now: () => new Date(time), validate() { time = start + 61_000; } });
    assert.equal(await f.db.collection('olimanager_job_items').countDocuments({ status: 'pending' }), 3);
    assert.ok((await f.db.collection('sheets').findOne()).olimanagerJobId);
    await f.run({ now: () => new Date(time) });
    assert.equal((await f.db.collection('olimanager_jobs').findOne()).status, 'completed');
  });
  await t.test('revoked local administrator fails the job and releases sheets', async t => {
    const f = await fixture(t);
    await f.queue({ sheetIds: [f.sheet._id] });
    await f.db.collection('users').updateOne({}, { $set: { isAdmin: false } });
    await f.run({ validate() { assert.fail('Should not validate'); } });
    assert.equal((await f.db.collection('olimanager_jobs').findOne()).status, 'failed');
    assert.equal((await f.db.collection('sheets').findOne()).olimanagerJobId, undefined);
  });
  await t.test('remote checks persist per-row outcomes, pause for login and resume only pending rows', async t => {
    const f = await fixture(t);
    const endpoint = 'https://provider.invalid/graphql/';
    const protect = job => ({ _id: job._id, userId: job.createdBy, expiresAt: new Date(Date.now() + 60000) });
    const job = await core.queueOlimanagerCheck(f.db, f.transaction, f.user, { sheetIds: [f.sheet._id] }, endpoint, protect);
    let calls = 0;
    const firstPass = [];
    await f.run({ createInspector: async () => async row => {
      firstPass.push(row._id.toString());
      return ++calls === 1 ? { result: 'matched', participantId: '325', competitorId: '88' }
        : { result: 'needs_login', error: 'Rifare il login' };
    }, validate() { assert.fail('Remote checks must not validate scores'); } });
    const paused = await f.db.collection('olimanager_jobs').findOne();
    assert.equal(paused.status, 'needs_login');
    assert.equal(paused.succeededRows, 1);
    assert.equal(await f.db.collection('olimanager_job_credentials').countDocuments(), 0);
    assert.equal(await f.db.collection('olimanager_job_items').countDocuments({ status: 'pending' }), 2);
    assert.ok((await f.db.collection('sheets').findOne()).olimanagerJobId.equals(job._id));
    await assert.rejects(core.resumeOlimanagerCheck(f.db, f.transaction, { ...f.user, _id: new ObjectId() }, job._id, protect, endpoint), /Solo/);
    await assert.rejects(core.resumeOlimanagerCheck(f.db, f.transaction, f.user, job._id, protect, 'https://other.invalid/graphql/'), /endpoint/);
    await core.resumeOlimanagerCheck(f.db, f.transaction, f.user, job._id, protect, endpoint);
    assert.equal(await f.db.collection('olimanager_job_credentials').countDocuments(), 1);
    const resumed = [];
    await f.run({ createInspector: async () => async row => {
      resumed.push(row._id.toString());
      return resumed.length === 1 ? { result: 'different', differences: ['Nome'], error: 'Anagrafica diversa: Nome.' } : { result: 'unmatched' };
    } });
    assert.equal(resumed.length, 2);
    assert.ok(!resumed.includes(firstPass[0]));
    const finished = await f.db.collection('olimanager_jobs').findOne();
    assert.equal(finished.status, 'completed_with_errors');
    assert.equal(finished.succeededRows, 1);
    assert.equal(finished.failedRows, 1);
    assert.equal(finished.skippedRows, 1);
    const different = await f.db.collection('olimanager_job_items').findOne({ checkResult: 'different' });
    assert.deepEqual(different.differences, ['Nome']);
    assert.equal(await f.db.collection('olimanager_job_credentials').countDocuments(), 0);
    assert.equal((await f.db.collection('sheets').findOne()).olimanagerJobId, undefined);
    assert.equal(await f.db.collection('rows').countDocuments({ olimanager: { $exists: true } }), 0);
  });

  await t.test('participant creation persists links atomically, resumes after login and never repeats completed items', async t => {
    const f = await fixture(t);
    const endpoint = 'https://provider.invalid/graphql/';
    const protect = job => ({ _id: job._id, userId: job.createdBy, expiresAt: new Date(Date.now() + 60000) });
    const job = await core.queueOlimanagerJob(f.db, f.transaction, f.user, { sheetIds: [f.sheet._id] }, endpoint, protect, 'match_or_create_participants');
    assert.equal(job.operation, 'match_or_create_participants');
    const processed = [];
    await f.run({ createInspector: async () => async row => {
      processed.push(row._id.toString());
      return processed.length === 1
        ? { result: 'created', participantId: '325', competitorId: '88', contestId: '10', participantCreated: true, competitorCreated: true }
        : { result: 'needs_login', error: 'Rifare il login' };
    } });
    const paused = await f.db.collection('olimanager_jobs').findOne();
    assert.equal(paused.status, 'needs_login'); assert.equal(paused.succeededRows, 1);
    const first = await f.db.collection('rows').findOne({ _id: new ObjectId(processed[0]) });
    assert.equal(first.olimanager.participantId, '325'); assert.equal(first.olimanager.contestId, '10');
    assert.equal(first.updatedBy, f.user.email); assert.ok(first.updatedOn instanceof Date);
    await core.resumeOlimanagerCheck(f.db, f.transaction, f.user, job._id, protect, endpoint);
    let calls = 0;
    await f.run({ createInspector: async () => async row => {
      assert.notEqual(row._id.toString(), processed[0]);
      return ++calls === 1
        ? { result: 'linked', participantId: '326', competitorId: '89', contestId: '10', multipleCompetitorsMatched: true }
        : { result: 'absent' };
    } });
    const finished = await f.db.collection('olimanager_jobs').findOne();
    assert.equal(finished.status, 'completed'); assert.equal(finished.succeededRows, 2); assert.equal(finished.skippedRows, 1);
    assert.equal(await f.db.collection('rows').countDocuments({ 'olimanager.participantId': { $exists: true } }), 2);
    const linked = await f.db.collection('olimanager_job_items').findOne({ checkResult: 'linked' });
    assert.equal(linked.participantId, '326'); assert.equal(linked.multipleCompetitorsMatched, true);
    assert.equal(await f.db.collection('olimanager_job_credentials').countDocuments(), 0);
    assert.equal((await f.db.collection('sheets').findOne()).olimanagerJobId, undefined);
    assert.equal(await f.run(), false);
  });

  await t.test('replacing an existing participant link keeps the previous version in the row history', async t => {
    const f = await fixture(t, 2);
    const protect = job => ({ _id: job._id, userId: job.createdBy, expiresAt: new Date(Date.now() + 60000) });
    await f.db.collection('rows').updateOne({ _id: f.rows[0]._id }, { $set: { olimanager: { participantId: '100', contestId: '10', error: '' } } });
    await core.queueOlimanagerJob(f.db, f.transaction, f.user, { sheetIds: [f.sheet._id] }, 'https://provider.invalid/graphql/', protect, 'match_or_create_participants');
    await f.run({ createInspector: async () => async row => ({ result: 'linked', participantId: row._id.equals(f.rows[0]._id) ? '200' : '300', contestId: '10' }) });
    assert.equal((await f.db.collection('olimanager_jobs').findOne()).status, 'completed');
    // The new link on the unlinked row fills an empty value: no snapshot.
    const history = await f.db.collection('row_history').find().toArray();
    assert.equal(history.length, 1);
    assert.ok(history[0].rowId.equals(f.rows[0]._id));
    assert.equal(history[0].reason, 'modified');
    assert.equal(history[0].olimanager.participantId, '100');
    assert.equal(history[0].by, f.user.email);
    assert.equal((await f.db.collection('rows').findOne({ _id: f.rows[0]._id })).olimanager.participantId, '200');
  });
  await t.test('a lost lease cannot persist a remote creation or count it as completed', async t => {
    const f = await fixture(t, 1);
    const endpoint = 'https://provider.invalid/graphql/';
    const protect = job => ({ _id: job._id, userId: job.createdBy, expiresAt: new Date(Date.now() + 60000) });
    await core.queueOlimanagerJob(f.db, f.transaction, f.user, { sheetIds: [f.sheet._id] }, endpoint, protect, 'match_or_create_participants');
    let time = Date.now();
    await f.run({ now: () => new Date(time), createInspector: async () => async () => {
      time += 61000;
      return { result: 'created', participantId: '325', competitorId: '88', contestId: '10' };
    } });
    assert.equal(await f.db.collection('rows').countDocuments({ olimanager: { $exists: true } }), 0);
    assert.equal(await f.db.collection('olimanager_job_items').countDocuments({ status: 'pending' }), 1);
    // Replaying matchOrCreateParticipant may return the participant already created remotely.
    await f.run({ now: () => new Date(time), createInspector: async () => async () => ({
      result: 'linked', participantId: '325', competitorId: '88', contestId: '10',
    }) });
    assert.equal((await f.db.collection('rows').findOne()).olimanager.participantId, '325');
    assert.equal((await f.db.collection('olimanager_jobs').findOne()).succeededRows, 1);
  });

  async function resultsFixture(t, count = 3) {
    const f = await fixture(t, count);
    await f.db.collection('sheets').updateOne({}, { $set: { nSyncedRows: 0 } });
    for (const [index, row] of f.rows.entries()) {
      await f.db.collection('rows').updateOne({ _id: row._id }, { $set: { olimanager: { participantId: String(326 + index), contestId: '10', error: '' } } });
    }
    const endpoint = 'https://provider.invalid/graphql/';
    const protect = job => ({ _id: job._id, userId: job.createdBy, expiresAt: new Date(Date.now() + 60000) });
    const queueResults = targets => core.queueOlimanagerJob(f.db, f.transaction, f.user, targets, endpoint, protect, 'update_results');
    return { ...f, endpoint, protect, queueResults };
  }
  const resultsSuccess = row => ({ result: 'results_updated', participantId: row.olimanager.participantId, contestId: '10' });

  await t.test('results update persists synchronization once, pauses for login and resumes pending rows with per-row failures', async t => {
    const f = await resultsFixture(t);
    const job = await f.queueResults({ sheetIds: [f.sheet._id] });
    let calls = 0, sentRowId;
    await f.run({ createInspector: async () => async row => {
      if (++calls === 1) { sentRowId = row._id; return resultsSuccess(row); }
      return { result: 'needs_login', error: 'Rifare il login' };
    } });
    assert.equal((await f.db.collection('olimanager_jobs').findOne()).status, 'needs_login');
    const first = await f.db.collection('rows').findOne({ _id: sentRowId });
    assert.ok(first.olimanager.resultsUpdatedOn instanceof Date);
    assert.equal(first.updatedBy, f.user.email);
    assert.equal((await f.db.collection('sheets').findOne()).nSyncedRows, 1);
    await core.resumeOlimanagerCheck(f.db, f.transaction, f.user, job._id, f.protect, f.endpoint);
    let resumed = 0;
    await f.run({ createInspector: async () => async row => {
      assert.ok(!row._id.equals(sentRowId));
      return ++resumed === 1 ? { result: 'unverifiable', error: 'Risultati rifiutati' } : { result: 'absent' };
    } });
    const finished = await f.db.collection('olimanager_jobs').findOne();
    assert.equal(finished.status, 'completed_with_errors');
    assert.equal(finished.succeededRows, 1); assert.equal(finished.failedRows, 1); assert.equal(finished.skippedRows, 1);
    assert.equal(await f.db.collection('rows').countDocuments({ 'olimanager.resultsUpdatedOn': { $exists: true } }), 1);
    assert.equal((await f.db.collection('sheets').findOne()).nSyncedRows, 1);
    assert.equal((await f.db.collection('sheets').findOne()).olimanagerJobId, undefined);
    assert.equal(await f.db.collection('olimanager_job_credentials').countDocuments(), 0);
    await f.queueResults({ rowIds: [sentRowId] });
    await f.run({ createInspector: async () => async row => resultsSuccess(row) });
    assert.equal((await f.db.collection('sheets').findOne()).nSyncedRows, 1, 'resending a synchronized row must not increment the counter');
    assert.equal(await f.run(), false);
  });

  await t.test('results replay after a lost lease cannot double-count synchronization', async t => {
    const f = await resultsFixture(t, 1);
    await f.queueResults({ sheetIds: [f.sheet._id] });
    let time = Date.now(), sent = 0;
    await f.run({ now: () => new Date(time), createInspector: async () => async row => {
      sent++; time += 61000; return resultsSuccess(row);
    } });
    assert.equal((await f.db.collection('sheets').findOne()).nSyncedRows, 0);
    assert.equal((await f.db.collection('rows').findOne()).olimanager.resultsUpdatedOn, undefined);
    assert.equal(await f.db.collection('olimanager_job_items').countDocuments({ status: 'pending' }), 1);
    await f.run({ now: () => new Date(time), createInspector: async () => async row => { sent++; return resultsSuccess(row); } });
    assert.equal(sent, 2);
    assert.equal((await f.db.collection('sheets').findOne()).nSyncedRows, 1);
    assert.equal((await f.db.collection('olimanager_jobs').findOne()).succeededRows, 1);
    assert.ok((await f.db.collection('rows').findOne()).olimanager.resultsUpdatedOn instanceof Date);
  });

  await t.test('results metadata and item outcomes roll back together when the synchronization counter cannot be updated', async t => {
    const f = await resultsFixture(t, 1);
    await f.queueResults({ sheetIds: [f.sheet._id] });
    await f.db.collection('sheets').updateOne({}, { $set: { nSyncedRows: 'invalid' } });
    await assert.rejects(f.run({ createInspector: async () => async row => resultsSuccess(row) }));
    assert.equal((await f.db.collection('rows').findOne()).olimanager.resultsUpdatedOn, undefined);
    assert.equal((await f.db.collection('olimanager_job_items').findOne()).status, 'pending');
    assert.equal((await f.db.collection('olimanager_jobs').findOne()).succeededRows, 0);
    assert.equal((await f.db.collection('olimanager_jobs').findOne()).status, 'failed');
  });

  await t.test('matching remote results establish a baseline while conflicts preserve local synchronization metadata', async t => {
    const f = await resultsFixture(t, 2);
    const firstId = f.rows[0]._id, secondId = f.rows[1]._id;
    const baseline = { endpoint: f.endpoint, contestId: '10', participantId: '326',
      scores: [{ problemIndex: 1, score: 5, disqualified: false }], totalScore: 5 };
    await f.queueResults({ rowIds: [firstId] });
    await f.run({ createInspector: async () => async row => ({ ...resultsSuccess(row), result: 'results_unchanged', resultsSnapshot: baseline }) });
    const first = await f.db.collection('rows').findOne({ _id: firstId });
    assert.deepEqual(first.olimanager.resultsSnapshot, baseline);
    assert.ok(first.olimanager.resultsUpdatedOn instanceof Date);
    assert.equal((await f.db.collection('sheets').findOne()).nSyncedRows, 1);
    const differences = [{ field: 'Esercizio 1', localValue: '5', remoteValue: '4' }];
    const job = await f.queueResults({ sheetIds: [f.sheet._id] });
    await f.run({ createInspector: async () => async () => ({
      result: 'results_conflict', error: 'Risultati remoti modificati', resultDifferences: differences,
    }) });
    const retained = await f.db.collection('rows').findOne({ _id: firstId });
    // The snapshot and the last sync stay; only the error of the conflict is added.
    assert.deepEqual(retained.olimanager, { ...first.olimanager, error: 'Risultati remoti modificati' });
    assert.equal((await f.db.collection('rows').findOne({ _id: secondId })).olimanager.resultsSnapshot, undefined);
    assert.equal((await f.db.collection('rows').findOne({ _id: secondId })).olimanager.resultsUpdatedOn, undefined);
    assert.equal((await f.db.collection('sheets').findOne()).nSyncedRows, 1);
    const conflict = await f.db.collection('olimanager_job_items').findOne({ jobId: job._id, rowId: firstId });
    assert.equal(conflict.status, 'failed'); assert.equal(conflict.checkResult, 'results_conflict');
    assert.deepEqual(conflict.resultDifferences, differences);
    assert.equal((await f.db.collection('olimanager_jobs').findOne({ _id: job._id })).status, 'completed_with_errors');
  });

  await t.test('unlinked rows are skipped and keep the error of a previous transfer', async t => {
    const f = await resultsFixture(t, 2);
    const firstId = f.rows[0]._id, secondId = f.rows[1]._id;
    const duplicate = 'Anche la riga «Rossi» del foglio «Prova» è collegata allo stesso partecipante Olimanager';
    await f.db.collection('rows').updateOne({ _id: firstId }, { $set: { olimanager: { error: duplicate } } });
    await f.db.collection('sheets').updateOne({}, { $set: { nOlimanagerErrors: 1 } });
    const job = await f.queueResults({ sheetIds: [f.sheet._id] });
    await f.run({ createInspector: async () => async row => row._id.equals(firstId) ? { result: 'not_linked' } : resultsSuccess(row) });
    assert.deepEqual((await f.db.collection('rows').findOne({ _id: firstId })).olimanager, { error: duplicate });
    const item = await f.db.collection('olimanager_job_items').findOne({ jobId: job._id, rowId: firstId });
    assert.equal(item.status, 'skipped'); assert.equal(item.checkResult, 'not_linked'); assert.equal(item.error, undefined);
    assert.ok((await f.db.collection('rows').findOne({ _id: secondId })).olimanager.resultsUpdatedOn instanceof Date);
    const sheet = await f.db.collection('sheets').findOne();
    assert.equal(sheet.nOlimanagerErrors, 1); assert.equal(sheet.nSyncedRows, 1);
    const saved = await f.db.collection('olimanager_jobs').findOne({ _id: job._id });
    assert.equal(saved.status, 'completed'); assert.equal(saved.skippedRows, 1); assert.equal(saved.failedRows, 0);
  });

  await t.test('an inspector with many receives rows in batches of 50 and its outcomes are saved per row', async t => {
    const f = await resultsFixture(t, 120);
    await f.queueResults({ sheetIds: [f.sheet._id] });
    const sizes = []; let keepAlive;
    await f.run({ createInspector: async () => Object.assign(async () => assert.fail('Single rows must not be used'), {
      many: async (entries, renew) => {
        sizes.push(entries.length); keepAlive = renew;
        return entries.map(({ row }) => row.olimanager.participantId === '330' ? { result: 'unverifiable', error: 'Rifiutato' } : resultsSuccess(row));
      },
    }) });
    assert.deepEqual(sizes, [50, 50, 20]);
    assert.equal(typeof keepAlive, 'function');
    const finished = await f.db.collection('olimanager_jobs').findOne();
    assert.equal(finished.status, 'completed_with_errors');
    assert.equal(finished.succeededRows, 119); assert.equal(finished.failedRows, 1);
    assert.equal((await f.db.collection('olimanager_job_items').findOne({ status: 'failed' })).participantId, undefined);
    assert.equal((await f.db.collection('sheets').findOne()).nSyncedRows, 119);
  });

  await t.test('a login needed in the middle of a batch saves the other rows and keeps it pending', async t => {
    const f = await resultsFixture(t, 4);
    const job = await f.queueResults({ sheetIds: [f.sheet._id] });
    await f.run({ createInspector: async () => Object.assign(async () => assert.fail('Single rows must not be used'), {
      many: async entries => entries.map(({ row }, i) => i === 1 ? { result: 'needs_login', error: 'Rifare il login' } : resultsSuccess(row)),
    }) });
    const paused = await f.db.collection('olimanager_jobs').findOne();
    assert.equal(paused.status, 'needs_login'); assert.equal(paused.error, 'Rifare il login');
    assert.equal(paused.succeededRows, 3);
    assert.equal(await f.db.collection('olimanager_job_items').countDocuments({ status: 'pending' }), 1);
    assert.equal((await f.db.collection('sheets').findOne()).nSyncedRows, 3);
    await core.resumeOlimanagerCheck(f.db, f.transaction, f.user, job._id, f.protect, f.endpoint);
    const resumed = [];
    await f.run({ createInspector: async () => Object.assign(async () => assert.fail('Single rows must not be used'), {
      many: async entries => { resumed.push(entries.length); return entries.map(({ row }) => resultsSuccess(row)); },
    }) });
    assert.deepEqual(resumed, [1]);
    assert.equal((await f.db.collection('olimanager_jobs').findOne()).status, 'completed');
    assert.equal((await f.db.collection('sheets').findOne()).nSyncedRows, 4);
  });

  await t.test('create/match never links a second row to a participant already linked to another row', async t => {
    const f = await fixture(t, 3);
    await f.db.collection('rows').updateMany({}, { $set: { 'data.surname': 'Rossi' } });
    const protect = job => ({ _id: job._id, userId: job.createdBy, expiresAt: new Date(Date.now() + 60000) });
    await core.queueOlimanagerJob(f.db, f.transaction, f.user, { sheetIds: [f.sheet._id] }, 'https://provider.invalid/graphql/', protect, 'match_or_create_participants');
    let calls = 0;
    // Olimanager matches the second row to the student created for the first one.
    await f.run({ createInspector: async () => async () => ++calls === 3
      ? { result: 'created', participantId: '501', competitorId: '2', contestId: '10', participantCreated: true, competitorCreated: true }
      : { result: calls === 1 ? 'created' : 'linked', participantId: '500', competitorId: '1', contestId: '10', participantCreated: calls === 1, competitorCreated: calls === 1 } });
    assert.equal(calls, 3);
    const linked = await f.db.collection('rows').find({ 'olimanager.participantId': { $exists: true } }).toArray();
    assert.deepEqual(linked.map(row => row.olimanager.participantId).sort(), ['500', '501']);
    const failed = await f.db.collection('olimanager_job_items').findOne({ status: 'failed' });
    assert.ok(failed.rowId.equals(f.rows[1]._id));
    assert.equal(failed.checkResult, 'unverifiable');
    assert.match(failed.error, /^Anche la riga «Rossi» del foglio «Test» è collegata allo stesso partecipante Olimanager/);
    const failedRow = await f.db.collection('rows').findOne({ _id: f.rows[1]._id });
    assert.equal(failedRow.olimanager.error, failed.error);
    assert.equal(failedRow.olimanager.participantId, undefined);
    assert.equal((await f.db.collection('sheets').findOne()).nOlimanagerErrors, 1);
    assert.equal((await f.db.collection('olimanager_jobs').findOne()).status, 'completed_with_errors');
  });

  await t.test('rows already sharing a participant are neither checked nor sent', async t => {
    const f = await resultsFixture(t, 3);
    await f.db.collection('rows').updateOne({ _id: f.rows[2]._id }, { $set: { 'olimanager.participantId': '326' } });
    await f.queueResults({ sheetIds: [f.sheet._id] });
    const sent = [];
    await f.run({ createInspector: async () => Object.assign(async () => assert.fail('Single rows must not be used'), {
      many: async entries => entries.map(({ row }) => { sent.push(row.olimanager.participantId); return resultsSuccess(row); }),
    }) });
    assert.deepEqual(sent, ['327']);
    const failed = await f.db.collection('olimanager_job_items').find({ status: 'failed' }).toArray();
    assert.deepEqual(failed.map(item => item.rowId.toString()).sort(), [f.rows[0]._id, f.rows[2]._id].map(String).sort());
    assert.ok(failed.every(item => item.participantId === '326' && /stesso partecipante Olimanager/.test(item.error)));
    // The error is shown on the rows, without counting as a user edit.
    for (const row of f.rows) {
      const saved = await f.db.collection('rows').findOne({ _id: row._id });
      if (row._id.equals(f.rows[1]._id)) assert.equal(saved.olimanager.error, '');
      else {
        assert.match(saved.olimanager.error, /stesso partecipante Olimanager/);
        assert.equal(saved.updatedOn?.getTime(), row.updatedOn?.getTime());
      }
    }
    assert.equal((await f.db.collection('sheets').findOne()).nOlimanagerErrors, 2);
    // A later successful transfer clears the error.
    await f.db.collection('rows').updateOne({ _id: f.rows[2]._id }, { $set: { 'olimanager.participantId': '328' } });
    await f.queueResults({ rowIds: [f.rows[2]._id] });
    await f.run({ createInspector: async () => Object.assign(async () => assert.fail('Single rows must not be used'), {
      many: async entries => entries.map(({ row }) => resultsSuccess(row)),
    }) });
    assert.equal((await f.db.collection('rows').findOne({ _id: f.rows[2]._id })).olimanager.error, '');
    assert.equal((await f.db.collection('sheets').findOne()).nOlimanagerErrors, 1);
    assert.equal((await f.db.collection('sheets').findOne()).nSyncedRows, 2);
  });

});
