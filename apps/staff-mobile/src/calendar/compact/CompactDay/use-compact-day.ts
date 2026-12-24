import { byScheduleStatus, type ScheduleStatus } from '@ab/schedule';
import { useState } from 'react';
import { useLessonStatusText } from '@/core/ui/feedback/lesson-status';
import type { CompactLesson } from '@/calendar/compact/CompactLessonRow';
import { statusPills } from '@/calendar/compact/status-pills';
import { emptyKind, emptyWords, sharedStatus } from './compact-day.helpers';
import type { CompactDayProps } from './CompactDay.types';

const byStart = (a: CompactLesson, b: CompactLesson) => a.starts_at.localeCompare(b.starts_at);

/** The status pill picked, the rows under it in time order, and what an empty list says. */
export function useCompactDay<L extends CompactLesson>(props: CompactDayProps<L>) {
  const [status, setStatus] = useState<ScheduleStatus>('all');
  const text = useLessonStatusText();
  const all = [...(props.lessons ?? [])].sort(byStart);
  const shown = byScheduleStatus(all, status);
  const read = props.lessons !== undefined;
  return {
    status,
    setStatus,
    pills: statusPills(all, { loaded: read, text }),
    shown,
    hideStatus: sharedStatus(status),
    empty: {
      kind: emptyKind({ read, failed: props.failed }),
      title: emptyWords({ hidden: status !== 'all' && all.length > 0, title: props.emptyTitle }),
    },
  };
}
