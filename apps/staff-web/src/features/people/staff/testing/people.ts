import type { StaffDepartment, StaffPage, StaffRow } from '@ab/shared';
import { aStaffMember } from '@ab/shared/testing';

// Tests only: invented people and departments.

export const HUDA = aStaffMember().row();
export const NOURA = aStaffMember()
  .named('f4000000-0000-4000-8000-000000000002', 'نورة سالم')
  .unlinked('مبيعات')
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
