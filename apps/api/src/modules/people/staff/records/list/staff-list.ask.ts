import type { Permission } from '@ab/catalog';
import { searchDigits } from '@ab/core';
import type { StaffPapersFilter } from '@ab/shared';
import { forbidden } from '@/common/http/errors';
import type { StaffReader } from '@/modules/people/staff/records/access';
import type { PapersStand } from '@/modules/people/staff/records/shown';
import type { StaffPageAsk } from '@/modules/people/staff/records/store';
import type { StaffChips, StaffListAsk } from './list.types';
import { parseCursor } from './staff-cursor';

export const PAGE_SIZE = 50;

interface Refusal {
  key: Permission;
  isAsked: (q: StaffListAsk) => boolean;
  mayAsk: (reader: StaffReader) => boolean;
}

/** A filter on a field the caller may not see would tell what the row leaves out. */
const FILTER_KEYS: readonly Refusal[] = [
  {
    key: 'staff.papers',
    isAsked: (q) => q.papers !== undefined,
    mayAsk: ({ sees }) => sees.papers,
  },
  { key: 'staff.leave', isAsked: (q) => q.state === 'away', mayAsk: ({ sees }) => sees.away },
];

export function assertMayFilter(q: StaffListAsk, reader: StaffReader): void {
  const refused = FILTER_KEYS.find((rule) => rule.isAsked(q) && !rule.mayAsk(reader));
  if (refused) throw forbidden('permission_not_held', { permission: refused.key });
}

const standsAs =
  (asked: StaffPapersFilter) =>
  ({ chip, waits }: PapersStand): boolean =>
    asked === 'waiting' ? waits : chip.state === asked;

/** Whose papers stand as asked; null: the papers cut nobody. */
const idsOf = ({ papers }: StaffListAsk, chips: StaffChips): string[] | null =>
  papers === undefined
    ? null
    : [...chips].filter(([, stand]) => standsAs(papers)(stand)).map(([id]) => id);

/** What the page function is asked. `chips`: of everybody the reader sees who may be listed. */
export const pageAsk = (q: StaffListAsk, reader: StaffReader, chips: StaffChips): StaffPageAsk => ({
  leader: reader.leader,
  search: q.q || null,
  digits: searchDigits(q.q ?? ''),
  department: q.department === undefined || q.department === 'none' ? null : q.department,
  noDepartment: q.department === 'none',
  state: q.state,
  ids: idsOf(q, chips),
  after: q.cursor === undefined ? null : parseCursor(q.cursor),
  limit: PAGE_SIZE,
});
