import { describe, expect, it } from 'vitest';
import { bookingBaseSchema } from '../../scheduling';

const RULE = {
  teacherId: '6f1c2b8e-0d0a-4c8e-9a51-2a6b0f6d9e11',
  byday: [6],
  startTimeLocal: '12:00',
  tz: 'Asia/Riyadh',
  durationMin: 45,
  startsOn: '2026-12-05',
  package: '8',
};
const KID = '5a000000-0000-4000-8000-000000000002';
const MESSAGE = '7d1c6a52-3b7e-4f0e-9a51-2f7c3e9b8a10';

describe('booking body familyInvoices (a group lesson of several families)', () => {
  it('keeps each other family invoice, named by one of its students', () => {
    const familyInvoices = [{ studentId: KID, invoice: { source: 'whatsapp', messageId: MESSAGE } }];
    const parsed = bookingBaseSchema.parse({ ...RULE, familyInvoices });
    expect(parsed.familyInvoices).toEqual(familyInvoices);
    expect(bookingBaseSchema.parse(RULE)).not.toHaveProperty('familyInvoices');
  });

  it('refuses an entry without a student id or a valid invoice', () => {
    const noStudent = [{ invoice: { source: 'upload', path: 'p' } }];
    const badInvoice = [{ studentId: KID, invoice: { source: 'upload', path: '' } }];
    expect(bookingBaseSchema.safeParse({ ...RULE, familyInvoices: noStudent }).success).toBe(false);
    const bad = bookingBaseSchema.safeParse({ ...RULE, familyInvoices: badInvoice });
    expect(bad.success).toBe(false);
  });

  it('takes at most five other families', () => {
    const one = { studentId: KID, invoice: { source: 'upload', path: 'p' } };
    const six = Array.from({ length: 6 }, () => one);
    expect(bookingBaseSchema.safeParse({ ...RULE, familyInvoices: six }).success).toBe(false);
  });
});
