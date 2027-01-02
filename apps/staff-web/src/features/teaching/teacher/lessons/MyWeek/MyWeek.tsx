import { Cartouche, Drawer, EmptyState, PageHead, t, Toast } from '@ab/web-kit';
import { LessonWeek, PeriodSteps, studentNames, ViewState } from '@/features/teaching/schedule';
import { heldReportChip } from '@/features/reporting/reports';
import { LoadRetry } from '@/features/teaching/teacher/LoadRetry';
import { TeacherLessonCard } from '@/features/teaching/teacher/lessons/TeacherLessonCard';
import type { MyWeekProps } from './MyWeek.types';
import { useMyWeek } from './use-my-week';

/**
 * Her own lessons on the week calendar (R-TCH-03, R-SCH-08, docs/34). Data first (docs/48): a
 * failed 30 s poll keeps the week; the error shows only with nothing to draw.
 */
export function MyWeek(props: MyWeekProps) {
  const w = useMyWeek(props);
  return (
    <>
      <PageHead>
        <Cartouche>{t.teacherNav.calendar}</Cartouche>
        {w.count && <span className="text-sm text-ink-3 tabular-nums">{w.count}</span>}
        {props.toggle}
      </PageHead>
      <div role="group" aria-label={t.booking.weekNav} className="mb-4">
        <PeriodSteps
          period="week"
          date={w.week}
          today={w.today}
          title={w.title}
          note={w.note}
          onStep={w.step}
          onToday={w.toThisWeek}
        />
      </div>
      <ViewState query={w.lessons} error={<LoadRetry onRetry={w.lessons.refetch} />}>
        {w.empty ? (
          <EmptyState title={t.teacherDash.noLessonsWeek}>{t.teacherDash.emptyHint}</EmptyState>
        ) : (
          <LessonWeek
            lessons={w.lessons.data ?? []}
            date={w.week}
            now={w.now}
            word={heldReportChip(w.now)}
            onOpen={w.openLesson}
            onDay={w.openDay}
          />
        )}
      </ViewState>
      {w.open && (
        <Drawer title={studentNames(w.open)} onClose={w.close}>
          <TeacherLessonCard lesson={w.open} {...w.drawn} onDone={w.setNotice} />
        </Drawer>
      )}
      {w.notice && <Toast message={w.notice} onDismiss={w.closeNotice} />}
    </>
  );
}
