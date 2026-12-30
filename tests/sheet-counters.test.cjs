const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');
const { ObjectId } = require('mongodb');

// Real resolvers with in-memory collections. Every read and write made while
// a transaction is open must use its session.
const root = path.resolve(__dirname, '..');
const SESSION = { synthetic: 'session' };

function matches(doc, filter) {
  return Object.entries(filter).every(([key, condition]) => {
    if (key === '$or') return condition.some(alternative => matches(doc, alternative));
    const value = doc[key];
    if (condition && typeof condition === 'object' && '$in' in condition) return condition.$in.some(c => String(c) === String(value));
    if (condition && typeof condition === 'object' && '$exists' in condition) return (value !== undefined) === condition.$exists;
    if (condition === null) return value === undefined || value === null;
    if (condition instanceof Date) return value instanceof Date && value.getTime() === condition.getTime();
    return String(value) === String(condition);
  });
}

function collection(name, store, log) {
  const docs = () => store[name];
  const check = (op, options) => { if (store.inTransaction && options?.session !== SESSION) throw new Error(`${name}.${op} without session`); log.push(`${name}.${op}`); };
  return {
    find(filter, options) {
      check('find', options);
      let order = null;
      const cursor = {
        sort(spec) { order = spec; return cursor; },
        toArray: async () => {
          const found = docs().filter(d => matches(d, filter)).map(d => ({ ...d }));
          const [[key, direction] = []] = Object.entries(order ?? {});
          return key ? found.sort((a, b) => (a[key] - b[key]) * direction) : found;
        },
      };
      return cursor;
    },
    async findOne(filter, options) { check('findOne', options); const doc = docs().find(d => matches(d, filter)); return doc ? { ...doc } : null; },
    async distinct(field, filter) { return [...new Map(docs().filter(d => matches(d, filter)).map(d => [String(d[field]), d[field]])).values()]; },
    async updateOne(filter, update, options) {
      check('updateOne', options);
      const doc = docs().find(d => matches(d, filter));
      if (!doc) return { matchedCount: 0 };
      Object.assign(doc, update.$set ?? {});
      for (const [k, v] of Object.entries(update.$inc ?? {})) doc[k] = (doc[k] ?? 0) + v;
      return { matchedCount: 1, acknowledged: true };
    },
    async bulkWrite(ops, options) {
      check('bulkWrite', options);
      for (const op of ops) {
        if (op.replaceOne) { store[name] = docs().filter(d => !matches(d, op.replaceOne.filter)); docs().push({ ...op.replaceOne.replacement }); }
        if (op.updateOne) await this.updateOne(op.updateOne.filter, op.updateOne.update, options);
      }
    },
    async updateMany(filter, update, options) {
      check('updateMany', options);
      for (const doc of docs().filter(d => matches(d, filter))) Object.assign(doc, update.$set ?? {});
    },
    async deleteMany(filter, options) { check('deleteMany', options); store[name] = docs().filter(d => !matches(d, filter)); },
    async insertOne(doc, options) { check('insertOne', options); const inserted = { _id: new ObjectId(), ...doc }; docs().push(inserted); return { insertedId: inserted._id }; },
    async insertMany(list, options) { check('insertMany', options); docs().push(...list.map(doc => ({ ...doc }))); },
  };
}

