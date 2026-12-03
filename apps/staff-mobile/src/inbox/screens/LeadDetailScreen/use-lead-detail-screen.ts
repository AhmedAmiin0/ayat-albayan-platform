import { useLocalSearchParams } from 'expo-router';
import { useCachedLead } from '@/inbox/leads/detail/use-cached-lead';

export function useLeadDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return useCachedLead(id);
}
