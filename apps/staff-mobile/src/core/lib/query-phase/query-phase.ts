import type { QueryPhase, QueryPhaseInput } from './query-phase.types';

const failedFirstLoad = (q: QueryPhaseInput) => q.isError && !q.hasData;
const loadedEmpty = (q: QueryPhaseInput) => q.hasData && q.empty;
const loaded = (q: QueryPhaseInput) => q.hasData;

/** First match wins: a failed refetch keeps showing the data it already has. */
const RULES: readonly (readonly [QueryPhase, (q: QueryPhaseInput) => boolean])[] = [
  ['error', failedFirstLoad],
  ['empty', loadedEmpty],
  ['ready', loaded],
];

/** What a list screen shows for its query: loading, the error, the empty state or the rows. */
export function queryPhase(q: QueryPhaseInput): QueryPhase {
  return RULES.find(([, matches]) => matches(q))?.[0] ?? 'loading';
}