function fixture() {
  const sheetId = new ObjectId();
  const workbookId = new ObjectId();
  const userId = new ObjectId();
  const row = (error, anomalies, synced) => ({ _id: new ObjectId(), sheetId, error, anomalies, data: { name: 'x' },
    updatedOn: new Date('2026-01-01'), ...(synced ? { olimanager: { resultsUpdatedOn: new Date(), error: '' } } : {}) });
  const store = {
    users: [{ _id: userId, email: 'admin@example.org', isAdmin: true }],
    sheets: [{ _id: sheetId, workbookId, schema: 'test', permissions: [], commonData: {}, nRows: 3, nValidRows: 2, nEmptyRows: 0, nSyncedRows: 1, anomalies: 3 }],
    workbooks: [{ _id: workbookId, commonData: {} }],
    rows: [row('', 1, true), row('', 2, false), row('errore', 0, false)],
    row_history: [], deleted_sheets: [], scan_sheet_jobs: [], spool: [],
    inTransaction: false,
  };
  const log = [];
  const published = [];
  const database = {
    getUsersCollection: async () => collection('users', store, log),
    getSheetsCollection: async () => collection('sheets', store, log),
    getRowsCollection: async () => collection('rows', store, log),
    getRowHistoryCollection: async () => collection('row_history', store, log),
    getWorkbooksCollection: async () => collection('workbooks', store, log),
    getScanSheetJobsCollection: async () => collection('scan_sheet_jobs', store, log),
    getDb: async () => ({ collection: name => collection(name, store, log) }),
    async withTransaction(run) {
      store.inTransaction = true;
      // Shallow copies keep the ObjectId instances (structuredClone drops their prototype).
      const backup = Object.fromEntries(Object.entries(store).filter(([k, v]) => Array.isArray(v) && k !== 'spool').map(([k, v]) => [k, v.map(d => ({ ...d }))]));
      try { return await run(SESSION); }
      catch (error) { Object.assign(store, backup); throw error; }
      finally { store.inTransaction = false; }
    },
  };
  const schema = {
    clean: data => data,
    validationContext: () => ({}),
    onCompute: () => {},
    computeDerivedData(data) { this.onCompute(); return this.derive(data); },
    derive: data => ({ data, error: data.name === 'bad' ? 'non valido' : '', anomalies: data.name === 'odd' ? 5 : 0 }),
    fields_sensitive_names: [], fields_sensitive_dates: [],
  };
  const cache = new Map();
  function load(relative) {
    const filename = path.resolve(root, relative);
    if (cache.has(filename)) return cache.get(filename);
    const exports = {};
    cache.set(filename, exports);
    const source = ts.transpileModule(readFileSync(filename, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
    }).outputText;
    vm.runInNewContext(source, { exports, console, structuredClone, Intl, process: { env: {} }, require(id) {
      if (id.endsWith('/mongodb') && id.startsWith('@')) return database;
      if (id === 'mongodb' || id === 'bson' || id === 'apollo-server-errors') return require(id);
      if (id.endsWith('/pubsub')) return { TOPICS: new Proxy({}, { get: (_, n) => x => `${String(n)}.${x}` }), workbookUpdatedPayload: () => ({ workbookUpdated: true }) };
      if (id.endsWith('/appLog')) return { appLog() {} };
      if (id === '@/app/lib/scanSheetOrder') return load('app/lib/scanSheetOrder.ts');
      if (id === '@/app/lib/rowCounters') return load('app/lib/rowCounters.ts');
      if (id === '@/app/lib/homonyms') return load('app/lib/homonyms.ts');
      if (id === '@/app/lib/spool') return { async stageSpoolFile(dir, filename, data) {
        const file = { dir, filename, data, published: false, discarded: false };
        store.spool.push(file);
        return { async publish() { file.published = true; }, async discard() { file.discarded = true; } };
      } };
      if (id.endsWith('/schema')) return { schemas: { test: schema } };
      if (id === '../types' || id.endsWith('/models') || id === '../generated') return {};
      if (id.startsWith('./') || id.startsWith('../../lib/')) {
        if (id === '../../lib/pubsub') return { TOPICS: new Proxy({}, { get: (_, n) => x => `${String(n)}.${x}` }), workbookUpdatedPayload: () => ({ workbookUpdated: true }) };
        return load(path.relative(root, path.resolve(path.dirname(filename), id + '.ts')));
      }
      throw new Error(`Unexpected dependency: ${id}`);
    } }, { filename });
    return exports;
  }
  const context = { user_id: userId, pubsub: { publish: (topic, payload) => published.push({ topic, payload }) } };
  const call = (name, args) => load(`app/graphql/resolvers/${name}.ts`).default(null, args, context);
  return { store, log, published, call, sheetId, schema, sheet: () => store.sheets[0] };
}

const counters = sheet => [sheet.nRows, sheet.nValidRows, sheet.nSyncedRows, sheet.anomalies];

