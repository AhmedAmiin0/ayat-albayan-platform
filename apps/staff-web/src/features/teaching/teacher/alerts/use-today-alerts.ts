import {
  alertLine,
  alertParts,
  type AlertParts,
  type AlertWords,
  reportStudentId,
  todayAlerts,
} from '@ab/client-core';
import type { LessonView } from '@ab/schedule';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/features/people/auth';
import { notificationsQuery } from '@/features/messaging/notifications';
import { studentNames } from '@/features/teaching/schedule';
import { useClock, t } from '@ab/web-kit';
import { useHomePrefs } from './home-prefs';

export interface AlertRowView {
  key: string;
  line: string;
  parts: AlertParts;
  /** The lesson to open or report on; null for a bell row. */
  lessonId: string | null;
  /** The student still without a report once another's is sent: the form opens there. */
  studentId: string | undefined;
  /** The bell row to mark read; null for a lesson. */
  bellId: string | null;
}

const WORDS: AlertWords = { ...t.teacherAlerts, inMinutes: t.today.inMinutes };

/** Today's alerts from the home's lessons and the header bell's notifications query. */
export function useTodayAlerts(o: { lessons: readonly LessonView[]; now: Date; tz: string }) {
  const prefs = useHomePrefs();
  const clock = useClock();
  const allowed = usePermissions().can('notifications.push');
  const bell = useQuery({ ...notificationsQuery, enabled: allowed }).data?.items ?? [];
  const alerts = todayAlerts({ ...o, bell, shown: prefs.alerts });
  const opts = { clock: { ...clock, tz: o.tz }, names: studentNames };
  return alerts.map((alert): AlertRowView => {
    const parts = alertParts(alert, opts);
    const bellRow = alert.kind === 'bell';
    return {
      key: alert.key,
      line: alertLine(parts, WORDS),
      parts,
      lessonId: bellRow ? null : alert.lesson.id,
      studentId: bellRow ? undefined : reportStudentId(alert.lesson),
      bellId: bellRow ? alert.item.id : null,
    };
  });
}
