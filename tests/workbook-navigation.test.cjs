const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const { act } = React;
const { JSDOM } = require('jsdom');

async function fixture(t, query = '') {
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost/workbook/test' });
  const previous = new Map();
  for (const [key, value] of Object.entries({ window: dom.window, document: dom.window.document, navigator: dom.window.navigator, IS_REACT_ACT_ENVIRONMENT: true })) {
    previous.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  }
  const { createRoot } = require('react-dom/client');
  const pathname = '/workbook/test';
  let params = new URLSearchParams(query), pending, controls;
  const replacements = [];
  const router = { replace(url) { replacements.push(url); pending = url; } };
  const breadcrumbs = { setBreadcrumbs() {} };
  const data = { workbook: { name: 'Test' }, me: { isAdmin: true }, sheets: [] };
  const modules = new Map();
  function load(file) {
    if (modules.has(file)) return modules.get(file);
    const exports = {};
    modules.set(file, exports);
    const source = ts.transpileModule(readFileSync(path.join(__dirname, '..', file), 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    vm.runInNewContext(source, { exports, URLSearchParams, setTimeout, clearTimeout, require(name) {
      if (name === 'react' || name === 'react/jsx-runtime') return require(name);
      if (name === 'next/navigation') return { useRouter: () => router, useSearchParams: () => params, usePathname: () => pathname };
      if (name === '@apollo/client') return { gql: () => ({}) };
      if (name === '../graphql/generated') return { useGetWorkbookQuery: () => ({ data }) };
      if (name.endsWith('/BreadcrumbsProvider')) return { useBreadcrumbs: () => breadcrumbs };
      if (name.includes('Workbook')) return { default: function Tab() {
        controls = load('app/components/SheetsFilterQuery.ts').useSheetsFilterWithQuerystring();
        return React.createElement('div', { 'data-tab': name });
      } };
      if (name.endsWith('/Error') || name.endsWith('/Loading')) return { default: () => null };
      throw new Error(`Unexpected import: ${name}`);
    } });
    return exports;
  }
  const Workbook = load('app/components/Workbook.tsx').default;
  const container = document.getElementById('root');
  let root = createRoot(container);
  async function render() { await act(async () => root.render(React.createElement(Workbook, { workbookId: 'test' }))); }
  async function flush() {
    let count = 0;
    while (pending !== undefined) {
      if (++count > 10) throw new Error('URL synchronization loop');
      params = new URL(pending, dom.window.location.origin).searchParams;
      pending = undefined;
      await render();
    }
  }
  await render();
  t.after(async () => {
    await act(async () => root.unmount());
    dom.window.close();
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  return {
    replacements,
    params: () => params,
    active: () => container.querySelector('.tab-button-active')?.textContent.trim(),
    async click(label) {
      const button = [...container.querySelectorAll('button')].find(button => button.textContent.trim() === label);
      assert.ok(button, label);
      await act(async () => button.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })));
      await flush();
    },
    async reload() {
      await act(async () => root.unmount());
      root = createRoot(container);
      await render();
      await flush();
    },
    async navigate(query) { params = new URLSearchParams(query); await render(); await flush(); },
    async change(run) { await act(async () => run(controls)); await flush(); },
    async settle() { await act(async () => new Promise(resolve => setTimeout(resolve, 400))); await flush(); },
    controls: () => controls,
  };
}

test('selecting age and class year updates the URL and survives reload without filter mount overwriting it', async t => {
  const f = await fixture(t, 'distrettoFilter=Pisa&statoFilter=locked');
  assert.equal(f.replacements.length, 0);
  await f.click('Partecipanti');
  assert.equal(f.params().get('tab'), 'età');
  assert.equal(f.params().get('distrettoFilter'), 'Pisa');
  assert.equal(f.params().get('statoFilter'), 'locked');
  assert.equal(f.active(), 'Partecipanti');
  await f.reload();
  assert.equal(f.active(), 'Partecipanti');
  assert.equal(f.params().get('tab'), 'età');
});

test('filters, column filters and sorting preserve the selected tab and reset correctly from URL navigation', async t => {
  const f = await fixture(t, 'tab=et%C3%A0&schemaFilter=archimede_biennio');
  assert.equal(f.replacements.length, 0);
  await f.change(({ filterState }) => filterState.setDistrettoFilter('Pisa'));
  await f.change(({ filterState }) => filterState.setStatoFilter('locked'));
  // Keystrokes update the filter immediately; the URL follows after a debounce.
  const before = f.replacements.length;
  for (const char of 'Test') await f.change(({ setColumnFilters }) => setColumnFilters(previous => ({ ...previous, name: (previous.name ?? '') + char })));
  assert.equal(f.controls().columnFilters.name, 'Test');
  assert.equal(f.replacements.length, before);
  await f.settle();
  assert.equal(f.replacements.length, before + 1);
  assert.equal(f.controls().columnFilters.name, 'Test');
  await f.change(({ setSort }) => setSort(() => ({ field: 'name', direction: -1 })));
  assert.equal(f.params().get('tab'), 'età');
  assert.equal(f.params().get('schemaFilter'), 'archimede_biennio');
  assert.equal(f.params().get('columnFilter_name'), 'Test');
  assert.equal(f.params().get('sortDirection'), '-1');
  await f.change(({ filterState }) => filterState.setDistrettoFilter(''));
  assert.equal(f.params().has('distrettoFilter'), false);
  await f.navigate('tab=esercizi');
  assert.equal(f.active(), 'Distribuzione Quesiti');
  assert.equal(f.controls().filterState.statoFilter, '');
  assert.equal(f.controls().sort, null);
  assert.equal(Object.keys(f.controls().columnFilters).length, 0);
  await f.click('Fogli');
  assert.equal(f.params().has('tab'), false);
  await f.reload();
  assert.equal(f.active(), 'Fogli');
});

test('report series: a new series copies the first, removing one renumbers the next and a reload keeps them', async t => {
  const f = await fixture(t, 'tab=distribuzione&schemaFilter=archimede_biennio&distrettoFilter=Pisa&classYearFilter=2');
  assert.equal(f.controls().seriesControls.series.length, 1);
  await f.change(({ seriesControls }) => seriesControls.addSeries());
  assert.equal(f.params().get('series'), '2');
  assert.equal(f.params().get('s2_distrettoFilter'), 'Pisa');
  assert.equal(f.params().get('s2_classYearFilter'), '2');
  // Schema e prova sono comuni: niente parametri per serie.
  assert.equal(f.params().has('s2_schemaFilter'), false);
  await f.change(({ seriesControls }) => seriesControls.series[1].setDistrettoFilter('Lucca'));
  await f.change(({ seriesControls }) => seriesControls.addSeries());
  await f.change(({ seriesControls }) => seriesControls.series[2].setClassYearFilter(''));
  await f.change(({ seriesControls }) => seriesControls.series[2].setSchemaFilter('archimede_triennio'));
  assert.equal(f.params().get('schemaFilter'), 'archimede_triennio');
  let series = f.controls().seriesControls.series;
  assert.deepEqual(Array.from(series, s => [s.distrettoFilter, s.classYearFilter, s.schemaFilter]), [
    ['Pisa', '2', 'archimede_triennio'], ['Lucca', '2', 'archimede_triennio'], ['Pisa', '', 'archimede_triennio'],
  ]);
  await f.change(({ seriesControls }) => seriesControls.removeSeries(1));
  series = f.controls().seriesControls.series;
  assert.deepEqual(Array.from(series, s => [s.distrettoFilter, s.classYearFilter]), [['Pisa', '2'], ['Pisa', '']]);
  assert.equal(f.params().has('s3_distrettoFilter'), false);
  assert.equal(f.params().get('s2_classYearFilter'), null);
  await f.reload();
  assert.equal(f.controls().seriesControls.series.length, 2);
  // Togliendo la prima serie, la seconda passa ai parametri senza prefisso.
  await f.change(({ seriesControls }) => seriesControls.removeSeries(0));
  assert.equal(f.params().has('series'), false);
  assert.equal(f.params().has('s2_distrettoFilter'), false);
  assert.equal(f.params().get('distrettoFilter'), 'Pisa');
  assert.equal(f.params().has('classYearFilter'), false);
  assert.equal(f.controls().filterState.classYearFilter, '');
  // L'ultima serie rimasta non si toglie.
  await f.change(({ seriesControls }) => seriesControls.removeSeries(0));
  assert.equal(f.controls().filterState.distrettoFilter, 'Pisa');
});
