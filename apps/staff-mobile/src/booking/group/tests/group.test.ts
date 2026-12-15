import { FAMILY_INVOICES_MAX } from '@ab/schedule';
import {
  addMember,
  canAdd,
  familyInvoiceOf,
  memberOf,
  otherFamilies,
  removeMember,
  setFamilyInvoice,
} from '@/booking/group';
import { UPLOADED } from '@/booking/testing/fixtures';
import { CHAT_PHONE, lina, MOTHER_SAMI, omar, row, sami } from '@/booking/testing/group';

const empty = { group: [], familyInvoices: [] };

test('a search row becomes a member with its family number in E.164', () => {
  expect(memberOf(row({ guardian_phone: '00966552000001' }))).toEqual(sami);
});

test('families: one per guardian number, in the order added, named by its first student', () => {
  expect(otherFamilies([sami, omar, lina])).toEqual([
    { phone: MOTHER_SAMI, guardianName: 'أم سامي', studentId: sami.id },
    { phone: omar.guardianPhone, guardianName: 'أبو عمر', studentId: omar.id },
  ]);
  expect(otherFamilies([])).toEqual([]);
});

test('another family’s child can join; the chat’s own family and an added child cannot', () => {
  expect(canAdd(row(), { chatPhone: CHAT_PHONE, members: [] })).toBe(true);
  const own = row({ guardian_phone: '00971501234567' });
  expect(canAdd(own, { chatPhone: CHAT_PHONE, members: [] })).toBe(false);
  expect(canAdd(row(), { chatPhone: CHAT_PHONE, members: [sami] })).toBe(false);
  expect(canAdd(row({ id: lina.id }), { chatPhone: CHAT_PHONE, members: [sami] })).toBe(true);
});

test(`at most ${FAMILY_INVOICES_MAX} other families, but a known family may add another child`, () => {
  const members = Array.from({ length: FAMILY_INVOICES_MAX }, (_, i) => ({
    ...omar,
    id: `b100000${i}-0000-4000-8000-000000000000`,
    guardianPhone: `+20100123450${i}`,
  }));
  expect(canAdd(row(), { chatPhone: CHAT_PHONE, members })).toBe(false);
  const known = row({ id: lina.id, guardian_phone: '+201001234500' });
  expect(canAdd(known, { chatPhone: CHAT_PHONE, members })).toBe(true);
});

test('removing a family’s last child drops its invoice; a family with a child left keeps it', () => {
  const three = addMember(addMember(addMember(empty, sami), lina), omar);
  const withInvoices = setFamilyInvoice(
    setFamilyInvoice(three, MOTHER_SAMI, UPLOADED),
    omar.guardianPhone,
    UPLOADED,
  );
  const noOmar = removeMember(withInvoices, omar.id);
  expect(noOmar.group).toEqual([sami, lina]);
  expect(familyInvoiceOf(noOmar, omar.guardianPhone)).toBeNull();
  const noSami = removeMember(noOmar, sami.id);
  expect(noSami.group).toEqual([lina]);
  expect(familyInvoiceOf(noSami, MOTHER_SAMI)).toEqual(UPLOADED);
});

test('a family’s invoice is replaced by a new one and cleared by null', () => {
  const chat = { source: 'whatsapp' as const, messageId: 'm1', mime: 'image/jpeg', uri: null };
  const once = setFamilyInvoice(addMember(empty, sami), MOTHER_SAMI, UPLOADED);
  const twice = setFamilyInvoice(once, MOTHER_SAMI, chat);
  expect(twice.familyInvoices).toEqual([{ phone: MOTHER_SAMI, invoice: chat }]);
  expect(familyInvoiceOf(setFamilyInvoice(twice, MOTHER_SAMI, null), MOTHER_SAMI)).toBeNull();
});

test('an invoice for a family with no child left in the lesson is dropped, not stored', () => {
  const late = setFamilyInvoice(addMember(empty, sami), omar.guardianPhone, UPLOADED);
  expect(late.familyInvoices).toEqual([]);
  expect(late.group).toEqual([sami]);
});
