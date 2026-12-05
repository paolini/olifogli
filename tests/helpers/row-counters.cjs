const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

// The real app/lib/rowCounters.ts (it has no runtime imports), for the tests
// that load modules with an explicit list of dependencies.
const filename = path.join(__dirname, '../../app/lib/rowCounters.ts');
const rowCounters = {};
vm.runInNewContext(ts.transpileModule(readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, { exports: rowCounters }, { filename });

module.exports = rowCounters;
