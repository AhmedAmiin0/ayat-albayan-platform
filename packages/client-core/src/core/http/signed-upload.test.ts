import { afterEach, describe, expect, it, vi } from 'vitest';
import { noAnswer } from './deadline';
import { SignedUploadError, slotUploader, uploadToSlot } from './signed-upload';
import { uploadTimeoutFor } from './timeouts';

const file = { body: new Uint8Array([1, 2, 3]), contentType: 'image/png' };
const slot = (path: string) => ({
  bucket: 'receipts',
  path,
  token: 'tok',
  signed_url: 'https://files.example/put?sig=1',
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('uploadToSlot (docs/45)', () => {
  it('an old-style path goes through the app’s Supabase upload, never fetch', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const supabase = vi.fn().mockResolvedValue(undefined);
    await uploadToSlot(slot('sub/a.png'), file, supabase);
    expect(supabase).toHaveBeenCalledWith(slot('sub/a.png'), file);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('a «minio:» path is a PUT of the bytes with their mime type to the signed URL', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    const supabase = vi.fn();
    await uploadToSlot(slot('minio:sub/a.png'), file, supabase);
    expect(supabase).not.toHaveBeenCalled();
    expect(fetch).toHaveBeenCalledWith('https://files.example/put?sig=1', {
      method: 'PUT',
      headers: { 'Content-Type': 'image/png', 'If-None-Match': '*' },
      body: file.body,
      signal: expect.any(AbortSignal),
    });
  });

  it('a refused PUT throws, so the caller never registers a missing file', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 403 })));
    const e: unknown = await uploadToSlot(slot('minio:sub/a.png'), file, vi.fn()).catch(
      (x: unknown) => x,
    );
    expect(e).toBeInstanceOf(SignedUploadError);
    expect(e instanceof SignedUploadError && e.status).toBe(403);
  });
});

describe('uploadToSlot on a stalled line', () => {
  const never = () => new Promise<never>(() => undefined);
  const deadline = uploadTimeoutFor(file.body.byteLength);

  it('a PUT that never settles ends as no answer, its fetch aborted', async () => {
    vi.useFakeTimers();
    let signal: AbortSignal | undefined;
    vi.stubGlobal(
      'fetch',
      vi.fn((_url: string, init: RequestInit) => {
        signal = init.signal ?? undefined;
        return never();
      }),
    );
    const upload = uploadToSlot(slot('minio:sub/a.png'), file, vi.fn()).catch((x: unknown) => x);
    await vi.advanceTimersByTimeAsync(deadline - 1);
    expect(signal?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(await upload).toEqual(noAnswer());
    expect(signal?.aborted).toBe(true);
  });

  it('a Supabase upload that never settles ends as no answer too', async () => {
    vi.useFakeTimers();
    const upload = uploadToSlot(slot('sub/a.png'), file, never).catch((x: unknown) => x);
    await vi.advanceTimersByTimeAsync(deadline);
    expect(await upload).toEqual(noAnswer());
  });
});

describe('slotUploader over the app’s supabase-js client', () => {
  const optionsFor = async (bucket: string) => {
    const uploadToSignedUrl = vi.fn(async (..._args: unknown[]) => ({ error: null }));
    await slotUploader(() => ({ uploadToSignedUrl }))({ ...slot('sub/a.png'), bucket }, file);
    return uploadToSignedUrl.mock.calls[0]?.[3];
  };

  it('stores a staff paper so that no cache answers for it, and any other file as ever', async () => {
    expect(await optionsFor('staff-papers')).toEqual({
      contentType: 'image/png',
      cacheControl: '0',
    });
    expect(await optionsFor('receipts')).toEqual({ contentType: 'image/png' });
  });
});