test('deleteAllRows copies, deletes and updates every counter (including nSyncedRows) in the transaction', async () => {
  const f = fixture();
  assert.equal(await f.call('deleteAllRows', { sheetId: f.sheetId }), 3);
  assert.deepEqual(counters(f.sheet()), [0, 0, 0, 0]);
  assert.equal(f.store.rows.length, 0);
  assert.equal(f.store.row_history.length, 3);
  assert.ok(f.store.row_history.every(entry => entry.reason === 'deleted' && entry.by === 'admin@example.org' && typeof entry.at?.getTime === 'function'));
  assert.ok(f.log.includes('row_history.insertMany'));
  assert.ok(f.log.includes('rows.find'));
  assert.ok(f.published.some(event => event.topic.startsWith('ROWS_DELETED')));
});

test('deleteRows decrements the counters of the deleted rows only', async () => {
  const f = fixture();
  const [synced] = f.store.rows;
  const historyIds = await f.call('deleteRows', { ids: [synced._id] });
  assert.equal(historyIds.length, 1);
  assert.deepEqual(counters(f.sheet()), [2, 1, 0, 2]);
  assert.equal(f.store.row_history.length, 1);
  // The snapshot has its own _id and keeps the row _id in rowId.
  const [entry] = f.store.row_history;
  assert.equal(String(historyIds[0]), String(entry._id)); // for the «Ripristina» notice
  assert.equal(String(entry.rowId), String(synced._id));
  assert.notEqual(String(entry._id), String(synced._id));
  assert.equal(entry.data.name, 'x');
});

test('deleteRow decrements nSyncedRows too', async () => {
  const f = fixture();
  await f.call('deleteRow', { _id: f.store.rows[0]._id });
  assert.deepEqual(counters(f.sheet()), [2, 1, 0, 2]);
});

for (const name of ['deleteSheet', 'deleteSheets']) {
  test(`${name} moves the sheet and its rows to the trash in one transaction`, async () => {
    const f = fixture();
    await f.call(name, name === 'deleteSheet' ? { _id: f.sheetId } : { ids: [f.sheetId] });
    assert.equal(f.store.sheets.length, 0);
    assert.equal(f.store.rows.length, 0);
    assert.equal(f.store.deleted_sheets.length, 1);
    assert.equal(f.store.row_history.length, 3);
  });
}

test('a failure while deleting sheets leaves rows and sheets unchanged', async () => {
  const f = fixture();
  const original = f.store.sheets;
  Object.defineProperty(f.store, 'deleted_sheets', { get() { throw new Error('write failed'); }, set() {}, configurable: true });
  await assert.rejects(f.call('deleteSheets', { ids: [f.sheetId] }), /write failed/);
  assert.equal(f.store.rows.length, 3);
  assert.equal(f.store.sheets.length, original.length);
});

test('patchRow: a concurrent change between the check and the update is a conflict, without counter changes', async () => {
  const f = fixture();
  const target = f.store.rows[0];
  const seen = new Date(target.updatedOn);
  // Another save commits after patchRow checked updatedOn, before its transaction.
  f.schema.onCompute = () => { target.updatedOn = new Date('2026-02-01'); };
  await assert.rejects(f.call('patchRow', { _id: target._id, updatedOn: seen, data: { name: 'bad' } }), /modificata da qualcun altro/);
  assert.deepEqual(counters(f.sheet()), [3, 2, 1, 3]);
  assert.equal(target.data.name, 'x');
});

test('patchRow updates the row and the counter deltas when nobody else changed it', async () => {
  const f = fixture();
  const target = f.store.rows[0];
  await f.call('patchRow', { _id: target._id, updatedOn: target.updatedOn, data: { name: 'bad' } });
  assert.deepEqual(counters(f.sheet()), [3, 1, 1, 2]);
});

test('empty rows: counted in nEmptyRows, never in nValidRows, through patchRow, addRow and deleteRows', async () => {
  const f = fixture();
  const target = f.store.rows[0];
  // Emptying a valid row: the schema reports no error, the counters say empty.
  await f.call('patchRow', { _id: target._id, updatedOn: target.updatedOn, data: { name: '  ' } });
  assert.deepEqual([...counters(f.sheet()), f.sheet().nEmptyRows], [3, 1, 1, 2, 1]); // its anomaly is recomputed as 0
  const emptied = f.store.rows[0];
  await f.call('patchRow', { _id: emptied._id, updatedOn: emptied.updatedOn, data: { name: 'x' } });
  assert.deepEqual([...counters(f.sheet()), f.sheet().nEmptyRows], [3, 2, 1, 2, 0]);
  await f.call('addRow', { sheetId: f.sheetId, data: { name: '' } });
  assert.deepEqual([...counters(f.sheet()), f.sheet().nEmptyRows], [4, 2, 1, 2, 1]);
  await f.call('deleteRows', { ids: [f.store.rows[3]._id] });
  assert.deepEqual([...counters(f.sheet()), f.sheet().nEmptyRows], [3, 2, 1, 2, 0]);
});

