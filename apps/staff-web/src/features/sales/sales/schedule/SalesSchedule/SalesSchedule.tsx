import { Cartouche, PageHead, t } from '@ab/web-kit';
import { SalesDayNav } from '@/features/sales/sales/schedule/SalesDayNav';
import { ScheduleLessonItem } from '@/features/sales/sales/schedule/ScheduleLessonItem';
import { TeacherSelect } from '@/features/sales/sales/teachers/TeacherSelect';
import { CompactBoard } from '@/features/teaching/schedule';
import type { SalesScheduleProps } from './SalesSchedule.types';
import { useSalesSchedule } from './use-sales-schedule';

/** The academy's day by teacher, one status tab at a time (docs/66 UX-R2-64). */
export function SalesSchedule(props: SalesScheduleProps) {
  const s = useSalesSchedule(props);
  return (
    <>
      <PageHead>
        <Cartouche>{t.sales.academySchedule.title}</Cartouche>
        <p className="text-sm text-ink-2">{s.headLine}</p>
      </PageHead>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SalesDayNav date={s.date} today={s.today} onDate={(date) => s.patch({ date })} />
        <TeacherSelect
          teachers={s.teachers ?? []}
          value={props.search.teacherId ?? ''}
          onChange={(id) => s.patch({ teacherId: id || undefined })}
        />
      </div>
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
    </>
  );
}
