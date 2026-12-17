import type { StudentListItem } from '@ab/shared';
import { studentListItemFixture } from '@ab/shared/testing';
import type { GroupMember } from '@/booking/group';

// Invented students of other families for the group-lesson tests (no real people).

/** The chat's own family: the draft fixture's number. */
export const CHAT_PHONE = '+971501234567';
export const SAMI_ID = 'a1000000-0000-4000-8000-000000000001';
const LINA_ID = 'a1000000-0000-4000-8000-000000000002';
const OMAR_ID = 'a1000000-0000-4000-8000-000000000003';
export const MOTHER_SAMI = '+966552000001';
const FATHER_OMAR = '+201001234567';

/** One GET /students row: a child of the family on `phone`. */
export const row = (over: Partial<StudentListItem> = {}): StudentListItem =>
  studentListItemFixture({
    id: SAMI_ID,
    code: 'AB-0201',
    name: 'سامي',
    guardian_name: 'أم سامي',
    guardian_phone: MOTHER_SAMI,
    ...over,
  });

export const sami: GroupMember = {
  id: SAMI_ID,
  name: 'سامي',
  code: 'AB-0201',
  guardianName: 'أم سامي',
  guardianPhone: MOTHER_SAMI,
};
/** Sami's sister: the same family, so the same invoice. */
export const lina: GroupMember = { ...sami, id: LINA_ID, name: 'لينا', code: 'AB-0202' };
export const omar: GroupMember = {
  id: OMAR_ID,
  name: 'عمر',
  code: 'AB-0203',
  guardianName: 'أبو عمر',
  guardianPhone: FATHER_OMAR,
};
