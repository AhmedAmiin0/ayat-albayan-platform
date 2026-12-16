import { afterEach, describe, expect, it, vi } from 'vitest';
import { webMushafFiles } from '@ab/web-kit/classroom/room/mushaf/mushaf-files.web.adapter';

afterEach(() => vi.unstubAllGlobals());

const json = (body: string, status = 200) =>
  new Response(body, { status, headers: { 'Content-Type': 'application/json' } });

describe('web mushaf files', () => {
  it('reads a page file from this host as JSON, with the caller signal and no token', async () => {
    const fetch = vi.fn(async (_url: string, _init: RequestInit) => json('{"v":1}'));
    vi.stubGlobal('fetch', fetch);
    const signal = new AbortController().signal;
    await expect(webMushafFiles.json('/mushaf/x/1.json', signal)).resolves.toEqual({ v: 1 });
    const [url, init] = fetch.mock.calls[0] ?? [];
    expect(url).toBe('/mushaf/x/1.json');
    expect(init?.signal).toBe(signal);
    expect(new Headers(init?.headers).has('Authorization')).toBe(false);
  });

  it('rejects a failed read so the page shows its error', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json('{}', 404)));
    await expect(webMushafFiles.json('/mushaf/x/1.json')).rejects.toMatchObject({ status: 404 });
  });
});
