const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function load(relative) {
  const exports = {};
  const filename = path.join(__dirname, '..', relative);
  const source = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  vm.runInNewContext(source, { exports, Math, Date }, { filename });
  return exports;
}
const documents = load('app/lib/documents.ts');
const plain = value => JSON.parse(JSON.stringify(value));

test('a folder without opening date is never open; without closing date it never closes', () => {
  const now = new Date('2027-01-10T10:00:00Z');
  assert.equal(documents.isDocumentOpen({}, now), false);
  assert.equal(documents.isDocumentOpen({ opensAt: null, closesAt: new Date('2028-01-01') }, now), false);
  assert.equal(documents.isDocumentOpen({ opensAt: new Date('2027-01-11') }, now), false);
  assert.equal(documents.isDocumentOpen({ opensAt: new Date('2027-01-01') }, now), true);
  assert.equal(documents.isDocumentOpen({ opensAt: new Date('2027-01-01'), closesAt: new Date('2027-01-10T10:00:00Z') }, now), false);
  assert.equal(documents.isDocumentOpen({ opensAt: new Date('2027-01-01'), closesAt: new Date('2027-01-11') }, now), true);
});

test('rules accept only known kinds, without duplicates', () => {
  assert.deepEqual(plain(documents.parseDocumentRules([])), []);
  assert.deepEqual(plain(documents.parseDocumentRules(null)), []);
  assert.deepEqual(plain(documents.parseDocumentRules([{ kind: 'ri' }, { kind: 'ri' }])), [{ kind: 'ri' }]);
  assert.throws(() => documents.parseDocumentRules([{ kind: 'oa' }]), /regola non valida/);
  assert.throws(() => documents.parseDocumentRules([{ kind: 'toString' }]), /regola non valida/);
});

test('RI open only folders of the editions they have valid subscriptions to', () => {
  const schools = [
    { editionId: 'olimat27', code: ' pips01 ', valid: true },
    { editionId: 'olimat27', code: 'PIPS02', valid: false },
    { editionId: 'olimat26', code: 'PIPS03', valid: true },
    { editionId: 'olimat27', code: '', valid: true },
    { editionId: 'olimat27', code: 'LUPS01', valid: true },
  ];
  const file = { editionId: 'olimat27', rules: [{ kind: 'ri' }] };
  assert.deepEqual(plain(documents.documentSchoolCodes(file, schools)), ['LUPS01', 'PIPS01']);
  assert.deepEqual(plain(documents.documentSchoolCodes({ ...file, rules: [] }, schools)), []);
  const codes = ['pips01', 'PIPS02', 'PIPS03'];
  assert.deepEqual(plain(documents.documentSchoolCodes({ ...file, schoolMode: 'all', schoolCodes: codes }, schools)), ['LUPS01', 'PIPS01']);
  assert.deepEqual(plain(documents.documentSchoolCodes({ ...file, schoolMode: 'only', schoolCodes: codes }, schools)), ['PIPS01']);
  assert.deepEqual(plain(documents.documentSchoolCodes({ ...file, schoolMode: 'only', schoolCodes: [] }, schools)), []);
  assert.deepEqual(plain(documents.documentSchoolCodes({ ...file, schoolMode: 'except', schoolCodes: codes }, schools)), ['LUPS01']);
  assert.deepEqual(plain(documents.documentSchoolCodes({ ...file, schoolMode: 'except', schoolCodes: [] }, schools)), ['LUPS01', 'PIPS01']);
  assert.deepEqual(plain(documents.documentSchoolCodes({ ...file, rules: [], schoolMode: 'only', schoolCodes: codes }, schools)), []);
});

test('the school mode is all, only or except', () => {
  assert.equal(documents.parseSchoolMode(null), 'all');
  assert.equal(documents.parseSchoolMode('only'), 'only');
  assert.equal(documents.parseSchoolMode('except'), 'except');
  assert.throws(() => documents.parseSchoolMode('toString'), /scelta delle scuole non valida/);
});

test('listed school codes are normalized, without duplicates', () => {
  assert.deepEqual(plain(documents.parseSchoolCodes(null)), []);
  assert.deepEqual(plain(documents.parseSchoolCodes(['pips01', ' LUPS01 ', 'PIPS01', ''])), ['LUPS01', 'PIPS01']);
  assert.deepEqual(plain(documents.parseSchoolCodes('pips01, lups01;\nPIPS02')), ['LUPS01', 'PIPS01', 'PIPS02']);
  assert.throws(() => documents.parseSchoolCodes(['PI-PS01']), /codice meccanografico non valido/);
});

test('the least assigned alternative is chosen, ties at random', () => {
  const counts = new Map([['a', 2], ['b', 1], ['c', 1]]);
  assert.equal(documents.chooseAlternative(['a', 'b', 'c'], counts, () => 0), 'b');
  assert.equal(documents.chooseAlternative(['a', 'b', 'c'], counts, () => 0.99), 'c');
  assert.equal(documents.chooseAlternative(['a', 'b', 'd'], counts, () => 0.5), 'd');
  assert.equal(documents.chooseAlternative(['a'], counts, () => 0.999999), 'a');
  assert.throws(() => documents.chooseAlternative([], counts), /nessuna alternativa/);
});

test('repeated choices keep the alternatives balanced', () => {
  const counts = new Map();
  let seed = 1;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 95; i++) {
    const id = documents.chooseAlternative(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'], counts, random);
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  const values = [...counts.values()];
  assert.equal(values.length, 10);
  assert.ok(Math.max(...values) - Math.min(...values) <= 1);
});

test('variants are the distinct non-empty variants of the files, in natural order', () => {
  const files = [{ variant: '10' }, { variant: '' }, { variant: '02' }, { variant: '10' }, { variant: '1' }];
  assert.deepEqual(plain(documents.folderVariants(files)), ['1', '02', '10']);
  assert.deepEqual(plain(documents.folderVariants([{ variant: '' }])), []);
  assert.equal(documents.normalizeVariant('  03 '), '03');
  assert.equal(documents.normalizeVariant(null), '');
});

test('a school receives the files of its variant and those without variant', () => {
  const files = [{ id: 'a', variant: '01' }, { id: 'b', variant: '02' }, { id: 'c', variant: '' }];
  assert.deepEqual(plain(documents.filesForVariant(files, '01').map(f => f.id)), ['a', 'c']);
  assert.deepEqual(plain(documents.filesForVariant(files, null).map(f => f.id)), ['c']);
});

test('the download keeps the exact name, with an ASCII fallback', () => {
  assert.equal(documents.contentDisposition('01_archimede_biennio.pdf'),
    `attachment; filename="01_archimede_biennio.pdf"; filename*=UTF-8''01_archimede_biennio.pdf`);
  assert.equal(documents.contentDisposition('Gara è "finita".pdf'),
    `attachment; filename="Gara e _finita_.pdf"; filename*=UTF-8''Gara%20%C3%A8%20%22finita%22.pdf`);
});
