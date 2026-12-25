import type {
  BroadcastDetail,
  BroadcastList,
  BroadcastOutcome,
  BroadcastPeoplePage,
  BroadcastPreview,
  BroadcastTemplate,
} from '@ab/shared';
import { crmBroadcastsKeys as keys } from './crm-broadcasts.keys';
import type {
  BroadcastListFilter,
  BroadcastPagerOptions,
  BroadcastQueryOptions,
  CrmBroadcastsCalls,
} from './crm-broadcasts-api.types';

/** broadcast.updated refreshes these sooner (crm-broadcasts-live.ts). */
export const CRM_BROADCASTS_STALE_MS = 30_000;

const read = <T>(queryKey: readonly unknown[], queryFn: () => Promise<T>) => ({
  queryKey,
  queryFn,
  staleTime: CRM_BROADCASTS_STALE_MS,
});

/** The list as one LazyList (web and phone): an infinite query over keyset pages. */
export const crmBroadcastsListQuery = (
  calls: Pick<CrmBroadcastsCalls, 'list'>,
  filter: BroadcastListFilter,
): BroadcastPagerOptions<BroadcastList> => ({
  queryKey: keys.list(filter),
  queryFn: ({ pageParam }) => calls.list({ ...filter, cursor: pageParam }),
  initialPageParam: undefined,
  getNextPageParam: (last) => last.next_cursor ?? undefined,
  staleTime: CRM_BROADCASTS_STALE_MS,
});

export const crmBroadcastQuery = (
  calls: Pick<CrmBroadcastsCalls, 'one'>,
  id: string,
): BroadcastQueryOptions<BroadcastDetail> => read(keys.one(id), () => calls.one(id));

export const crmBroadcastPreviewQuery = (
  calls: Pick<CrmBroadcastsCalls, 'preview'>,
  id: string,
): BroadcastQueryOptions<BroadcastPreview> => read(keys.preview(id), () => calls.preview(id));

export const crmBroadcastTemplatesQuery = (
  calls: Pick<CrmBroadcastsCalls, 'templates'>,
): BroadcastQueryOptions<{ items: BroadcastTemplate[] }> =>
  read(keys.templates(), () => calls.templates());

/** A campaign's people by outcome, one keyset page at a time. */
export const crmBroadcastPeopleQuery = (
  calls: Pick<CrmBroadcastsCalls, 'people'>,
  ask: { id: string; outcome?: BroadcastOutcome },
): BroadcastPagerOptions<BroadcastPeoplePage> => ({
  queryKey: keys.peopleBy(ask.id, ask.outcome ?? null),
  queryFn: ({ pageParam }) => calls.people({ ...ask, cursor: pageParam }),
  initialPageParam: undefined,
  getNextPageParam: (last) => last.next_cursor ?? undefined,
  staleTime: CRM_BROADCASTS_STALE_MS,
});
