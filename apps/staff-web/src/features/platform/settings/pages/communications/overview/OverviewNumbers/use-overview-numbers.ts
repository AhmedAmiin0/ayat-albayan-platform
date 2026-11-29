import { useQuery } from '@tanstack/react-query';
import { numbersQuery } from '@/features/messaging/numbers';

export function useOverviewNumbers() {
  return useQuery(numbersQuery);
}
