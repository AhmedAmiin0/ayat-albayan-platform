import { Cartouche, PageHead, t } from '@ab/web-kit';
import { SalesLessonDrawer } from '@/features/sales/sales/schedule/SalesLessonDrawer';
import { ScheduleLessonItem } from '@/features/sales/sales/schedule/ScheduleLessonItem';
import { TeacherSelect } from '@/features/sales/sales/teachers/TeacherSelect';
import { CompactBoard, PeriodNav } from '@/features/teaching/schedule';
import { SalesRange } from './SalesRange';
import type { SalesScheduleProps } from './SalesSchedule.types';
import { useSalesSchedule } from './use-sales-schedule';

/**
 * The academy's day by teacher, one status tab at a time (docs/66 UX-R2-64), or its week or month
 * on the calendar; the period stays in this browser.
 */
export function SalesSchedule(props: SalesScheduleProps) {
  const s = useSalesSchedule(props);
  return (
    <>
      <PageHead>
        <Cartouche>{t.sales.academySchedule.title}</Cartouche>
        <p className="text-sm text-ink-2">{s.headLine}</p>
      </PageHead>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <PeriodNav {...s.periodNav} />
        </div>
        <TeacherSelect
          teachers={s.teachers ?? []}
          value={props.search.teacherId ?? ''}
          onChange={s.setTeacher}
        />
      </div>
      {s.period === 'day' ? (
        <CompactBoard
          query={s.day}
          errorText={t.sales.loadFailed}
          tabs={s.tabs}
          tab={s.tab}
          onTab={s.setTab}
          empty={s.empty}
          lessons={s.shown}
        >
          {(lesson) => <ScheduleLessonItem lesson={lesson} now={s.now} />}
        </CompactBoard>
      ) : (
        <SalesRange
          period={s.period}
          query={s.range}
          date={s.date}
          today={s.today}
          now={s.now}
          onOpen={s.openLesson}
          onDay={s.nav.onDay}
        />
      )}
      {s.open && <SalesLessonDrawer lesson={s.open} now={s.now} onClose={s.closeLesson} />}
    </>
  );
}
