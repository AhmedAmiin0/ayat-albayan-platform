import { HttpException, HttpStatus } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { httpError } from '@/common/http/errors';
import { bookingRequest, IDS } from '@/modules/teaching/booking/booking.fakes';
import {
  chat,
  MSG,
  paid,
  REQ,
  SCOPE,
  upload,
} from '@/modules/teaching/booking/invoice/booking.invoice.fakes';
import { familySetup } from '@/modules/teaching/booking/invoice/family/family-invoices.fakes';

const CAIRO = '+201001234567';
const MAX = 10 * 1024 * 1024;
const GIF = Uint8Array.of(0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0, 0, 0, 0, 0, 0);
const group = bookingRequest({
  clientRequestId: REQ,
  studentIds: [IDS.s1, IDS.s3],
  invoice: upload,
});
const other = { studentId: IDS.s3, guardianId: IDS.g2, phones: [CAIRO] };

async function failure(p: Promise<unknown>) {
  const e: unknown = await p.catch((err: unknown) => err);
  if (!(e instanceof HttpException)) throw new Error('expected an HttpException');
  return { status: e.getStatus(), body: e.getResponse() };
}

describe("FamilyInvoices.resolve — a refused family file names that family's student", () => {
  it('410 media_expired keeps its status and code, with the studentId beside them', async () => {
    const { families, media } = familySetup();
    media.loadMany.mockResolvedValue(() => {
      throw httpError(HttpStatus.GONE, 'media_expired');
    });
    const res = families.resolve(group, { families: [{ ...other, invoice: chat }], maxBytes: MAX });
    expect(await failure(res)).toEqual({
      status: 410,
      body: { code: 'media_expired', message: 'media_expired', studentId: IDS.s3 },
    });
  });

  it('400 invoice_type (the bytes are not the mime Storage reports) names the family', async () => {
    const { families, storage } = familySetup();
    storage.head.mockResolvedValue(GIF);
    const file = { source: 'upload', path: `${REQ}/b.png` } as const;
    const res = families.resolve(group, { families: [{ ...other, invoice: file }], maxBytes: MAX });
    expect(await failure(res)).toEqual({
      status: 400,
      body: { code: 'invoice_type', message: 'invoice_type', studentId: IDS.s3 },
    });
  });

  it('a body the details of which go beyond the code keeps them (meta_code)', async () => {
    const { families, media } = familySetup();
    media.loadMany.mockResolvedValue(() => ({ id: MSG, phone_e164: CAIRO }));
    const meta = httpError(HttpStatus.BAD_GATEWAY, 'meta_error', { meta_code: 190 });
    media.cache.mockRejectedValue(meta);
    const res = families.resolve(group, { families: [{ ...other, invoice: chat }], maxBytes: MAX });
    expect(await failure(res)).toEqual({
      status: 502,
      body: { code: 'meta_error', message: 'meta_error', meta_code: 190, studentId: IDS.s3 },
    });
  });

  it('an error that is not an HTTP answer is passed on as it is', async () => {
    const { families, media } = familySetup();
    const down = new Error('storage down');
    media.loadMany.mockRejectedValue(down);
    const res = families.resolve(group, { families: [{ ...other, invoice: chat }], maxBytes: MAX });
    expect(await res.catch((e: unknown) => e)).toBe(down);
  });
});

describe('BookingInvoices.resolve — the first family keeps its errors as they were', () => {
  it('410 media_expired on `invoice` carries no studentId', async () => {
    const { invoices, media } = familySetup();
    media.load.mockRejectedValue(httpError(HttpStatus.GONE, 'media_expired'));
    expect(await failure(invoices.resolve(paid({ invoice: chat }), SCOPE))).toEqual({
      status: 410,
      body: { code: 'media_expired', message: 'media_expired' },
    });
  });
});
