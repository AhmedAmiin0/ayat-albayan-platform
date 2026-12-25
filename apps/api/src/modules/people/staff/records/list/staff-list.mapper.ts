import { staffRowSchema, type PapersChip, type StaffPage, type StaffRow } from '@ab/shared';
import { asResponse } from '@/common/http/returns';
import { departmentRef } from '@/modules/people/staff/records/shown';
import type { StaffPageRow } from '@/modules/people/staff/records/store';
import type { StaffChips, StaffListExtras, StaffTally } from './list.types';

/** Of a row whose papers were not read with the page. */
const NOTHING_ASKED: PapersChip = { state: 'complete' };

const contractOf = (row: StaffPageRow): StaffRow['contract'] =>
  row.contract_kind === null ? null : { kind: row.contract_kind, paid_by: row.paid_by };

/** The fields the caller holds a key for, and no key at all for the others. */
const seenOf = (row: StaffPageRow, { sees, chips }: StaffListExtras) => ({
  ...(sees.contracts ? { contract: contractOf(row) } : {}),
  ...(sees.papers ? { papers: chips.get(row.member_id) ?? NOTHING_ASKED } : {}),
  ...(sees.away ? { away_today: row.away_today } : {}),
});

export const toStaffRow = (row: StaffPageRow, extras: StaffListExtras): StaffRow =>
  asResponse(staffRowSchema, {
    id: row.member_id,
    name: row.name,
    avatar_url: extras.photos.get(row.member_id) ?? null,
    role: row.role,
    job_title: row.job_title,
    department: departmentRef(row),
    manager: extras.leaders.get(row.leader_id ?? '') ?? null,
    work_kind: row.work_kind,
    ended_on: row.ended_on,
    ...seenOf(row, extras),
  });

const endingOf = (chips: StaffChips): number =>
  [...chips.values()].filter((chip) => chip.state === 'ending').length;

export const toCounts = (
  tally: StaffTally,
  { sees, chips }: Pick<StaffListExtras, 'sees' | 'chips'>,
): StaffPage['counts'] => ({
  working: tally.working,
  ...(sees.papers ? { papers_ending: endingOf(chips) } : {}),
  ...(sees.away ? { away_today: tally.away_today } : {}),
});
