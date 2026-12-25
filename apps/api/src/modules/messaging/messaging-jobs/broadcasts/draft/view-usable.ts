import { crmContactFiltersSchema, type CrmContactFilters } from '@ab/shared';
import { badRequest } from '@/common/http/errors';

type Check = (f: CrmContactFilters) => boolean;

/** What a usable view must not hold: each would make a campaign that shifts under it. */
const USABLE: readonly Check[] = [
  (f) => f.view !== 'unowned',
  (f) => !f.q,
  (f) => f.channel === undefined,
  (f) => f.owner === undefined,
  (f) => (f.field === undefined) === (f.value === undefined),
];

/**
 * Rule 3: of a saved view only its list, tag, stage and field value make an audience. A search,
 * a channel, an owner or the unowned list refuse the view, never widen it (the SQL refuses it
 * again at the start).
 */
export function assertViewUsable(filters: unknown): void {
  const parsed = crmContactFiltersSchema.safeParse(filters);
  if (!parsed.success || !USABLE.every((usable) => usable(parsed.data)))
    throw badRequest('view_not_usable');
}
