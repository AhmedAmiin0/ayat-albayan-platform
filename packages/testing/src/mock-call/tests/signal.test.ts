import { describe, expect, it } from 'vitest';
import { mockCall } from '..';

describe('mockCall signal', () => {
  it("records a request's signal in route and path form", async () => {
    const api = mockCall();
    const { signal } = new AbortController();
    await api.call({ route: { method: 'GET', path: '/threads' }, query: { page: 1 }, signal });
    await api.call({ path: '/a', signal });
    expect(api.requests()).toEqual([
      { method: 'GET', path: '/threads?page=1', signal },
      { method: 'GET', path: '/a', signal },
    ]);
  });

  it('hands the signal to a read handler', async () => {
    const api = mockCall();
    const { signal } = new AbortController();
    api.onRead((request) => request.signal);
    await expect(api.call({ path: '/a', signal })).resolves.toBe(signal);
  });

  it('records no signal key when none was given', async () => {
    const api = mockCall();
    await api.call({ path: '/a' });
    expect(Object.keys(api.requests()[0] ?? {})).toEqual(['method', 'path']);
  });

  it('refuses a signal that is not an AbortSignal', async () => {
    const api = mockCall();
    await expect(api.call({ path: '/a', signal: 'x' })).rejects.toThrow();
  });
});
