const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const { JSDOM } = require('jsdom');
const { ObjectId } = require('bson');

function setup(t, view, query) {
  const dom = new JSDOM('<div id="root"></div>');
  const globals = { window: dom.window, document: dom.window.document, IS_REACT_ACT_ENVIRONMENT: true };
  const descriptors = Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]);
  for (const [key, value] of Object.entries(globals)) {
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  }
  const { createRoot } = require('react-dom/client');
  const root = createRoot(document.getElementById('root'));
  t.after(() => {
    React.act(() => root.unmount());
    dom.window.close();
    for (const [key, descriptor] of descriptors) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
    }
  });

  t.mock.timers.enable({ apis: ['setTimeout'] });
  const calls = [];
  let subscription;
  const gql = () => ({});
  const apollo = { gql, useSubscription(_query, options) {
    React.useEffect(() => {
      subscription = options;
      return () => { subscription = undefined; };
    }, [options]);
  } };
  function load(file, dependencies) {
    const filename = resolve(__dirname, '../app/components', file);
    const source = ts.transpileModule(readFileSync(filename, 'utf8'), { compilerOptions: {
      module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX,
    } }).outputText;
    const exports = {};
    vm.runInNewContext(source, { exports, setTimeout, clearTimeout, require(name) {
      if (name === 'react' || name === 'react/jsx-runtime') return require(name);
      if (name in dependencies) return dependencies[name];
      return {}; // Charts and other display-only modules are not rendered by this fixture.
    } }, { filename });
    return exports;
  }
  const hooks = load('useWorkbookUpdated.ts', { '@apollo/client': apollo });
  const result = (type, workbookId) => ({
    loading: true,
    refetch: () => { calls.push([type, workbookId.toHexString()]); },
  });
  const { default: View } = load(view + '.tsx', {
    '@apollo/client': apollo,
    'graphql-tag': { gql },
    'chart.js': { Chart: { register() {} } },
    './useWorkbookUpdated': hooks,
    '../graphql/generated': {
      useGetSheetsQuery: ({ variables }) => result('sheets', variables.workbookId),
      useGetWorkbookRankingReportLazyQuery: () => [() => {}],
      ...(query ? { [query]: ({ variables }) => result('report', variables.workbookId) } : {}),
    },
    './useSeriesReports': { useSeriesReports: (_document, variablesList) => result('report', variablesList[0].workbookId) },
    './SheetsFilterQuery': { useSheetsFilterWithQuerystring: () => ({
      filterState: { schemaFilter: 'archimede_biennio' },
      seriesControls: { series: [{ schemaFilter: 'archimede_biennio' }] },
    }) },
    './SheetsFilter': { filterSheets: (_state, sheets) => sheets, reportFilterVariables: () => ({}), reportRowFilterVariables: () => ({}) },
    '../lib/reportSeries': { groupBySchema: () => [], seriesLabels: () => [], seriesColor: () => '' },
    './Loading': { default: () => null },
  });
  return {
    render: workbookId => React.act(() => root.render(workbookId ? React.createElement(View, { workbookId }) : null)),
    signal: () => subscription.onData(),
    advance: ms => t.mock.timers.tick(ms),
    take: () => calls.splice(0),
  };
}

const views = [
  ['WorkbookRanking', 'useGetWorkbookRankingReportQuery'],
  ['WorkbookDistribution', 'useGetWorkbookDistributionReportQuery'],
  ['WorkbookExerciseDistribution', 'useGetWorkbookExerciseReportQuery'],
  ['WorkbookAgeDistribution', 'useGetWorkbookAgeDistributionReportQuery'],
  ['WorkbookTimeDistribution', 'useGetWorkbookTimeDistributionReportQuery'],
];

for (const [view, query] of views) test(`${view}: refreshes during a burst and after its final event`, t => {
  const f = setup(t, view, query);
  const id = new ObjectId();
  const expected = [['sheets', id.toHexString()], ['report', id.toHexString()]];
  f.render(id);
  f.advance(60_000);
  assert.deepEqual(f.take(), []); // An idle report does not poll.
  f.signal();
  for (let i = 1; i < 60; i++) {
    f.advance(400); // Faster than the old 500 ms debounce.
    assert.deepEqual(f.take(), i === 25 || i === 50 ? expected : []);
    f.signal();
  }
  f.advance(6_399);
  assert.deepEqual(f.take(), []);
  f.advance(1);
  assert.deepEqual(f.take(), expected);
  f.advance(60_000);
  assert.deepEqual(f.take(), []);
});

test('WorkbookSheets keeps refreshing 500 ms after the last signal', t => {
  const f = setup(t, 'WorkbookSheets');
  const id = new ObjectId();
  f.render(id);
  f.signal();
  f.advance(400);
  f.signal();
  f.advance(499);
  assert.deepEqual(f.take(), []);
  f.advance(1);
  assert.deepEqual(f.take(), [['sheets', id.toHexString()]]);
});

test('a pending report refresh follows the current view and is cancelled on navigation', t => {
  const f = setup(t, ...views[0]);
  const first = new ObjectId();
  f.render(first);
  f.signal();
  f.advance(1000);
  f.render(new ObjectId(first.toHexString()));
  f.advance(9_000);
  assert.deepEqual(f.take(), [['sheets', first.toHexString()], ['report', first.toHexString()]]);
  f.signal();
  f.advance(1000);
  const second = new ObjectId();
  f.render(second);
  f.signal();
  f.advance(9_000);
  assert.deepEqual(f.take(), []);
  f.advance(1000);
  assert.deepEqual(f.take(), [['sheets', second.toHexString()], ['report', second.toHexString()]]);
  f.signal();
  f.render(null);
  f.advance(10_000);
  assert.deepEqual(f.take(), []);
});
