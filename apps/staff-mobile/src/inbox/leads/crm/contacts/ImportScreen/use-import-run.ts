import { id as uuid } from '@ab/core';
import { apiErrorCode, crmContactsKeys, crmImportQuery } from '@ab/client-core';
import type { CrmImport } from '@ab/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useScreenFocused } from '@ab/mobile-kit';
import { catalogCalls } from '@/inbox/leads/crm/contacts/contacts-api';
import type { ImportNavigation } from './ImportScreen.types';

/** 409 import_started: the import already runs (another tap, another phone), so show its run. */
export const startedElsewhere = (error: unknown): boolean =>
  apiErrorCode(error) === 'import_started';

const importIdParam = uuid();

/** The route's `?id=`, the import on screen; anything that is no id is none. */
function useImportId(): string | null {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return importIdParam.safeParse(id).data ?? null;
}

/** The route's import once read; none without an id (a read left in the cache). */
const openImport = (id: string | null, read: CrmImport | undefined): CrmImport | null =>
  id === null ? null : (read ?? null);

/**
 * The route's import, so leaving and coming back shows it again: re-read on
 * contact.import_finished (the Realtime map, never polled), and read fresh each time this screen
 * or the app comes back, so a failure or a missed event while away still lands.
 */
export function useImportRun(allowed: boolean) {
  const client = useQueryClient();
  const navigation = useNavigation<ImportNavigation>();
  const focused = useScreenFocused();
  const importId = useImportId();
  const asked = importId ?? '';
  const read = useQuery({
    ...crmImportQuery(catalogCalls, asked),
    staleTime: 0,
    enabled: allowed && focused && asked !== '',
  });
  return {
    id: importId,
    job: openImport(importId, read.data),
    /** A write's answer is the import as it stands: kept before the write's own re-read. */
    keep: (imp: CrmImport) => client.setQueryData(crmContactsKeys.import(imp.id), imp),
    refresh: () => void client.invalidateQueries({ queryKey: crmContactsKeys.import(asked) }),
    /** This screen's own params: a slow upload must not write into a route focused since. */
    open: (next: string | undefined) => navigation.setParams({ id: next }),
  };
}
