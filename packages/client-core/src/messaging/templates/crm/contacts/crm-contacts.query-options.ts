import type {
  CrmContactCounts,
  CrmContactDetail,
  CrmContactPage,
  CrmContactPeople,
  CrmFields,
  CrmImport,
  CrmSavedViews,
  CrmTags,
} from '@ab/shared';
import { crmContactsKeys } from './crm-contacts.keys';
import type {
  CrmContactListFilter,
  CrmContactsCalls,
  CrmContactsCatalogCalls,
  CrmContactsQueryOptions,
} from './crm-contacts-api.types';
import type { CrmContactsPagerOptions } from './crm-contacts-pager.types';

/** Events refresh these sooner (crm-contacts-live.ts); a stale read only waits this long. */
export const CRM_CONTACTS_STALE_MS = 30_000;

const read = <T>(queryKey: readonly unknown[], queryFn: () => Promise<T>) => ({
  queryKey,
  queryFn,
  staleTime: CRM_CONTACTS_STALE_MS,
});

/** One web page of 25: the cursor is part of the key, so «previous» reads the cache. */
export const crmContactsPageQuery = (
  calls: Pick<CrmContactsCalls, 'list'>,
  ask: { filter: CrmContactListFilter; cursor: string | undefined },
): CrmContactsQueryOptions<CrmContactPage> =>
  read([...crmContactsKeys.list(ask.filter), ask.cursor ?? null], () =>
    calls.list({ ...ask.filter, cursor: ask.cursor }),
  );

/** The phone's one LazyList: an infinite query over the same pages. */
export const crmContactsListQuery = (
  calls: Pick<CrmContactsCalls, 'list'>,
  filter: CrmContactListFilter,
): CrmContactsPagerOptions => ({
  queryKey: [...crmContactsKeys.list(filter), 'infinite'],
  queryFn: ({ pageParam }) => calls.list({ ...filter, cursor: pageParam }),
  initialPageParam: undefined,
  getNextPageParam: (last) => last.next_cursor ?? undefined,
  staleTime: CRM_CONTACTS_STALE_MS,
});

export const crmContactsCountsQuery = (
  calls: Pick<CrmContactsCalls, 'counts'>,
): CrmContactsQueryOptions<CrmContactCounts> =>
  read(crmContactsKeys.counts(), () => calls.counts());

/** The enabled admins and salespeople: the owner filter, assigning and the import's owner. */
export const crmContactPeopleQuery = (
  calls: Pick<CrmContactsCalls, 'people'>,
): CrmContactsQueryOptions<CrmContactPeople> =>
  read(crmContactsKeys.owners(), () => calls.people());

export const crmContactQuery = (
  calls: Pick<CrmContactsCalls, 'one'>,
  id: string,
): CrmContactsQueryOptions<CrmContactDetail> => read(crmContactsKeys.one(id), () => calls.one(id));

export const crmTagsQuery = (
  calls: Pick<CrmContactsCatalogCalls, 'tags'>,
): CrmContactsQueryOptions<CrmTags> => read(crmContactsKeys.tags(), () => calls.tags());

export const crmFieldsQuery = (
  calls: Pick<CrmContactsCatalogCalls, 'fields'>,
): CrmContactsQueryOptions<CrmFields> => read(crmContactsKeys.fields(), () => calls.fields());

export const crmSavedViewsQuery = (
  calls: Pick<CrmContactsCatalogCalls, 'views'>,
): CrmContactsQueryOptions<CrmSavedViews> => read(crmContactsKeys.views(), () => calls.views());

export const crmImportQuery = (
  calls: Pick<CrmContactsCatalogCalls, 'importOne'>,
  id: string,
): CrmContactsQueryOptions<CrmImport> =>
  read(crmContactsKeys.import(id), () => calls.importOne(id));
