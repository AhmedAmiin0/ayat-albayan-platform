import { aMessageView } from '@ab/shared/testing';
import { QueryClient } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UploadError } from '@ab/client-core';
import { ApiError } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import {
  chatSendMime,
  sendFile,
  threadPdfPageQuery,
  uploadChatFile,
} from './api.files';

const uploadToSignedUrl = vi.hoisted(() => vi.fn());
const from = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/lib/http/supabase', () => ({ supabase: { storage: { from } } }));

const PHONE = '+966501234567';
const SIGNED = {
  bucket: 'wa-media',
  path: 'out/u-1/req-1/abc.png',
  token: 'tok',
  signed_url: 'https://x',
};
const png = () => new File([new Uint8Array(9)], 'صورة.png', { type: 'image/png' });

afterEach(() => {
  mockApi.reset();
  uploadToSignedUrl.mockReset();
  from.mockReset();
});

describe('chatSendMime', () => {
  it('takes JPEG, PNG and PDF only', () => {
    expect(chatSendMime({ type: 'image/png' })).toBe('image/png');
    expect(chatSendMime({ type: 'application/pdf' })).toBe('application/pdf');
    expect(chatSendMime({ type: 'image/webp' })).toBeNull();
    expect(chatSendMime({ type: 'image/heic' })).toBeNull();
    expect(chatSendMime({ type: '' })).toBeNull();
  });
});

describe('uploadChatFile', () => {
  it('asks the thread for a signed URL for this request, uploads with the file’s type, returns the path', async () => {
    mockApi.onWrite(() => SIGNED);
    from.mockReturnValue({ uploadToSignedUrl });
    uploadToSignedUrl.mockResolvedValue({ error: null });
    const file = png();
    await expect(uploadChatFile({ phone: PHONE, requestId: 'req-1', file })).resolves.toBe(
      SIGNED.path,
    );
    expect(mockApi.writes()).toEqual([
      {
        method: 'POST',
        path: '/threads/%2B966501234567/file-upload-url',
        body: { clientRequestId: 'req-1', mime: 'image/png', size: 9 },
      },
    ]);
    expect(from).toHaveBeenCalledWith('wa-media');
    expect(uploadToSignedUrl).toHaveBeenCalledWith(SIGNED.path, 'tok', file, {
      contentType: 'image/png',
    });
  });

  it('a storage failure is an UploadError (file_upload)', async () => {
    mockApi.onWrite(() => SIGNED);
    from.mockReturnValue({ uploadToSignedUrl });
    uploadToSignedUrl.mockResolvedValue({ error: new Error('quota') });
    const err = await uploadChatFile({ phone: PHONE, requestId: 'req-1', file: png() }).catch(
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(UploadError);
    expect(err instanceof UploadError && err.code).toBe('file_upload');
  });

  it('an unsupported type never asks for a URL', async () => {
    const webp = new File(['x'], 'a.webp', { type: 'image/webp' });
    await expect(
      uploadChatFile({ phone: PHONE, requestId: 'r', file: webp }),
    ).rejects.toBeInstanceOf(UploadError);
    expect(mockApi.requests()).toEqual([]);
  });
});

describe('sendFile', () => {
  it('POSTs the path, name and caption to the thread', async () => {
    const sent = aMessageView({ phone_e164: PHONE, media_mime: 'image/png' });
    mockApi.onWrite(() => sent);
    const input = { clientRequestId: 'req-1', path: SIGNED.path, filename: 'صورة.png' };
    await expect(sendFile({ phone: PHONE, ...input, caption: 'تفضلي' })).resolves.toEqual(sent);
    expect(mockApi.writes()).toEqual([
      {
        method: 'POST',
        path: '/threads/%2B966501234567/file',
        body: {
          clientRequestId: 'req-1',
          path: SIGNED.path,
          filename: 'صورة.png',
          caption: 'تفضلي',
        },
      },
    ]);
  });
});

describe('threadPdfPageQuery (owner 2026-10-29)', () => {
  it('GETs one page of the chat PDF under its own key', async () => {
    const page = {
      url: 'https://s.test/p3.jpg',
      expires_at: '2026-10-29T12:00:00Z',
      page: 3,
      pages: 12,
      bytes: 1024,
    };
    mockApi.onRead(() => page);
    const q = threadPdfPageQuery(PHONE, 'm-1', 3);
    expect(q.queryKey).toEqual(['thread-pdf', PHONE, 'm-1', 3]);
    await expect(new QueryClient().fetchQuery(q)).resolves.toEqual(page);
    expect(mockApi.reads().map((r) => r.path)).toEqual([
      '/threads/%2B966501234567/messages/m-1/pdf/3',
    ]);
  });

  it('retries a 503 (busy, a failed render) twice; a 4xx or another failure never', () => {
    const { retry } = threadPdfPageQuery(PHONE, 'm-1', 1);
    if (typeof retry !== 'function') throw new Error('retry is a function');
    const busy = new ApiError(503, { code: 'pdf_busy' });
    expect([0, 1, 2].map((n) => retry(n, busy))).toEqual([true, true, false]);
    expect(retry(0, new ApiError(422, { code: 'pdf_no_preview' }))).toBe(false);
    expect(retry(0, new ApiError(502, { code: 'meta_error' }))).toBe(false);
  });
});
