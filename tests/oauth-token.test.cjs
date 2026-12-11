const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const { ObjectId } = require('mongodb');
const ts = require('typescript');
const { NextRequest } = require('next/server');
const { encode } = require('next-auth/jwt');
const { AuthHandler } = require(path.join(path.dirname(require.resolve('next-auth')), 'core/index.js'));

const SECRET = 'synthetic-oauth-test-secret';
const ACCESS_TOKEN = 'synthetic-private-provider-token';
const REFRESH_TOKEN = 'synthetic-private-refresh-token';
const USER_ID = new ObjectId().toString();
const diagnostics = [];
const env = {
  NEXTAUTH_SECRET: SECRET,
  OLIMANAGER_OAUTH_CLIENT_ID: 'synthetic-client',
  OLIMANAGER_OAUTH_CLIENT_SECRET: 'synthetic-client-secret',
  OLIMANAGER_URL: 'https://provider.example.invalid',
  OLIMANAGER_GRAPHQL_ENDPOINT: 'https://provider.example.invalid/graphql/',
};

function load(relative, stubs = {}, globals = {}) {
  const filename = path.resolve(__dirname, '..', relative);
  const exports = {};
  const source = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  }).outputText;
  vm.runInNewContext(source, {
    exports, URL, URLSearchParams, Buffer, AbortSignal, Response, Date, Error, setTimeout, process: { env },
    console: Object.fromEntries(['log', 'warn', 'error'].map(level => [level, line => diagnostics.push(JSON.parse(line))])), ...globals,
    require(id) {
      if (id === './logging') return load('app/lib/logging.ts');
      if (Object.hasOwn(stubs, id)) return stubs[id];
      if (id === 'next-auth/jwt' || id === 'mongodb') return require(id);
      if (id === './olimanagerToken') return load('app/lib/olimanagerToken.ts', stubs, globals);
      if (id === './apiToken') return load('app/lib/apiToken.ts', stubs, globals);
      if (id === 'node:crypto') return require(id);
      throw new Error(`Unexpected dependency: ${id}`);
    },
  }, { filename });
  return exports;
}


// In-memory `accounts`, with the query operators used by olimanagerToken.ts.
function accountsCollection(documents = []) {
  const same = (a, b) => a instanceof ObjectId || b instanceof ObjectId ? String(a) === String(b) : a === b;
  const matches = (doc, filter) => Object.entries(filter).every(([key, value]) => {
    if (key === '$or') return value.some(f => matches(doc, f));
    if (value && typeof value === 'object' && !(value instanceof ObjectId) && !(value instanceof Date)) {
      if ('$exists' in value) return (doc[key] !== undefined) === value.$exists;
      if ('$lte' in value) return doc[key] !== undefined && doc[key] <= value.$lte;
    }
    return same(doc[key], value);
  });
  const apply = (doc, update) => {
    Object.assign(doc, update.$set || {});
    for (const key of Object.keys(update.$unset || {})) delete doc[key];
  };
  return {
    documents,
    async findOne(filter) { return documents.filter(doc => matches(doc, filter)).at(-1) ?? null; },
    async findOneAndUpdate(filter, update) {
      const doc = documents.find(d => matches(d, filter));
      if (!doc) return null;
      const before = { ...doc };
      apply(doc, update);
      return before;
    },
    async updateOne(filter, update) {
      const doc = documents.find(d => matches(d, filter));
      if (doc) apply(doc, update);
      return { matchedCount: doc ? 1 : 0 };
    },
  };
}

function account(extra = {}) {
  return { _id: new ObjectId(), provider: 'olimanager', providerAccountId: 'synthetic-sub', userId: new ObjectId(USER_ID),
    accessToken: ACCESS_TOKEN, refreshToken: REFRESH_TOKEN, expiresAt: new Date(Date.now() + 3600_000),
    scope: 'openid email profile api', ...extra };
}

let accounts = accountsCollection();
const mongodbStub = {
  getUsersCollection() { throw new Error('Unexpected database access'); },
  async getAccountsCollection() { return accounts; },
};

const { authOptions } = load('app/lib/auth.ts', { '@/app/lib/mongodb': mongodbStub });

function loadOlimanager(fetch, { secure = false } = {}) {
  return load('app/lib/olimanager.ts', {
    './mongodb': mongodbStub,
    'next-auth/jwt': { getToken: params => require('next-auth/jwt').getToken({ ...params, secureCookie: secure }) },
  }, { fetch });
}

