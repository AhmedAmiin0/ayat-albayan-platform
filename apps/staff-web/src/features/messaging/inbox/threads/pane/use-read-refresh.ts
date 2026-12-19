import { type QueryKey, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { isThreadDetail, threadKeys } from '@/features/messaging/inbox/api/keys';

/** Opening the thread marks their messages read (H2): refresh the unread counts (list + fihris). */
export function useReadRefresh(loaded: boolean, phone: string): void {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!loaded) return;
    const notDetail = ({ queryKey }: { queryKey: QueryKey }) => !isThreadDetail(queryKey);
    void queryClient.invalidateQueries({ queryKey: threadKeys.all, predicate: notDetail });
  }, [loaded, phone, queryClient]);
}
