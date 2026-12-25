// Rows the staff repos answer, for the unit and HTTP tests (test-only). Every person is invented.
import type {
  StaffContractRow,
  StaffDepartmentRow,
  StaffPageRow,
  StaffPaperFacts,
  StaffPersonRow,
} from '@/modules/people/staff/records/store';

export const ID = {
  member: 'f4000000-0000-4000-8000-000000000001',
  other: 'f4000000-0000-4000-8000-000000000002',
  leader: 'f4000000-0000-4000-8000-000000000008',
  top: 'f4000000-0000-4000-8000-000000000009',
  nobody: 'f4000000-0000-4000-8000-0000000000ff',
  teacher: 'f5000000-0000-4000-8000-000000000001',
  login: 'a0000000-0000-4000-8000-000000000003',
  department: 'd1000000-0000-4000-8000-000000000001',
  contract: 'f1000000-0000-4000-8000-000000000001',
} as const;

export const person = (row: Partial<StaffPersonRow> = {}): StaffPersonRow => ({
  ...{ id: ID.member, name: 'هدى سمير', phone_e164: '+966500000101', role: 'teacher' },
  ...{ teacher_id: null, profile_id: null, job_title: null },
  ...{ department_id: null, department_name: null, manager_id: null, leader_id: null },
  ...{ work_kind: 'employee', lives_abroad: false, started_on: '2026-01-04' },
  ...{ ended_on: null, end_kind: null, version: 1 },
  ...row,
});

export const pageRow = (row: Partial<StaffPageRow> = {}): StaffPageRow => ({
  ...{ member_id: ID.member, name: 'هدى سمير', name_key: 'هدي سمير', role: 'teacher' },
  ...{ teacher_id: null, profile_id: null, job_title: null },
  ...{ department_id: null, department_name: null, leader_id: null },
  ...{ work_kind: 'employee', ended_on: null },
  ...{ contract_kind: null, paid_by: null, away_today: false },
  ...row,
});

export const facts = (
  member_id: string,
  more: Partial<Omit<StaffPaperFacts, 'member_id'>> = {},
): StaffPaperFacts => ({
  member_id,
  owner: { is_teacher: false, lives_abroad: null, ended_on: null },
  contracts: [],
  papers: [],
  replaced: [],
  ...more,
});

/** Open since January 2026 and paid by the lesson. */
export const contractRow = (row: Partial<StaffContractRow> = {}): StaffContractRow => ({
  ...{ id: ID.contract, kind: 'open', paid_by: 'lesson' },
  ...{ from_day: '2026-01-04', until_day: null, trial_until: null },
  ...{ notice_days: null, registered_no: null, registered_on: null },
  updated_at: '2026-01-04T08:00:00.123456+00:00',
  ...row,
});

export const departmentRow = (row: Partial<StaffDepartmentRow> = {}): StaffDepartmentRow => ({
  ...{ id: ID.department, name: 'التدريس', position: 0, active: true },
  ...{ leader_id: null, people: 0, face_ids: [] },
  ...row,
});
