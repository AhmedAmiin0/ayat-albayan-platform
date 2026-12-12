import { bookingRequestSchema } from '@ab/shared';
import { familyInvoiceMissing, groupOpen, hasOtherFamilies } from '@/booking/group';
import { refusedFamily } from '@/booking/group/group-body';
import { toBookingRequest } from '@/booking/trial/lib/booking-body';
import { draft, UPLOADED } from '@/booking/testing/fixtures';
import { lina, MOTHER_SAMI, omar, sami } from '@/booking/testing/group';

const REQ = '99999999-9999-4999-8999-999999999999';
const KEPT = 'c1000000-0000-4000-8000-000000000001';
const existing = { requestId: REQ, choice: { existingId: KEPT } };
const CHAT = { source: 'whatsapp' as const, messageId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' };
const fromChat = { ...CHAT, mime: 'application/pdf', uri: null };
const group = [sami, omar, lina];
const paidGroup = draft({
  pkg: '8',
  invoice: UPLOADED,
  group,
  familyInvoices: [
    { phone: omar.guardianPhone, invoice: fromChat },
    { phone: MOTHER_SAMI, invoice: UPLOADED },
  ],
});

test('the child on file alone: the body is exactly today’s, with no familyInvoices', () => {
  const body = toBookingRequest(draft({ pkg: '8', invoice: UPLOADED }), existing);
  expect(body).toMatchObject({ studentIds: [KEPT] });
  expect(body).not.toHaveProperty('familyInvoices');
});

test('a paid group: the child on file first, then the others; one invoice per other family', () => {
  const body = toBookingRequest(paidGroup, existing);
  expect(body).toMatchObject({
    studentIds: [KEPT, sami.id, omar.id, lina.id],
    invoice: { source: 'upload' },
    familyInvoices: [
      { studentId: sami.id, invoice: { source: 'upload', path: UPLOADED.source === 'upload' ? UPLOADED.path : '' } },
      { studentId: omar.id, invoice: CHAT },
    ],
  });
  expect(JSON.stringify(body)).not.toContain('file:///');
  expect(bookingRequestSchema.safeParse(body).success).toBe(true);
});

test('a trial group sends every student but no invoice at all', () => {
  const trial = draft({ group, familyInvoices: paidGroup.familyInvoices });
  const body = toBookingRequest(trial, existing);
  expect(body).toMatchObject({ studentIds: [KEPT, sami.id, omar.id, lina.id] });
  expect(body).not.toHaveProperty('familyInvoices');
});

test('a new lead student books alone: the added students never ride along', () => {
  const body = toBookingRequest(paidGroup, { requestId: REQ, choice: { force: true } });
  expect(body).toMatchObject({ force: true, newStudent: { name: 'يوسف' } });
  expect(body).not.toHaveProperty('studentIds');
  expect(body).not.toHaveProperty('familyInvoices');
});

test('booking the child on file waits for every other family’s invoice, on a paid lesson only', () => {
  const choice = { existingId: KEPT };
  const halfPaid = { ...paidGroup, familyInvoices: paidGroup.familyInvoices?.slice(0, 1) };
  expect(familyInvoiceMissing(halfPaid, choice)).toBe(true);
  expect(familyInvoiceMissing(paidGroup, choice)).toBe(false);
  expect(familyInvoiceMissing({ ...halfPaid, kind: 'trial' }, choice)).toBe(false);
  expect(familyInvoiceMissing(halfPaid, { force: true })).toBe(false);
  expect(familyInvoiceMissing(halfPaid, null)).toBe(false);
  expect(familyInvoiceMissing(draft({ pkg: '8' }), choice)).toBe(false);
});

test('the group opens on the duplicate notice or once the child on file is chosen, never in sales', () => {
  const duplicate = { kind: 'duplicate' as const, candidates: [] };
  const error = { kind: 'error' as const, text: 'x' };
  expect(groupOpen({ sales: false, choice: null, failure: duplicate })).toBe(true);
  expect(groupOpen({ sales: false, choice: { existingId: KEPT }, failure: error })).toBe(true);
  expect(groupOpen({ sales: false, choice: { force: true }, failure: null })).toBe(false);
  expect(groupOpen({ sales: false, choice: null, failure: error })).toBe(false);
  expect(groupOpen({ sales: true, choice: { existingId: KEPT }, failure: duplicate })).toBe(false);
});

test('other families count once a child of theirs is added', () => {
  expect(hasOtherFamilies(draft())).toBe(false);
  expect(hasOtherFamilies(draft({ group: [] }))).toBe(false);
  expect(hasOtherFamilies(draft({ group: [sami] }))).toBe(true);
});

test('a refused file names its family by any of its children; other failures name none', () => {
  const text = 'x';
  const byLina = { kind: 'familyInvoice' as const, studentId: lina.id, text };
  expect(refusedFamily(byLina, group)).toEqual({ phone: MOTHER_SAMI, text });
  expect(refusedFamily({ ...byLina, studentId: KEPT }, group)).toBeNull();
  expect(refusedFamily({ kind: 'invoice', text }, group)).toBeNull();
  expect(refusedFamily(null, group)).toBeNull();
});
