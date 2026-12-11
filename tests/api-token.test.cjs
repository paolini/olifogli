const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const { ObjectId } = require('mongodb');
const ts = require('typescript');
const { ApolloServer } = require('@apollo/server');

// Personal API tokens (docs/api-token.md): format, hashing, lookup and the
// read-only check, without MongoDB.
function load(relative) {
  const filename = path.resolve(__dirname, '..', relative);
  const exports = {};
  const source = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  }).outputText;
  vm.runInNewContext(source, {
    exports, Date, Error, Number, WeakMap,
    require(id) {
      if (['node:crypto', 'graphql'].includes(id)) return require(id);
      throw new Error(`Unexpected dependency: ${id}`);
    },
  }, { filename });
  return exports;
}

const lib = load('app/lib/apiToken.ts');

// In-memory `api_tokens` with the calls used by findApiToken.
function tokensCollection(documents) {
  const updates = [];
  return {
    updates,
    async findOne(filter) { return documents.find(doc => doc.hash === filter.hash) ?? null; },
    async updateOne(filter, update) {
      updates.push(update.$set);
      Object.assign(documents.find(doc => String(doc._id) === String(filter._id)), update.$set);
    },
  };
}

test('generated tokens are random, prefixed and stored only as a hash', () => {
  const a = lib.generateApiToken();
  const b = lib.generateApiToken();
  assert.match(a.token, /^olf_[A-Za-z0-9_-]{43}$/);
  assert.notEqual(a.token, b.token);
  assert.equal(a.hash, lib.hashApiToken(a.token));
  assert.match(a.hash, /^[0-9a-f]{64}$/);
  assert.equal(a.hint, a.token.slice(0, 8));
  assert.equal(a.hash.includes(a.token), false);
});

test('bearer header parsing', () => {
  assert.equal(lib.bearerToken(null), null);
  assert.equal(lib.bearerToken(''), null);
  assert.equal(lib.bearerToken('Bearer olf_abc'), 'olf_abc');
  assert.equal(lib.bearerToken('bearer  olf_abc '), 'olf_abc');
  // Any other Authorization value is a failed attempt, not "no header".
  assert.equal(lib.bearerToken('Basic dXNlcjpwYXNz'), '');
  assert.equal(lib.bearerToken('Bearer'), '');
});

test('name and duration are validated', () => {
  assert.equal(lib.apiTokenInputError('agente', 30), null);
  assert.equal(lib.apiTokenInputError('agente', 365), null);
  assert.match(lib.apiTokenInputError('  ', 30), /nome/);
  assert.match(lib.apiTokenInputError('x'.repeat(101), 30), /nome/);
  for (const days of [0, 366, 1.5, NaN]) assert.match(lib.apiTokenInputError('agente', days), /durata/);
});

test('findApiToken accepts valid tokens only and throttles lastUsedAt', async () => {
  const now = new Date('2026-12-11T10:00:00Z');
  const valid = lib.generateApiToken();
  const expired = lib.generateApiToken();
  const documents = [
    { _id: new ObjectId(), userId: new ObjectId(), hash: valid.hash, readOnly: true, expiresAt: new Date('2027-01-01') },
    { _id: new ObjectId(), userId: new ObjectId(), hash: expired.hash, readOnly: false, expiresAt: new Date('2026-12-11T09:59:59Z') },
  ];
  const tokens = tokensCollection(documents);

  const found = await lib.findApiToken(tokens, valid.token, now);
  assert.equal(found.hash, valid.hash);
  assert.deepEqual(tokens.updates.map(update => ({ ...update })), [{ lastUsedAt: now }]);

  await lib.findApiToken(tokens, valid.token, new Date(now.getTime() + 30_000));
  assert.equal(tokens.updates.length, 1, 'no write within a minute');
  await lib.findApiToken(tokens, valid.token, new Date(now.getTime() + 60_000));
  assert.equal(tokens.updates.length, 2);

  assert.equal(await lib.findApiToken(tokens, expired.token, now), null);
  assert.equal(await lib.findApiToken(tokens, 'olf_unknown', now), null);
  assert.equal(await lib.findApiToken(tokens, valid.hash, now), null, 'the hash is not a token');
});

test('read-only tokens run queries but not mutations', async () => {
  const { apiTokenPlugin } = load('app/graphql/api-token-plugin.ts');
  let mutations = 0;
  const server = new ApolloServer({
    typeDefs: 'type Query { value: String! } type Mutation { change: Boolean! }',
    resolvers: { Query: { value: () => 'ok' }, Mutation: { change: () => { mutations++; return true; } } },
    plugins: [apiTokenPlugin],
  });
  await server.start();
  try {
    const run = async (query, apiToken) => {
      const response = await server.executeOperation({ query }, { contextValue: { apiToken } });
      return { status: response.http.status, result: response.body.singleResult };
    };
    const readOnly = { _id: new ObjectId(), readOnly: true };
    const readWrite = { _id: new ObjectId(), readOnly: false };

    assert.deepEqual({ ...(await run('{ value }', readOnly)).result.data }, { value: 'ok' });
    const denied = await run('mutation { change }', readOnly);
    assert.equal(denied.status, 403);
    assert.equal(denied.result.errors[0].extensions.code, 'FORBIDDEN');
    assert.equal(mutations, 0);

    assert.deepEqual({ ...(await run('mutation { change }', readWrite)).result.data }, { change: true });
    assert.deepEqual({ ...(await run('mutation { change }', undefined)).result.data }, { change: true });
    assert.equal(mutations, 2);
  } finally {
    await server.stop();
  }
});
