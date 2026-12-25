import { afterEach, describe, expect, it, vi } from 'vitest';
import { minioStore, signingWindowStart } from './s3-client';

const ENV = {
  endpoint: 'http://ayat-minio:9000',
  publicUrl: 'https://files.example.com',
  region: 'us-east-1',
  bucketPrefix: 'ab-',
  accessKey: 'ayat-app',
  secretKey: 'not-a-real-secret',
};

// Signing is local (SigV4, no request): the URL is for the PUBLIC host, path-style, short-lived.
describe('MinIO signed URLs (docs/45)', () => {
  it('a GET URL on the public host, the prefixed bucket, the given expiry and a save-as name', async () => {
    const url = new URL(
      await minioStore(ENV).signedGet({
        bucket: 'reports',
        key: 's1/l1.pdf',
        seconds: 300,
        download: 'تقرير.pdf',
      }),
    );
    expect(url.origin).toBe('https://files.example.com');
    expect(url.pathname).toBe('/ab-reports/s1/l1.pdf');
    expect(url.searchParams.get('X-Amz-Expires')).toBe('300');
    expect(url.searchParams.get('X-Amz-Signature')).toMatch(/^[0-9a-f]{64}$/);
    expect(url.searchParams.get('response-content-disposition')).toBe(
      `attachment; filename*=UTF-8''${encodeURIComponent('تقرير.pdf')}`,
    );
    expect(url.toString()).not.toContain('not-a-real-secret');
    expect(url.toString()).not.toContain('ayat-minio');
  });

  it('a link nobody may keep says so in its answer; any other stays as it was', async () => {
    const file = { bucket: 'reports', key: 's1/l1.pdf', seconds: 60 } as const;
    const queryOf = async (link: typeof file & { noStore?: boolean }) =>
      new URL(await minioStore(ENV).signedGet(link)).searchParams;
    const [kept, notKept] = [await queryOf(file), await queryOf({ ...file, noStore: true })];
    expect(notKept.get('response-cache-control')).toBe('private, no-store');
    expect([...kept.keys()].filter((name) => name.startsWith('response-'))).toEqual([]);
    notKept.delete('response-cache-control');
    expect([...notKept.keys()]).toEqual([...kept.keys()]);
    expect(await queryOf({ ...file, noStore: false })).toEqual(kept);
  });

  it('a PUT slot lives 15 minutes, one upload of exactly the declared file, no Supabase token', async () => {
    const file = { size: 900, mime: 'image/jpeg' };
    const slot = await minioStore(ENV).signedPut({ bucket: 'receipts', key: 's1/a.jpg', file });
    const url = new URL(slot.signedUrl);
    expect(slot.token).toBe('');
    expect(url.pathname).toBe('/ab-receipts/s1/a.jpg');
    expect(url.searchParams.get('X-Amz-Expires')).toBe('900');
    const signed = (url.searchParams.get('X-Amz-SignedHeaders') ?? '').split(';');
    expect(signed).toEqual(expect.arrayContaining(['content-length', 'content-type', 'host']));
    expect(signed).toContain('if-none-match');
    // Size and type stay request headers the PUT must carry, never query values.
    expect(url.searchParams.has('Content-Length')).toBe(false);
    expect(url.searchParams.has('Content-Type')).toBe(false);
  });

  it('a PUT slot carries no checksum the browser or phone could not send', async () => {
    const file = { size: 900, mime: 'image/jpeg' };
    const slot = await minioStore(ENV).signedPut({ bucket: 'receipts', key: 's1/a.jpg', file });
    const url = new URL(slot.signedUrl);
    const keys = [...url.searchParams.keys()].map((k) => k.toLowerCase());
    expect(keys.filter((k) => k.startsWith('x-amz-checksum'))).toEqual([]);
    expect(keys).not.toContain('x-amz-sdk-checksum-algorithm');
    const signed = url.searchParams.get('X-Amz-SignedHeaders') ?? '';
    expect(signed).not.toMatch(/checksum/);
  });
});

// Lifetime, a mid-window instant, its window's start and the next window's start (windows are a
// quarter of the lifetime, counted from the epoch): portal, ui and WhatsApp links.
const WINDOWS = [
  [300, '2026-12-17T10:04:10.000Z', '2026-12-17T10:03:45.000Z', '2026-12-17T10:05:00.000Z'],
  [3600, '2026-12-17T10:44:10.000Z', '2026-12-17T10:30:00.000Z', '2026-12-17T10:45:00.000Z'],
  [604800, '2026-12-21T09:00:00.000Z', '2026-12-20T12:00:00.000Z', '2026-12-22T06:00:00.000Z'],
] as const;

const amzDate = (iso: string): string => iso.replace(/[-:]|\.\d{3}/g, '');
const dateOf = (url: string): string | null => new URL(url).searchParams.get('X-Amz-Date');
const clockAt = (iso: string) => vi.useFakeTimers({ now: new Date(iso), toFake: ['Date'] });
const secondBefore = (iso: string): Date => new Date(Date.parse(iso) - 1000);

describe('signingWindowStart', () => {
  it.each(WINDOWS)('%i s at %s: the window starts at %s', (seconds, now, start) => {
    const at = signingWindowStart(new Date(now), seconds);
    expect(at.toISOString()).toBe(start);
    const left = at.getTime() + seconds * 1000 - Date.parse(now);
    expect(left).toBeGreaterThanOrEqual(seconds * 750);
  });

  it('an instant on a window start is its own start; a 1 s lifetime still has a window', () => {
    const start = new Date('2026-12-17T10:30:00.000Z');
    expect(signingWindowStart(start, 3600)).toEqual(start);
    const now = new Date('2026-12-17T10:30:00.400Z');
    expect(signingWindowStart(now, 1)).toEqual(start);
  });
});

describe('a MinIO download link stays the same between reads', () => {
  afterEach(() => vi.useRealTimers());
  const get = (seconds: number) =>
    minioStore(ENV).signedGet({ bucket: 'reports', key: 's1/a.jpg', seconds });

  it.each(WINDOWS)('%i s from %s: one URL until the window ends, then a new one', async (...w) => {
    const [seconds, now, , next] = w;
    clockAt(now);
    const first = await get(seconds);
    vi.setSystemTime(secondBefore(next));
    expect(await get(seconds)).toBe(first);
    vi.setSystemTime(new Date(next));
    const renewed = await get(seconds);
    expect(renewed).not.toBe(first);
    expect(dateOf(renewed)).toBe(amzDate(next));
  });

  it.each(WINDOWS)('%i s at %s: signed at %s, whole lifetime', async (seconds, now, start) => {
    clockAt(now);
    const url = new URL(await get(seconds));
    expect(url.searchParams.get('X-Amz-Date')).toBe(amzDate(start));
    expect(url.searchParams.get('X-Amz-Expires')).toBe(String(seconds));
  });

  it('an upload slot is still signed now', async () => {
    clockAt('2026-12-17T10:44:10.000Z');
    const file = { size: 900, mime: 'image/jpeg' };
    const slot = await minioStore(ENV).signedPut({ bucket: 'receipts', key: 's1/a.jpg', file });
    expect(dateOf(slot.signedUrl)).toBe('20261217T104410Z');
  });
});
