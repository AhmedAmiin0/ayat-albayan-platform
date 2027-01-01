import { Link } from '@tanstack/react-router';
import { buttonVariants, Cartouche, HeadActions, PageHead, t, Toast } from '@ab/web-kit';
import { NewMeetingMenu } from '@/features/teaching/meetings';
import { LessonDrawer } from '@/features/teaching/schedule/lesson/LessonDrawer';
import { ProposalsPanel } from '@/features/teaching/schedule/reschedule/proposals/ProposalsPanel';
import { ScheduleCounts } from '@/features/teaching/schedule/ScheduleCounts';
import { ScheduleNav } from '@/features/teaching/schedule/ScheduleNav';
import { SyncScheduleButton } from '@/features/teaching/schedule/SyncScheduleButton';
import { ScheduleBody } from './ScheduleBody';
import { useWeekSchedule } from './use-week-schedule';
import type { WeekScheduleProps } from './WeekSchedule.types';

/**
 * /admin/schedule (R-SCH-01, R-SCH-03, R-SCH-08): the pending proposals, then the academy's day
 * (detailed or compact), week (calendar or table by teacher) or month in the viewer's zone
 * (docs/34), filters in the URL, the last choice kept in this browser. A lesson opens its drawer;
 * writes refresh the calendar.
 */
export function WeekSchedule(props: WeekScheduleProps) {
  const s = useWeekSchedule(props);
  return (
    <>
      <PageHead>
        <Cartouche>{t.schedule.title}</Cartouche>
        {s.shown && s.overview.data && <ScheduleCounts shown={s.shown} />}
        {/* Booking is the page's one filled primary; other entries live elsewhere. */}
        <HeadActions
          primary={
            <Link to="/admin/book" className={buttonVariants()}>
              {t.schedule.book}
            </Link>
          }
          more={
            <>
              <SyncScheduleButton onDone={s.setNotice} />
              <div className="max-sm:hidden">
                <NewMeetingMenu variant="secondary" />
              </div>
            </>
          }
        />
      </PageHead>
      <ProposalsPanel onOpen={s.openLesson} />
      <div className="mb-3">
        <ScheduleNav view={s.view} today={s.today} {...s.nav} />
      </div>
      <ScheduleBody
        mode={s.mode}
        view={s.view}
        search={props.search}
        today={s.today}
        now={s.now}
        overview={s.overview}
        month={s.month}
        onSearch={s.patch}
        onOpen={s.openLesson}
        onDay={s.nav.onDay}
      />
      {s.open && <LessonDrawer lesson={s.open} onClose={s.closeLesson} onDone={s.setNotice} />}
      {s.notice && <Toast message={s.notice} onDismiss={s.closeNotice} />}
    </>
  );
}
