import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { leadsQuery, reclassifyLead } from '@/features/sales/leads/leads.api';
import { parseLeadSearch, type LeadSearch } from '@/features/sales/leads/types';
import { applicantKeys, leadKeys } from '@/features/sales/keys';
import type { LeadsInboxProps, Notice } from './LeadsInbox.types';

/** Under a status filter the count names what it counts. */
function countLabel(total: number, status: LeadSearch['status']): string {
  if (!status) return t.leads.count.replace('{n}', String(total));
  return t.leads.countStatus
    .replace('{n}', String(total))
    .replace('{status}', t.enums.leadStatus[status]);
}

export function useLeadsInbox({ search, onSearch }: LeadsInboxProps) {
  const queryClient = useQueryClient();
  const leads = useQuery(leadsQuery(search));
  const [notice, setNotice] = useState<Notice | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const reclassify = useMutation({
    mutationFn: reclassifyLead,
    onSuccess: async () => {
      setConfirmId(null);
      setNotice({ message: t.leads.reclassified });
      await queryClient.invalidateQueries({ queryKey: leadKeys.all });
      await queryClient.invalidateQueries({ queryKey: applicantKeys.all });
    },
    onError: () => setNotice({ message: t.common.error, tone: 'error' }),
  });
  // Any filter change goes back to page 1; parseLeadSearch drops blank / unknown values.
  const filter = (patch: Record<string, unknown>) =>
    onSearch(parseLeadSearch({ ...search, ...patch, page: 1 }));
  return {
    leads,
    count: leads.data && countLabel(leads.data.total, search.status),
    notice,
    confirmId,
    setConfirmId,
    reclassifying: reclassify.isPending,
    filter,
    total: leads.isPlaceholderData ? undefined : leads.data?.total,
    onStatus: (status: LeadSearch['status']) => filter({ status }),
    onMove: (id: string) => reclassify.mutate(id),
    onPage: (page: number) => onSearch({ ...search, page }),
    onDismiss: () => setNotice(null),
  };
}
