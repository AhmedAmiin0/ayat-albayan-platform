import { HttpException, HttpStatus } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { httpError } from '@/common/http/errors';
import { bookingRequest, IDS } from '@/modules/teaching/booking/booking.fakes';
import { chat, MSG, REQ, upload } from '@/modules/teaching/booking/invoice/booking.invoice.fakes';
import { familySetup } from '@/modules/teaching/booking/invoice/family/family-invoices.fakes';

const CAIRO = '+201001234567';
const DUBAI = '+971501234567';
const MSG2 = 'd2222222-2222-4222-8222-222222222222';
const MAX = 10 * 1024 * 1024;
const group = bookingRequest({
  clientRequestId: REQ,
  studentIds: [IDS.s1, IDS.s2, IDS.s3],
  invoice: upload,
});
const cairo = { studentId: IDS.s3, guardianId: IDS.g2, phones: [CAIRO], invoice: chat };
const dubai = {
  studentId: IDS.s2,
  guardianId: IDS.lead,
  phones: [DUBAI],
  invoice: { source: 'whatsapp', messageId: MSG2 } as const,
};
const uploaded = {
  studentId: IDS.s1,
  guardianId: IDS.missed,
  phones: [],
  invoice: { source: 'upload', path: `${REQ}/c.png` } as const,
};
const messages: Record<string, { id: string; phone_e164: string }> = {
  [MSG]: { id: MSG, phone_e164: CAIRO },
  [MSG2]: { id: MSG2, phone_e164: DUBAI },
};

describe("FamilyInvoices.resolve — every family's chat receipt in one read (R-PAY-03)", () => {
  it('reads the chat messages of all families at once, then copies each family its own file', async () => {
    const { families, media, storage } = familySetup();
    media.loadMany.mockResolvedValue((id: string) => messages[id]);
    const files = { families: [cairo, dubai, uploaded], maxBytes: MAX };
    const rows = await families.resolve(group, files);
    expect(media.loadMany).toHaveBeenCalledTimes(1);
    expect(media.loadMany).toHaveBeenCalledWith([MSG, MSG2]);
    expect(media.load).not.toHaveBeenCalled();
    expect(storage.copy).toHaveBeenCalledTimes(2);
    expect(rows.map((r) => [r.guardian_id, r.message_id])).toEqual([
      [IDS.g2, MSG],
      [IDS.lead, MSG2],
      [IDS.missed, null],
    ]);
  });

  it('upload receipts only: no chat id is asked for', async () => {
    const { families, media } = familySetup();
    await families.resolve(group, { families: [uploaded], maxBytes: MAX });
    expect(media.loadMany).toHaveBeenCalledWith([]);
    expect(media.load).not.toHaveBeenCalled();
  });

  it("a family's refused message names that family's student, not the first one's", async () => {
    const { families, media } = familySetup();
    media.loadMany.mockResolvedValue((id: string) => {
      if (id === MSG2) throw httpError(HttpStatus.NOT_FOUND, 'message_not_found');
      return messages[id];
    });
    const res = families.resolve(group, { families: [cairo, dubai], maxBytes: MAX });
    const e: unknown = await res.catch((err: unknown) => err);
    if (!(e instanceof HttpException)) throw new Error('expected an HttpException');
    expect(e.getStatus()).toBe(404);
    expect(e.getResponse()).toMatchObject({ code: 'message_not_found', studentId: IDS.s2 });
  });

  it("another family's chat in the preloaded message → 400 invoice_message for that family", async () => {
    const { families, media, storage } = familySetup();
    media.loadMany.mockResolvedValue(() => messages[MSG]);
    const res = families.resolve(group, { families: [dubai], maxBytes: MAX });
    const e: unknown = await res.catch((err: unknown) => err);
    if (!(e instanceof HttpException)) throw new Error('expected an HttpException');
    expect(e.getResponse()).toMatchObject({ code: 'invoice_message', studentId: IDS.s2 });
    expect(storage.copy).not.toHaveBeenCalled();
  });
});
