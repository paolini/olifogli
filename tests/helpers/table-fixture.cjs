const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const { act } = React;
const { JSDOM } = require('jsdom');
const { ObjectId } = require('mongodb');

const compiled = new Map();

// Mount the real table/cells. Only network hooks and unrelated toolbar/header UI
// are replaced; React state, effects, DOM focus and event bubbling are real.
async function mountTable(t, { edit = true, standardAnswers = false, synced = false, adminEditMode = false, deferPatches = false, deferAdds = false,
  dateOptions = { expectedMinAge: 10, expectedMaxAge: 16 }, competition = false, suggestions = false, correctedAnswers = false } = {}) {
  const alerts = [];
  const dom = new JSDOM('<!doctype html><div id="root"></div>', { url: 'https://table.invalid' });
  const saved = new Map();
  for (const [key, value] of Object.entries({
    window: dom.window, document: dom.window.document, navigator: dom.window.navigator,
    HTMLElement: dom.window.HTMLElement, HTMLInputElement: dom.window.HTMLInputElement,
    IS_REACT_ACT_ENVIRONMENT: true,
  })) {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  }
  // React DOM must see a document when it initializes its input event support.
  const { createRoot } = require('react-dom/client');
  const cache = new Map();
  const timers = [];
  const intervals = new Map();
  let intervalId = 0;
  const patches = [];
  const created = [];
  const pendingPatches = [];
  const pendingAdds = [];
  // Set a message to make the next patch/add reject, as Apollo does on GraphQL errors.
  const failures = { patch: null, add: null };
  // Recorded cache.modify calls; each is applied to a fake cached rows list.
  const cacheModifications = [];
  const context = { contest_year: 2026, absent: () => false,
    permutation_object: { correct: { '2': 'AB' + 'A'.repeat(14) }, questions: { '1': Array.from({ length: 16 }, (_, i) => i + 1) }, answers: { '1': 'ABCDE' },
      points: { correct: 5, wrong: 0, empty: 1, invalid: 0 } } };
  let schema;
  const rows = [0, 1].map(index => ({
    _id: new ObjectId(), data: { name: `Name${index}`, surname: `Surname${index}`, birthDate: '12/05/2012', variante: '211', r01: 'A', r02: 'B', score: '10' },
    updatedOn: new Date('2026-01-01'), createdOn: new Date('2026-01-01'), error: '', anomalies: 0,
    ...(synced ? { olimanager: { participantId: 'synthetic-participant' } } : {}),
  }));
  const response = { loading: false, reset() {} };
  const serverRows = new Map(rows.map(row => [row._id.toString(), row]));
  const mutations = {
    usePatchRowMutation: () => [async ({ variables }) => {
      patches.push(variables);
      if (failures.patch) { const message = failures.patch; failures.patch = null; throw new Error(message); }
      const row = serverRows.get(variables._id.toString());
      const merged = { ...row.data, ...variables.data };
      const result = { data: { patchRow: { ...row, updatedOn: new Date(row.updatedOn.getTime() + 1), ...(competition
        ? schema.computeDerivedData(schema.clean(merged), context) : { data: merged }) } } };
      serverRows.set(variables._id.toString(), result.data.patchRow);
      if (deferPatches) return new Promise(resolve => pendingPatches.push(() => resolve(result)));
      return result;
    }, response],
    useAddRowMutation: () => [async ({ variables }) => {
      if (failures.add) { const message = failures.add; failures.add = null; throw new Error(message); }
      const row = { _id: new ObjectId(), data: variables.data, updatedOn: new Date(), error: '', anomalies: 0 };
      created.push(row);
      serverRows.set(row._id.toString(), row);
      if (deferAdds) return new Promise(resolve => pendingAdds.push(() => resolve({ data: { addRow: row } })));
      return { data: { addRow: row } };
    }, response],
    useDeleteRowMutation: () => [async () => { throw new Error('Unexpected row deletion'); }, response],
  };
  const hidden = { __esModule: true, default: () => null };
  function load(relative) {
    if (cache.has(relative)) return cache.get(relative);
    if (!compiled.has(relative)) compiled.set(relative, ts.transpileModule(readFileSync(path.resolve(__dirname, '../..', relative), 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    }).outputText);
    const exports = {};
    cache.set(relative, exports);
    vm.runInNewContext(compiled.get(relative), {
      exports, console, document: dom.window.document, HTMLInputElement: dom.window.HTMLInputElement,
      // Run scheduled cursor/advance actions explicitly, after the React update.
      setTimeout(fn) { timers.push(fn); return timers.length; }, clearTimeout() {},
      setInterval(run) { intervals.set(++intervalId, run); return intervalId; },
      clearInterval(id) { intervals.delete(id); },
      // Alerts are recorded; a test that expects none checks `alerts`.
      alert(message) { alerts.push(message); },
      require(id) {
        if (id === '@/app/graphql/generated') return mutations;
        if (id === '../lib/schema') return { schemas: { test: schema } };
        if (id === '@/app/components/Ordering') return {};
        if (id === '../lib/logging') return { logDiagnostic() {} };
        if (id === '../lib/useProfile') return { __esModule: true, default: () => ({ isAdmin: true }) };
        if (id === './Error' || id === './TableActions' || id === './TableHeader') return hidden;
        if (id === './Button') return { __esModule: true, default: props => React.createElement('button', props) };
        if (id === '../lib/util') return { pluralize: (count, one, many) => `${count} ${count === 1 ? one : many}`,
          myTimestamp: value => String(value) };
        if (id === 'lucide-react') return new Proxy({}, { get: () => () => null });
        if (id === '@apollo/client') return { gql: () => ({}), useMutation: () => [async () => ({})],
          useApolloClient: () => ({ cache: { modify: options => cacheModifications.push(options) } }) };
        if (['react', 'react/jsx-runtime'].includes(id)) return require(id);
        if (id.startsWith('.')) {
          const base = path.posix.normalize(path.posix.join(path.posix.dirname(relative), id));
          const resolved = ['.ts', '.tsx'].map(extension => base + extension)
            .find(file => existsSync(path.resolve(__dirname, '../..', file)));
          if (resolved) return load(resolved);
        }
        throw new Error(`Unexpected dependency: ${id}`);
      },
    }, { filename: relative });
    return exports;
  }
  const { Field, DateField, ChoiceAnswerField, VariantField } = load('app/lib/schema/fields.ts');
  schema = {
    fields: [new Field('name'), new Field('surname'), new DateField('birthDate', dateOptions),
      new ChoiceAnswerField('r01', {}), new Field('hidden', { hidden: true }),
      new Field('score', { editable: false }), new ChoiceAnswerField('r02', {})],
    displayValidationContext: () => context,
    affectsScore: () => false,
  };
  if (suggestions) {
    schema.fields.splice(3, 0, new Field('classYear', { suggestPreviousValue: true }), new Field('classSection', { suggestPreviousValue: true }));
    rows.forEach((row, index) => Object.assign(row.data, { classYear: `${index + 2}`, classSection: index ? 'B' : 'A' }));
  }
  if (competition) {
    const Competition = load('app/lib/schema/Competition.ts').default;
    const extra = Array.from({ length: 14 }, (_, i) => `r${String(i + 3).padStart(2, '0')}`);
    for (const row of rows) Object.assign(row.data, Object.fromEntries(extra.map(name => [name, 'A'])), { score: '80' });
    schema = new Competition('test', 'Test', [...schema.fields, ...extra.map(name => new ChoiceAnswerField(name, {})), new VariantField('variante', {})]);
    schema.displayValidationContext = () => context;
    if (correctedAnswers) {
      for (const row of rows) Object.assign(row, schema.computeDerivedData(schema.clean(row.data), context));
    }
  }
  const Table = load('app/components/Table.tsx').default;
  const sheetId = new ObjectId();
  const container = dom.window.document.getElementById('root');
  const root = createRoot(container);
  t.after(async () => {
    // A test that expects alerts empties `alerts` after checking them.
    if (alerts.length) throw new Error(`Unexpected alert: ${alerts.join(' | ')}`);
    await act(async () => root.unmount());
    dom.window.close();
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  const props = {
    edit, standardAnswers, rows, sheet: { _id: sheetId, schema: 'test', workbook: { commonData: {} } },
    csvDownload() {}, setCsvImport() {}, adminEditMode,
  };
  await act(async () => root.render(React.createElement(Table, props)));

  function cell(field, row = 0) { return container.querySelectorAll('tbody > tr')[row].querySelector(`td.field-${field}`); }
  async function click(target) { await act(async () => target.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }))); }
  async function key(key, options = {}) {
    const event = new dom.window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options });
    await act(async () => dom.window.document.activeElement.dispatchEvent(event));
    return event;
  }
  async function change(value) {
    const target = dom.window.document.activeElement;
    await act(async () => {
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value').set.call(target, value);
      target.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    });
  }
  async function flushTimers() {
    let count = 0;
    while (timers.length) {
      if (++count > 20) throw new Error('Unexpected timer loop');
      const pending = timers.splice(0);
      await act(async () => { for (const run of pending) run(); });
    }
  }
  async function resolvePatch() { await act(async () => pendingPatches.shift()()); }
  async function resolveAdd() { await act(async () => pendingAdds.shift()()); }
  async function receiveSavedRows() {
    // Apollo can publish a mutation's normalized rows before its promise settles.
    await act(async () => root.render(React.createElement(Table, { ...props, rows: [...serverRows.values()] })));
  }
  // Another user (or tab) saves the given row (initial or created).
  async function receiveExternalChange(row, data) {
    const id = row._id.toString();
    const current = serverRows.get(id);
    serverRows.set(id, { ...current, data: { ...current.data, ...data }, updatedOn: new Date(current.updatedOn.getTime() + 1000) });
    await receiveSavedRows();
  }
  async function autosave() { await act(async () => { for (const run of [...intervals.values()]) run(); }); }
  async function blur() { await act(async () => dom.window.document.activeElement.blur()); }
  // Applies the recorded modifiers to a cached `rows` list of the given sheet.
  function cachedRows(initial, id = sheetId) {
    let value = initial.map(_id => ({ __ref: `Row:${_id}` }));
    for (const { fields } of cacheModifications) value = fields.rows(value, {
      storeFieldName: `rows({"sheetId":"${id}"})`,
      readField: (name, ref) => ref.__ref.slice('Row:'.length),
      toReference: ({ __typename, _id }) => ({ __ref: `${__typename}:${_id}` }),
    });
    return Array.from(value, ref => ref.__ref.slice('Row:'.length));
  }
  return { cell, click, key, change, flushTimers, resolvePatch, resolveAdd, receiveSavedRows, receiveExternalChange, autosave, blur, patches, created, schema, context, failures, cachedRows, alerts,
    lineCount: () => container.querySelectorAll('tbody > tr:not(.error):not(.hide-print)').length,
    rowError: () => [...container.querySelectorAll('tbody > tr.error')].map(row => row.textContent).join('\n'),
    error: () => container.querySelector('[role="alert"]')?.textContent ?? '',
    warning: () => container.querySelector('[role="status"].cell-warning')?.textContent ?? '',
    newRow: () => click(container.querySelector('tbody button')),
    active: () => dom.window.document.activeElement,
    input: () => container.querySelector('td.focus input'),
    focusCell: () => container.querySelector('td.focus'),
  };
}

module.exports = { mountTable };
