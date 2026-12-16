import type { InvoiceInput } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { bookingRequest, IDS } from '@/modules/teaching/booking/booking.fakes';
import {
  chat,
  code,
  MSG,
  REQ,
  upload,
} from '@/modules/teaching/booking/invoice/booking.invoice.fakes';
import { familySetup } from '@/modules/teaching/booking/invoice/family/family-invoices.fakes';

const CAIRO = '+201001234567';
const MAX = 10 * 1024 * 1024;
const job = (invoice: InvoiceInput, phones = [CAIRO]) => ({
  studentId: IDS.s3,
  guardianId: IDS.g2,
  phones,
  invoice,
});
const group = (over: Record<string, unknown> = {}) =>
  bookingRequest({ clientRequestId: REQ, studentIds: [IDS.s1, IDS.s3], invoice: upload, ...over });

describe("FamilyInvoices.resolve — each other family's file (R-PAY-03, R-NFR-02)", () => {
  it('one family: nothing is read or copied', async () => {
    const { families, repo } = familySetup();
    expect(await families.resolve(group(), { families: [], maxBytes: MAX })).toEqual([]);
    expect(repo.storedFamilies).not.toHaveBeenCalled();
  });

  it("copies the other family's chat file into the request folder, with its guardian", async () => {
    const { families, media } = familySetup();
    media.loadMany.mockResolvedValue(() => ({ id: MSG, phone_e164: CAIRO }));
    const rows = await families.resolve(group(), { families: [job(chat)], maxBytes: MAX });
    expect(rows).toEqual([
      {
        kind: 'package',
        storage_path: `${REQ}/wa-${MSG}.png`,
        mime: 'image/png',
        size_bytes: 2048,
        source: 'whatsapp',
        message_id: MSG,
        client_request_id: REQ,
        guardian_id: IDS.g2,
      },
    ]);
  });

  it("a message from another family's chat → 400 invoice_message, nothing copied", async () => {
    const { families, storage } = familySetup();
    const res = families.resolve(group(), { families: [job(chat)], maxBytes: MAX });
    expect(await code(res)).toEqual({ status: 400, code: 'invoice_message' });
    expect(storage.copy).not.toHaveBeenCalled();
  });

  it('an upload outside the request folder → 400 invoice_path (the same checks as `invoice`)', async () => {
    const { families } = familySetup();
    const stray = job({ source: 'upload', path: 'other/b.png' });
    expect(await code(families.resolve(group(), { families: [stray], maxBytes: MAX }))).toEqual({
      status: 400,
      code: 'invoice_path',
    });
  });

  it('a replay skips the families it already stored: nothing is copied again', async () => {
    const { families, repo, media } = familySetup();
    repo.storedFamilies.mockResolvedValue([IDS.g2]);
    expect(await families.resolve(group(), { families: [job(chat)], maxBytes: MAX })).toEqual([]);
    expect(repo.storedFamilies).toHaveBeenCalledWith(REQ);
    expect(media.load).not.toHaveBeenCalled();
  });

  it('no clientRequestId (the folder and the replay key) → 400 request_id_required', async () => {
    const { families } = familySetup();
    const res = families.resolve(group({ clientRequestId: undefined }), {
      families: [job(chat)],
      maxBytes: MAX,
    });
    expect(await code(res)).toEqual({ status: 400, code: 'request_id_required' });
  });
});
