import { describe, expect, it } from 'vitest';
import { bookingRequest, IDS } from '@/modules/teaching/booking/booking.fakes';
import { invoicePlan } from '@/modules/teaching/booking/invoice/family';
import {
  bodyOf,
  CAIRO_KIDS,
  codeOf,
  file,
  RIYADH_KIDS,
  S4,
  whoOf,
} from '@/modules/teaching/booking/invoice/family/family-invoices.plan.fakes';

const who = whoOf([...RIYADH_KIDS.slice(0, 1), ...CAIRO_KIDS]);
const planOf = (familyInvoices: unknown[]) => () => {
  const req = bookingRequest({
    studentIds: [IDS.s1, IDS.s3, S4],
    invoice: file('a'),
    familyInvoices,
  });
  return invoicePlan({ req, who, lead: null, required: true });
};

describe('invoicePlan — a bad familyInvoices entry is a 400 before anything is planned', () => {
  it('a student who is not booked → invoice_family', () => {
    expect(codeOf(planOf([{ studentId: IDS.s2, invoice: file('b') }]))).toBe('invoice_family');
  });

  it('a student of the first family (it pays through `invoice`) → invoice_family', () => {
    expect(codeOf(planOf([{ studentId: IDS.s1, invoice: file('b') }]))).toBe('invoice_family');
  });

  it('two entries for the same family (two of its children) → invoice_family_twice', () => {
    const twice = [
      { studentId: IDS.s3, invoice: file('b') },
      { studentId: S4, invoice: file('c') },
    ];
    expect(codeOf(planOf(twice))).toBe('invoice_family_twice');
  });

  it("the first family's file again for another family → invoice_path naming that family", () => {
    expect(bodyOf(planOf([{ studentId: IDS.s3, invoice: file('a') }]))).toEqual({
      code: 'invoice_path',
      message: 'invoice_path',
      studentId: IDS.s3,
    });
  });
});
