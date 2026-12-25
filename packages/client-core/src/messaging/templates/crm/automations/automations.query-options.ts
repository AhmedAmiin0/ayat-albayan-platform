import type { AutomationDetail, AutomationList } from '@ab/shared';
import { automationsKeys as keys } from './automations.keys';
import type {
  AutomationRunsAsk,
  AutomationRunsPager,
  AutomationsCalls,
  AutomationsQueryOptions,
} from './automations-api.types';

/** No event reaches the admins' screens: the list and editor refetch on focus and after writes. */
export const AUTOMATIONS_STALE_MS = 30_000;

const read = <T>(queryKey: readonly unknown[], queryFn: () => Promise<T>) => ({
  queryKey,
  queryFn,
  staleTime: AUTOMATIONS_STALE_MS,
});

export const automationsListQuery = (
  calls: Pick<AutomationsCalls, 'list'>,
): AutomationsQueryOptions<AutomationList> => read(keys.list(), () => calls.list());

export const automationQuery = (
  calls: Pick<AutomationsCalls, 'read'>,
  id: string,
): AutomationsQueryOptions<AutomationDetail> => read(keys.one(id), () => calls.read(id));

/** The run log, 25 a page, newest first, for the web table and the phone's LazyList alike. */
export const automationRunsQuery = (
  calls: Pick<AutomationsCalls, 'runs'>,
  { id, state }: AutomationRunsAsk,
): AutomationRunsPager => ({
  queryKey: keys.runs(id, state),
  queryFn: ({ pageParam }) =>
    calls.runs({
      id,
      query: {
        ...(state === null ? {} : { state }),
        ...(pageParam === undefined ? {} : { cursor: pageParam }),
      },
    }),
  initialPageParam: undefined,
  getNextPageParam: (last) => last.next_cursor ?? undefined,
  staleTime: AUTOMATIONS_STALE_MS,
});

/** Whether a contact has an open run (the chat's the staff stop for one client). */
export const contactAutomationsQuery = (
  calls: Pick<AutomationsCalls, 'contactOpen'>,
  contactId: string,
): AutomationsQueryOptions<{ open: boolean }> =>
  read(keys.contact(contactId), () => calls.contactOpen(contactId));
