import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { t } from '@ab/web-kit';
import {
  googleItemsQuery,
  googleStatusQuery,
  reconcileGoogle,
} from '@/features/platform/google-sync/google-api';
import { fill } from '@/features/platform/google-sync/google-format';

export function useSyncLog(onNote: (message: string) => void) {
  const queryClient = useQueryClient();
  const list = useQuery(googleItemsQuery);
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: googleItemsQuery.queryKey }),
      queryClient.invalidateQueries({ queryKey: googleStatusQuery.queryKey }),
    ]);
  const reconcile = useMutation({
    mutationFn: reconcileGoogle,
    onSuccess: async ({ queued }) => {
      onNote(fill(t.googleSync.log.reconciled, { n: queued }));
      await refresh();
    },
  });
  return { list, refresh, reconcile };
}
