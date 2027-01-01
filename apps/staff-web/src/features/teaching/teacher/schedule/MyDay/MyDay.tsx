import { Cartouche, PageHead, t, Toast } from '@ab/web-kit';
import { PeriodSteps, ViewState } from '@/features/teaching/schedule';
import { LoadRetry } from '@/features/teaching/teacher/LoadRetry';
import { TeacherLessonDrawer } from '@/features/teaching/teacher/lessons/TeacherLessonDrawer';
import { MonthDayList } from '@/features/teaching/teacher/schedule/MonthDayList';
import type { MyDayProps } from './MyDay.types';
import { useMyDay } from './use-my-day';

/** Her day in her own zone (docs/34): each lesson with its actions; a lesson opens its sheet. */
export function MyDay(props: MyDayProps) {
  const d = useMyDay(props);
  return (
    <>
      <PageHead>
        <Cartouche>{t.teacherNav.calendar}</Cartouche>
        {props.toggle}
      </PageHead>
      <div className="mb-4">
        <PeriodSteps
          period="day"
          date={props.date}
          today={d.today}
          title={d.title}
          note={t.schedule.viewerTime}
          onStep={d.step}
          onToday={d.toToday}
        />
      </div>
      <ViewState query={d.lessons} error={<LoadRetry onRetry={d.lessons.refetch} />}>
        <MonthDayList
          day={props.date}
          lessons={d.shown}
          tz={d.drawn.tz}
          onOpen={d.open}
          onDone={d.setNotice}
        />
      </ViewState>
      <TeacherLessonDrawer
        lessons={d.lessons.data ?? []}
        openId={d.openId}
        notice={d.notice}
        tz={d.drawn.tz}
        fallbackLink={d.drawn.fallbackLink}
        onClose={d.close}
        onDone={d.setNotice}
      />
      {d.notice && !d.openId && <Toast message={d.notice} onDismiss={d.closeNotice} />}
    </>
  );
}
