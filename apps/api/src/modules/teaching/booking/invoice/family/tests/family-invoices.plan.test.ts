import { describe, expect, it } from 'vitest';
import { bookingRequest, IDS, leadRequest } from '@/modules/teaching/booking/booking.fakes';
import { invoicePlan } from '@/modules/teaching/booking/invoice/family';
import {
  CAIRO,
  CAIRO_KIDS,
  codeOf,
  file,
  RIYADH,
  RIYADH_KIDS,
  whoOf,
} from '@/modules/teaching/booking/invoice/family/family-invoices.plan.fakes';

const both = whoOf([...RIYADH_KIDS, ...CAIRO_KIDS]);
const plan = (over: Record<string, unknown>, required = true) =>
  invoicePlan({ req: bookingRequest(over), who: both, lead: null, required });

describe('invoicePlan — one family (R-PAY-03)', () => {
  it('siblings of one family need no other invoice, and keep their own chat', () => {
    const out = invoicePlan({
      req: bookingRequest(),
      who: whoOf(RIYADH_KIDS),
      lead: null,
      required: true,
    });
    expect(out).toEqual({ phones: [RIYADH], families: [] });
  });

  it("the lead path has no members: the new family and the lead's own chat, nothing else asked", () => {
    const req = leadRequest({ package: '8', invoice: file('a') });
    const booked = [
      { name: 'ريم', guardian: { id: null, phone_e164: '+966501234567', tz: 'Asia/Riyadh' } },
    ];
    const out = invoicePlan({
      req,
      who: { booked, members: [] },
      lead: { phone_e164: '+201001112223' },
      required: true,
    });
    expect(out).toEqual({ phones: ['+966501234567', '+201001112223'], families: [] });
  });
});

describe('invoicePlan — a group lesson of two families (R-PAY-03, R-NFR-02)', () => {
  const two = { studentIds: [IDS.s1, IDS.s3], invoice: file('a') };

  it('the other family pays with its own invoice, saved only from its own chat', () => {
    const out = plan({ ...two, familyInvoices: [{ studentId: IDS.s3, invoice: file('b') }] });
    expect(out).toEqual({
      phones: [RIYADH],
      families: [{ studentId: IDS.s3, guardianId: IDS.g2, phones: [CAIRO], invoice: file('b') }],
    });
  });

  it("the first member's family keeps only its own chat for `invoice`", () => {
    const who = whoOf([...CAIRO_KIDS, ...RIYADH_KIDS]);
    const req = bookingRequest({
      ...two,
      familyInvoices: [{ studentId: IDS.s1, invoice: file('b') }],
    });
    const out = invoicePlan({ req, who, lead: null, required: true });
    expect(out.phones).toEqual([CAIRO]);
    expect(out.families).toEqual([
      { studentId: IDS.s1, guardianId: IDS.g1, phones: [RIYADH], invoice: file('b') },
    ]);
  });

  it('no invoice for the other family → 400 invoice_family_missing', () => {
    expect(codeOf(() => plan(two))).toBe('invoice_family_missing');
  });

  it('waived by the caller: a missing family is fine, a given one is still kept', () => {
    expect(plan(two, false).families).toEqual([]);
    const given = plan(
      { ...two, familyInvoices: [{ studentId: IDS.s3, invoice: file('b') }] },
      false,
    );
    expect(given.families).toHaveLength(1);
  });

  it('a trial ignores familyInvoices like it drops a stray invoice', () => {
    const stray = [{ studentId: IDS.missing, invoice: file('b') }];
    const trial = { package: 'trial', studentIds: [IDS.s1, IDS.s3], familyInvoices: stray };
    expect(plan(trial).families).toEqual([]);
  });
});