async function sessionCookie(extra = {}) {
  // Exercise the actual login JWT callback, including preservation on later requests.
  const token = await authOptions.callbacks.jwt({
    token: { user_id: USER_ID, ...extra },
    account: { access_token: ACCESS_TOKEN, scope: 'openid email profile api' },
  });
  return encode({ secret: SECRET, token: await authOptions.callbacks.jwt({ token }) });
}

const request = async (cookie = null) => new NextRequest('http://app.example.invalid/api/test', {
  headers: { cookie: `next-auth.session-token=${cookie ?? await sessionCookie()}` },
});
const graphqlReply = data => new Response(JSON.stringify({ data }));
const tokenReply = (n, scope = 'openid email profile api') => new Response(JSON.stringify({
  access_token: `synthetic-access-${n}`, refresh_token: `synthetic-refresh-${n}`, expires_in: 36000, token_type: 'Bearer', scope,
}));

test('the actual NextAuth session response never exposes OAuth credentials', async () => {
  accounts = accountsCollection([account()]);
  const cookie = await sessionCookie();
  const response = await AuthHandler({
    options: { ...authOptions, useSecureCookies: true },
    req: {
      action: 'session', method: 'GET', query: {},
      headers: { host: 'app.example.invalid', 'x-forwarded-proto': 'https' },
      cookies: { '__Secure-next-auth.session-token': cookie },
    },
  });
  assert.equal(response.status ?? 200, 200);
  assert.equal(response.body.user._id, USER_ID);
  assert.ok(response.body.expires);
  assert.equal(response.body.olimanagerApiReady, true);
  for (const secret of [ACCESS_TOKEN, REFRESH_TOKEN]) assert.equal(JSON.stringify(response.body).includes(secret), false);
});

test('the session cookie no longer carries OAuth tokens, also for sessions opened before', async () => {
  const token = await authOptions.callbacks.jwt({
    token: { user_id: USER_ID, accessToken: ACCESS_TOKEN, accessTokenExpiresAt: 2000000000 },
    account: { access_token: ACCESS_TOKEN, refresh_token: REFRESH_TOKEN, scope: 'openid api', expires_at: 2000000000 },
  });
  assert.equal(token.accessTokenHasApiScope, true);
  for (const key of ['accessToken', 'accessTokenExpiresAt']) assert.equal(Object.hasOwn(token, key), false);
  assert.equal(JSON.stringify(token).includes(REFRESH_TOKEN), false);
});

for (const secure of [false, true]) {
  test(`server GraphQL uses the token of the user of the ${secure ? 'HTTPS chunked' : 'HTTP'} session cookie`, async () => {
    accounts = accountsCollection([account()]);
    const cookie = await sessionCookie();
    const cookieName = secure ? '__Secure-next-auth.session-token' : 'next-auth.session-token';
    const cookieHeader = secure
      ? `${cookieName}.0=${cookie.slice(0, 80)}; ${cookieName}.1=${cookie.slice(80)}`
      : `${cookieName}=${cookie}`;
    let calls = 0;
    const { queryOlimanager } = loadOlimanager(async (url, options) => {
      calls++;
      assert.equal(url, env.OLIMANAGER_GRAPHQL_ENDPOINT);
      assert.equal(options.headers.Authorization, `Bearer ${ACCESS_TOKEN}`);
      assert.equal(options.cache, 'no-store');
      assert.deepEqual(JSON.parse(options.body), { query: 'query Me { users { me { id } } }', variables: {} });
      return graphqlReply({ users: { me: { id: 'provider-user' } } });
    }, { secure });
    const req = new NextRequest(`${secure ? 'https' : 'http'}://app.example.invalid/api/test`, { headers: { cookie: cookieHeader } });
    const data = await queryOlimanager(req, 'query Me { users { me { id } } }', {});
    assert.equal(data.users.me.id, 'provider-user');
    assert.equal(calls, 1);
  });
}

test('missing, tampered, expired or userless sessions cannot call Olimanager', async () => {
  accounts = accountsCollection([account()]);
  const valid = await sessionCookie();
  const cookies = [
    '',
    `${valid.slice(0, -8)}tampered`,
    await encode({ secret: SECRET, token: { user_id: USER_ID }, maxAge: -60 }),
    await encode({ secret: SECRET, token: { accessToken: ACCESS_TOKEN } }),
  ];
  const { queryOlimanager } = loadOlimanager(() => assert.fail('An unauthenticated request must not reach Olimanager'));
  for (const cookie of cookies) {
    await assert.rejects(queryOlimanager(await request(cookie), '{ users { me { id } } }'), /Sessione di olimpiadi-scientifiche/);
  }
});