test('closeSheet deletes the empty rows into the history and closes the sheet in one transaction', async () => {
  const f = fixture();
  f.store.rows[2].error = '';
  f.store.rows[2].data = { name: ' ' };
  Object.assign(f.sheet(), { nValidRows: 2, nEmptyRows: 1 });
  assert.equal(await f.call('closeSheet', { _id: f.sheetId }), true);
  assert.equal(f.sheet().closed, true);
  assert.equal(f.store.rows.length, 2);
  assert.deepEqual([...counters(f.sheet()), f.sheet().nEmptyRows], [2, 2, 1, 3, 0]);
  assert.equal(f.store.row_history.length, 1);
  assert.equal(f.store.row_history[0].reason, 'deleted');
  assert.ok(f.log.includes('row_history.insertMany'));
  assert.ok(f.published.some(event => event.topic.startsWith('ROWS_DELETED')));
});

test('closeSheet refused because of invalid rows deletes nothing', async () => {
  const f = fixture();
  f.store.users[0].isAdmin = false;
  f.sheet().permissions = [{ email: 'admin@example.org', role: 'manager' }];
  f.store.rows.push({ _id: new ObjectId(), sheetId: f.sheetId, error: 'manca', anomalies: 0, data: { name: '' } });
  Object.assign(f.sheet(), { nRows: 4, nEmptyRows: 1 });
  await assert.rejects(f.call('closeSheet', { _id: f.sheetId }), /1 righe non valide/);
  assert.equal(f.store.rows.length, 4);
  assert.equal(f.sheet().closed, undefined);
});

test('closeSheet refuses homonyms in the same class to managers, not to admins', async () => {
  const f = fixture();
  f.store.users[0].isAdmin = false;
  f.sheet().permissions = [{ email: 'admin@example.org', role: 'manager' }];
  const student = { name: 'Giorgia', surname: 'Morgana', classYear: '4', classSection: 'D' };
  for (const birthDate of ['04/03/2010', '11/12/2009'])
    f.store.rows.push({ _id: new ObjectId(), sheetId: f.sheetId, error: '', anomalies: 0, data: { ...student, birthDate } });
  Object.assign(f.sheet(), { nRows: 5, nValidRows: 5, nEmptyRows: 0 });
  for (const row of f.store.rows) row.error = '';
  await assert.rejects(f.call('closeSheet', { _id: f.sheetId }), /righe omonime nella stessa classe \(Morgana Giorgia, 4ª D \(2 righe\)\)/);
  assert.equal(f.sheet().closed, undefined);
  f.store.users[0].isAdmin = true;
  assert.equal(await f.call('closeSheet', { _id: f.sheetId }), true);
  assert.equal(f.sheet().closed, true);
});

test('validateRows is admin only and sets the counters from the rows read in the transaction', async () => {
  const f = fixture();
  f.store.sheets[0].nValidRows = 99; // drift is corrected
  f.store.rows[1].data.name = 'odd';
  f.store.rows[2].data.name = 'fine';
  assert.equal(await f.call('validateRows', { sheetId: f.sheetId }), 3);
  assert.deepEqual(counters(f.sheet()), [3, 3, 1, 5]);
  assert.ok(f.published.some(event => event.topic.startsWith('SHEET_UPDATED')));
  f.store.users[0].isAdmin = false;
  await assert.rejects(f.call('validateRows', { sheetId: f.sheetId }), error => error.extensions?.code === 'FORBIDDEN');
});

test('patchRow keeps the previous version when it overwrites an entered value', async () => {
  const f = fixture();
  const target = f.store.rows[0];
  const before = target.updatedOn;
  await f.call('patchRow', { _id: target._id, updatedOn: target.updatedOn, data: { name: 'nuovo' } });
  assert.equal(f.store.row_history.length, 1);
  const [entry] = f.store.row_history;
  assert.equal(entry.reason, 'modified');
  assert.equal(String(entry.rowId), String(target._id));
  assert.equal(entry.data.name, 'x');
  assert.equal(entry.updatedOn.getTime(), before.getTime());
  assert.equal(entry.by, 'admin@example.org');
  assert.equal(entry.at.getTime(), target.updatedOn.getTime());
});

