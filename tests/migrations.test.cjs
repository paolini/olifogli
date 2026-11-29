const assert = require('node:assert/strict');
const { test } = require('node:test');
const path = require('node:path');

test('migrations use the database of the URL, like the app', () => {
  const config = require(path.join(__dirname, '../migrate-mongo-config.js'));
  assert.equal(config.mongodb.databaseName, undefined);
});

// Opt-in: creates and drops only its own uniquely named local database.
const integrationUri = process.env.OLIMANAGER_WORKER_TEST_URI;
test('row history migration moves deleted rows, can run again and be reverted', { skip: !integrationUri }, async t => {
  assert.match(integrationUri, /^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//);
  const { MongoClient, ObjectId } = require('mongodb');
  const migration = require(path.join(__dirname, '../migrations/20261129120000-row-history.js'));
  const client = new MongoClient(integrationUri, { serverSelectionTimeoutMS: 4000 });
  await client.connect();
  const db = client.db('olifogli_migration_test_' + new ObjectId());
  t.after(async () => { await db.dropDatabase(); await client.close(); });
  const sheetId = new ObjectId();
  const deleted = [0, 1].map(i => ({ _id: new ObjectId(), sheetId, data: { name: `n${i}` }, error: '', anomalies: 0,
    deletedOn: new Date(`2026-11-0${i + 1}`), deletedBy: 'admin@example.invalid' }));
  await db.collection('deleted_rows').insertMany(deleted);
  const log = console.log;
  console.log = () => {};
  try {
    await migration.up(db);
    // An interrupted migration that left deleted_rows in place is run again.
    await db.collection('deleted_rows').insertMany(deleted);
    await migration.up(db);
  } finally { console.log = log; }
  const history = await db.collection('row_history').find().sort({ at: 1 }).toArray();
  assert.equal(history.length, 2);
  for (const [i, entry] of history.entries()) {
    assert.ok(entry.rowId.equals(deleted[i]._id));
    assert.ok(!entry._id.equals(deleted[i]._id));
    assert.equal(entry.reason, 'deleted');
    assert.equal(entry.at.getTime(), deleted[i].deletedOn.getTime());
    assert.equal(entry.by, 'admin@example.invalid');
    assert.equal(entry.data.name, `n${i}`);
    assert.equal(entry.deletedOn, undefined);
  }
  assert.equal((await db.listCollections({ name: 'deleted_rows' }).toArray()).length, 0);
  const indexes = (await db.collection('row_history').indexes()).map(index => index.name);
  for (const name of ['sheetId_1_at_-1', 'rowId_1_at_-1', 'at_1']) assert.ok(indexes.includes(name));
  await db.collection('row_history').insertOne({ ...history[0], _id: new ObjectId(), reason: 'modified' });
  await migration.down(db);
  assert.deepEqual(await db.collection('deleted_rows').find().sort({ deletedOn: 1 }).toArray(), deleted);
  assert.equal((await db.listCollections({ name: 'row_history' }).toArray()).length, 0);
});
