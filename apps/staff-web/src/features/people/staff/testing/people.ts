import type { StaffCandidate, StaffDepartment, StaffPage, StaffRow } from '@ab/shared';
import { aStaffMember } from '@ab/shared/testing';

// Tests only: invented people and departments.

export const IN_SALES = 'مبيعات';

export const HUDA = aStaffMember().row();
export const NOURA = aStaffMember()
  .named('f4000000-0000-4000-8000-000000000002', 'نورة سالم')
  .unlinked(IN_SALES)
  .row();

export const TEACHING: StaffDepartment = {
  id: 'f6000000-0000-4000-8000-000000000001',
  name: 'التدريس',
  leader: { id: HUDA.id, name: HUDA.name, avatar_url: null },
  position: 1,
  active: true,
  people: 6,
  faces: [{ id: NOURA.id, name: NOURA.name, avatar_url: null }],
};

export const COORDINATION: StaffDepartment = {
  ...TEACHING,
  id: 'f6000000-0000-4000-8000-000000000002',
  name: 'تنسيق الحلقات',
  leader: null,
  position: 2,
  people: 0,
  faces: [],
};

/** GET /hr/staff with these rows; the counts are of everybody working. */
export const pageOf = (items: StaffRow[], rest: Partial<StaffPage> = {}): StaffPage => ({
  items,
  next_cursor: null,
  counts: { working: items.length, papers_ending: 0, away_today: 0 },
  server_now: '2027-01-05T09:00:00Z',
  ...rest,
});

/** Known to the academy and not on the staff list: two teachers, one with a login, and a login. */
export const CANDIDATES: StaffCandidate[] = [
  {
    teacher_id: 'f5000000-0000-4000-8000-000000000011',
    profile_id: null,
    name: 'عمر خالد',
    avatar_url: null,
    role: 'teacher',
    active: true,
  },
  {
    teacher_id: 'f5000000-0000-4000-8000-000000000012',
    profile_id: 'f7000000-0000-4000-8000-000000000012',
    name: 'محمود علي',
    avatar_url: null,
    role: 'teacher',
    active: true,
  },
  {
    teacher_id: null,
    profile_id: 'f7000000-0000-4000-8000-000000000013',
    name: 'سارة حسن',
    avatar_url: null,
    role: 'sales',
    active: true,
  },
];

const TWIN = { name: 'محمد أحمد', avatar_url: null, role: 'teacher', active: true } as const;
/** Two teachers of one name whose numbers end differently. */
export const TWINS: StaffCandidate[] = [
  {
    ...TWIN,
    teacher_id: 'f5000000-0000-4000-8000-000000000021',
    profile_id: null,
    phone_tail: '1234',
  },
  {
    ...TWIN,
    teacher_id: 'f5000000-0000-4000-8000-000000000022',
    profile_id: null,
    phone_tail: '5678',
  },
];
/** The same two when neither account has a number. */
export const NUMBERLESS: StaffCandidate[] = TWINS.map((one) => ({ ...one, phone_tail: null }));
