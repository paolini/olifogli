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

test('the high score threshold keeps at most 10% of the scores above it', () => {
  const scores = [...Array(90).fill(30), ...Array(6).fill(60), ...Array(4).fill(70)];
  assert.equal(lib.highScoreThreshold(scores), 60);
  // 15% on the maximum alone: the threshold is the maximum.
  assert.equal(lib.highScoreThreshold([...Array(85).fill(10), ...Array(15).fill(80)]), 80);
  assert.equal(lib.highScoreThreshold([]), 0);
});

test('Spearman uses average ranks and is null on constant series', () => {
  assert.deepEqual(Array.from(lib.ranks([10, 20, 20, 5])), [2, 3.5, 3.5, 1]);
  assert.equal(lib.spearman([1, 2, 3, 4], [10, 20, 30, 40]), 1);
  assert.equal(lib.spearman([1, 2, 3, 4], [4, 3, 2, 1]), -1);
  assert.equal(lib.spearman([1, 1, 1], [1, 2, 3]), null);
});

test('score bins are merged until each has 5 expected students', () => {
  const rates = [0.1, 0.1, 0.3, 0.3, 0.1, 0.1];
  assert.deepEqual(Array.from(lib.mergeBins(rates, 100)), [0, 1, 2, 3, 4, 5]);
  // n = 20: expected 2, 2, 6 close the first group; 6 the second; 2, 2 are
  // left over and join the second.
  assert.deepEqual(Array.from(lib.mergeBins(rates, 20)), [0, 0, 0, 1, 1, 1]);
  assert.equal(lib.shapeChiSquare([0, 0, 0, 20], [0.25, 0.25, 0.25, 0.25], 20), 60);
  assert.equal(lib.shapeChiSquare([1, 1], [0.5, 0.5], 2), null);
});

// A reference of many ordinary classes: scores 5·correct, easy questions first.
function student(random, ability) {
  const correct = Array.from({ length: 16 }, (_, q) => random() < ability * (1 - q / 20));
  const n = correct.filter(Boolean).length;
  return { score: 5 * n, correct, blanks: 0 };
}

function workbook({ cheaters = false } = {}) {
  const random = lib.seededRandom(42);
  const sheets = [];
  for (let d = 0; d < 6; d++) {
    for (let s = 0; s < 8; s++) {
      const students = Array.from({ length: 20 }, () => student(random, 0.45 + random() * 0.2));
      sheets.push({ sheetId: `d${d}s${s}`, name: `Scuola ${d}-${s}`, district: `D${d}`, students });
    }
  }
  if (cheaters) {
    // The answers to the hardest questions were given to the whole class.
    sheets[0].students = Array.from({ length: 20 }, (_, i) => {
      const correct = Array.from({ length: 16 }, (_, q) => q >= 8 || i % 3 === 0);
      return { score: 5 * correct.filter(Boolean).length, correct, blanks: 0 };
    });
  }
  return sheets;
}

test('a class given the hardest answers is flagged by every index', () => {
  const result = lib.computeAnomalies(workbook({ cheaters: true }), { simulations: 300 });
  const sheet = result.sheets.find(s => s.sheetId === 'd0s0');
  assert.ok(sheet.meanProbability < 0.01, `media ${sheet.meanProbability}`);
  assert.ok(sheet.highScoresProbability < 0.01, `coda ${sheet.highScoresProbability}`);
  assert.ok(sheet.shapeProbability < 0.01, `forma ${sheet.shapeProbability}`);
  assert.ok(sheet.coherenceProbability < 0.01, `coerenza ${sheet.coherenceProbability}`);
  assert.ok(sheet.coherence < 0);
  assert.equal(result.districts.find(d => d.key === 'D0').suspectSheets, 1);
  // The minimum probability: 1 / (simulations + 1), never zero.
  assert.equal(sheet.meanProbability, 1 / 301);
});

test('ordinary classes and districts are mostly not flagged', () => {
  const result = lib.computeAnomalies(workbook(), { simulations: 300 });
  assert.equal(result.sheets.length, 48);
  assert.equal(result.districts.length, 6);
  const flagged = result.sheets.filter(s => s.meanProbability < 0.01).length;
  assert.ok(flagged <= 3, `${flagged} fogli segnalati`);
  for (const d of result.districts) {
    assert.equal(d.sheets, 8);
    assert.equal(d.students, 160);
    assert.ok(d.meanProbability > 0.001);
  }
});

test('results are reproducible and districts need at least two of them', () => {
  const a = lib.computeAnomalies(workbook(), { simulations: 100 });
  const b = lib.computeAnomalies(workbook(), { simulations: 100 });
  assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));
  const one = workbook().map(s => ({ ...s, district: 'D0' }));
  assert.equal(lib.computeAnomalies(one, { simulations: 10 }).districts.length, 0);
});

test('small sheets have no coherence; empty sheets are skipped', () => {
  const sheets = workbook();
  sheets[1].students = sheets[1].students.slice(0, 5);
  sheets[2].students = [];
  const result = lib.computeAnomalies(sheets, { simulations: 50 });
  const small = result.sheets.find(s => s.sheetId === 'd0s1');
  assert.equal(small.coherence, null);
  assert.equal(small.coherenceProbability, null);
  assert.equal(result.sheets.find(s => s.sheetId === 'd0s2'), undefined);
});