test('patchRow does not keep a version when it only fills empty values', async () => {
  const f = fixture();
  const target = f.store.rows[0];
  await f.call('patchRow', { _id: target._id, updatedOn: target.updatedOn, data: { surname: 'y' } });
  await f.call('patchRow', { _id: target._id, updatedOn: target.updatedOn, data: { name: 'x' } });
  assert.equal(f.store.row_history.length, 0);
  // Clearing an entered value is a change.
  await f.call('patchRow', { _id: target._id, updatedOn: target.updatedOn, data: { surname: '' } });
  assert.equal(f.store.row_history.length, 1);
  assert.equal(f.store.row_history[0].data.surname, 'y');
});

test('a patchRow conflict does not keep a version', async () => {
  const f = fixture();
  const target = f.store.rows[0];
  const seen = new Date(target.updatedOn);
  f.schema.onCompute = () => { target.updatedOn = new Date('2026-02-01'); };
  await assert.rejects(f.call('patchRow', { _id: target._id, updatedOn: seen, data: { name: 'nuovo' } }));
  assert.equal(f.store.row_history.length, 0);
});

test('validateRows keeps the previous version of the rows whose entered values it rewrites', async () => {
  const f = fixture();
  f.schema.clean = data => ({ ...data, name: data.name.toUpperCase() });
  f.store.rows[1].data.name = 'X';
  await f.call('validateRows', { sheetId: f.sheetId });
  assert.deepEqual(f.store.row_history.map(entry => String(entry.rowId)).sort(),
    [f.store.rows[0], f.store.rows[2]].map(row => String(row._id)).sort());
  assert.ok(f.store.row_history.every(entry => entry.reason === 'modified' && entry.data.name === 'x'));
});

test('restoreRowHistory puts the rows back with their _id and counters, and marks the versions as restored', async () => {
  const f = fixture();
  const [synced, odd] = f.store.rows;
  await f.call('deleteRows', { ids: [synced._id, odd._id] });
  assert.deepEqual(counters(f.sheet()), [1, 0, 0, 0]);

  const listed = await f.call('rowHistory', { sheetId: f.sheetId });
  assert.equal(listed.length, 2);
  assert.ok(listed.every(entry => entry.reason === 'deleted' && entry.by === 'admin@example.org' && entry.encrypted === false));

  f.published.length = 0;
  assert.equal(await f.call('restoreRowHistory', { sheetId: f.sheetId, ids: listed.map(entry => entry._id) }), 2);
  assert.deepEqual(f.store.rows.map(row => String(row._id)).sort(), [synced, odd, f.store.rows[0]].map(row => String(row._id)).sort());
  assert.deepEqual(counters(f.sheet()), [3, 2, 1, 0]); // anomalies recomputed: the stored ones were 1 and 2
  const restored = f.store.rows.find(row => String(row._id) === String(synced._id));
  assert.equal(restored.updatedBy, 'admin@example.org');
  assert.equal(restored.rowId, undefined);
  assert.equal(restored.reason, undefined);
  assert.ok(f.store.row_history.filter(e => e.reason === 'deleted').every(e => e.restoredBy === 'admin@example.org' && e.restoredOn));
  assert.ok(f.published.some(event => event.topic.startsWith('SHEET_UPDATED')));

  // Already restored: nothing changes.
  assert.equal(await f.call('restoreRowHistory', { sheetId: f.sheetId, ids: listed.map(entry => entry._id) }), 0);
  assert.equal(f.store.rows.length, 3);
  assert.deepEqual(await f.call('rowHistory', { sheetId: f.sheetId }), []);
});

