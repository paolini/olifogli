const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');

const mod = {};
vm.runInNewContext(ts.transpileModule(readFileSync(path.join(__dirname, '../app/lib/scanSheetOrder.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, { exports: mod, Intl });
const { sortRowsForScanSheet, classOrderLabel, isValidStudentId, hasStudentId, maxStudentId, isScanSheetOrder } = mod;

const row = (surname, name, classYear, classSection, id) => ({ data: { surname, name, classYear, classSection, id } });
const names = rows => Array.from(rows, r => `${r.data.surname} ${r.data.name}`);

test('by name: Italian collation, case and accents ignored, empty surnames last', () => {
  const rows = [row('rossi', 'Bea'), row('', 'Ugo'), row('Rossi', 'Anna'), row('Ègidi', 'Carlo'), row('De Luca', 'Ada')];
  assert.deepEqual(names(sortRowsForScanSheet(rows, { by: 'name', idFirst: false })),
    ['De Luca Ada', 'Ègidi Carlo', 'Rossi Anna', 'rossi Bea', ' Ugo']);
});

test('by class: year as a number, then section, surname and name; missing year last', () => {
  const rows = [row('A', 'a', '10', 'A'), row('B', 'b', '2', 'B'), row('C', 'c', '2', 'A'), row('D', 'd', '', 'A'), row('E', 'e', '2', 'A')];
  assert.deepEqual(names(sortRowsForScanSheet(rows, { by: 'class', idFirst: false })), ['C c', 'E e', 'B b', 'A a', 'D d']);
});

test('ids first: rows with an id by numeric id, then the others in the chosen order', () => {
  const rows = [row('Zeta', 'z', '1', 'A'), row('Beta', 'b', '2', 'A', '10'), row('Alfa', 'a', '1', 'B', '9'), row('Gamma', 'g', '1', 'A', ' ')];
  assert.deepEqual(names(sortRowsForScanSheet(rows, { by: 'name', idFirst: true })), ['Alfa a', 'Beta b', 'Gamma g', 'Zeta z']);
  assert.deepEqual(names(sortRowsForScanSheet(rows, { by: 'name', idFirst: false })), ['Alfa a', 'Beta b', 'Gamma g', 'Zeta z']);
  assert.deepEqual(names(sortRowsForScanSheet(rows, { by: 'class', idFirst: true })), ['Alfa a', 'Beta b', 'Gamma g', 'Zeta z']);
  assert.deepEqual(names(sortRowsForScanSheet(rows, { by: 'class', idFirst: false })), ['Gamma g', 'Zeta z', 'Alfa a', 'Beta b']);
});

test('the class option is labelled after the fields of the schema', () => {
  assert.equal(classOrderLabel(['surname', 'name', 'classYear', 'classSection']), 'anno, sezione, cognome e nome');
  assert.equal(classOrderLabel(['surname', 'name', 'classSection']), 'sezione, cognome e nome');
  assert.equal(classOrderLabel(['surname', 'name', 'classYear']), 'anno, cognome e nome');
  assert.equal(classOrderLabel(['surname', 'name']), null);
});

test('student id helpers', () => {
  assert.equal(hasStudentId(' '), false);
  assert.equal(hasStudentId('0'), true);
  assert.equal(isValidStudentId('0123'), true);
  assert.equal(isValidStudentId('12345'), false);
  assert.equal(isValidStudentId('A1'), false);
  assert.equal(maxStudentId([{ data: { id: '7' } }, { data: { id: 'x' } }, { data: {} }, {}]), 7);
  assert.equal(maxStudentId([]), 0);
  assert.equal(isScanSheetOrder({ by: 'class', idFirst: false }), true);
  assert.equal(isScanSheetOrder({ by: 'age', idFirst: false }), false);
  assert.equal(isScanSheetOrder({ by: 'name' }), false);
});
