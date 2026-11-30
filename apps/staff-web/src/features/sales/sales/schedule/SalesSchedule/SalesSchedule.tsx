import { Button, Cartouche, EmptyState, FormAlert, PageHead, ListSkeleton, t } from '@ab/web-kit';
import { SalesDayBoard } from '@/features/sales/sales/schedule/SalesDayBoard';
import { SalesDayNav } from '@/features/sales/sales/schedule/SalesDayNav';
import { TeacherSelect } from '@/features/sales/sales/teachers/TeacherSelect';
import type { SalesScheduleProps } from './SalesSchedule.types';
import { useSalesSchedule } from './use-sales-schedule';

const emptyTitle = (teacherId: string): string =>
  teacherId ? t.sales.academySchedule.emptyTeacher : t.sales.academySchedule.empty;

/** The academy's day, read-only; the drawer offers only confirm (lessons.confirm). */
export function SalesSchedule(props: SalesScheduleProps) {
  const { now, today, date, day, teachers, teacherId, lessons, onDate, onTeacher } =
    useSalesSchedule(props);
  return (
    <>
      <PageHead>
        <Cartouche>{t.sales.academySchedule.title}</Cartouche>
        <p className="text-sm text-ink-2">{t.sales.academySchedule.readOnly}</p>
      </PageHead>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SalesDayNav date={date} today={today} onDate={onDate} />
        <TeacherSelect teachers={teachers} value={teacherId} onChange={onTeacher} />
      </div>
      {day.isPending && <ListSkeleton />}
      {day.isError && (
        <FormAlert>
          {t.sales.loadFailed}{' '}
          <Button type="button" variant="secondary" size="sm" onClick={() => void day.refetch()}>
            {t.sales.retry}
          </Button>
        </FormAlert>
      )}
      {day.isSuccess && lessons.length === 0 && <EmptyState title={emptyTitle(teacherId)} />}
      {lessons.length > 0 && (
        <div
          className={day.isPlaceholderData ? 'opacity-60' : undefined}
          aria-busy={day.isPlaceholderData || undefined}
        >
          <SalesDayBoard lessons={lessons} now={now} />
        </div>
      )}
    </>
  );
}
