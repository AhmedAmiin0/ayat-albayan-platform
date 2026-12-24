import { Cartouche, PageHead, t, Toast } from '@ab/web-kit';
import { LessonMonth, PeriodSteps, ViewState } from '@/features/teaching/schedule';
import { LoadRetry } from '@/features/teaching/teacher/LoadRetry';
import { TeacherLessonDrawer } from '@/features/teaching/teacher/lessons/TeacherLessonDrawer';
import type { MyMonthProps } from './MyMonth.types';
import { useMyMonth } from './use-my-month';

/** Her month in whole Saturday-to-Friday weeks in her own days (docs/34); a lesson opens it. */
export function MyMonth(props: MyMonthProps) {
  const m = useMyMonth(props);
  return (
    <>
      <PageHead>
        <Cartouche>{t.teacherNav.calendar}</Cartouche>
        {m.count && <span className="text-sm text-ink-3 tabular-nums">{m.count}</span>}
        {props.toggle}
      </PageHead>
      <div className="mb-4">
        <PeriodSteps
          period="month"
          date={m.date}
          today={m.today}
          title={m.title}
          onStep={m.step}
          onToday={m.toThisMonth}
        />
      </div>
      <ViewState query={m.lessons} error={<LoadRetry onRetry={m.lessons.refetch} />}>
        {m.shown.length === 0 && (
          <p className="mb-2 text-sm text-ink-2">{t.teacherSchedule.noLessonsMonth}</p>
        )}
        <LessonMonth
          lessons={m.shown}
          date={m.date}
          today={m.today}
          onOpen={m.open}
          onDay={m.openDay}
        />
      </ViewState>
      <TeacherLessonDrawer
        lessons={m.lessons.data ?? []}
        openId={m.openId}
        notice={m.notice}
        tz={m.drawn.tz}
        fallbackLink={m.drawn.fallbackLink}
        onClose={m.close}
        onDone={m.setNotice}
      />
      {m.notice && !m.openId && <Toast message={m.notice} onDismiss={m.closeNotice} />}
    </>
  );
}
