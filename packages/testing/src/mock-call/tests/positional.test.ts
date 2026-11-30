import { describe, expect, it } from 'vitest';
import { byPath, bySend, mockCall } from '..';

describe('positional handlers', () => {
  it('byPath answers a read with a function of its path', async () => {
    const api = mockCall();
    api.onRead(byPath((path: string) => (path === '/a' ? 'a' : 'other')));
    await expect(api.call({ path: '/a' })).resolves.toBe('a');
    await expect(api.call({ path: '/b?x=1' })).resolves.toBe('other');
  });

  it('bySend answers a write with a function of its method, path and body', async () => {
    const api = mockCall();
    api.onWrite(bySend((method: string, path: string, body?: unknown) => [method, path, body]));
    const sent = api.call({ method: 'PATCH', path: '/a', body: { n: 1 } });
    await expect(sent).resolves.toEqual(['PATCH', '/a', { n: 1 }]);
  });

  it('bySend hands a write without a body only its method and path', async () => {
    const api = mockCall();
    const seen: unknown[][] = [];
    api.onWrite(bySend((...args: unknown[]) => seen.push(args)));
    await api.call({ method: 'DELETE', path: '/a' });
    expect(seen).toEqual([['DELETE', '/a']]);
  });

  it('keeps a rejection the function returns', async () => {
    const api = mockCall();
    api.onRead(byPath(() => Promise.reject(new Error('down'))));
    await expect(api.call({ path: '/a' })).rejects.toThrow('down');
  });
});
