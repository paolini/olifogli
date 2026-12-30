const assert = require('node:assert/strict');
const { test } = require('node:test');
const { isEmptyRowData, rowCounters, counterDelta, nonEmptyRows, zeroCounters, addCounters } = require('./helpers/row-counters.cjs');

const plain = value => JSON.parse(JSON.stringify(value));

test('a row is empty when every value is blank', () => {
  assert.equal(isEmptyRowData({}), true);
  assert.equal(isEmptyRowData(undefined), true);
  assert.equal(isEmptyRowData({ name: '', surname: '  ', score: '' }), true);
  assert.equal(isEmptyRowData({ name: '', score: '0' }), false);
});

test('empty rows count in nRows and nEmptyRows, never in nValidRows', () => {
  assert.deepEqual(plain(rowCounters({ data: { name: '' }, error: '', anomalies: 0 })),
    { nRows: 1, nValidRows: 0, nEmptyRows: 1, nSyncedRows: 0, nOlimanagerErrors: 0, anomalies: 0 });
  assert.deepEqual(plain(rowCounters({ data: { name: '' }, error: 'campo mancante', anomalies: 0 })),
    { nRows: 1, nValidRows: 0, nEmptyRows: 1, nSyncedRows: 0, nOlimanagerErrors: 0, anomalies: 0 });
  assert.deepEqual(plain(rowCounters({ data: { name: 'Ada' }, error: '', anomalies: 2, olimanager: { resultsUpdatedOn: new Date(), error: '' } })),
    { nRows: 1, nValidRows: 1, nEmptyRows: 0, nSyncedRows: 1, nOlimanagerErrors: 0, anomalies: 2 });
});

test('counterDelta, addCounters and nonEmptyRows', () => {
  const before = { data: { name: 'Ada' }, error: '', anomalies: 0 };
  const after = { data: { name: '' }, error: '', anomalies: 0 };
  assert.deepEqual(plain(counterDelta(before, after)), { nRows: 0, nValidRows: -1, nEmptyRows: 1, nSyncedRows: 0, nOlimanagerErrors: 0, anomalies: 0 });
  // Only the counter keys of a sheet change.
  const sheet = { name: 'foglio', nRows: 2, nValidRows: 1, nSyncedRows: 0, nOlimanagerErrors: 0, anomalies: 0 };
  addCounters(sheet, rowCounters(after));
  assert.deepEqual(sheet, { name: 'foglio', nRows: 3, nValidRows: 1, nEmptyRows: 1, nSyncedRows: 0, nOlimanagerErrors: 0, anomalies: 0 });
  assert.equal(nonEmptyRows(sheet), 2);
  assert.equal(nonEmptyRows({ nRows: 4 }), 4);
  assert.deepEqual(plain(zeroCounters()), { nRows: 0, nValidRows: 0, nEmptyRows: 0, nSyncedRows: 0, nOlimanagerErrors: 0, anomalies: 0 });
});

test('rows whose last Olimanager transfer failed count in nOlimanagerErrors', () => {
  const failed = { data: { name: 'Ada' }, error: '', anomalies: 0, olimanager: { participantId: '1', error: 'Rifiutato' } };
  assert.equal(rowCounters(failed).nOlimanagerErrors, 1);
  const cleared = { ...failed, olimanager: { participantId: '1', error: '', resultsUpdatedOn: new Date() } };
  assert.equal(counterDelta(failed, cleared).nOlimanagerErrors, -1);
  assert.equal(counterDelta(failed, cleared).nSyncedRows, 1);
});
