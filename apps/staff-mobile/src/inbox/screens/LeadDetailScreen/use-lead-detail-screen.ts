import { formatPhone } from '@ab/core';
import { router, useLocalSearchParams } from 'expo-router';
import { ltr } from '@ab/mobile-kit';
import { useCachedLead } from '@/inbox/leads/detail/use-cached-lead';

export function useLeadDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useCachedLead(id);
  const lead = query.data;
  return {
    lead,
    title: lead ? (lead.name ?? ltr(formatPhone(lead.phone_e164))) : '',
    isError: query.isError,
    retry: () => void query.refetch(),
    goBack: () => router.back(),
  };
}
