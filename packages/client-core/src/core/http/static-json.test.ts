import { afterEach, describe, expect, it, vi } from 'vitest';
import { readStaticJson } from './static-json';

afterEach(() => vi.unstubAllGlobals());

describe('readStaticJson', () => {
  it('reads a static file from this host and resolves its JSON', async () => {
    const fetcher = vi.fn(async () => new Response('{"v":1}', { status: 200 }));
    vi.stubGlobal('fetch', fetcher);
    const signal = new AbortController().signal;
    expect(await readStaticJson('/mushaf/x/1.json', signal)).toEqual({ v: 1 });
    expect(fetcher).toHaveBeenCalledWith('/mushaf/x/1.json', { signal });
  });

  it('rejects a failed read with its status', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 404 })));
    await expect(readStaticJson('/mushaf/x/1.json')).rejects.toThrow('static_file_404');
  });
});
