// Competition documents become folders of files with variants
// (docs/documenti.md). The documents of the previous model (files with
// alternatives, 20261128000000) existed only for tests on staging: they are
// removed, together with their assignments and downloads; their PDFs stay in
// DOCUMENTS_DIR, unreferenced. The unique index on (folderId, schoolCode)
// gives a school one variant per folder even with concurrent requests.
module.exports = {
  /**
   * @param db {import('mongodb').Db}
   */
  async up(db) {
    const files = await db.collection('document_files').deleteMany({ folderId: { $exists: false } });
    const assignments = await db.collection('document_assignments').deleteMany({ folderId: { $exists: false } });
    const downloads = await db.collection('document_downloads').deleteMany({ folderId: { $exists: false } });
    console.log(`Removed ${files.deletedCount} files, ${assignments.deletedCount} assignments, ${downloads.deletedCount} downloads of the previous model`);
    for (const [collection, name] of [
      ['document_files', 'editionId_1'], ['document_files', 'groupId_1'],
      ['document_assignments', 'groupId_1_schoolCode_1'], ['document_assignments', 'fileId_1'],
    ]) {
      try { await db.collection(collection).dropIndex(name); } catch {}
    }
    await db.collection('document_folders').createIndex({ editionId: 1 }, { name: 'editionId_1' });
    await db.collection('document_files').createIndex({ folderId: 1, variant: 1 }, { name: 'folderId_1_variant_1' });
    await db.collection('document_assignments').createIndex({ folderId: 1, schoolCode: 1 }, { name: 'folderId_1_schoolCode_1', unique: true });
    await db.collection('document_downloads').createIndex({ folderId: 1, at: -1 }, { name: 'folderId_1_at_-1' });
  },

  // The removed test documents are not restored.
  async down(db) {
    try { await db.collection('document_folders').dropIndex('editionId_1'); } catch {}
    try { await db.collection('document_files').dropIndex('folderId_1_variant_1'); } catch {}
    try { await db.collection('document_assignments').dropIndex('folderId_1_schoolCode_1'); } catch {}
    try { await db.collection('document_downloads').dropIndex('folderId_1_at_-1'); } catch {}
  },
};
