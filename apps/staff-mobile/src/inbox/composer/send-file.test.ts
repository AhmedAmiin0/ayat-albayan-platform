import { UploadError } from '@ab/client-core';
import { ApiError, t } from '@ab/mobile-kit';
import { ChatFileError, fileError, sendChatFile, type ChatFilePick } from './send-file';
import { message, PHONE } from '@/inbox/shared/thread-fixtures';
import { bySend, mockCall } from '@ab/testing/mock-call';

const mockApiSend = jest.fn();
const mockUpload = jest.fn();
const mockFrom = jest.fn((bucket: string) => ({ bucket, uploadToSignedUrl: mockUpload }));
const mockApi = mockCall();
mockApi.onWrite(bySend((...mockArgs: unknown[]) => mockApiSend(...mockArgs)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/lib/http/supabase', () => ({
  supabase: { storage: { from: (b: string) => mockFrom(b) } },
}));
jest.mock('expo-image-picker', () => ({
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));

const ID = '0b6f8d1e-6c1a-4a8e-9a57-2f8d1c3b4a5e';
const MB = 1024 * 1024;
const ROW = message({ id: 'c1111111-1111-4111-8111-111111111111' });
const pdf: ChatFilePick = {
  mime: 'application/pdf',
  bytes: new ArrayBuffer(3),
  size: 3,
  filename: 'خطة.pdf',
};
const signed = {
  bucket: 'wa-media',
  path: `out/u1/${ID}/x.pdf`,
  token: 'tok',
  signed_url: 'https://s.test/up',
};

const realFetch = globalThis.fetch;
beforeEach(() => {
  jest.clearAllMocks();
  mockUpload.mockResolvedValue({ data: {}, error: null });
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

test('send: the signed upload, then the file under the same clientRequestId, no caption', async () => {
  mockApiSend.mockResolvedValueOnce(signed).mockResolvedValueOnce(ROW);
  const sent = sendChatFile({ phone: PHONE, file: pdf, id: ID, maxBytes: 10 * MB });
  await expect(sent).resolves.toEqual(ROW);
  expect(mockApiSend).toHaveBeenNthCalledWith(
    1,
    'POST',
    '/threads/%2B966552147730/file-upload-url',
    {
      clientRequestId: ID,
      mime: 'application/pdf',
      size: 3,
    },
  );
  expect(mockFrom).toHaveBeenCalledWith('wa-media');
  expect(mockUpload).toHaveBeenCalledWith(signed.path, 'tok', pdf.bytes, {
    contentType: 'application/pdf',
  });
  expect(mockApiSend).toHaveBeenNthCalledWith(2, 'POST', '/threads/%2B966552147730/file', {
    clientRequestId: ID,
    path: signed.path,
    filename: 'خطة.pdf',
  });
});

test('refused before any request: too large (an image over Meta’s 5 MB) or the wrong type', async () => {
  const big = { ...pdf, mime: 'image/jpeg', size: 6 * MB };
  await expect(
    sendChatFile({ phone: PHONE, file: big, id: ID, maxBytes: 10 * MB }),
  ).rejects.toEqual(new ChatFileError('file_too_large'));
  const webp = { ...pdf, mime: 'image/webp' };
  await expect(
    sendChatFile({ phone: PHONE, file: webp, id: ID, maxBytes: 10 * MB }),
  ).rejects.toEqual(new ChatFileError('file_type'));
  expect(mockApiSend).not.toHaveBeenCalled();
});

test('a PDF follows the academy’s own limit', async () => {
  await expect(
    sendChatFile({ phone: PHONE, file: { ...pdf, size: 3 * MB }, id: ID, maxBytes: 2 * MB }),
  ).rejects.toEqual(new ChatFileError('file_too_large'));
});

test('Storage refusing the bytes is file_upload, and the file is never sent', async () => {
  mockApiSend.mockResolvedValueOnce(signed);
  mockUpload.mockResolvedValue({ data: null, error: new Error('denied') });
  const sent = sendChatFile({ phone: PHONE, file: pdf, id: ID, maxBytes: 10 * MB });
  await expect(sent).rejects.toEqual(new UploadError('denied'));
  expect(mockApiSend).toHaveBeenCalledTimes(1);
});

test('fileError: inbox.error.<code> for ours and for the API’s', () => {
  expect(fileError(new ChatFileError('file_upload'))).toBe(t.inbox.error.file_upload);
  expect(fileError(new UploadError('denied'))).toBe(t.inbox.error.file_upload);
  expect(fileError(new ApiError(403, { code: 'files_forbidden' }))).toBe(
    t.inbox.error.files_forbidden,
  );
  expect(fileError(new ApiError(409, { code: 'session_closed' }))).toBe(
    t.inbox.error.session_closed,
  );
  expect(fileError(new Error('x'))).toBe(t.inbox.error.send_failed);
});
