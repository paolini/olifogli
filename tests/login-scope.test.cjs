const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');
const React = require('react');
const { act } = React;
const { JSDOM } = require('jsdom');

// Mounts the real Splash with the given session; its children are replaced.
async function mountSplash(t, session, profile = null) {
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost:3000/' });
  const previous = new Map();
  for (const [key, value] of Object.entries({ window: dom.window, document: dom.window.document,
    navigator: dom.window.navigator, IS_REACT_ACT_ENVIRONMENT: true })) {
    previous.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  }
  const { createRoot } = require('react-dom/client');
  const container = document.getElementById('root'), root = createRoot(container);
  t.after(async () => {
    await act(async () => root.unmount());
    dom.window.close();
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  const calls = [];
  const transpile = (file, dependency) => {
    const exports = {};
    const source = ts.transpileModule(readFileSync(path.resolve(__dirname, '../app/components', file), 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    vm.runInNewContext(source, { exports, require(id) {
      if (['react', 'react/jsx-runtime'].includes(id)) return require(id);
      const found = dependency(id);
      if (found) return found;
      throw new Error('Unexpected dependency: ' + id);
    } });
    return exports;
  };
  const nextAuth = { useSession: () => ({ data: session }), signIn: (...args) => calls.push(args) };
  const button = { default: props => React.createElement('button', props) };
  // The real login form, used by the home page.
  const loginForm = transpile('LoginForm.tsx', id => ({ 'next-auth/react': nextAuth, './Button': button })[id]);
  const exports = transpile('Splash.tsx', id => ({
    'next-auth/react': nextAuth,
    '../lib/useProfile': { default: () => profile },
    './ConfigProvider': { useConfig: () => ({ olimanagerUrl: 'https://staging.example.invalid' }) },
    './Button': button,
    './GlobalMessage': { default: () => null },
    './Workbooks': { default: () => null },
    './Documents': { HomeDocuments: ({ ready }) => React.createElement('section', { id: 'documents', 'data-ready': ready }) },
    './LoginForm': loginForm,
    './OlimanagerOlympiads': { OlimanagerOlympiads: ({ ready, expired }) => React.createElement('section', { id: 'olimanager', 'data-ready': ready, 'data-expired': expired }) },
  })[id]);
  await act(async () => root.render(React.createElement(exports.default)));
  return { container, calls };
}

test('a single LOGIN asks for the identity and the api scope', async (t) => {
  const { container, calls } = await mountSplash(t, null);
  assert.equal(container.querySelector('input[type="checkbox"]'), null);
  const buttons = [...container.querySelectorAll('button')];
  assert.deepEqual(buttons.map(b => b.textContent), ['LOGIN']);
  await act(async () => buttons[0].click());
  assert.equal(calls.at(-1)[0], 'olimanager');
  assert.equal(calls.at(-1)[1], undefined); // the home page needs no way back
  assert.equal(calls.at(-1)[2].scope, 'openid email profile api');
});

// The olympiads section is only for Olifogli administrators: the olympiads when
// Olimanager can be read, otherwise how to log in (see OlimanagerOlympiads).
// The documents block is there for every logged in user.
for (const [olimanagerApiScope, olimanagerApiReady, ready, expired] of [
  [true, true, 'true', 'true'], [true, false, 'false', 'true'], [false, false, 'false', 'false'], [null, undefined, 'false', 'false'],
]) {
  test(`the home page passes the Olimanager state to its sections (scope ${olimanagerApiScope}, ready ${olimanagerApiReady})`, async (t) => {
    const { container } = await mountSplash(t, { user: { name: 'Docente', email: 'docente@example.org' }, olimanagerApiScope, olimanagerApiReady }, { isAdmin: true });
    const section = container.querySelector('#olimanager');
    assert.equal(section.dataset.ready, ready);
    assert.equal(section.dataset.expired, expired);
    // The documents block reads olimpiadi-scientifiche too.
    assert.equal(container.querySelector('#documents').dataset.ready, ready);
  });
}

test('the home page shows the olympiads section to administrators only', async (t) => {
  const { container } = await mountSplash(t, { user: { name: 'Docente', email: 'docente@example.org' }, olimanagerApiScope: true, olimanagerApiReady: true }, { isAdmin: false });
  assert.equal(container.querySelector('#olimanager'), null);
  assert.equal(container.querySelector('#documents').dataset.ready, 'true');
});
