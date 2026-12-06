import { formatPhone } from '@ab/core';
import { t, useClock } from '@ab/web-kit';
import { useRef } from 'react';
import { formatAge, formatDateTime } from '@/features/sales/leads/format';
import { leadRowTime } from '@/features/sales/leads/list/lead-time';
import type { LeadListItemProps, LeadRowView } from './LeadListItem.types';

const CLOSED = new Set(['converted', 'lost']);

export function useLeadListItem({ lead, order, onKeep }: LeadListItemProps): LeadRowView {
  const clock = useClock();
  const ask = useRef<HTMLButtonElement>(null);
  const shown = leadRowTime(lead, order);
  const label = t.leads.rowTime[shown.kind];
  const line = (age: string) => t.leads.rowTime.line.replace('{label}', label).replace('{age}', age);
  return {
    ask,
    who: lead.name ?? lead.phone_e164,
    phone: formatPhone(lead.phone_e164),
    source: t.enums.leadSource[lead.source],
    time: {
      at: shown.at,
      text: line(formatAge(shown.at)),
      title: line(formatDateTime(shown.at, clock)),
    },
    canBook: !CLOSED.has(lead.status),
    keep: () => {
      onKeep();
      ask.current?.focus();
    },
  };
}
