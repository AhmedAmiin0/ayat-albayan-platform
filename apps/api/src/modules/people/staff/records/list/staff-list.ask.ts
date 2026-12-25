import type { Permission } from '@ab/catalog';
import { searchDigits } from '@ab/core';
import { forbidden } from '@/common/http/errors';
import type { StaffReader } from '@/modules/people/staff/records/access';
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

/** Whose papers stand as asked; null: the papers cut nobody. */
function idsOf({ papers, state }: StaffListAsk, working: StaffChips): string[] | null {
  const cutsNobody = papers === undefined || (state === 'left' && papers === 'complete');
  if (cutsNobody) return null;
  if (state === 'left') return [];
  return [...working].filter(([, chip]) => chip.state === papers).map(([id]) => id);
}

/** What the page function is asked. `working`: the papers of everybody working the reader sees. */
export const pageAsk = (
  q: StaffListAsk,
  reader: StaffReader,
  working: StaffChips,
): StaffPageAsk => ({
  leader: reader.leader,
  search: q.q || null,
  digits: searchDigits(q.q ?? ''),
  department: q.department === undefined || q.department === 'none' ? null : q.department,
  noDepartment: q.department === 'none',
  state: q.state,
  ids: idsOf(q, working),
  after: q.cursor === undefined ? null : parseCursor(q.cursor),
  limit: PAGE_SIZE,
});
