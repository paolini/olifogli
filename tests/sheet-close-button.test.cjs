const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

function load(file, requireModule) {
  const source = readFileSync(path.join(__dirname, '..', file), 'utf8');
  const exports = {};
  vm.runInNewContext(ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText, { exports, require: requireModule });
  return exports;
}

const counters = load('app/lib/rowCounters.ts', require);
const mutation = () => [async () => {}, { loading: false }];
const stubs = {
  react: React,
  'react/jsx-runtime': require('react/jsx-runtime'),
  '@apollo/client': { gql: () => ({}), useMutation: mutation },
  'next/navigation': { useRouter: () => ({}) },
  './Button': { __esModule: true, default: ({ children, disabled }) => React.createElement('button', { disabled }, children) },
  '@/app/graphql/generated': { useDeleteSheetMutation: mutation, useRenameSheetMutation: mutation },
  '../lib/util': { pluralize: (n, one, many) => `${n} ${n === 1 ? one : many}`, myTimestamp: String },
  '../lib/schema': { schemas: { test: { fields: [], customized_common_data: () => ({ tabular: [], cards: [] }) } } },
  '../lib/schema/fields': { AnswerField: class {}, DateField: class {} },
  '../lib/olimanagerVenueSheetConfig': { SHEET_CONTEST_KEY: 'contest' },
  '../lib/rowCounters': counters,
  '../lib/homonyms': load('app/lib/homonyms.ts', require),
};
const Empty = () => null;
const { default: SheetInfo } = load('app/components/SheetInfo.tsx', name => stubs[name] ?? { __esModule: true, default: Empty });

function render({ rows, role = 'manager', isAdmin = false, ...sheet }) {
  const html = renderToStaticMarkup(React.createElement(SheetInfo, {
    sheet: { _id: 's', schema: 'test', commonData: {}, permissions: [{ email: 'a@example.org', role }], nRows: 0, nValidRows: 0, nEmptyRows: 0, anomalies: 0, ...sheet },
    data: { rows },
    profile: { email: 'a@example.org', isAdmin },
  }));
  const button = html.match(/<button([^>]*)>\s*chiudi\s*<\/button>/);
  assert.ok(button, 'close button not found');
  return { html, disabled: button[1].includes('disabled') };
}

const valid = { data: { name: 'x' }, error: '', anomalies: 0 };
const invalid = { data: { name: 'x' }, error: 'valore richiesto', anomalies: 0 };
const empty = { data: { name: ' ' }, error: 'valore richiesto', anomalies: 0 };

test('the close button follows the loaded rows, not the outdated sheet counters', () => {
  // Invalid rows deleted or corrected after the sheet was loaded.
  assert.equal(render({ rows: [valid, empty], nRows: 3, nValidRows: 1 }).disabled, false);
  // A row became invalid after the sheet was loaded.
  const { disabled, html } = render({ rows: [valid, invalid], nRows: 2, nValidRows: 2 });
  assert.equal(disabled, true);
  assert.match(html, /correggi o elimina 1 riga non valida/);
});

test('only managers and admins can close, and the others are told why', () => {
  const editor = render({ rows: [valid], role: 'editor' });
  assert.equal(editor.disabled, true);
  assert.match(editor.html, /solo un responsabile può chiudere il foglio/);
  assert.equal(render({ rows: [invalid], role: 'viewer', isAdmin: true }).disabled, false);
});

test('homonyms in the same class block closing for managers and are shown to admins', () => {
  const student = { name: 'Giorgia', surname: 'Morgana', classYear: '4', classSection: 'D' };
  const rows = [{ _id: 1, data: { ...student, birthDate: '04/03/2010' }, error: '', anomalies: 0 },
    { _id: 2, data: { ...student, birthDate: '11/12/2009' }, error: '', anomalies: 0 }];
  const manager = render({ rows });
  assert.equal(manager.disabled, true);
  assert.match(manager.html, /righe omonime nella stessa classe \(Morgana Giorgia, 4ª D \(2 righe\)\)/);
  const admin = render({ rows, isAdmin: true });
  assert.equal(admin.disabled, false);
  assert.match(admin.html, /Olimanager le prenderebbe per lo stesso studente/);
});
