import {
  hashKey,
  useIsMutating,
  useQuery,
  type QueryKey,
  type UseQueryOptions,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useState } from 'react';
import { DRAFT_SAVES } from '../../report-draft';
import type { FreshForm } from './form-read.types';

type Read = Pick<UseQueryResult, 'isFetchedAfterMount' | 'isFetching' | 'isError'>;

const hasRead = ({ isFetchedAfterMount, isFetching, isError }: Read): boolean =>
  isFetchedAfterMount && !isFetching && !isError;

/** True for this key from the first time it was ready. */
function useOnceReady(key: string, ready: boolean): boolean {
  const [opened, setOpened] = useState<string | null>(null);
  const open = opened === key;
  if (ready && !open) setOpened(key);
  return open || ready;
}

/**
 * A form copies what it reads once and its autosave writes that copy back. So it opens on the read
 * of this opening alone, after any save still on its way from the last one: a copy read before may
 * lack words written since, here or on another device. Once open it stays open.
 */
export function useFreshForm<T, K extends QueryKey>(
  options: UseQueryOptions<T, Error, T, K>,
): FreshForm<T> {
  const form = useQuery({ ...options, staleTime: 0, refetchOnMount: 'always' });
  const saving = useIsMutating({ mutationKey: DRAFT_SAVES }) > 0;
  const ready = useOnceReady(hashKey(options.queryKey), hasRead(form) && !saving);
  return {
    data: ready ? form.data : undefined,
    failed: form.isError && !ready,
    error: form.error,
    retry: () => void form.refetch(),
  };
}
