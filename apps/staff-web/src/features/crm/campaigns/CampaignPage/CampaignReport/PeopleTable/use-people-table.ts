import { crmBroadcastPeopleQuery } from '@ab/client-core';
import { stopReasonSchema, leftOutReasonSchema, type BroadcastPerson } from '@ab/shared';
import { useInfiniteQuery } from '@tanstack/react-query';
import { dateClockText } from '@ab/time';
import { t, useClock, useViewerTz } from '@ab/web-kit';
import { campaignCalls } from '@/features/crm/campaigns/api';
import type { PeopleTableProps } from './PeopleTable.types';

const FIELDS = { day: 'numeric', month: 'short' } as const;
const C = t.crm.campaigns;

/** The reason in words: a stop's, a left-out one's, else nothing. */
function reasonText(p: BroadcastPerson): string {
  const stop = stopReasonSchema.safeParse(p.reason);
  if (stop.success) return C.stopReasons[stop.data];
  const left = leftOutReasonSchema.safeParse(p.reason);
  return left.success ? C.reasons[left.data] : '';
}

/** A campaign's people, 25 at a time. */
export function usePeopleTable({ id }: PeopleTableProps) {
  const people = useInfiniteQuery(crmBroadcastPeopleQuery(campaignCalls, { id }));
  const clock = { ...useClock(), tz: useViewerTz() };
  const rows = (people.data?.pages ?? []).flatMap((p) => p.items);
  return {
    people,
    rows: rows.map((p) => ({
      id: p.id,
      contactId: p.contact_id,
      name: p.name ?? '—',
      outcome: C.outcomes[p.outcome],
      reason: reasonText(p),
      sent: p.sent_at ? dateClockText(new Date(p.sent_at), clock, FIELDS) : '—',
    })),
    more: () => void people.fetchNextPage(),
    heads: [
      C.peopleColumns.name,
      C.peopleColumns.outcome,
      C.peopleColumns.reason,
      C.peopleColumns.sent,
    ],
  };
}
