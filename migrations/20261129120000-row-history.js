// Deleted rows move from deleted_rows to row_history, which also keeps the
// previous versions of modified rows (docs/architettura.md). Each snapshot has
// its own _id and the row _id in rowId. The copy is keyed by (rowId, reason,
// at), so an interrupted migration can be run again.
const BATCH = 500;

module.exports = {
  /**
   * @param db {import('mongodb').Db}
   */
  async up(db) {
    const { ObjectId } = require('mongodb');
    const history = db.collection('row_history');
    // Indexes first: each upsert below looks up its key by rowId.
    await history.createIndex({ sheetId: 1, at: -1 }, { name: 'sheetId_1_at_-1' });
    await history.createIndex({ rowId: 1, at: -1 }, { name: 'rowId_1_at_-1' });
    await history.createIndex({ at: 1 }, { name: 'at_1' });
    let ops = [];
    let copied = 0;
    const flush = async () => {
      if (!ops.length) return;
      await history.bulkWrite(ops, { ordered: false });
      copied += ops.length;
      ops = [];
    };
    for await (const doc of db.collection('deleted_rows').find()) {
      const { _id, deletedOn, deletedBy, ...fields } = doc;
      const key = { rowId: _id, reason: 'deleted', at: deletedOn ?? null };
      ops.push({ updateOne: {
        filter: key,
        update: { $setOnInsert: { ...fields, _id: new ObjectId(), ...key, by: deletedBy ?? '' } },
        upsert: true,
      } });
      if (ops.length >= BATCH) await flush();
    }
    await flush();
    console.log(`Copied ${copied} deleted rows to row_history`);
    try { await db.collection('deleted_rows').drop(); } catch {}
  },

  // Only the deleted rows that were not restored go back to deleted_rows (the
  // latest deletion of each row); the versions of modified rows are lost.
  async down(db) {
    const trash = db.collection('deleted_rows');
    const entries = db.collection('row_history').find({ reason: 'deleted', restoredOn: { $exists: false } }).sort({ at: 1 });
    for await (const entry of entries) {
      const { _id, rowId, reason, at, by, ...fields } = entry;
      await trash.replaceOne({ _id: rowId }, { ...fields, _id: rowId, deletedOn: at, deletedBy: by }, { upsert: true });
    }
    try { await db.collection('row_history').drop(); } catch {}
  },
};