test('restoreRowHistory validates the rows again, keeps encrypted rows as stored and skips rows that exist', async () => {
  const f = fixture();
  const [first, second, third] = f.store.rows;
  await f.call('deleteRows', { ids: [first._id, second._id, third._id] });
  const [entryFirst, entrySecond, entryThird] = [first, second, third].map(row => f.store.row_history.find(e => String(e.rowId) === String(row._id)));
  entryFirst.data = { name: 'bad' };
  Object.assign(entrySecond, { encrypted_data: 'cifrato', data: { name: 'bad' }, error: '', anomalies: 2 });
  f.store.rows.push({ ...third }); // the same _id is back in the sheet
  f.sheet().nRows += 1;
  const otherSheet = { ...entryThird, _id: new ObjectId(), rowId: new ObjectId(), sheetId: new ObjectId() };
  f.store.row_history.push(otherSheet);

  const listed = await f.call('rowHistory', { sheetId: f.sheetId });
  assert.equal(listed.find(e => String(e._id) === String(entrySecond._id)).encrypted, true);
  assert.equal(await f.call('restoreRowHistory', { sheetId: f.sheetId,
    ids: [entryFirst._id, entrySecond._id, entryThird._id, otherSheet._id] }), 2);
  const byId = id => f.store.rows.find(row => String(row._id) === String(id));
  assert.equal(byId(first._id).error, 'non valido');
  assert.equal(byId(second._id).error, ''); // not recomputed
  assert.equal(byId(second._id).encrypted_data, 'cifrato');
  assert.deepEqual(counters(f.sheet()), [3, 1, 1, 2]); // the first row was synced
  assert.equal(entryThird.restoredOn, undefined);
  assert.equal(otherSheet.restoredOn, undefined);
});

test('row history: editors see it even on a closed sheet, only an editable sheet allows restoring', async () => {
  const f = fixture();
  await f.call('deleteRows', { ids: [f.store.rows[0]._id] });
  const [entry] = f.store.row_history;
  const user = f.store.users[0];
  user.isAdmin = false;
  const forbidden = error => error.extensions?.code === 'FORBIDDEN';

  f.sheet().permissions = [{ email: user.email, role: 'viewer' }];
  await assert.rejects(f.call('rowHistory', { sheetId: f.sheetId }), forbidden);
  await assert.rejects(f.call('restoreRowHistory', { sheetId: f.sheetId, ids: [entry._id] }), forbidden);

  f.sheet().permissions = [{ email: user.email, role: 'editor' }];
  f.sheet().closed = true;
  assert.equal((await f.call('rowHistory', { sheetId: f.sheetId })).length, 1);
  await assert.rejects(f.call('restoreRowHistory', { sheetId: f.sheetId, ids: [entry._id] }), forbidden);

  f.sheet().closed = false;
  assert.equal(await f.call('restoreRowHistory', { sheetId: f.sheetId, ids: [entry._id] }), 1);
});

test('restoreRowHistory brings a row back to a previous version and keeps the current one', async () => {
  const f = fixture();
  const target = f.store.rows[0];
  await f.call('patchRow', { _id: target._id, updatedOn: target.updatedOn, data: { name: 'bad', surname: 'y' } });
  assert.deepEqual(counters(f.sheet()), [3, 1, 1, 2]);
  const [version] = await f.call('rowHistory', { sheetId: f.sheetId });
  assert.equal(version.reason, 'modified');
  assert.equal(version.data.name, 'x');

  f.published.length = 0;
  assert.equal(await f.call('restoreRowHistory', { sheetId: f.sheetId, ids: [version._id] }), 1);
  const row = f.store.rows.find(r => String(r._id) === String(target._id));
  assert.equal(JSON.stringify(row.data), JSON.stringify({ name: 'x' })); // the whole data of the version, not merged
  assert.equal(row.error, '');
  assert.deepEqual(counters(f.sheet()), [3, 2, 1, 2]);
  assert.ok(f.published.some(event => event.topic.startsWith('SHEET_UPDATED')));
  // The replaced version is in the history, the restored one is marked.
  const listed = await f.call('rowHistory', { sheetId: f.sheetId });
  assert.equal(listed.length, 2);
  assert.equal(JSON.stringify(listed.find(e => !e.restoredOn).data), JSON.stringify({ name: 'bad', surname: 'y' }));
  assert.equal(listed.find(e => String(e._id) === String(version._id)).restoredBy, 'admin@example.org');
});

