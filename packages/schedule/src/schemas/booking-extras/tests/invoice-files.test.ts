import { describe, expect, it } from 'vitest';
import { invoiceInputSchema, invoiceUploadSchema } from '../booking-extras';

const LESSON = '1b7c6a52-6a7e-4b38-9a3f-1c2d3e4f5a99';

describe('invoice schemas', () => {
  it('upload: image/PDF up to 10 MB', () => {
    const base = { clientRequestId: LESSON, mime: 'application/pdf', size: 10 * 1024 * 1024 };
    expect(invoiceUploadSchema.safeParse(base).success).toBe(true);
    const type = invoiceUploadSchema.safeParse({ ...base, mime: 'audio/mpeg' });
    expect(type.error?.issues[0]?.message).toBe('invoice_type');
    const big = invoiceUploadSchema.safeParse({ ...base, size: base.size + 1 });
    expect(big.error?.issues[0]?.message).toBe('invoice_too_large');
    expect(invoiceUploadSchema.safeParse({ ...base, size: 0 }).success).toBe(false);
  });

  it('input: path must be non-empty', () => {
    expect(invoiceInputSchema.safeParse({ source: 'upload', path: '' }).success).toBe(false);
    expect(invoiceInputSchema.safeParse({ source: 'upload', path: 'a' }).success).toBe(true);
  });
});
