const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const reportSeries = {};
vm.runInNewContext(ts.transpileModule(readFileSync(path.join(__dirname, '../app/lib/reportSeries.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, { exports: reportSeries });

const empty = { distrettoFilter: '', statoFilter: '', macroareaFilter: '', indirizzoFilter: '', classYearFilter: '' };

test('series labels list the active filters, or «Tutti»', () => {
  assert.equal(reportSeries.seriesLabel(empty), 'Tutti');
  assert.equal(reportSeries.seriesLabel({ ...empty, distrettoFilter: 'Pisa', indirizzoFilter: 'LS', classYearFilter: '2', statoFilter: 'locked' }),
    'Pisa · LS · 2° anno · finalizzati');
  assert.equal(reportSeries.seriesLabel({ ...empty, macroareaFilter: 'C', classYearFilter: '2' }, { classYear: false }), 'C');
});

test('series with the same filters are told apart by their number', () => {
  assert.deepEqual(Array.from(reportSeries.seriesLabels([empty, { ...empty, distrettoFilter: 'Pisa' }, empty])),
    ['Tutti (serie 1)', 'Pisa', 'Tutti (serie 3)']);
});

test('the first series keeps the single-series blue and colors cycle', () => {
  assert.equal(reportSeries.seriesColor(0), '#3b82f6');
  assert.equal(reportSeries.seriesColor(reportSeries.SERIES_COLORS.length), '#3b82f6');
});

test('groupBySchema aligns the reports of each series by schema', () => {
  const groups = reportSeries.groupBySchema([
    [{ schema: 'biennio', n: 1 }],
    [{ schema: 'triennio', n: 2 }, { schema: 'biennio', n: 3 }],
  ]);
  assert.deepEqual(JSON.parse(JSON.stringify(groups)), [
    { schema: 'biennio', reports: [{ schema: 'biennio', n: 1 }, { schema: 'biennio', n: 3 }] },
    { schema: 'triennio', reports: [null, { schema: 'triennio', n: 2 }] },
  ]);
});
