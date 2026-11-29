import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { paidAtFor, uploadReceipt } from '@/features/finance/payments/api';
import { ReceiptField, receiptProblem } from '@/features/finance/payments/attachments/ReceiptField';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
const uploadToSignedUrl = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/lib/http/supabase', () => ({
  supabase: { storage: { from: () => ({ uploadToSignedUrl }) } },
}));

const SIGNED = { bucket: 'receipts', path: 'sub-1/abc.jpg', token: 'tok', signed_url: 'https://x' };
const file = (type: string, size = 2048) =>
  new File([new Uint8Array(size)], 'receipt.jpg', { type });

describe('receipts (R-PAY-01, R-MOB-02)', () => {
  beforeEach(() => {
    mockApi.reset('read');
    mockApi.reset('write');
    uploadToSignedUrl.mockReset();
  });

  it('upload: a signed URL for the package, then the file straight to the bucket', async () => {
    mockApi.onWrite(() => SIGNED);
    uploadToSignedUrl.mockResolvedValue({ data: {}, error: null });
    const f = file('image/jpeg');
    expect(await uploadReceipt({ subscriptionId: 'sub-1', file: f })).toBe('sub-1/abc.jpg');
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/payments/receipt-upload-url',
      body: { subscriptionId: 'sub-1', mime: 'image/jpeg', size: 2048 },
    });
    expect(uploadToSignedUrl).toHaveBeenCalledWith('sub-1/abc.jpg', 'tok', f, {
      contentType: 'image/jpeg',
    });
  });

  it('a failed upload throws (the payment is not recorded)', async () => {
    mockApi.onWrite(() => SIGNED);
    uploadToSignedUrl.mockResolvedValue({ data: null, error: new Error('denied') });
    await expect(
      uploadReceipt({ subscriptionId: 'sub-1', file: file('image/png') }),
    ).rejects.toThrow('denied');
  });

  it('type and size are checked before uploading', () => {
    expect(receiptProblem(null)).toBeNull();
    expect(receiptProblem(file('image/jpeg'))).toBeNull();
    expect(receiptProblem(file('audio/mpeg'))).toBe('receipt_type');
    expect(receiptProblem(file('application/pdf', 10 * 1024 * 1024 + 1))).toBe('receipt_too_large');
  });

  it('the picker previews an image and can drop it before saving', () => {
    URL.createObjectURL = vi.fn(() => 'blob:receipt');
    URL.revokeObjectURL = vi.fn();
    const onChange = vi.fn();
    const { rerender } = render(<ReceiptField file={null} onChange={onChange} />);
    const f = file('image/jpeg');
    fireEvent.change(screen.getByLabelText(t.payments.addReceipt), { target: { files: [f] } });
    expect(onChange).toHaveBeenCalledWith(f);
    rerender(<ReceiptField file={f} onChange={onChange} />);
    expect(screen.getByRole('img', { name: t.payments.receipt }).getAttribute('src')).toBe(
      'blob:receipt',
    );
    fireEvent.click(screen.getByRole('button', { name: t.payments.removeReceipt }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('paid date: today is now, an earlier day is noon Riyadh (never in the future)', () => {
    const now = new Date('2026-10-02T09:00:00Z');
    expect(paidAtFor('2026-10-02', now)).toBe('2026-10-02T09:00:00.000Z');
    expect(paidAtFor('2026-09-30', now)).toBe('2026-09-30T09:00:00.000Z');
  });
});
