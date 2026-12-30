const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const homonyms = {};
vm.runInNewContext(ts.transpileModule(readFileSync(path.join(__dirname, '../app/lib/homonyms.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, { exports: homonyms });
const { findHomonyms, describeHomonyms } = homonyms;

let next = 0;
const row = data => ({ _id: ++next, data });
const ids = groups => JSON.parse(JSON.stringify(groups.map(group => group.rowIds)));

test('same names and class year, and the same section or birth date, are homonyms', () => {
  const a = row({ name: 'Giorgia', surname: 'Morgana', classYear: '4', classSection: 'D', birthDate: '04/03/2010' });
  const b = row({ name: ' giorgia ', surname: 'MORGANA', classYear: '4', classSection: '4D', birthDate: '11/12/2009' });
  const c = row({ name: 'Morgana', surname: 'Giorgia', classYear: '4', classSection: 'B', birthDate: '11/12/2009' });
  const groups = findHomonyms([a, b, c]);
  // a–b by section (4D in 4th year is D), b–c by birth date, with name and surname swapped.
  assert.deepEqual(ids(groups), [[a._id, b._id, c._id]]);
  assert.equal(describeHomonyms(groups), 'Morgana Giorgia, 4ª D/4D/B (3 righe)');
});

test('accents and spacing do not distinguish names', () => {
  const a = row({ name: 'Niccolò', surname: 'De  Luca', classYear: '3', classSection: 'A' });
  const b = row({ name: 'Niccolo', surname: 'de luca', classYear: '3', classSection: 'a' });
  assert.deepEqual(ids(findHomonyms([a, b])), [[a._id, b._id]]);
});

test('different class year, or different section and birth date, are not homonyms', () => {
  const a = row({ name: 'Luca', surname: 'Rossi', classYear: '3', classSection: 'A', birthDate: '01/01/2011' });
  const b = row({ name: 'Luca', surname: 'Rossi', classYear: '4', classSection: 'A', birthDate: '01/01/2011' });
  const c = row({ name: 'Luca', surname: 'Rossi', classYear: '3', classSection: 'B', birthDate: '02/02/2011' });
  assert.equal(findHomonyms([a, b, c]).length, 0);
});

test('encrypted rows and rows without names are ignored', () => {
  const data = { name: 'Luca', surname: 'Rossi', classYear: '3', classSection: 'A' };
  assert.equal(findHomonyms([row(data), { ...row(data), encrypted_data: "x" }]).length, 0);
  assert.equal(findHomonyms([row({ ...data, name: "" }), row({ ...data, name: "" })]).length, 0);
});
