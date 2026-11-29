import { bySend, mockCall } from '@ab/testing/mock-call';
import type { Receipt } from '@/core/lib/receipts/receipt';
import { ReceiptUploadError } from '@/core/lib/receipts/upload-receipt';
import { uploadTeacherReceipt } from './upload-receipt';

const mockApiSend = jest.fn();
const mockApi = mockCall();
mockApi.onWrite(bySend((...mockArgs: unknown[]) => mockApiSend(...mockArgs)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockUpload = jest.fn();
jest.mock('@ab/mobile-kit/lib/http/supabase', () => ({
  supabase: { storage: { from: () => ({ uploadToSignedUrl: mockUpload }) } },
}));

const receipt: Receipt = {
  uri: 'file:///r.jpg',
  mime: 'image/jpeg',
  bytes: new ArrayBuffer(3),
  size: 3,
};
const signed = { bucket: 'receipts', path: 't1/0b1c.jpg', token: 'tok', signed_url: 'u' };

beforeEach(() => jest.clearAllMocks());

test('signs under the teacher’s folder, uploads the bytes, returns the path', async () => {
  mockApiSend.mockResolvedValue(signed);
  mockUpload.mockResolvedValue({ error: null });
  await expect(uploadTeacherReceipt('t1', receipt)).resolves.toBe('t1/0b1c.jpg');
  expect(mockApiSend).toHaveBeenCalledWith('POST', '/teacher-earnings/t1/receipt-upload-url', {
    mime: 'image/jpeg',
    size: 3,
  });
  expect(mockUpload).toHaveBeenCalledWith('t1/0b1c.jpg', 'tok', receipt.bytes, {
    contentType: 'image/jpeg',
  });
});

test('Storage refuses the file: ReceiptUploadError', async () => {
  mockApiSend.mockResolvedValue(signed);
  mockUpload.mockResolvedValue({ error: new Error('mime') });
  await expect(uploadTeacherReceipt('t1', receipt)).rejects.toBeInstanceOf(ReceiptUploadError);
});
