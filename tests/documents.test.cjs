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

test('a file without opening date is never open; without closing date it never closes', () => {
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

test('RI download only for valid subscriptions to the file edition', () => {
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
});

test('the least assigned alternative is chosen, ties at random', () => {
  const counts = new Map([['a', 2], ['b', 1], ['c', 1]]);
  assert.equal(documents.chooseAlternative(['a', 'b', 'c'], counts, () => 0), 'b');
  assert.equal(documents.chooseAlternative(['a', 'b', 'c'], counts, () => 0.99), 'c');
  assert.equal(documents.chooseAlternative(['a', 'b', 'd'], counts, () => 0.5), 'd');
  assert.equal(documents.chooseAlternative(['a'], counts, () => 0.999999), 'a');
  assert.throws(() => documents.chooseAlternative([], counts), /nessun file/);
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

test('downloaded file names carry the school code and no unsafe characters', () => {
  assert.equal(documents.downloadFilename('Testo gruppo 3.pdf', 'PIPS01'), 'PIPS01-Testo gruppo 3.pdf');
  assert.equal(documents.downloadFilename('a"b/c.pdf'), 'a_b_c.pdf');
});

test('an uploaded file is titled by its name, a group by the common beginning of the titles', () => {
  assert.equal(documents.titleFromFilename('Testo gruppo 3.PDF'), 'Testo gruppo 3');
  assert.equal(documents.titleFromFilename('.pdf'), '.pdf');
  assert.equal(documents.commonTitle(['Testo gruppo 1', 'Testo gruppo 2']), 'Testo gruppo');
  assert.equal(documents.commonTitle(['Testo gruppo 10', 'Testo gruppo 11']), 'Testo gruppo');
  assert.equal(documents.commonTitle(['Archimede-T-01', 'Archimede-T-02']), 'Archimede-T');
  assert.equal(documents.commonTitle(['Biennio', 'Triennio']), 'Biennio');
  assert.equal(documents.commonTitle(['Solo']), 'Solo');
  assert.equal(documents.commonTitle([]), '');
});
