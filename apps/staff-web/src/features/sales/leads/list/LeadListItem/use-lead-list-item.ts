import { useRef } from 'react';
import { useClock } from '@ab/web-kit';
import { formatDateTime } from '@/features/sales/leads/format';
import type { LeadListItemProps } from './LeadListItem.types';

export function useLeadListItem({ lead, onKeep }: Pick<LeadListItemProps, 'lead' | 'onKeep'>) {
  const clock = useClock();
  const ask = useRef<HTMLButtonElement>(null);
  return {
    ask,
    who: lead.name ?? lead.phone_e164,
    createdTitle: formatDateTime(lead.created_at, clock),
    keep: () => {
      onKeep();
      ask.current?.focus();
    },
  };
}