test('an expired token is refreshed once, saved rotated and used, without logging secrets', async () => {
  accounts = accountsCollection([account({ expiresAt: new Date(Date.now() - 1000) })]);
  const calls = [];
  const { queryOlimanager } = loadOlimanager(async (url, options) => {
    calls.push({ url, options });
    if (url === `${env.OLIMANAGER_URL}/o/token/`) {
      assert.equal(options.method, 'POST');
      assert.equal(options.redirect, 'error');
      assert.equal(options.headers.Authorization, `Basic ${Buffer.from('synthetic-client:synthetic-client-secret').toString('base64')}`);
      assert.deepEqual(Object.fromEntries(new URLSearchParams(options.body)), { grant_type: 'refresh_token', refresh_token: REFRESH_TOKEN });
      return tokenReply(1);
    }
    assert.equal(options.headers.Authorization, 'Bearer synthetic-access-1');
    return graphqlReply({ ok: true });
  });
  const req = await request();
  // Concurrent requests share one refresh: a second one would fail with the rotated refresh token.
  const results = await Promise.all([queryOlimanager(req, '{ ok }'), queryOlimanager(req, '{ ok }')]);
  assert.equal(JSON.stringify(results), JSON.stringify([{ ok: true }, { ok: true }]));
  assert.equal(calls.filter(c => c.url.endsWith('/o/token/')).length, 1);
  const saved = accounts.documents[0];
  assert.equal(saved.accessToken, 'synthetic-access-1');
  assert.equal(saved.refreshToken, 'synthetic-refresh-1');
  assert.equal(saved.scope, 'openid email profile api');
  assert.ok(saved.expiresAt.getTime() > Date.now() + 35000_000);
  assert.equal(Object.hasOwn(saved, 'refreshLockedUntil'), false);
  const refresh = diagnostics.findLast(entry => entry.event === 'olimanager.oauth_refresh');
  assert.equal(refresh.outcome, 'refreshed');
  const output = JSON.stringify(diagnostics);
  for (const secret of [ACCESS_TOKEN, REFRESH_TOKEN, 'synthetic-access-1', 'synthetic-refresh-1', 'synthetic-client-secret', SECRET]) {
    assert.equal(output.includes(secret), false);
  }
});

test('a token rejected by Olimanager is refreshed and the request retried once', async () => {
  accounts = accountsCollection([account()]);
  const tokens = [];
  const { queryOlimanager } = loadOlimanager(async (url, options) => {
    if (url.endsWith('/o/token/')) return tokenReply(2);
    tokens.push(options.headers.Authorization);
    return options.headers.Authorization === `Bearer ${ACCESS_TOKEN}` ? new Response('', { status: 401 }) : graphqlReply({ ok: true });
  });
  assert.equal(JSON.stringify(await queryOlimanager(await request(), '{ ok }')), '{"ok":true}');
  assert.deepEqual(tokens, [`Bearer ${ACCESS_TOKEN}`, 'Bearer synthetic-access-2']);
});

test('a revoked refresh token asks for a new login and is forgotten', async () => {
  accounts = accountsCollection([account({ expiresAt: new Date(Date.now() - 1000) })]);
  const { queryOlimanager, requireOlimanagerApiSession } = loadOlimanager(async url => {
    assert.equal(url, `${env.OLIMANAGER_URL}/o/token/`, 'No GraphQL request without a token');
    return new Response(JSON.stringify({ error: 'invalid_grant' }), { status: 400 });
  });
  await assert.rejects(queryOlimanager(await request(), '{ ok }'), err => err.status === 401 && /Esci e accedi/.test(err.message));
  assert.equal(Object.hasOwn(accounts.documents[0], 'refreshToken'), false);
  await assert.rejects(requireOlimanagerApiSession(await request()), err => err.status === 401);
});

test('a refresh that fails for a temporary reason keeps the refresh token and releases the lock', async () => {
  for (const reply of [() => { throw new Error('network down'); }, () => new Response('', { status: 502 }),
    () => new Response(JSON.stringify({ error: 'invalid_client' }), { status: 401 })]) {
    accounts = accountsCollection([account({ expiresAt: new Date(Date.now() - 1000) })]);
    const { queryOlimanager } = loadOlimanager(async () => reply());
    await assert.rejects(queryOlimanager(await request(), '{ ok }'), err => err.status === 503);
    assert.equal(accounts.documents[0].refreshToken, REFRESH_TOKEN);
    assert.equal(Object.hasOwn(accounts.documents[0], 'refreshLockedUntil'), false);
  }
});

