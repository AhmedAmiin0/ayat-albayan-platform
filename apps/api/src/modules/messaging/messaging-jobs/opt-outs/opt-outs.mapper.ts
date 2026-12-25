import { optOutSourceSchema, type MarketingState } from '@ab/shared';
import type { OpenStop } from '@/common/rules/marketing';

const ALLOWED: MarketingState = { allowed: true, since: null, source: null };

const oldestFirst = (a: OpenStop, b: OpenStop): number => a.created_at.localeCompare(b.created_at);

/** Stopped since the oldest open stop, with its kind of source; never a name or a number. */
export function marketingStateOf(open: readonly OpenStop[]): MarketingState {
  const [first] = [...open].sort(oldestFirst);
  if (first === undefined) return ALLOWED;
  return {
    allowed: false,
    since: first.created_at,
    source: optOutSourceSchema.parse(first.source),
  };
}
