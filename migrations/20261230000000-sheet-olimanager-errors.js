// Adds the denormalized counter nOlimanagerErrors to the sheets: rows whose last
// Olimanager transfer failed (non-empty olimanager.error). Same rule as
// app/lib/rowCounters.ts. Can be run again.
const OLIMANAGER_ERROR_EXPR = { $cond: [{ $in: [{ $ifNull: ['$olimanager.error', ''] }, ['', null]] }, 0, 1] };

module.exports = {
  /**
   * @param db {import('mongodb').Db}
   */
  async up(db) {
    const counts = await db.collection('rows').aggregate([{ $group: {
      _id: '$sheetId', nOlimanagerErrors: { $sum: OLIMANAGER_ERROR_EXPR },
    } }]).toArray();
    const sheets = db.collection('sheets');
    // Sheets without rows have no group: zero first, then the counted ones.
    await sheets.updateMany({}, { $set: { nOlimanagerErrors: 0 } });
    const ops = counts.filter(({ nOlimanagerErrors }) => nOlimanagerErrors).map(({ _id, nOlimanagerErrors }) => ({ updateOne: {
      filter: { _id }, update: { $set: { nOlimanagerErrors } },
    } }));
    if (ops.length) await sheets.bulkWrite(ops, { ordered: false });
    console.log(`nOlimanagerErrors set on ${counts.length} sheets with rows, ${ops.length} with errors`);
  },

  async down(db) {
    await db.collection('sheets').updateMany({}, { $unset: { nOlimanagerErrors: '' } });
  },
};
