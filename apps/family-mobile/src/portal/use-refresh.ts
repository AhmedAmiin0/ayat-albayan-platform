import { useQueryClient } from '@tanstack/react-query';
import { lessonResourceKeys, PORTAL_KEY } from '@ab/client-core';

/**
 * Pull to refresh on a family screen: every portal read again (the bell has its own poll), and
 * the lesson resources, whose signed links a reader may need fresh.
 */
export function useRefreshPortal(): () => Promise<void> {
  const client = useQueryClient();
  return async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: PORTAL_KEY }),
      client.invalidateQueries({ queryKey: lessonResourceKeys.all }),
    ]);
  };
}
