import { describe, expect, it } from 'vitest';
import { emptyDraft, type BookingDraft } from './draft';
import {
  addGuest,
  dropStudent,
  familiesReady,
  familyInvoicePatch,
  familyInvoicesPart,
  otherFamilies,
  pickedOthers,
} from './draft.families';

const OWN = '+966501234567';
const STUDENT = { id: 's-1', name: 'سهيلة', code: 'AB-0183' };
const ROW = {
  id: 's-2',
  name: 'ريم',
  code: 'AB-0190',
  guardian_name: 'أم ريم',
  guardian_phone: '+201001234567',
};
const ROW_SISTER = { ...ROW, id: 's-3', name: 'مها', code: 'AB-0191' };
const OTHER = {
  ...ROW,
  id: 's-4',
  name: 'ليان',
  guardian_name: 'أبو ليان',
  guardian_phone: '+97150111222',
};
const UPLOAD = {
  source: 'upload',
  path: 'req/a.png',
  name: 'a.png',
  mime: 'image/png',
  preview: null,
} as const;
const CHAT = {
  source: 'whatsapp',
  messageId: 'm-1',
  mime: 'application/pdf',
  preview: null,
} as const;

const base = (): BookingDraft => ({ ...emptyDraft(), chatPhone: OWN, students: [STUDENT] });
const withRows = (...rows: (typeof ROW)[]): BookingDraft =>
  rows.reduce<BookingDraft>((d, row) => ({ ...d, ...addGuest(d, row) }), base());

describe('a group lesson of several families (R-SCH-06, R-PAY-03)', () => {
  it('one family has no other family and no family invoices', () => {
    expect(otherFamilies(base())).toEqual([]);
    expect(familiesReady(base())).toBe(true);
    expect(familyInvoicesPart(base())).toEqual({});
  });

  it('adding a student of another family picks them and keeps their guardian', () => {
    const d = withRows(ROW);
    expect(d.students).toEqual([STUDENT, { id: 's-2', name: 'ريم', code: 'AB-0190' }]);
    expect(otherFamilies(d)).toEqual([
      { phone: ROW.guardian_phone, name: 'أم ريم', studentId: 's-2', invoice: null },
    ]);
  });

  it('adding the same student twice keeps one pick', () => {
    const d = withRows(ROW, ROW);
    expect(d.students.map((s) => s.id)).toEqual(['s-1', 's-2']);
    expect(d.guests).toHaveLength(1);
  });

  it('two children of one other family are one family, named by the first picked', () => {
    const d = withRows(ROW, OTHER, ROW_SISTER);
    expect(otherFamilies(d).map((f) => [f.name, f.studentId])).toEqual([
      ['أم ريم', 's-2'],
      ['أبو ليان', 's-4'],
    ]);
  });

  it('a student of the first family found by search stays in the first family', () => {
    expect(otherFamilies(withRows({ ...ROW, guardian_phone: OWN }))).toEqual([]);
  });

  it('removing a student drops them and their family when it was its last child', () => {
    const d = withRows(ROW, OTHER);
    const after = { ...d, ...dropStudent(d, 's-2') };
    expect(after.students.map((s) => s.id)).toEqual(['s-1', 's-4']);
    expect(otherFamilies(after).map((f) => f.name)).toEqual(['أبو ليان']);
  });

  it('a student unticked elsewhere no longer counts for their family', () => {
    const d = withRows(ROW);
    expect(otherFamilies({ ...d, students: [STUDENT] })).toEqual([]);
  });

  it('is ready only when every other family has its invoice', () => {
    const d = withRows(ROW, OTHER);
    expect(familiesReady(d)).toBe(false);
    const one = { ...d, familyInvoices: { [ROW.guardian_phone]: UPLOAD } };
    expect(familiesReady(one)).toBe(false);
    const both = { ...d, familyInvoices: { ...one.familyInvoices, [OTHER.guardian_phone]: CHAT } };
    expect(familiesReady(both)).toBe(true);
  });

  it('sends each other family’s invoice named by its first picked student', () => {
    const d = withRows(ROW, ROW_SISTER, OTHER);
    const familyInvoices = { [ROW.guardian_phone]: UPLOAD, [OTHER.guardian_phone]: CHAT };
    expect(familyInvoicesPart({ ...d, familyInvoices })).toEqual({
      familyInvoices: [
        { studentId: 's-2', invoice: { source: 'upload', path: 'req/a.png' } },
        { studentId: 's-4', invoice: { source: 'whatsapp', messageId: 'm-1' } },
      ],
    });
  });

  it('a family without its invoice yet is left out of the body', () => {
    const d = withRows(ROW, OTHER);
    const part = familyInvoicesPart({ ...d, familyInvoices: { [OTHER.guardian_phone]: CHAT } });
    expect(part.familyInvoices?.map((f) => f.studentId)).toEqual(['s-4']);
  });

  it('sets, replaces and removes one family’s invoice, leaving the others', () => {
    const one = familyInvoicePatch({}, ROW.guardian_phone, UPLOAD);
    expect(one).toEqual({ familyInvoices: { [ROW.guardian_phone]: UPLOAD } });
    const two = familyInvoicePatch(one, OTHER.guardian_phone, CHAT);
    expect(familyInvoicePatch(two, ROW.guardian_phone, CHAT).familyInvoices).toEqual({
      [ROW.guardian_phone]: CHAT,
      [OTHER.guardian_phone]: CHAT,
    });
    expect(familyInvoicePatch(two, ROW.guardian_phone, null)).toEqual({
      familyInvoices: { [OTHER.guardian_phone]: CHAT },
    });
  });

  it('lists the picked students of other families with their guardian, in pick order', () => {
    const d = withRows(OTHER, ROW);
    expect(pickedOthers(d).map((o) => [o.student.name, o.guest.guardianName])).toEqual([
      ['ليان', 'أبو ليان'],
      ['ريم', 'أم ريم'],
    ]);
    expect(pickedOthers({ ...d, students: [STUDENT] })).toEqual([]);
  });
});
