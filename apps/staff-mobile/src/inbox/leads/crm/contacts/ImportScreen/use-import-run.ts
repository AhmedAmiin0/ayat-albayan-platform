import { apiErrorCode, crmImportQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { useScreenFocused } from '@ab/mobile-kit';
import { catalogCalls } from '@/inbox/leads/crm/contacts/contacts-api';

/** 409 import_started: the import already runs (another tap, another phone), so show its run. */
export const startedElsewhere = (error: unknown): boolean =>
  apiErrorCode(error) === 'import_started';

/**
 * The run's import: re-read on contact.import_finished (the Realtime map, never polled), and
 * read fresh each time this screen or the app comes back, so a failure or a missed event while
 * away still lands (review 3.3).
 */
export function useImportRun(id: string, shown: boolean) {
  const focused = useScreenFocused();
  return useQuery({
    ...crmImportQuery(catalogCalls, id),
    staleTime: 0,
    enabled: shown && focused && id !== '',
  });
}
