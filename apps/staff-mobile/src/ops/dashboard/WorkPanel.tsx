import type { ReactNode } from 'react';
import { View } from 'react-native';
import { t, EmptyState, InsetGroup } from '@ab/mobile-kit';
import type { DashboardWork, WorkList, WorkTab } from '@ab/money';
import { Note } from '@/core/ui/feedback/Note';
import { PendingRow, TaskListRow, UnpaidListRow } from './WorkRows';

const EMPTY: Record<WorkTab, string> = {
  reports: t.dashboard.noPendingReports,
  unpaid: t.dashboard.noUnpaid,
  tasks: t.dashboard.noTasks,
};

const LIST: Record<WorkTab, (w: DashboardWork) => WorkList<unknown>> = {
  reports: (w) => w.pending_reports,
  unpaid: (w) => w.unpaid,
  tasks: (w) => w.tasks,
};

const ROWS: Record<WorkTab, (w: DashboardWork) => ReactNode> = {
  reports: (w) =>
    w.pending_reports.items.map((r) => (
      <PendingRow key={`${r.lesson_id}:${r.student.id}`} row={r} />
    )),
  unpaid: (w) => w.unpaid.items.map((r) => <UnpaidListRow key={r.id} row={r} />),
  tasks: (w) => w.tasks.items.map((r) => <TaskListRow key={r.id} row={r} />),
};

/** Oldest first; a truncation line shows the remainder. */
export function WorkPanel({ tab, work }: { tab: WorkTab; work: DashboardWork }) {
  const list = LIST[tab](work);
  const more = list.total - list.items.length;
  return (
    <View style={{ gap: 8 }}>
      {list.items.length === 0 ? (
        <EmptyState title={EMPTY[tab]} />
      ) : (
        <InsetGroup>{ROWS[tab](work)}</InsetGroup>
      )}
      {more > 0 ? <Note>{t.dashboard.more.replace('{n}', String(more))}</Note> : null}
    </View>
  );
}
