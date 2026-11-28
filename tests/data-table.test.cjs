const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

// Only the pure helpers of the shared table: React and the icons are stubbed.
function load() {
  const exports = {};
  const filename = path.join(__dirname, '../app/components/DataTable.tsx');
  const source = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const stubs = { react: { useState: () => [] }, 'react/jsx-runtime': {}, 'lucide-react': {}, './Button': {}, './SheetsSortIcon': {}, './FilterIcon': {} };
  vm.runInNewContext(source, { exports, require: name => stubs[name] }, { filename });
  return exports;
}
const table = load();

test('a click on the sort icon cycles ascending, descending, none', () => {
  assert.deepEqual({ ...table.nextSort(null, 'a') }, { field: 'a', direction: 1 });
  assert.deepEqual({ ...table.nextSort({ field: 'a', direction: 1 }, 'a') }, { field: 'a', direction: -1 });
  assert.equal(table.nextSort({ field: 'a', direction: -1 }, 'a'), null);
  assert.deepEqual({ ...table.nextSort({ field: 'a', direction: -1 }, 'b') }, { field: 'b', direction: 1 });
});

test('values compare as numbers, or as Italian text ignoring case and accents', () => {
  assert.ok(table.compareValues(2, 10) < 0);
  assert.ok(table.compareValues('02', '10') < 0);
  assert.ok(table.compareValues('variante 2', 'variante 10') < 0);
  assert.equal(table.compareValues('Èlite', 'elite'), 0);
  assert.ok(table.compareValues(null, 'a') < 0);
});
