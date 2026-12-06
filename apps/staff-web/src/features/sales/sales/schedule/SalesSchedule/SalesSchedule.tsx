import { Cartouche, EmptyState, PageHead, QueryState, TabPanel, Tabs, t } from '@ab/web-kit';
import { SalesDayBoard } from '@/features/sales/sales/schedule/SalesDayBoard';
import { SalesDayNav } from '@/features/sales/sales/schedule/SalesDayNav';
import { TeacherSelect } from '@/features/sales/sales/teachers/TeacherSelect';
import type { SalesScheduleProps } from './SalesSchedule.types';
import { SCHEDULE_TABS_ID } from './schedule-tabs';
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
      <Tabs
        label={t.sales.academySchedule.status.label}
        tabs={s.tabs}
        value={s.tab}
        onChange={s.setTab}
        idPrefix={SCHEDULE_TABS_ID}
      />
      <TabPanel idPrefix={SCHEDULE_TABS_ID} value={s.tab}>
        <QueryState query={s.day} errorText={t.sales.loadFailed}>
          {() =>
            s.empty ? (
              <EmptyState title={s.empty} />
            ) : (
              <div
                className={s.day.isPlaceholderData ? 'opacity-60' : undefined}
                aria-busy={s.day.isPlaceholderData || undefined}
              >
                <SalesDayBoard lessons={s.shown} now={s.now} />
              </div>
            )
          }
        </QueryState>
      </TabPanel>
    </>
  );
}
