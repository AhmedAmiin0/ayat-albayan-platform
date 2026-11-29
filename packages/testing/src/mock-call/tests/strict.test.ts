import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { mockCall } from '..';

const route = {
  method: 'GET',
  path: '/lists',
  response: z.array(z.object({ id: z.string() })),
};

describe('mockCall({ strict: true }) parses answers as the real call() does', () => {
  it("parses a route request's answer with the route's response schema", async () => {
    const api = mockCall({ strict: true });
    api.answer('GET', '/lists', [{ id: 'a', extra: 1 }]);
    await expect(api.call({ route })).resolves.toEqual([{ id: 'a' }]);
  });

  it('rejects an answer that does not fit, naming bad_response and the path', async () => {
    const api = mockCall({ strict: true });
    api.onRead(() => ({ items: [] }));
    await expect(api.call({ route })).rejects.toThrow('bad_response /lists');
  });

  it('parses a path request with its schema', async () => {
    const api = mockCall({ strict: true });
    api.answer('GET', '/n', '1');
    await expect(api.call({ path: '/n', schema: z.coerce.number() })).resolves.toBe(1);
  });

  it('keeps an unanswered request undefined', async () => {
    await expect(mockCall({ strict: true }).call({ route })).resolves.toBeUndefined();
  });

  it('refuses a body on a route that answers empty, as call() does', async () => {
    const api = mockCall({ strict: true });
    const empty = { method: 'PUT', path: '/me/password', response: 'empty' };
    api.onWrite(() => ({ ok: true }));
    await expect(api.call({ route: empty })).rejects.toThrow('bad_response /me/password');
  });

  it('leaves answers as given without strict', async () => {
    const api = mockCall();
    api.onRead(() => ({ items: [] }));
    await expect(api.call({ route })).resolves.toEqual({ items: [] });
  });
});
