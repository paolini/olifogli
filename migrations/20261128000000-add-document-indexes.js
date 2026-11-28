// Competition documents (docs/documenti.md). The unique index on
// (groupId, schoolCode) makes concurrent first downloads of a school agree on
// one file of a group of alternatives.
module.exports = {
  /**
   * @param db {import('mongodb').Db}
   */
  async up(db) {
    await db.collection('document_files').createIndex({ editionId: 1 }, { name: 'editionId_1' });
    await db.collection('document_files').createIndex({ groupId: 1 }, { name: 'groupId_1', sparse: true });
    await db.collection('document_assignments').createIndex({ groupId: 1, schoolCode: 1 }, { name: 'groupId_1_schoolCode_1', unique: true });
    await db.collection('document_assignments').createIndex({ fileId: 1 }, { name: 'fileId_1' });
    await db.collection('document_downloads').createIndex({ fileId: 1, at: -1 }, { name: 'fileId_1_at_-1' });
  },

  async down(db) {
    try { await db.collection('document_files').dropIndex('editionId_1'); } catch {}
    try { await db.collection('document_files').dropIndex('groupId_1'); } catch {}
    try { await db.collection('document_assignments').dropIndex('groupId_1_schoolCode_1'); } catch {}
    try { await db.collection('document_assignments').dropIndex('fileId_1'); } catch {}
    try { await db.collection('document_downloads').dropIndex('fileId_1_at_-1'); } catch {}
  },
};
