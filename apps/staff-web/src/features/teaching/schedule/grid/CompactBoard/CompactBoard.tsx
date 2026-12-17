import { cn, EmptyState, QueryState, TabPanel, Tabs, t } from '@ab/web-kit';
import { SCHEDULE_TABS_ID } from '@/features/teaching/schedule/grid/status-tabs';
import type { CompactBoardProps } from './CompactBoard.types';
import { TeacherDayBoard } from './TeacherDayBoard';
import type { DayLesson } from './TeacherDayBoard/TeacherDayBoard.types';

/**
 * The compact day of the admin and sales schedules: status tabs with the day's counts, then the
 * selected tab's lessons by teacher; the day's loading and error states show inside the tab.
 */
export function CompactBoard<L extends DayLesson>(props: CompactBoardProps<L>) {
  return (
    <>
      <Tabs
        label={t.sales.academySchedule.status.label}
        tabs={props.tabs}
        value={props.tab}
        onChange={props.onTab}
        idPrefix={SCHEDULE_TABS_ID}
      />
      <TabPanel idPrefix={SCHEDULE_TABS_ID} value={props.tab}>
        <QueryState query={props.query} errorText={props.errorText}>
          {() =>
            props.empty ? (
              <EmptyState title={props.empty} />
            ) : (
              <div
                className={cn(props.query.isPlaceholderData && 'opacity-60')}
                aria-busy={props.query.isPlaceholderData || undefined}
              >
                <TeacherDayBoard lessons={props.lessons}>{props.children}</TeacherDayBoard>
              </div>
            )
          }
        </QueryState>
      </TabPanel>
    </>
  );
}
