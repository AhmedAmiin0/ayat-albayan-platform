import { useQuery } from '@tanstack/react-query';
import { staffCandidates } from '@/features/people/staff/api';

/** Teachers and logins without a file. Nobody left, still loading and failed are three answers. */
export function useStaffCandidates(enabled: boolean) {
  const list = useQuery({ ...staffCandidates, enabled });
  const people = list.data?.items ?? [];
  const waiting = enabled && list.isPending;
  const failed = list.isLoadingError;
  return {
    people,
    waiting,
    failed,
    /** Everybody has a file: there is nobody to choose. */
    isEmpty: people.length === 0 && !waiting && !failed,
    retry: () => void list.refetch(),
  };
}
