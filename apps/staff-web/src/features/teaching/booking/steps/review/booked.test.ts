import type { BookingResult } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { bookedReceipts, chatPhone, mediaPhone, subscribeTargets } from './booked';
import { emptyDraft } from '@/features/teaching/booking/draft/draft';

const RESULT: BookingResult = {
  rule_id: 'r-1',
  invoice_id: null,
  student_ids: ['s-new'],
  guardian_ids: ['g-1'],
  lessons: [],
  message_ids: [],
};
const LEAD = {
  ...emptyDraft({ leadId: 'lead-1' }),
  newStudent: { name: ' جود ', guardianName: 'أم جود', guardianPhone: '0501234567' },
};

describe('after a booking (R-SUB-01)', () => {
  it('a regular package offers the subscription for the booked student; a trial does not', () => {
    expect(subscribeTargets(LEAD, RESULT)).toEqual([{ id: 's-new', name: 'جود', code: null }]);
    expect(subscribeTargets({ ...LEAD, kind: 'trial', pkg: 'trial' }, RESULT)).toEqual([]);
    expect(subscribeTargets(LEAD, { ...RESULT, student_ids: [] })).toEqual([]);
  });

  it('a makeup consumes no package, so it never offers the subscription (R-SCH-10)', () => {
    const picked = { id: 's-new', name: 'جود', code: 'AB-0184' };
    const makeup = { ...emptyDraft({ kind: 'makeup' }), students: [picked] };
    expect(subscribeTargets(makeup, RESULT)).toEqual([]);
  });

  it('the assistant’s course follows the subscription she made: no second one offered', () => {
    const picked = { id: 's-new', name: 'جود', code: 'AB-0184' };
    const course = { perWeek: 2, lessonsTotal: 8, package: '8' as const, startsOn: '2026-10-03' };
    expect(subscribeTargets({ ...emptyDraft(), students: [picked], course }, RESULT)).toEqual([]);
  });

  it('a group lesson offers the subscription for each booked student, names and codes kept', () => {
    const picked = { id: 's-1', name: 'سهيلة', code: 'AB-0183' };
    const other = { id: 's-2', name: 'ريم', code: 'AB-0190' };
    const draft = { ...emptyDraft(), students: [picked, other] };
    const booked = { ...RESULT, student_ids: ['s-1', 's-2'] };
    expect(subscribeTargets(draft, booked)).toEqual([picked, other]);
  });

  it('the way back to the lead’s chat is their number in E.164', () => {
    expect(chatPhone(LEAD)).toBe('+966501234567');
    expect(
      chatPhone({ ...LEAD, newStudent: { ...LEAD.newStudent, guardianPhone: '12' } }),
    ).toBeNull();
    expect(chatPhone(emptyDraft())).toBeNull();
  });

  it('«من المحادثة» lists the student’s guardian chat, else the lead’s (R-MSG-06)', () => {
    expect(mediaPhone({ ...emptyDraft(), chatPhone: '+201001234567' })).toBe('+201001234567');
    expect(mediaPhone(LEAD)).toBe('+966501234567');
    expect(mediaPhone(emptyDraft())).toBeNull();
  });
});

describe('the receipts of a group lesson of two families (R-PAY-03)', () => {
  const SUHAILA = { id: 's-1', name: 'سهيلة', code: 'AB-0183' };
  const REEM = { id: 's-2', name: 'ريم', code: 'AB-0190' };
  // GET /invoices?ruleId lists newest first: the other family's row comes before the first's.
  const LIST = [
    { id: 'inv-2', students: [REEM] },
    { id: 'inv-1', students: [SUHAILA] },
  ];

  it('shows the first family’s invoice until someone subscribes', () => {
    const r = bookedReceipts(LIST, { payer: undefined, firstId: 'inv-1' });
    expect(r).toEqual({ shown: LIST[1], payerInvoice: undefined });
    expect(bookedReceipts(LIST, { payer: undefined, firstId: null }).shown).toBe(LIST[1]);
  });

  it('records the payment against the payer’s own family invoice, and shows it', () => {
    expect(bookedReceipts(LIST, { payer: SUHAILA, firstId: 'inv-1' })).toEqual({
      shown: LIST[1],
      payerInvoice: LIST[1],
    });
    expect(bookedReceipts(LIST, { payer: REEM, firstId: 'inv-1' })).toEqual({
      shown: LIST[0],
      payerInvoice: LIST[0],
    });
  });

  it('offers no invoice to record from when none lists the payer', () => {
    const stranger = { id: 's-9', name: 'مها', code: null };
    expect(bookedReceipts(LIST, { payer: stranger, firstId: 'inv-1' })).toEqual({
      shown: LIST[1],
      payerInvoice: undefined,
    });
    expect(bookedReceipts([], { payer: REEM, firstId: null })).toEqual({});
  });
});
