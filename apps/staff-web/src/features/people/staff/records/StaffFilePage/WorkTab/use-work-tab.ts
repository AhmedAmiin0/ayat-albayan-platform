import { usePermissions } from '@ab/web-kit';

/** The contract shows when the server sent it, the papers only with their own right. */
export function useWorkTab() {
  const { can } = usePermissions();
  return { hasPapers: can('staff.papers') };
}
