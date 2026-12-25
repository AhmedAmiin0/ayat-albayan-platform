// Rows the papers' repos answer, for the unit and HTTP tests (test-only). Every person is invented.
import type { PaperKindRule, StaffPaperKind } from '@ab/shared';
import { aPaperKind } from '@ab/shared/testing';
import type { StaffPaperRow } from '@/modules/people/staff/papers/store';
import type { StaffPersonRow } from '@/modules/people/staff/records';

export const ID = {
  member: 'f4000000-0000-4000-8000-000000000001',
  other: 'f4000000-0000-4000-8000-000000000002',
  nobody: 'f4000000-0000-4000-8000-0000000000ff',
  teacher: 'f5000000-0000-4000-8000-000000000001',
  login: 'a0000000-0000-4000-8000-000000000003',
  admin: 'a0000000-0000-4000-8000-000000000001',
  contract: 'f1000000-0000-4000-8000-000000000001',
  paper: 'f2000000-0000-4000-8000-000000000001',
  foreign: 'f2000000-0000-4000-8000-000000000002',
} as const;

const FILE = '11111111-1111-4111-8111-111111111111.pdf';
export const PATH = `${ID.member}/${FILE}`;
export const FOREIGN_PATH = `${ID.other}/${FILE}`;

export const identity: StaffPaperKind = aPaperKind('identity').needed().build();
export const residence: StaffPaperKind = aPaperKind('residence').build();
export const contractKind: StaffPaperKind = aPaperKind('contract').build();

export const ruleOf = ({ position: _at, ...rule }: StaffPaperKind): PaperKindRule => rule;

export const person = (row: Partial<StaffPersonRow> = {}): StaffPersonRow => ({
  ...{ id: ID.member, name: 'هدى سمير', phone_e164: '+966500000101', role: 'teacher' },
  ...{ teacher_id: ID.teacher, profile_id: ID.login, job_title: null },
  ...{ department_id: null, department_name: null, manager_id: null, leader_id: null },
  ...{ work_kind: 'employee', lives_abroad: false, started_on: '2026-01-04' },
  ...{ ended_on: null, end_kind: null, version: 1 },
  ...row,
});

/** An accepted identity paper without a last day. */
export const paperRow = (row: Partial<StaffPaperRow> = {}): StaffPaperRow => {
  const { id, key, name_ar, name_en, remind_days, keep_months } = identity;
  return {
    ...{ id: ID.paper, kind_id: id },
    kind: { id, key, name_ar, name_en, remind_days, keep_months },
    ...{ contract_id: null, contract: null, title: null, path: PATH },
    ...{ mime: 'application/pdf', size: 120_000, valid_until: null },
    ...{ accepted_at: '2026-12-01T08:00:00.123456+00:00', removing_at: null },
    created_at: '2026-12-01T08:00:00.123456+00:00',
    ...row,
  };
};
