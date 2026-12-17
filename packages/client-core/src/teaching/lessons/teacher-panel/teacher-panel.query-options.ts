import type { LessonView } from '@ab/schedule';
import type { Call } from '../../../core/http';
import type { RouteQueryContext } from '../../../core/query';
import { teacherLessonsQueryOptions } from '../teacher-calls';
import { panelLessonsWindow } from './teacher-panel';

const NO_READ = { from: '1970-01-01T00:00:00.000Z', to: '1970-01-02T00:00:00.000Z' };

/**
 * Her lessons around today for the student file panel (its family requests and last held
 * lesson): her own week read under its route key, so a reschedule card refreshes it. Waits for
 * the chat window's server_now, which decides the days.
 */
export function teacherPanelLessonsQueryOptions(
  call: Call,
  serverNow: string | undefined,
): {
  queryKey: unknown[];
  queryFn: (context?: RouteQueryContext) => Promise<LessonView[]>;
  enabled: boolean;
} {
  const window = serverNow ? panelLessonsWindow(serverNow) : NO_READ;
  return { ...teacherLessonsQueryOptions(call, window), enabled: Boolean(serverNow) };
}
