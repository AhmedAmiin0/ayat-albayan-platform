import { crmContactsCountsQuery, crmContactsPageQuery, crmTagsQuery } from '@ab/client-core';
import { CRM_CONTACTS_PAGE_SIZE, type CrmContactFilters } from '@ab/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { catalogCalls, contactCalls } from '@/features/messaging/contacts/api';

interface ReadsAsk {
  readable: boolean;
  filters: CrmContactFilters;
  cursors: readonly string[];
}

/** One keyset page of 25 (the cursor is in its key), the built-in counts and the tags. */
export function useContactsReads({ readable, filters, cursors }: ReadsAsk) {
  const filter = { ...filters, limit: CRM_CONTACTS_PAGE_SIZE };
  const cursor = cursors[cursors.length - 1];
  const ask = crmContactsPageQuery(contactCalls, { filter, cursor });
  const page = useQuery({ ...ask, enabled: readable, placeholderData: keepPreviousData });
  const counts = useQuery({ ...crmContactsCountsQuery(contactCalls), enabled: readable });
  const tags = useQuery({ ...crmTagsQuery(catalogCalls), enabled: readable });
  return { page, counts: counts.data, tags: tags.data?.items ?? [] };
}
