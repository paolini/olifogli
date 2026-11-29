const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');
const Papa = require('papaparse');
const filename = path.resolve(__dirname, '../app/lib/csv.ts');
const exported = {};
// Execute in the same realm as Papa Parse, which checks RegExp with instanceof.
new Function('exports', 'require', ts.transpileModule(readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
}).outputText)(exported, (id) => {
    assert.equal(id, 'papaparse');
    return Papa;
});
const { unparseCsv, unescapeCsvValue, csvBlob } = exported;
function parse(csv) {
  const result = Papa.parse(csv, { delimiter: ',' });
  assert.deepEqual(result.errors, []);
  return result.data;
}
const formulas = ['=1+1', '+SUM(A1:A2)', '-1+2', '@SUM(A1:A2)', '\t=1+1', '\r=1+1', '\n=1+1', '=SUM(1,\n2)', '=HYPERLINK("https://example.invalid","test")'];
// Both shapes are used by the actual exports: Sheet uses fields/data, while
// Sheets and WorkbookRanking use objects (including user-provided headers).
for (const shape of ['fields/data', 'objects']) {
  for (const value of formulas) {
    test(`${shape}: exports suspicious header and cell as text ${JSON.stringify(value)}`, () => {
      const input = shape === 'objects' ? [{ [value]: value }] : { fields: [value], data: [[value]] };
      assert.deepEqual(parse(unparseCsv(input)), [["'" + value], ["'" + value]]);
    });
  }
  test(`${shape}: preserves separators, quotes, Unicode and ordinary data`, () => {
    const values = ['Rossi, Bianchi', 'uno;due', 'dice "ciao"', 'Città 東京 🧮', 'prima\nseconda', '00123', '', 'a=b', "'testo", '2026-10-16'];
    const fields = values.map((_, i) => 'campo' + i);
    const input = shape === 'objects' ? [Object.fromEntries(fields.map((key, i) => [key, values[i]]))] : { fields, data: [values] };
    assert.deepEqual(parse(unparseCsv(input)), [fields, values]);
  });
}
test('plain numbers, including negative ones stored as text, are not escaped', () => {
  const values = ['-12', '+3', '-3,5', '-0.25', '-.5', '+', '12'];
  assert.deepEqual(parse(unparseCsv({ fields: values, data: [values] })), [values, values]);
  assert.deepEqual(parse(unparseCsv([{ score: -12, zero: 0, missing: null }])),
    [['score', 'zero', 'missing'], ['-12', '0', '']]);
});
test('signs followed by anything but a number are escaped', () => {
  for (const value of ['-1+2', '+1-1', '-A1', '+A1*2', '-3,5,1', '--1', '-1e3', '- 1']) {
    assert.deepEqual(parse(unparseCsv({ fields: ['x'], data: [[value]] })), [['x'], ["'" + value]]);
  }
});
test('empty exports remain valid', () => {
  assert.equal(unparseCsv([]), '');
  assert.equal(unparseCsv({ fields: ['Nome'], data: [] }), 'Nome\r\n');
});
test('the empty answer "-" is exported unchanged', () => {
  assert.deepEqual(parse(unparseCsv({ fields: ['r1', 'r2'], data: [['-', '--']] })), [['r1', 'r2'], ['-', "'--"]]);
});
test('export followed by import restores the original values', () => {
  const values = [...formulas, '-', '--', 'A-B--', "'testo", "'", "''=1", 'a=b', ''];
  const [header, row] = parse(unparseCsv({ fields: values, data: [values] }));
  assert.deepEqual(header.map(unescapeCsvValue), values);
  assert.deepEqual(row.map(unescapeCsvValue), values);
});
test('import keeps apostrophes that were not added by the export', () => {
  for (const value of ["'testo", "'", "''", "''=1", "'A"]) assert.equal(unescapeCsvValue(value), value);
});
test('files exported by earlier versions import the empty answer as "-"', () => {
  assert.equal(unescapeCsvValue("'-"), '-');
});
test('downloaded files start with the UTF-8 BOM and import without it', async () => {
  const csv = unparseCsv({ fields: ['Città', 'r1'], data: [['Forlì', '-']] });
  const bytes = new Uint8Array(await csvBlob(csv).arrayBuffer());
  assert.deepEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf]);
  assert.equal(csvBlob(csv).type, 'text/csv;charset=utf-8;');
  // FileReader.readAsText decodes as UTF-8 and drops the BOM, like TextDecoder.
  assert.deepEqual(parse(new TextDecoder().decode(bytes)), [['Città', 'r1'], ['Forlì', '-']]);
  // Papa Parse strips it from strings too.
  assert.deepEqual(parse('\uFEFF' + csv), [['Città', 'r1'], ['Forlì', '-']]);
});