test('restoreRowHistory refuses versions of deleted, encrypted or protected rows', async () => {
  const f = fixture();
  const [first, second, third] = f.store.rows;
  for (const row of [first, second, third]) {
    await f.call('patchRow', { _id: row._id, updatedOn: row.updatedOn, data: { name: 'nuovo' } });
  }
  const versionOf = row => f.store.row_history.find(e => String(e.rowId) === String(row._id));
  await f.call('deleteRow', { _id: first._id });
  await assert.rejects(f.call('restoreRowHistory', { sheetId: f.sheetId, ids: [versionOf(first)._id] }), /ripristinare prima la riga cancellata/);

  f.store.rows.find(r => String(r._id) === String(second._id)).encrypted_data = 'cifrato';
  await assert.rejects(f.call('restoreRowHistory', { sheetId: f.sheetId, ids: [versionOf(second)._id] }), /cifrata/);

  f.store.rows.find(r => String(r._id) === String(third._id)).olimanager = { participantId: '1', error: '' };
  versionOf(third).data = { name: 'x', surname: 'diverso' };
  const user = f.store.users[0];
  user.isAdmin = false;
  f.sheet().permissions = [{ email: user.email, role: 'editor' }];
  await assert.rejects(f.call('restoreRowHistory', { sheetId: f.sheetId, ids: [versionOf(third)._id] }), /importata da olimpiadi-scientifiche/);
  assert.ok(f.store.row_history.every(e => !e.restoredOn));
});

test('restoreRowHistory restores deleted rows and versions of different rows together, never two entries of one row', async () => {
  const f = fixture();
  const [first, second] = f.store.rows;
  await f.call('patchRow', { _id: first._id, updatedOn: first.updatedOn, data: { name: 'uno' } });
  const updated = f.store.rows.find(r => String(r._id) === String(first._id));
  await f.call('patchRow', { _id: first._id, updatedOn: updated.updatedOn, data: { name: 'due' } });
  await f.call('deleteRow', { _id: second._id });
  const listed = await f.call('rowHistory', { sheetId: f.sheetId });
  const versions = listed.filter(e => e.reason === 'modified');
  assert.equal(versions.length, 2);

  await assert.rejects(f.call('restoreRowHistory', { sheetId: f.sheetId, ids: versions.map(e => e._id) }), /più voci della stessa riga/);
  assert.ok(f.store.row_history.every(e => !e.restoredOn));

  const deleted = listed.find(e => e.reason === 'deleted');
  const oldest = versions.find(e => e.data.name === 'x');
  assert.equal(await f.call('restoreRowHistory', { sheetId: f.sheetId, ids: [deleted._id, oldest._id] }), 2);
  assert.equal(f.store.rows.length, 3);
  assert.equal(f.store.rows.find(r => String(r._id) === String(first._id)).data.name, 'x');
});

test('the history ids returned by deleteRows restore the deleted rows at once', async () => {
  const f = fixture();
  const ids = f.store.rows.slice(0, 2).map(row => row._id);
  const historyIds = await f.call('deleteRows', { ids });
  assert.equal(historyIds.length, 2);
  assert.equal(await f.call('restoreRowHistory', { sheetId: f.sheetId, ids: historyIds }), 2);
  assert.deepEqual(f.store.rows.map(row => String(row._id)).sort(), [...ids.map(String), String(f.store.rows.find(r => !ids.some(id => String(id) === String(r._id)))._id)].sort());
  assert.deepEqual(counters(f.sheet()), [3, 2, 1, 0]);
});

// Student ids: one transaction for all the rows, instead of one patchRow per row.
function withIdField(f) {
  f.schema.fields = [{ name: 'id', editable: true, display: v => ({ value: v }) }];
  return f;
}

test('generateStudentIds numbers the rows without an id after the largest id, in the given order, in one transaction', async () => {
  const f = withIdField(fixture());
  const [a, b, c] = f.store.rows;
  b.data.id = '7';
  // c invalid → valid once the derived data are recomputed: the counters follow.
  c.data.name = 'fine';
  const ids = [c._id, b._id, a._id];
  assert.equal(await f.call('generateStudentIds', { sheetId: f.sheetId, rowIds: ids }), 2);
  assert.deepEqual([a.data.id, b.data.id, c.data.id], ['9', '7', '8']);
  assert.deepEqual(counters(f.sheet()), [3, 3, 1, 2]); // b is not touched
  assert.equal(f.log.filter(entry => entry === 'rows.bulkWrite').length, 1);
  assert.equal(f.store.row_history.length, 0); // only empty values were filled
  assert.ok(f.published.some(event => event.topic.startsWith('SHEET_UPDATED')));
  // Rows that already have an id are left alone.
  assert.equal(await f.call('generateStudentIds', { sheetId: f.sheetId }), 0);
});

