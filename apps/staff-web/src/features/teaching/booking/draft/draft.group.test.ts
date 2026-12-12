import { bookingRequestSchema } from '@ab/shared';
import type { BookingTeacherOption } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import { emptyDraft, stepReady, toBookingRequest, type BookingDraft } from './draft';
import { addGuest, canAddGuest, firstFamilyCount } from './draft.families';
import { kindPatch } from './draft.kind';

const TEACHER: BookingTeacherOption = {
  id: '6f1c2a3e-1b2c-4d5e-8f90-123456789abc',
  display_name_ar: 'أبرار',
  gender: 'female',
  programs: ['quran'],
  tz: 'Africa/Cairo',
  meeting_link: null,
  platform_classroom: false,
  students_count: 3,
  max_students: 10,
  has_availability: true,
};
const STUDENT = { id: '0b5e7d1a-2c3d-4e5f-9a8b-7c6d5e4f3a2b', name: 'سهيلة', code: 'AB-0183' };
const ROW = {
  id: '2d7a9f3c-4e5f-4a6b-9c0d-9e8f7a6b5c4d',
  name: 'ريم',
  code: 'AB-0190',
  guardian_name: 'أم ريم',
  guardian_phone: '+201001234567',
};
const UPLOAD = {
  source: 'upload',
  path: 'req/a.png',
  name: 'a.png',
  mime: 'image/png',
  preview: null,
} as const;
const MESSAGE_ID = '3e8b0a4d-5f6a-4b7c-8d1e-0f9a8b7c6d5e';
const CHAT = {
  source: 'whatsapp',
  messageId: MESSAGE_ID,
  mime: 'application/pdf',
  preview: null,
} as const;

const single = (o: Partial<BookingDraft> = {}): BookingDraft => ({
  ...emptyDraft(),
  chatPhone: '+966501234567',
  students: [STUDENT],
  tz: 'Asia/Riyadh',
  teacher: TEACHER,
  startsAt: '2026-10-04T14:00:00.000Z',
  invoice: UPLOAD,
  ...o,
});
const group = (o: Partial<BookingDraft> = {}): BookingDraft => {
  const d = single(o);
  return { ...d, ...addGuest(d, ROW) };
};

describe('the invoice step of a group lesson of two families (R-PAY-03)', () => {
  it('waits for the other family’s invoice too', () => {
    expect(stepReady(single(), 'invoice')).toBe(true);
    expect(stepReady(group(), 'invoice')).toBe(false);
    const familyInvoices = { [ROW.guardian_phone]: CHAT };
    expect(stepReady(group({ familyInvoices }), 'invoice')).toBe(true);
    expect(stepReady(group({ invoice: null, familyInvoices }), 'invoice')).toBe(false);
  });
});

describe('POST /booking of a group lesson of two families', () => {
  it('a single family sends no familyInvoices key', () => {
    const body = toBookingRequest(single());
    expect(body && 'familyInvoices' in body).toBe(false);
  });

  it('sends both students and the other family’s invoice named by its student', () => {
    const body = toBookingRequest(group({ familyInvoices: { [ROW.guardian_phone]: CHAT } }));
    expect(body).toMatchObject({
      studentIds: [STUDENT.id, ROW.id],
      invoice: { source: 'upload', path: 'req/a.png' },
      familyInvoices: [
        { studentId: ROW.id, invoice: { source: 'whatsapp', messageId: MESSAGE_ID } },
      ],
    });
    expect(bookingRequestSchema.safeParse(body).success).toBe(true);
  });

  it('a trial of two families sends no invoice at all', () => {
    const d = group({
      kind: 'trial',
      pkg: 'trial',
      familyInvoices: { [ROW.guardian_phone]: CHAT },
    });
    const body = toBookingRequest(d);
    expect(body && ('invoice' in body || 'familyInvoices' in body)).toBe(false);
  });

  it('changing the booking type drops every family’s invoice', () => {
    const d = group({ familyInvoices: { [ROW.guardian_phone]: CHAT } });
    expect(kindPatch(d, 'trial')).toMatchObject({ invoice: null, familyInvoices: {} });
  });
});

const rowOf = (n: number, phone = `+2010012345${n}`) => ({
  ...ROW,
  id: `s-${n}`,
  guardian_phone: phone,
});
const lessonOf = (rows: ReturnType<typeof rowOf>[]) => {
  const d = rows.reduce((acc, r) => ({ ...acc, ...addGuest(acc, r) }), single());
  return { picked: d.students, guests: d.guests ?? [], familyPhone: d.chatPhone };
};

describe('adding other families to a group lesson (FAMILY_INVOICES_MAX)', () => {
  const five = lessonOf([1, 2, 3, 4, 5].map((n) => rowOf(n)));

  it('stops at five other families, but a sibling of one of them still joins', () => {
    expect(canAddGuest(rowOf(6), five)).toBe(false);
    expect(canAddGuest(rowOf(7, rowOf(3).guardian_phone), five)).toBe(true);
    expect(canAddGuest(rowOf(6), lessonOf([1, 2, 3, 4].map((n) => rowOf(n))))).toBe(true);
  });

  it('never adds the first family, nor a student already in the lesson', () => {
    expect(canAddGuest({ ...rowOf(8), guardian_phone: '+966501234567' }, five)).toBe(false);
    expect(canAddGuest(rowOf(2), five)).toBe(false);
  });
});

describe('the price of a group lesson of several families', () => {
  it('quotes the first family for its own children only, at least one', () => {
    expect(firstFamilyCount(group())).toBe(1);
    expect(firstFamilyCount(single())).toBe(1);
    expect(firstFamilyCount(single({ students: [] }))).toBe(1);
    const sibling = { id: 's-sib', name: 'نور', code: null };
    expect(firstFamilyCount(group({ students: [STUDENT, sibling] }))).toBe(2);
  });
});
