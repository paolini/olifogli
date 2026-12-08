const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');

// Run the real schema classes: scoring must not depend on stubs.
const root = path.resolve(__dirname, '..');
const cache = new Map();
function load(relative) {
  const filename = path.resolve(root, relative);
  if (cache.has(filename)) return cache.get(filename);
  const exports = {};
  cache.set(filename, exports);
  const source = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  }).outputText;
  vm.runInNewContext(source, {
    exports, console,
    require(id) {
      if (id === 'date-fns') return require(id);
      if (id.startsWith('@/')) return load(id.slice(2) + '.ts');
      if (id.startsWith('.')) return load(path.relative(root, path.resolve(path.dirname(filename), id + '.ts')));
      throw new Error(`Unexpected dependency: ${id}`);
    },
  }, { filename });
  return exports;
}

const archimedeKeys = JSON.parse(readFileSync(path.join(root, 'scripts/fixtures/archimede.json'), 'utf8'));
const student = { surname: 'Rossi', name: 'Anna', birthDate: '01/02/2012', classSection: 'A' };
const answers = (letters) => Object.fromEntries([...letters].map((letter, i) => [`r${String(i + 1).padStart(2, '0')}`, letter]));

function score(schema, data, sheetData, workbookData) {
  const context = schema.validationContext(sheetData, workbookData);
  return schema.computeDerivedData(schema.clean(data), context);
}

test('regression #57: Gara delle prime computes the score from the workbook keys', () => {
  const GaraPrime = load('app/lib/schema/GaraPrime.ts').default;
  const schema = new GaraPrime();
  const correct = 'ABCDEABCDEABCDEABC';
  const workbook = {
    contest_year: '2026',
    permutations_correct: correct,
    permutations_questions_1: JSON.stringify(Array.from({ length: 18 }, (_, i) => i + 1)),
    permutations_answers_1: 'ABCDE',
    permutations_points_correct: '5', permutations_points_wrong: '0',
    permutations_points_empty: '1', permutations_points_invalid: '0',
  };
  const row = { ...student, codice_meccanografico: 'PIPS000001', variant: '1' };

  const allCorrect = score(schema, { ...row, ...answers(correct) }, {}, workbook);
  assert.equal(allCorrect.error, '');
  assert.equal(allCorrect.data.score, '90');

  const mixed = score(schema, { ...row, ...answers('-B' + 'A'.repeat(16)) }, {}, workbook);
  assert.equal(mixed.error, '');
  // r01 empty (1), r02 correct (5), r06/r11/r16 correct (A), the rest wrong (0).
  assert.equal(mixed.data.score, '21');
});

test('without permutation settings the row is saved with the configuration error', () => {
  const GaraPrime = load('app/lib/schema/GaraPrime.ts').default;
  const row = { ...student, codice_meccanografico: 'PIPS000001', variant: '1', ...answers('A'.repeat(18)) };
  const result = score(new GaraPrime(), row, {}, { contest_year: '2026' });
  assert.match(result.error, /^errore di configurazione della raccolta: Permutation object is empty/);
  assert.equal(result.data.score, '');
});

test('Archimede biennio scores all-correct answers with the standard variant', () => {
  const ArchimedeBiennio = load('app/lib/schema/ArchimedeBiennio.ts').default;
  const schema = new ArchimedeBiennio();
  const result = score(schema, { ...student, classYear: '1', variant: '211', ...answers(archimedeKeys.permutations_correct_2) },
    { Codice_meccanografico: 'PIPS000001' }, { contest_year: '2026', ...archimedeKeys });
  assert.equal(result.error, '');
  assert.equal(result.data.score, '80');
});

function archimede(file = 'app/lib/schema/ArchimedeBiennio.ts') {
  const Schema = load(file).default;
  return new Schema();
}
const sheetData = { Codice_meccanografico: 'PIPS000001' };
const workbook = (overrides = {}) => {
  const data = { contest_year: '2026', ...archimedeKeys, ...overrides };
  for (const [key, value] of Object.entries(data)) if (value === undefined) delete data[key];
  return data;
};

test('X answers count as anomalies before and after scoring without invalidating the row', () => {
  const schema = archimede();
  const row = { ...student, classYear: '1', variant: '211',
    ...answers(archimedeKeys.permutations_correct_2), r01: 'X', r02: 'X' };
  const result = score(schema, row, sheetData, workbook());
  assert.equal(result.error, '');
  assert.equal(result.anomalies, 2);
  assert.equal(result.data.score, String(70 + 2 * Number(archimedeKeys.permutations_points_invalid)));
  assert.equal(score(schema, result.data, sheetData, workbook()).anomalies, 2);
  const invalid = score(schema, { ...row, surname: '' }, sheetData, workbook());
  assert.ok(invalid.error);
  assert.equal(invalid.anomalies, 0);
});

test('answer anomalies recognize X in raw and corrected values only', () => {
  const { ChoiceAnswerField, NumericAnswerField } = load('app/lib/schema/fields.ts');
  const context = { absent: false, context: {} };
  for (const field of [new ChoiceAnswerField('r01', {}), new NumericAnswerField('r02', {})]) {
    for (const value of ['X', 'X [A]', 'X [AXA]', 'X [42]']) {
      assert.equal(field.anomalous(value, context), true);
      assert.match(field.editingWarning(value, context), /risposta in bianco inserire «-»/);
    }
    for (const value of ['', '-', 'A', '42', 'A [X]', '42 [42]']) {
      assert.equal(field.anomalous(value, context), false);
      assert.equal(field.editingWarning(value, context), '');
    }
  }
});

const scoredRow = { ...student, classYear: '1', variant: '211', ...answers(archimedeKeys.permutations_correct_2) };

