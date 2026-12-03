import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api-error';
import { signedUploader, UploadError } from '.';

const SIGNED = { bucket: 'receipts', path: 'sub/a.png', token: 'tok', signed_url: 'https://x/put' };
const FILE = { body: new Uint8Array([1, 2, 3]), contentType: 'image/png' };

describe('signedUploader (docs/32 cl2)', () => {
  it('signs, uploads the file to that slot and resolves the stored path', async () => {
    const upload = vi.fn().mockResolvedValue({ error: null });
    const sign = vi.fn().mockResolvedValue(SIGNED);
    await expect(signedUploader(upload)({ sign, file: FILE })).resolves.toBe('sub/a.png');
    expect(upload).toHaveBeenCalledWith(SIGNED, FILE);
  });

  it('a refused sign request rejects with the API error and its code; nothing is uploaded', async () => {
    const upload = vi.fn();
    const refused = new ApiError(403, { code: 'forbidden' });
    const sign = vi.fn().mockRejectedValue(refused);
    const e: unknown = await signedUploader(upload)({ sign, file: FILE }).catch((x: unknown) => x);
    expect(e).toBe(refused);
    expect(e instanceof ApiError && e.body).toEqual({ code: 'forbidden' });
    expect(upload).not.toHaveBeenCalled();
  });

  it('a failed upload rejects with one UploadError, code file_upload', async () => {
    const upload = vi.fn().mockResolvedValue({ error: new Error('upload failed: 403') });
    const sign = vi.fn().mockResolvedValue(SIGNED);
    const e: unknown = await signedUploader(upload)({ sign, file: FILE }).catch((x: unknown) => x);
    expect(e).toBeInstanceOf(UploadError);
    expect(e instanceof UploadError && [e.code, e.message]).toEqual([
      'file_upload',
      'upload failed: 403',
    ]);
  });
});
