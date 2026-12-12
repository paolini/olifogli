const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { ObjectId } = require('mongodb');
const rowCounters = require('./helpers/row-counters.cjs');

// Real modules needed by the code under test.
function loadTs(relative, dependencies = {}) {
  const exports = {};
  const code = ts.transpileModule(readFileSync(path.join(__dirname, '..', relative), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  vm.runInNewContext(code, { exports, require: name => {
    if (name in dependencies) return dependencies[name];
    if (name.startsWith('react')) return require(name);
    throw new Error(`Unexpected import: ${name}`);
  } });
  return exports;
}
const schoolCode = loadTs('app/lib/schoolCode.ts');

const source = ts.transpileModule(readFileSync(path.join(__dirname, '../app/graphql/resolvers/workbookAgeDistributionReport.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;

function fixture(rows, sheets = [{ _id: new ObjectId(), schema: 'archimede_biennio' }], realFilters = false, workbookCommonData = {}) {
  const calls = [];
  const exports = {};
  const workbookId = new ObjectId();
  function matches(sheet, query) {
    return Object.entries(query).every(([key, expected]) => {
      if (key === '$or') return expected.some(part => matches(sheet, part));
      const value = key.split('.').reduce((obj, part) => obj?.[part], sheet);
      if (expected && Object.hasOwn(expected, '$ne')) return value !== expected.$ne;
      return String(value) === String(expected);
    });
  }
  const helpers = {};
  if (realFilters) {
    const helperSource = ts.transpileModule(readFileSync(path.join(__dirname, '../app/graphql/resolvers/sheetsReportHelper.ts'), 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText;
    vm.runInNewContext(helperSource, { exports: helpers, require(name) {
      if (name === 'mongodb') return { ObjectId };
      if (name === './utils') return { get_authenticated_user: async context => context.user };
      if (name === '@/app/lib/schoolCode') return schoolCode;
      if (name === '@/app/lib/mongodb') return { getSheetsCollection: async () => ({
        find: query => ({ toArray: async () => sheets.map(sheet => ({ workbookId, ...sheet })).filter(sheet => matches(sheet, query)) }),
      }) };
      throw new Error(`Unexpected import: ${name}`);
    } });
  }
  vm.runInNewContext(source, {
    exports,
    Date: class extends Date {
      constructor(...args) { super(...(args.length ? args : ['2026-01-01T12:00:00Z'])); }
    },
    require(name) {
      if (name === 'mongodb') return { ObjectId };
      if (name === '@/app/lib/schema') return { schemas: {
        archimede_biennio: { extract_ranking: true }, archimede_triennio: { extract_ranking: true }, other: {},
      } };
      if (name === './sheetsReportHelper') return { async getAllSheets(...args) {
        calls.push(args);
        return realFilters ? helpers.getAllSheets(...args) : sheets;
      } };
      if (name === '@/app/lib/mongodb') return { async getWorkbooksCollection() { return {
        async findOne(query) { return String(query._id) === String(workbookId) ? { _id: workbookId, commonData: workbookCommonData } : null; },
      }; }, async getRowsCollection() { return {
        find(query) {
          const allowed = query.sheetId.$in.map(String);
          return { async toArray() { return rows.filter(row => allowed.includes(String(row.sheetId ?? sheets[0]._id))); } };
        },
      }; } };
      throw new Error(`Unexpected import: ${name}`);
    },
  });
  return { calls, run: async (args = {}, context = {}) => JSON.parse(JSON.stringify(await exports.default(null, {
    workbookId, ...args,
  }, context))) };
}

test('class years include all participants independently of birth date and preserve age statistics', async () => {
  const f = fixture([
    { data: { classYear: '1', birthDate: '2012-05-12' } },
    { data: { classYear: '2', birthDate: '2010-05-12' } },
    { data: { classYear: '2' } },
    { data: { classYear: '5', birthDate: 'invalid' } },
    { data: { classYear: ' 3 ', birthDate: '2012-05-12' } },
    { data: { birthDate: '2012-05-12' } },
    { data: { classYear: '6' } },
    { data: { classYear: '2x' } },
  ]);
  const [report] = await f.run();
  assert.deepEqual(report.items, [{ age: 14, rows: 3 }, { age: 16, rows: 1 }]);
  assert.equal(report.totalRows, 8);
  assert.equal(report.unknownAgeRows, 4);
  assert.equal(report.items.reduce((sum, item) => sum + item.rows, report.unknownAgeRows), report.totalRows);
  assert.equal(report.mean, 14.5);
  assert.equal(report.variance, 0.75);
  assert.deepEqual(report.classYearItems, [1, 2, 3, 4, 5].map((classYear, i) => ({ classYear, rows: [1, 2, 1, 0, 1][i] })));
  assert.equal(report.unknownClassYearRows, 3);
  assert.equal(report.classYearItems.reduce((sum, item) => sum + item.rows, report.unknownClassYearRows), 8);
});

test('birth dates stored as gg/mm/aaaa give the age at the contest year, whatever the day', async () => {
  const rows = [
    { data: { classYear: '1', birthDate: '25/05/2011' } }, // day > 12: an invalid date for new Date()
    { data: { classYear: '1', birthDate: '05/12/2011' } },
    { data: { classYear: '1', birthDate: '31/12/2010' } },
    { data: { classYear: '1', birthDate: '' } },
  ];
  const [report] = await fixture(rows, undefined, false, { contest_year: '2025' }).run();
  assert.deepEqual(report.items, [{ age: 14, rows: 2 }, { age: 15, rows: 1 }]);
  assert.equal(report.unknownAgeRows, 1);
  // Without the contest year the current year (2026 in the fixture) is used.
  const [current] = await fixture(rows).run();
  assert.deepEqual(current.items, [{ age: 15, rows: 2 }, { age: 16, rows: 1 }]);
});

test('schema, district and state selections restrict both distributions through the real sheet filter', async () => {
  const sheets = [
    { _id: new ObjectId(), schema: 'archimede_biennio', commonData: { Distretto: 'Pisa' }, closed: false },
    { _id: new ObjectId(), schema: 'archimede_biennio', commonData: { Distretto: 'Pisa' }, closed: true },
    { _id: new ObjectId(), schema: 'archimede_biennio', commonData: { Distretto: 'Lucca' }, closed: true },
    { _id: new ObjectId(), schema: 'archimede_triennio', commonData: { Distretto: 'Pisa' }, closed: true },
  ];
  const f = fixture(sheets.map(sheet => ({ sheetId: sheet._id, data: { classYear: '2', birthDate: '2012-05-12' } })), sheets, true);
  const context = { user: { isAdmin: true } };
  const scenarios = [
    [{}, 4],
    [{ schema: 'archimede_biennio' }, 3],
    [{ commonData: { Distretto: 'Pisa' } }, 3],
    [{ state: 'open' }, 1],
    [{ state: 'closed_not_locked' }, 3],
    [{ schema: 'archimede_biennio', commonData: { Distretto: 'Pisa' }, state: 'closed_not_locked' }, 1],
    [{ schema: 'archimede_biennio', commonData: { Distretto: 'Pisa' }, state: 'locked' }, 0],
  ];
  for (const [filters, expected] of scenarios) {
    const reports = await f.run(filters, context);
    assert.equal(reports.reduce((sum, report) => sum + report.totalRows, 0), expected, JSON.stringify(filters));
    assert.equal(reports.reduce((sum, report) => sum + report.classYearItems.reduce((n, item) => n + item.rows, report.unknownClassYearRows), 0), expected, JSON.stringify(filters));
  }
});

test('empty reports contain zero counts and missing or malformed years are counted as unknown', async () => {
  const [empty] = await fixture([]).run();
  assert.equal(empty.totalRows, 0);
  assert.equal(empty.mean, null);
  assert.equal(empty.unknownClassYearRows, 0);
  assert.equal(empty.unknownAgeRows, 0);
  assert.ok(empty.classYearItems.every(item => item.rows === 0));
  const [unknown] = await fixture([{}, { data: {} }, ...['', '0', '6', '1.0', '2abc'].map(classYear => ({ data: { classYear } }))]).run();
  assert.equal(unknown.unknownClassYearRows, 7);
  assert.equal(unknown.unknownAgeRows, 7);
  assert.equal(unknown.totalRows, 7);
  assert.equal(unknown.mean, null);
  assert.equal(unknown.variance, null);
  assert.ok(unknown.classYearItems.every(item => item.rows === 0));
});

test('age and class year distributions use the same authorized sheet filters and stay separated by schema', async () => {
  const first = { _id: new ObjectId(), schema: 'archimede_biennio' };
  const second = { _id: new ObjectId(), schema: 'archimede_triennio' };
  const ignored = { _id: new ObjectId(), schema: 'other' };
  const f = fixture([
    { sheetId: first._id, data: { classYear: '1' } },
    { sheetId: second._id, data: { classYear: '4' } },
    { sheetId: ignored._id, data: { classYear: '1' } },
    { sheetId: new ObjectId(), data: { classYear: '1' } },
  ], [first, second, ignored]);
  const context = { user_id: new ObjectId() };
  const commonData = { Distretto: 'Test' };
  const workbookId = new ObjectId();
  const reports = await f.run({ workbookId, schema: 'archimede_biennio', commonData, state: 'closed' }, context);
  assert.equal(String(f.calls[0][0]), String(workbookId));
  assert.equal(f.calls[0][1], 'archimede_biennio');
  assert.ok(f.calls[0][2] === commonData);
  assert.equal(f.calls[0][3], 'closed');
  assert.ok(f.calls[0][4] === context);
  assert.equal(reports.length, 2);
  assert.equal(reports[0].classYearItems[0].rows, 1);
  assert.equal(reports[1].classYearItems[0].rows, 0);
  assert.equal(reports[1].classYearItems[3].rows, 1);
});

const reportSeries = loadTs('app/lib/reportSeries.ts');

// Monta la pagina dei partecipanti con un report per serie.
function renderParticipants(seriesFilters, seriesReports, sheets = []) {
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const charts = [];
  const queried = [];
  const exports = {};
  const code = ts.transpileModule(readFileSync(path.join(__dirname, '../app/components/WorkbookAgeDistribution.tsx'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const sheetsFilter = loadTs('app/components/SheetsFilter.tsx', {
    '../graphql/generated': {}, '../lib/schema': { schemas: {} }, '../lib/util': {}, '../lib/schoolCode': schoolCode,
    '../lib/rowCounters': rowCounters, '../lib/reportSeries': reportSeries,
  });
  vm.runInNewContext(code, { exports, require(name) {
    if (name === 'react' || name === 'react/jsx-runtime') return require(name);
    if (name === '@apollo/client') return { gql: () => ({}) };
    if (name === 'chart.js') return { Chart: { register() {} } };
    if (name === 'react-chartjs-2') return { Chart: props => { charts.push(props); return null; } };
    if (name === '../graphql/generated') return {
      useGetSheetsQuery: () => ({ data: { sheets }, refetch() {} }),
      GetWorkbookAgeDistributionReportDocument: {},
    };
    if (name === './useSeriesReports') return { useSeriesReports(_document, variablesList) {
      queried.push(...variablesList);
      return { data: seriesReports.map(reports => ({ workbookAgeDistributionReport: reports })), refetch() {} };
    } };
    if (name === './SheetsFilter') return {
      default: () => null,
      filterSheets: sheetsFilter.filterSheets,
      reportFilterVariables: sheetsFilter.reportFilterVariables,
    };
    if (name === './SheetsFilterQuery') return { useSheetsFilterWithQuerystring: () => ({
      filterState: seriesFilters[0],
      seriesControls: { series: seriesFilters, addSeries() {}, removeSeries() {} },
    }) };
    if (name === './useWorkbookUpdated') return { useWorkbookReportUpdated() {} };
    if (name === '../lib/schema') return { schemas: { archimede_biennio: { header: 'Biennio' } } };
    if (name === '../lib/schoolCode') return schoolCode;
    if (name === '../lib/schoolsByIndirizzo') return loadTs('app/lib/schoolsByIndirizzo.ts', { './schoolCode': schoolCode });
    if (name === '../lib/reportSeries') return reportSeries;
    if (name === './Error' || name === './Loading') return { default: () => null };
    throw new Error(`Unexpected import: ${name}`);
  } });
  const markup = renderToStaticMarkup(React.createElement(exports.default, { workbookId: new ObjectId() }));
  return { markup, charts, queried };
}

const emptyFilter = { schemaFilter: '', distrettoFilter: '', statoFilter: '', macroareaFilter: '', indirizzoFilter: '', classYearFilter: '', provaFilter: '' };

test('the statistics page renders both charts with separate labels and counts', async () => {
  const reports = await fixture([
    { data: { birthDate: '2012-05-12', classYear: '1' } },
    { data: { classYear: '2' } },
    { data: {} },
  ]).run();
  const { markup, charts, queried } = renderParticipants([
    { ...emptyFilter, schemaFilter: 'archimede_biennio', distrettoFilter: 'Pisa', statoFilter: 'closed_not_locked' },
  ], [reports]);
  assert.match(markup, /Scuole e alunni per indirizzo/);
  assert.match(markup, /Distribuzione per età/);
  assert.match(markup, /Distribuzione per anno di corso/);
  assert.equal(charts.length, 2);
  assert.deepEqual(Array.from(charts[0].data.labels), ['14', 'Età non indicata']);
  assert.deepEqual(Array.from(charts[0].data.datasets[0].data), [1, 2]);
  assert.deepEqual(Array.from(charts[1].data.labels), ['1°', '2°', '3°', '4°', '5°', 'Non indicato']);
  assert.deepEqual(Array.from(charts[1].data.datasets[0].data), [1, 1, 0, 0, 0, 1]);
  assert.equal(charts[1].options.scales.x.title.text, 'Anno di corso');
  assert.equal((markup.match(/Totale studenti: 3/g) ?? []).length, 2);
  assert.equal(charts[0].data.datasets[0].data.reduce((sum, count) => sum + count, 0), 3);
  assert.equal(charts[1].data.datasets[0].data.reduce((sum, count) => sum + count, 0), 3);
  assert.equal(queried.length, 1);
  assert.equal(queried[0].schema, 'archimede_biennio');
  assert.equal(queried[0].commonData.Distretto, 'Pisa');
  assert.equal(queried[0].state, 'closed_not_locked');
});

test('with two series the statistics page compares percentages and schools per series', () => {
  const report = (items, extra = {}) => ({
    schema: 'archimede_biennio', items, totalRows: items.reduce((sum, i) => sum + i.rows, 0), mean: 15, variance: 1,
    classYearItems: [], unknownClassYearRows: 0, unknownAgeRows: 0, ...extra,
  });
  const sheets = [
    { name: 'a', schema: 'archimede_biennio', nValidRows: 3, commonData: { Distretto: 'Pisa', Codice_meccanografico: 'PIPS01000X' } },
    { name: 'b', schema: 'archimede_biennio', nValidRows: 5, commonData: { Distretto: 'Lucca', Codice_meccanografico: 'LUTF01000X' } },
  ];
  const { markup, charts, queried } = renderParticipants([
    { ...emptyFilter, distrettoFilter: 'Pisa', classYearFilter: '2' },
    { ...emptyFilter },
  ], [[report([{ age: 14, rows: 1 }, { age: 15, rows: 3 }])], [report([{ age: 15, rows: 2 }, { age: 16, rows: 2 }])]], sheets);
  assert.equal(queried.length, 2);
  assert.equal(queried[0].commonData.Distretto, 'Pisa');
  assert.equal(queried[1].commonData, null);
  // L'anno di corso non vale in questo report: non entra nell'etichetta.
  // Il primo grafico è la ripartizione per indirizzo, poi l'età; senza anni di
  // corso nei dati il loro grafico lascia il posto a «Nessun dato disponibile».
  assert.equal(charts.length, 2);
  assert.deepEqual(Array.from(charts[0].data.labels), ['LS', 'TP']);
  assert.deepEqual(Array.from(charts[0].data.datasets, d => d.label), ['Pisa', 'Tutti']);
  assert.deepEqual(Array.from(charts[0].data.datasets[0].data), [100, 0]);
  assert.deepEqual(Array.from(charts[0].data.datasets[1].data), [37.5, 62.5]);
  assert.deepEqual(Array.from(charts[1].data.labels), ['14', '15', '16']);
  assert.deepEqual(Array.from(charts[1].data.datasets[0].data), [25, 75, 0]);
  assert.deepEqual(Array.from(charts[1].data.datasets[1].data), [0, 50, 50]);
  // Una riga per serie: Pisa 1 scuola e 3 alunni, tutti 2 scuole e 8 alunni.
  assert.match(markup, /Pisa<\/td><td class="text-right">1<\/td><td class="text-right">3<\/td><td class="text-right">0<\/td><td class="text-right">3<\/td>/);
  assert.match(markup, /Tutti<\/td><td class="text-right">2<\/td><td class="text-right">8<\/td><td class="text-right">0<\/td><td class="text-right">8<\/td>/);
});