test('Archimede scores rows of a sheet without Codice_meccanografico; the school code is just empty', () => {
  const schema = archimede();
  const context = schema.validationContext({}, workbook());
  assert.equal(context.school_external_id({}), '');
  assert.equal(schema.computeDerivedData(schema.clean(scoredRow), context).data.score, '80');
});

test('regression #66: a missing points setting is a configuration error, not a -Infinity score', () => {
  const result = score(archimede(), scoredRow, sheetData, workbook({ permutations_points_wrong: undefined }));
  assert.match(result.error, /errore di configurazione della raccolta: .*permutations_points_wrong/);
  assert.equal(result.data.score, '');
});

for (const [setting, value, message] of [
  ['permutations_questions_2', '[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,15]', /non è una permutazione dei numeri da 1 a 16/],
  ['permutations_questions_3', '[1,2,3]', /lunghezze diverse/],
  ['permutations_answers_2', 'ABCDD', /non è una permutazione di ABCDE/],
  ['permutations_correct_2', 'ABC', /ha 3 risposte invece di 16/],
  ['permutations_correct_3', 'ABCDEABCDEABCDEZ', /caratteri diversi/],
]) {
  test(`regression #66: inconsistent ${setting} is a configuration error of every scored row`, () => {
    const result = score(archimede(), scoredRow, sheetData, workbook({ [setting]: value }));
    assert.match(result.error, /^errore di configurazione della raccolta: /);
    assert.match(result.error, message);
  });
}

test('regression #66: Archimede biennio rejects a triennio task code (and vice versa)', () => {
  const biennio = archimede();
  const row = { ...student, classYear: '1', variant: '311', ...answers(archimedeKeys.permutations_correct_3) };
  const result = score(biennio, row, sheetData, workbook());
  assert.match(result.error, /deve iniziare con 2 o 4/);
  assert.equal(result.data.score, '');
  const triennio = archimede('app/lib/schema/ArchimedeTriennio.ts');
  const ok = score(triennio, { ...row, classYear: '3' }, sheetData, workbook());
  assert.equal(ok.error, '');
  assert.equal(ok.data.score, '80');
  assert.match(score(triennio, { ...row, classYear: '3', variant: '211' }, sheetData, workbook()).error, /deve iniziare con 3 o 5/);
  assert.match(score(triennio, { ...row, classYear: '3', variant: '411' }, sheetData, workbook()).error, /deve iniziare con 3 o 5/);
});

test('reserve tests: 4xy on the biennio and 5xy on the triennio are scored with their own key', () => {
  const reserveKey = archimedeKeys.permutations_correct_3; // any valid key, different from the ordinary one
  const keys = { permutations_correct_4: reserveKey, permutations_correct_5: archimedeKeys.permutations_correct_2 };
  const biennio = archimede();
  const row = { ...student, classYear: '1', variant: '411', ...answers(reserveKey) };
  const result = score(biennio, row, sheetData, workbook(keys));
  assert.equal(result.error, '');
  assert.equal(result.data.score, '80');
  // The ordinary key does not apply to the reserve test.
  assert.notEqual(score(biennio, { ...row, variant: '211' }, sheetData, workbook(keys)).data.score, '80');
  const triennio = archimede('app/lib/schema/ArchimedeTriennio.ts');
  const ok = score(triennio, { ...row, classYear: '3', variant: '511', ...answers(archimedeKeys.permutations_correct_2) }, sheetData, workbook(keys));
  assert.equal(ok.error, '');
  assert.equal(ok.data.score, '80');
  // Without the reserve key the code is invalid, not scored with another key.
  assert.equal(score(biennio, row, sheetData, workbook()).error, 'codice compito non valido');
});

test('reserve tests: ranking entries and the row filter tell them apart', () => {
  const { variantRowFilter } = load('app/lib/schema/Competition.ts');
  const biennio = archimede();
  const triennio = archimede('app/lib/schema/ArchimedeTriennio.ts');
  const entry = (variant) => biennio.extract_ranking({ _id: 1, sheetId: 2, data: { ...student, variant, score: '50' } }, { name: 'foglio', commonData: {} });
  assert.equal(entry('411').reserve, true);
  assert.equal(entry('211').reserve, false);

  const matches = (filter, variant) => new RegExp(filter['data.variant'].$regex).test(variant);
  const ordinary = variantRowFilter(biennio, false);
  const reserve = variantRowFilter(biennio, true);
  assert.ok(matches(ordinary, '211') && !matches(ordinary, '411') && !matches(ordinary, '000'));
  assert.ok(matches(reserve, '411') && !matches(reserve, '211') && !matches(reserve, '000'));
  assert.ok(matches(variantRowFilter(triennio, true), '523') && !matches(variantRowFilter(triennio, false), '523'));

  // Schemas without reserve tests: every row is ordinary, no reserve report.
  const GaraPrime = load('app/lib/schema/GaraPrime.ts').default;
  assert.equal(JSON.stringify(variantRowFilter(new GaraPrime(), false)), '{}');
  assert.equal(variantRowFilter(new GaraPrime(), true), null);
});

test('regression #66: an unknown answers code is reported as an invalid task code', () => {
  const result = score(archimede(), { ...student, classYear: '1', variant: '291', ...answers(archimedeKeys.permutations_correct_2) }, sheetData, workbook());
  assert.equal(result.error, 'codice compito non valido');
});

test('the Olimanager contest is read from the sheet, never from the workbook', () => {
  const workbookData = { contest_year: '2026', ...archimedeKeys, olimanager_contest_id: '7', olimanager_archimede_biennio_contest_id: '8' };
  assert.equal(archimede().validationContext({ ...sheetData, olimanager_contest_id: '31' }, workbookData).contest_id, 31);
  assert.ok(Number.isNaN(archimede().validationContext(sheetData, workbookData).contest_id));
});
