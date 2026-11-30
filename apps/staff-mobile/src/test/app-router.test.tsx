import { SETTING_DEFAULTS } from '@ab/settings';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderApp, resetApp } from './app-router';
import { t } from '@ab/mobile-kit';
import type { Call } from '@ab/client-core';
import { defineRoute } from '@ab/core';
import { z } from 'zod';
import { FakeBackend } from './fake-backend';

function emptyBackend() {
  const empty = { items: [], total: 0, page: 1, pageSize: 25 };
  return new FakeBackend()
    .on('GET /lessons/day', () => [])
    .on('GET /settings', () => SETTING_DEFAULTS)
    .on('GET /threads', () => empty)
    .on('GET /leads', () => empty);
}

beforeEach(resetApp);

test('smoke: the real tabs open on Today; tapping «المحادثات» lands on /inbox with its list', async () => {
  const app = await renderApp({ url: '/', backend: emptyBackend() });
  expect(app.pathname()).toBe('/');
  await fireEvent.press(screen.getByRole('button', { name: t.nav.conversations }));
  expect(app.pathname()).toBe('/inbox');
  expect(await screen.findByText(t.inbox.empty)).toBeTruthy();
  // One for the tab badge (unread, pageSize=1), one for the list itself.
  const sent = app.backend.sent('GET /threads');
  expect(sent).toHaveLength(2);
  expect(sent.filter((c) => c.query['pageSize'] === '25')).toHaveLength(1);
});

test('the harness records calls and fails loudly on a route nobody faked', async () => {
  const backend = emptyBackend();
  await expect(backend.fetch('/nope?x=1')).rejects.toThrow('unexpected GET /nope?x=1');
  expect(backend.calls.at(-1)).toMatchObject({ method: 'GET', path: '/nope', query: { x: '1' } });
});

test('a signed-out boot lands on /login', async () => {
  const app = await renderApp({ url: '/students', backend: emptyBackend(), gate: 'out' });
  expect(app.pathname()).toBe('/login');
});

const listThreads = defineRoute({
  method: 'GET',
  path: '/threads',
  query: z.object({ page: z.number() }),
  response: z.object({ total: z.number() }),
});
const addNote = defineRoute({
  method: 'POST',
  path: '/notes',
  body: z.object({ n: z.number() }),
  response: z.object({ got: z.object({ n: z.number() }) }),
});

test('call() reaches the fake backend: a read with its query, a write with its body', async () => {
  const backend = emptyBackend().on('POST /notes', (req) => ({ got: req.body }));
  await renderApp({ url: '/', backend });
  const { call } = jest.requireMock<{ call: Call }>('@ab/mobile-kit/lib/http/api');
  await expect(call({ route: listThreads, query: { page: 1 } })).resolves.toEqual({ total: 0 });
  await expect(call({ route: addNote, body: { n: 1 } })).resolves.toEqual({ got: { n: 1 } });
  expect(backend.sent('GET /threads').at(-1)?.query).toEqual({ page: '1' });
});
