import { useStaffPapers } from '@/features/people/staff/api';

export function usePapersCard(personId: string) {
  const { papers } = useStaffPapers(personId);
  return { papers };
}
