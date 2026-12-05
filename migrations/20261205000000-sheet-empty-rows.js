// Adds the denormalized counter nEmptyRows to the sheets (rows whose fields are
// all blank) and recomputes nValidRows, which no longer counts empty rows.
// Same rules as app/lib/rowCounters.ts. Can be run again.
const EMPTY_ROW_EXPR = { $allElementsTrue: [{ $map: {
  input: { $objectToArray: { $ifNull: ['$data', {}] } },
  in: { $eq: [{ $trim: { input: { $toString: { $ifNull: ['$$this.v', ''] } } } }, ''] },
} }] };

module.exports = {
  /**
   * @param db {import('mongodb').Db}
   */
  async up(db) {
    const counts = await db.collection('rows').aggregate([{ $group: {
      _id: '$sheetId',
      nValidRows: { $sum: { $cond: [{ $and: [{ $eq: [{ $ifNull: ['$error', ''] }, ''] }, { $not: [EMPTY_ROW_EXPR] }] }, 1, 0] } },
      nEmptyRows: { $sum: { $cond: [EMPTY_ROW_EXPR, 1, 0] } },
    } }]).toArray();
    const sheets = db.collection('sheets');
    // Sheets without rows have no group: zero first, then the counted ones.
    await sheets.updateMany({}, { $set: { nEmptyRows: 0 } });
    const ops = counts.map(({ _id, nValidRows, nEmptyRows }) => ({ updateOne: {
      filter: { _id }, update: { $set: { nValidRows, nEmptyRows } },
    } }));
    if (ops.length) await sheets.bulkWrite(ops, { ordered: false });
    console.log(`nEmptyRows set on ${counts.length} sheets with rows`);
  },

  // nValidRows goes back to counting every row with no error.
  async down(db) {
    const counts = await db.collection('rows').aggregate([{ $group: {
      _id: '$sheetId',
      nValidRows: { $sum: { $cond: [{ $eq: [{ $ifNull: ['$error', ''] }, ''] }, 1, 0] } },
    } }]).toArray();
    const sheets = db.collection('sheets');
    const ops = counts.map(({ _id, nValidRows }) => ({ updateOne: { filter: { _id }, update: { $set: { nValidRows } } } }));
    if (ops.length) await sheets.bulkWrite(ops, { ordered: false });
    await sheets.updateMany({}, { $unset: { nEmptyRows: '' } });
  },
};
