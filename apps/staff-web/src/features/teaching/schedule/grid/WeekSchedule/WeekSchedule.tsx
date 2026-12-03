import { Toast } from '@ab/web-kit';
import { LessonDrawer } from '@/features/teaching/schedule/lesson/LessonDrawer';
import { ProposalsPanel } from '@/features/teaching/schedule/reschedule/proposals/ProposalsPanel';
import { ScheduleFilters } from '@/features/teaching/schedule/filters/ScheduleFilters';
import { ScheduleNav } from '@/features/teaching/schedule/ScheduleNav';
import { ScheduleBody } from './ScheduleBody';
import { ScheduleHead } from './ScheduleHead';
import { useWeekSchedule } from './use-week-schedule';
import type { WeekScheduleProps } from './WeekSchedule.types';

/**
 * /admin/schedule (R-SCH-01, R-SCH-03, R-SCH-08): the teachers' pending proposals, then every
 * teacher's week (or one day) in the viewer's zone (docs/34) with hours, time off, load and free
 * time, filters in the URL, one GET /lessons/overview per window. A chip opens its drawer;
 * writes refresh the calendar.
 */
export function WeekSchedule(props: WeekScheduleProps) {
  const s = useWeekSchedule(props);
  const loaded = s.overview.data !== undefined;
  return (
    <>
      <ScheduleHead shown={loaded ? s.shown : null} onNotice={s.setNotice} />
      <ProposalsPanel onOpen={s.onOpen} />
      <div className="mb-3">
        <ScheduleNav search={props.search} today={s.view.today} onSearch={s.patch} />
      </div>
      <ScheduleFilters
        search={props.search}
        teachers={s.all}
        onSearch={s.patch}
        resultCount={loaded ? s.shown.length : undefined}
      />
      <ScheduleBody
        query={s.overview}
        rows={s.rows}
        lessons={s.rowLessons}
        view={s.view}
        onOpen={s.onOpen}
      />
      {s.open && <LessonDrawer lesson={s.open} onClose={s.onClose} onDone={s.setNotice} />}
      {s.notice && <Toast message={s.notice} onDismiss={() => s.setNotice(null)} />}
    </>
  );
}