test('deleteStudentIds clears the ids of the given rows and keeps their previous version', async () => {
  const f = withIdField(fixture());
  const [a, b, c] = f.store.rows;
  a.data.id = '1'; b.data.id = '2';
  assert.equal(await f.call('deleteStudentIds', { sheetId: f.sheetId, rowIds: [a._id, c._id] }), 1);
  assert.deepEqual([a.data.id, b.data.id], ['', '2']);
  assert.equal(f.store.row_history.length, 1);
  assert.equal(f.store.row_history[0].data.id, '1');
  assert.equal(await f.call('deleteStudentIds', { sheetId: f.sheetId }), 1);
  assert.equal(b.data.id, '');
});

test('student ids: rows of other sheets are ignored and editing rights are required', async () => {
  const f = withIdField(fixture());
  const other = { _id: new ObjectId(), sheetId: new ObjectId(), error: '', anomalies: 0, data: { name: 'x' }, updatedOn: new Date() };
  f.store.rows.push(other);
  assert.equal(await f.call('generateStudentIds', { sheetId: f.sheetId, rowIds: [other._id] }), 0);
  assert.equal(other.data.id, undefined);
  f.store.users[0].isAdmin = false;
  await assert.rejects(f.call('generateStudentIds', { sheetId: f.sheetId }), error => error.extensions?.code === 'FORBIDDEN');
});

test('requestScanSheetGeneration with an order sorts the rows and assigns the missing ids in that order', async () => {
  const f = withIdField(fixture());
  f.schema.name = 'test';
  f.store.sheets[0].name = 'Foglio';
  const [a, b, c] = f.store.rows;
  Object.assign(a.data, { surname: 'Rossi', name: 'Anna', classYear: '2', classSection: 'A' });
  Object.assign(b.data, { surname: 'Bianchi', name: 'Luca', classYear: '1', classSection: 'B', id: '5' });
  Object.assign(c.data, { surname: 'Àlberti', name: 'Zoe', classYear: '2', classSection: 'A' });
  const records = () => f.store.spool.at(-1).data.split('\n').map(line => JSON.parse(line));

  // By name: Àlberti, Bianchi, Rossi; the new ids follow the largest (5).
  assert.equal(await f.call('requestScanSheetGeneration', { sheetId: f.sheetId, order: { by: 'name', idFirst: false } }), true);
  assert.deepEqual(records().map(r => [r.surname, r.id]), [['Àlberti', '6'], ['Bianchi', '5'], ['Rossi', '7'], [undefined, undefined]]);
  assert.equal(f.store.spool.at(-1).published, true);
  assert.equal(f.store.scan_sheet_jobs.length, 1);

  // By class, ids first: Bianchi (5), Àlberti (6), Rossi (7); no new ids.
  await f.call('requestScanSheetGeneration', { sheetId: f.sheetId, order: { by: 'class', idFirst: true } });
  assert.deepEqual(records().map(r => r.surname), ['Bianchi', 'Àlberti', 'Rossi', undefined]);
  // By class only: 1B before 2A.
  a.data.id = ''; c.data.id = '';
  await f.call('requestScanSheetGeneration', { sheetId: f.sheetId, order: { by: 'class', idFirst: false } });
  assert.deepEqual(records().map(r => [r.surname, r.id]), [['Bianchi', '5'], ['Àlberti', '6'], ['Rossi', '7'], [undefined, undefined]]);

  // Without an order (selection from the table): given order, no ids assigned.
  a.data.id = '';
  await f.call('requestScanSheetGeneration', { sheetId: f.sheetId, selectedRowIds: [a._id, b._id] });
  assert.deepEqual(records().map(r => [r.surname, r.id]), [['Rossi', ''], ['Bianchi', '5'], [undefined, undefined]]);

  await assert.rejects(f.call('requestScanSheetGeneration', { sheetId: f.sheetId, order: { by: 'age', idFirst: false } }), /non valido/);
});