test('without the api scope, or without an account, nothing is sent to Olimanager', async () => {
  const { queryOlimanager, requireOlimanagerApiSession } = loadOlimanager(() => assert.fail('No remote request'));
  for (const [documents, message] of [[[account({ scope: 'openid email profile' })], 'non ha lo scope api'], [[], 'assente']]) {
    accounts = accountsCollection(documents);
    for (const action of [async () => queryOlimanager(await request(), '{ ok }'), async () => requireOlimanagerApiSession(await request())]) {
      await assert.rejects(action(), err => err.status === 401 && err.message.includes(message) && /esci e accedi/i.test(err.message));
    }
  }
});

test('an account saved before the scope was stored learns it from a refresh', async () => {
  accounts = accountsCollection([account({ scope: undefined })]);
  const { requireOlimanagerApiSession } = loadOlimanager(async url => {
    assert.equal(url, `${env.OLIMANAGER_URL}/o/token/`);
    return tokenReply(3);
  });
  await requireOlimanagerApiSession(await request());
  assert.equal(accounts.documents[0].scope, 'openid email profile api');
});

test('transfer adapter uses the tokens of each administrator without password login or cookie forwarding', async () => {
  const other = new ObjectId();
  accounts = accountsCollection([account(), account({ userId: other, accessToken: 'synthetic-other-administrator-token' })]);
  const calls = [];
  const { queryOlimanager } = loadOlimanager(async (url, options) => {
    calls.push({ url, options });
    return graphqlReply({ participants: { ok: true } });
  });
  const { OlimanagerApi } = load('app/graphql/resolvers/olimanagerApi.ts', { '@/app/lib/olimanager': { queryOlimanager } });
  for (const [userId, accessToken] of [[USER_ID, ACCESS_TOKEN], [other.toString(), 'synthetic-other-administrator-token']]) {
    const cookie = await encode({ secret: SECRET, token: { user_id: userId, accessTokenHasApiScope: true } });
    const result = await new OlimanagerApi(await request(cookie)).query('mutation Transfer { participants { ok } }', { contestId: 10 });
    assert.equal(result.data.participants.ok, true);
    const { url, options } = calls.at(-1);
    assert.equal(url, env.OLIMANAGER_GRAPHQL_ENDPOINT);
    assert.equal(options.headers.Authorization, `Bearer ${accessToken}`);
    assert.equal(Object.hasOwn(options.headers, 'Cookie'), false);
    assert.equal(Object.hasOwn(options.headers, 'X-CsrfToken'), false);
    assert.deepEqual(JSON.parse(options.body).variables, { contestId: 10 });
  }
  assert.equal(calls.length, 2);
  await assert.rejects(new OlimanagerApi(new NextRequest('http://app.example.invalid/api/graphql')).query('mutation { transfer }'), /Sessione di olimpiadi-scientifiche/);
  assert.equal(calls.length, 2);
});

test('provider defaults request the api scope too, like the login button', () => {
  const provider = authOptions.providers.find(provider => provider.id === 'olimanager');
  assert.equal(provider.authorization.params.scope, 'openid email profile api');
});

test('public session says whether Olimanager can be read, with a valid or refreshable token', async () => {
  const session = (token = { user_id: USER_ID }) => authOptions.callbacks.session({ session: { user: {}, expires: 'synthetic' }, token });
  const status = async (documents, token) => {
    accounts = accountsCollection(documents);
    const { olimanagerApiScope, olimanagerApiReady } = await session(token);
    return [olimanagerApiScope, olimanagerApiReady];
  };
  const past = new Date(Date.now() - 1000);
  assert.deepEqual(await status([account()]), [true, true]);
  assert.deepEqual(await status([account({ expiresAt: past })]), [true, true]);
  // Expired and not refreshable: the scope was granted but a new login is needed.
  assert.deepEqual(await status([account({ expiresAt: past, refreshToken: undefined })]), [true, false]);
  assert.deepEqual(await status([account({ scope: 'openid email profile' })]), [false, false]);
  // Accounts saved before the scope was stored rely on the scope of the login.
  assert.deepEqual(await status([account({ scope: undefined })], { user_id: USER_ID, accessTokenHasApiScope: true }), [true, true]);
  assert.deepEqual(await status([account({ scope: undefined })]), [null, false]);
  assert.deepEqual(await status([], { user_id: USER_ID, accessTokenHasApiScope: true }), [true, false]);
  assert.deepEqual(await status([], {}), [null, false]);
  const exposed = JSON.stringify(await session());
  for (const secret of [ACCESS_TOKEN, REFRESH_TOKEN]) assert.equal(exposed.includes(secret), false);
});
