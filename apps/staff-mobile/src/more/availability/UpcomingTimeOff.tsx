import { useServerNow } from '@ab/client-core';
import type { ReactNode } from 'react';
import { t, ErrorState, InsetGroup, Section } from '@ab/mobile-kit';
import { queryPhase, type QueryPhase } from '@/core/lib/query-phase';
import { Note } from '@/core/ui/feedback/Note';
import { upcomingTimeOff } from '@/more/schedule';
import { TimeOffRow } from './TimeOffRow';
import { useTimeOff } from './use-teacher-availability';

/** R-TCH-02: read-only, only time off that has not ended, soonest first. */
export function UpcomingTimeOff({ teacherId }: { teacherId: string }) {
  const now = useServerNow();
  const query = useTimeOff(teacherId);
  const upcoming = query.data ? upcomingTimeOff(query.data, now) : undefined;
  const phase = queryPhase({
    isError: query.isError,
    hasData: upcoming !== undefined,
    empty: upcoming?.length === 0,
  });
  const body = {
    loading: null,
    error: <ErrorState onRetry={() => void query.refetch()} />,
    empty: <Note>{t.availability.timeOffEmpty}</Note>,
    ready: (
      <InsetGroup>
        {(upcoming ?? []).map((off) => (
          <TimeOffRow key={off.id} off={off} />
        ))}
      </InsetGroup>
    ),
  } satisfies Record<QueryPhase, ReactNode>;
  return (
    <Section title={t.availability.timeOff}>
      {body[phase]}
      {upcoming ? <Note>{t.availability.timeOffTzHint}</Note> : null}
    </Section>
  );
}
