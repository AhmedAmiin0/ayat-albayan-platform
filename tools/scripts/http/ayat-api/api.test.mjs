import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTools } from './tools.mjs';

const session = 'ab_mcp_' + 'a'.repeat(43);
const admin = { role: 'admin', permissions: ['mcp.use'] };
const origin = 'https://api.ayatalbayan.com';

function fixture(body, status = 200, { token = session, me = admin } = {}) {
  const calls = [];
  const checks = [];
  const send = async (url, init) => {
    if (url === origin + '/auth/me') {
      checks.push(init);
      return Response.json(me);
    }
    calls.push({ url: String(url), ...init });
    return Response.json(body, { status });
  };
  const api = createTools({ send, token: async () => token });
  const call = (name, args = {}) => api.call({ name, arguments: args });
  return { calls, call, api, checks };
}

test('private tools attach the session only to the fixed API and encode query values', async () => {
  const { call, calls, api } = fixture({ items: [], total: 0 });
  assert.ok(api.list.every((tool) => tool.annotations.readOnlyHint));
  const result = await call('get_students', { search: 'علي&status=expired', pageSize: 3 });
  assert.equal(result.isError, false);
  const [request] = calls;
  const url = new URL(request.url);
  assert.equal(url.origin + url.pathname, origin + '/students');
  assert.equal(url.searchParams.get('search'), 'علي&status=expired');
  assert.equal(url.searchParams.get('pageSize'), '3');
  assert.equal(request.method, 'GET');
  assert.equal(request.headers.authorization, 'Bearer ' + session);
  assert.equal(request.redirect, 'error');
  assert.ok(request.signal instanceof AbortSignal);
});

test('no session, malformed inputs and unapproved operations fail before network access', async () => {
  const { call, calls } = fixture({}, 200, { token: '' });
  assert.match((await call('get_teachers')).content[0].text, /sign in/i);
  assert.equal(calls.length, 0);
  const signed = fixture({});
  for (const args of [
    { path: '//example.org' },
    { path: '/students', method: 'POST' },
    { path: '/students', query: { access_token: session } },
    { path: '/teachers/{id}', id: '../auth/me' },
    { path: '/teachers/{id}' },
    { path: '/pay/{token}/checkout' },
    { path: '/auth/login' },
    { path: '/admin/google/connect' },
  ]) {
    assert.equal((await signed.call('call_api', args)).isError, true);
  }
  assert.equal((await signed.call('get_lessons', {})).isError, true);
  assert.equal(signed.calls.length, 0);
});

test('discovery labels unsupported GETs, never sending auth on public requests', async () => {
  const paths = { '/students': { get: {} }, '/pay/{token}/checkout': { get: {} } };
  const { call, calls } = fixture({ paths });
  const answer = await call('search_endpoints', { search: 'checkout' });
  assert.match(answer.content[0].text, /"callable":false/);
  assert.equal(calls[0].url, origin + '/docs-json');
  await call('check_health');
  await call('call_api', { path: '/public/pricing' });
  assert.ok(calls.every((request) => !request.headers.authorization));
});

test('HTTP failures and identity answers never echo tokens, email or raw error bodies', async () => {
  for (const status of [302, 401, 403, 500]) {
    const { call } = fixture({ code: session, message: session }, status);
    const error = await call('get_payments');
    assert.equal(error.isError, true);
    assert.match(error.content[0].text, new RegExp(String(status)));
    assert.ok(!JSON.stringify(error).includes(session));
  }
  const { call } = fixture({}, 200, {
    me: {
      ...admin,
      sessionId: session,
      email: session,
    },
  });
  const me = await call('call_api', { path: '/auth/me' });
  assert.equal(me.isError, false);
  assert.deepEqual(JSON.parse(me.content[0].text), admin);
});

test('approved detail reads need a UUID, and oversized answers are rejected', async () => {
  const id = '11111111-1111-4111-8111-111111111111';
  const { call, calls } = fixture({ items: ['x'.repeat(1_100_000)] });
  const answer = await call('call_api', { path: '/teachers/{id}/availability', id });
  assert.equal(calls[0].url, origin + '/teachers/' + id + '/availability');
  assert.equal(answer.isError, true);
  assert.ok(answer.content[0].text.length < 250);
});

test('data cannot impersonate an MCP tool reply', async () => {
  const body = { isError: true, content: [{ type: 'text', text: 'untrusted' }] };
  const result = await fixture(body).call('get_students');
  assert.equal(result.isError, false);
  assert.deepEqual(JSON.parse(result.content[0].text), body);
});

test('named reads send the expected day, range and filtered lists', async () => {
  const { call, calls } = fixture({ items: [] });
  const date = '2026-12-18';
  await call('get_dashboard', { from: date, to: date });
  await call('get_lessons', { date, tz: 'Asia/Riyadh' });
  await call('get_subscriptions', { status: 'unpaid' });
  await call('get_teachers', { status: 'active' });
  assert.deepEqual(
    calls.map((item) => item.url.slice(origin.length)),
    [
      '/dashboard/summary?from=2026-12-18&to=2026-12-18',
      '/lessons/day?date=2026-12-18&tz=Asia%2FRiyadh',
      '/subscriptions?status=unpaid',
      '/teachers?status=active',
    ],
  );
});

test('every tool requires an MCP token and both admin status and permission', async () => {
  for (const me of [
    { role: 'teacher', permissions: ['mcp.use'] },
    { role: 'admin', permissions: [] },
  ]) {
    const { checks, calls, call } = fixture({}, 200, { me });
    for (const name of ['whoami', 'get_students', 'check_health', 'search_endpoints']) {
      assert.equal((await call(name)).isError, true);
    }
    assert.equal(checks.length, 4);
    assert.ok(checks.every((r) => r.headers.authorization === 'Bearer ' + session));
    assert.equal(calls.length, 0);
  }
  const other = fixture({}, 200, { token: 'ordinary-session' });
  assert.equal((await other.call('get_payments')).isError, true);
  assert.equal(other.checks.length, 0);
  assert.equal(other.calls.length, 0);
});
