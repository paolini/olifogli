const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function load(relative, dependencies) {
  const exports = {};
  const filename = path.join(__dirname, '..', relative);
  const source = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  vm.runInNewContext(source, { exports, Intl, require(name) {
    if (name in dependencies) return dependencies[name];
    throw new Error(`Unexpected dependency: ${name}`);
  } }, { filename });
  return exports;
}
const plain = value => JSON.parse(JSON.stringify(value));

function library(queryOlimanager = () => { throw new Error('Unexpected request'); }) {
  return load('app/lib/olimanagerRoles.ts', {
    './olimanager': { queryOlimanager },
    './olimanagerVenueNames': load('app/lib/olimanagerVenueNames.ts', {}),
  });
}
const subscription = (olympiad, edition, code, name, isValid = true) => ({
  isValid, edition: { id: edition, olympiad: { id: olympiad } },
  school: { externalId: code, name, location: { city: { name: 'Pisa' } } },
});

test('collects OA, CD/RD of the olympiad and RI of its editions only', () => {
  const roles = plain(library().buildMyRoles('olimat', {
    olympiadAdmin: { readOnly: true },
    zoneAdmins: [
      { isPrimary: false, zone: { id: 2, name: 'Distretto di Pisa' } },
      { isPrimary: true, zone: { id: 1, name: 'Distretto di Lucca' } },
    ],
  }, [
    subscription('olimat', 'olimat27', 'PIPS02 ', 'Liceo B', false),
    subscription('olifis', 'olifis27', 'PIPS09', 'Liceo F'),
    subscription('olimat', 'olimat26', 'PIPS01', 'Liceo A'),
  ]));
  assert.deepEqual(roles, {
    olympiadAdmin: true, olympiadAdminReadOnly: true,
    districts: [{ id: 1, name: 'Lucca', primary: true }, { id: 2, name: 'Pisa', primary: false }],
    schools: [
      { editionId: 'olimat26', code: 'PIPS01', name: 'Liceo A', city: 'Pisa', valid: true },
      { editionId: 'olimat27', code: 'PIPS02', name: 'Liceo B', city: 'Pisa', valid: false },
    ],
  });
});

test('a user without roles gets empty roles', async () => {
  const requests = [];
  const roles = plain(await library(async (req, query, variables) => {
    requests.push(variables);
    return { olympiads: { olympiads: [{ olympiadAdmin: null, zoneAdmins: [] }] }, schools: { mySubscriptions: [] } };
  }).loadMyRoles({}, 'olimat'));
  assert.deepEqual(plain(requests), [{ olympiad: 'olimat' }]);
  assert.deepEqual(roles, { olympiadAdmin: false, olympiadAdminReadOnly: false, districts: [], schools: [] });
});
