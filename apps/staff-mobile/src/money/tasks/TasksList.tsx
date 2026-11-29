import type { ReactNode } from 'react';
import type { AdminTaskView } from '@ab/money';
import { ActivityIndicator } from 'react-native';
import { EmptyState, ErrorState, LazyList, t, useTheme } from '@ab/mobile-kit';
import { usePagedList } from '@/core/lib/query/use-paged-list';
import { queryPhase, type QueryPhase } from '@/core/lib/query-phase';
import { TaskItem } from './TaskItem';

const keyOf = (task: AdminTaskView) => task.id;
const renderRow = ({ item }: { item: AdminTaskView }) => <TaskItem task={item} />;

/** Read-only; the web marks tasks done. */
export function TasksList() {
  const { color } = useTheme();
  const list = usePagedList<AdminTaskView>({ path: '/admin-tasks', params: { open: 'true' } });
  const empty = () => <EmptyState title={t.mobileMoney.tasksEmpty} />;
  const slots = {
    loading: () => (
      <ActivityIndicator
        accessibilityLabel={t.common.loading}
        color={color.lapis}
        style={{ paddingVertical: 32 }}
      />
    ),
    error: () => <ErrorState onRetry={list.refresh} />,
    empty,
    ready: empty,
  } satisfies Record<QueryPhase, () => ReactNode>;
  const phase = queryPhase({
    isError: list.isError,
    hasData: list.data !== undefined,
    empty: true,
  });
  return (
    <LazyList
      paged={list}
      keyExtractor={keyOf}
      renderItem={renderRow}
      ListEmptyComponent={slots[phase]()}
    />
  );
}
