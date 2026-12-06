import { NO_ASSIGNEE, type LeadStatusCountsQuery } from '@ab/shared';
import { searchDigits } from '@ab/core';
import { searchTerm } from './http';
import type { LeadCountsArgs } from './lead-counts.types';

const assigneeArgs = (assignee: string | undefined): LeadCountsArgs =>
  assignee === NO_ASSIGNEE ? { p_unassigned: true } : { p_assignee: assignee };

/** As guardianSearchFilter: phone digits when the term has them, else the name. */
function searchArgs(q: string | undefined): LeadCountsArgs {
  const term = searchTerm(q);
  const digits = term === undefined ? null : searchDigits(term);
  return digits ? { p_phone: digits } : { p_name: term };
}

/** lead_status_counts arguments for the filters GET /leads applies; unset ones stay undefined. */
export function leadCountsArgs(
  { source, q, assignee }: LeadStatusCountsQuery,
  own: ReadonlySet<string>,
): LeadCountsArgs {
  return {
    p_source: source,
    ...assigneeArgs(assignee),
    ...searchArgs(q),
    p_exclude: own.size > 0 ? [...own] : undefined,
  };
}
