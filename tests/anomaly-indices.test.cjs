const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const lib = {};
vm.runInNewContext(ts.transpileModule(readFileSync(path.join(__dirname, '../app/lib/anomalyIndices.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, { exports: lib, Math });

test('the tail threshold keeps at most 3% of the scores above it', () => {
  const scores = [...Array(97).fill(30), ...Array(2).fill(60), ...Array(1).fill(70)];
  assert.equal(lib.highScoreThreshold(scores), 60);
  assert.equal(lib.highScoreThreshold([...Array(96).fill(30), ...Array(4).fill(60)]), 60);
  assert.equal(lib.highScoreThreshold([]), 0);
});

test('median, counts and binomial tail', () => {
  assert.equal(lib.sortedMedian([1, 2, 3]), 2);
  assert.equal(lib.sortedMedian([1, 2, 3, 4]), 2.5);
  assert.equal(lib.countAtLeast([1, 2, 2, 3, 5], 2), 4);
  assert.equal(lib.countAtLeast([1, 2, 2, 3, 5], 6), 0);
  assert.equal(lib.binomialAtLeast(0, 10, 0.3), 1);
  assert.ok(Math.abs(lib.binomialAtLeast(2, 2, 0.5) - 0.25) < 1e-12);
  assert.ok(Math.abs(lib.binomialAtLeast(1, 3, 0.5) - 0.875) < 1e-12);
  assert.equal(lib.binomialAtLeast(1, 5, 0), 0);
  // Large n: no underflow.
  const p = lib.binomialAtLeast(150, 2000, 0.05);
  assert.ok(p > 0 && p < 1e-3, `${p}`);
});

// Scores like Archimede: 5 points per correct answer out of 16, a body around
// `level` correct answers.
function student(random, level) {
  let correct = 0;
  for (let q = 0; q < 16; q++) if (random() < level) correct++;
  return 5 * correct;
}

function workbook({ helped = false, strong = false } = {}) {
  const random = lib.seededRandom(42);
  const sheets = [];
  for (let d = 0; d < 6; d++) {
    for (let s = 0; s < 8; s++) {
      const level = 0.25 + random() * 0.1;
      const scores = Array.from({ length: 30 }, () => student(random, level));
      sheets.push({ sheetId: `d${d}s${s}`, name: `Scuola ${d}-${s}`, district: `D${d}`, scores });
    }
  }
  if (helped) {
    // A normal class plus a group with all the answers.
    sheets[0].scores = [...Array.from({ length: 22 }, () => student(random, 0.3)), ...Array(8).fill(80)];
  }
  if (strong) {
    // A trained class: the whole distribution moves up.
    sheets[1].scores = Array.from({ length: 30 }, () => student(random, 0.6));
  }
  return sheets;
}

test('a second group at the top of a normal class is flagged, a trained class is not', () => {
  const result = lib.computeAnomalies(workbook({ helped: true, strong: true }), { simulations: 300 });
  const helped = result.sheets.find(s => s.sheetId === 'd0s0');
  const strong = result.sheets.find(s => s.sheetId === 'd0s1');
  assert.equal(helped.highScores >= 8, true);
  assert.ok(helped.probability < 0.001, `aiutata ${helped.probability}`);
  assert.ok(helped.ratio > 5);
  assert.ok(strong.median > helped.median);
  assert.ok(strong.probability > 0.01, `allenata ${strong.probability}`);
  assert.equal(result.districts.find(d => d.key === 'D0').suspectSheets, 1);
  assert.equal(helped.histogram.length, 17);
  assert.equal(helped.histogram[16], 8);
  assert.equal(helped.histogram.reduce((a, b) => a + b, 0), 30);
});

test('ordinary classes and districts are mostly not flagged', () => {
  const result = lib.computeAnomalies(workbook(), { simulations: 300 });
  assert.equal(result.sheets.length, 48);
  assert.equal(result.districts.length, 6);
  const flagged = result.sheets.filter(s => s.probability <= 0.01).length;
  assert.ok(flagged <= 2, `${flagged} fogli segnalati`);
  for (const d of result.districts) {
    assert.equal(d.sheets, 8);
    assert.equal(d.students, 240);
    assert.ok(d.probability === null || d.probability > 0.001, `${d.key} ${d.probability}`);
  }
});

test('results are reproducible; districts need at least two of them', () => {
  const a = lib.computeAnomalies(workbook(), { simulations: 100 });
  const b = lib.computeAnomalies(workbook(), { simulations: 100 });
  assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));
  const one = workbook().map(s => ({ ...s, district: 'D0' }));
  assert.equal(lib.computeAnomalies(one, { simulations: 10 }).districts.length, 0);
});

test('small sheets have no probability; empty sheets are skipped', () => {
  const sheets = workbook();
  sheets[1].scores = sheets[1].scores.slice(0, 5);
  sheets[2].scores = [];
  const result = lib.computeAnomalies(sheets, { simulations: 50 });
  const small = result.sheets.find(s => s.sheetId === 'd0s1');
  assert.equal(small.probability, null);
  assert.equal(small.students, 5);
  assert.equal(result.sheets.find(s => s.sheetId === 'd0s2'), undefined);
});
