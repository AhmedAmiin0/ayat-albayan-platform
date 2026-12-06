import type { NotificationItem as NotificationItemData } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { Button, EmptyState, ListSkeleton, t, useNow, notificationsQuery } from '@ab/web-kit';
import { NotificationItem } from './NotificationItem';
import { bellFilterSchema, type BellFilter } from './NotificationPanel';

const isUnread = (item: NotificationItemData): boolean => item.read_at === null;

const showsIn = (filter: BellFilter, item: NotificationItemData): boolean =>
  filter === 'all' || isUnread(item);
const EMPTY = z.record(bellFilterSchema, z.string()).readonly().decode({
  all: t.bell.empty,
  unread: t.bell.emptyUnread,
});

export interface NotificationListProps {
  onPick: () => void;
  /** The panel's filter: every row or only the ones not read yet. */
  filter: BellFilter;
}

/**
 * The panel's rows: loading, a failed first load with a retry (a failed poll keeps the rows it
 * had), empty, or the latest 20. Shares the bell's query, so opening the panel costs no request.
 */
export function NotificationList({ onPick, filter }: NotificationListProps) {
  const list = useQuery(notificationsQuery);
  // One ticking clock for every row (not one timer per row): the times age while the panel is open.
  const now = useNow();
  if (list.isPending) return <ListSkeleton rows={3} className="px-4" />;
  if (list.isError && !list.data) {
    return (
      <div className="grid justify-items-start gap-2 px-4 py-4">
        <p role="alert" className="text-danger">
          {t.bell.loadError}
        </p>
        <Button type="button" variant="secondary" size="sm" onClick={() => void list.refetch()}>
          {t.bell.retry}
        </Button>
      </div>
    );
  }
  const items = (list.data?.items ?? []).filter((item) => showsIn(filter, item));
  if (items.length === 0) {
    return (
      <EmptyState
        title={EMPTY[filter]}
        className="m-4 border-none py-6"
      />
    );
  }
  return (
    <ul className="divide-y divide-rule">
      {items.map((item) => (
        <NotificationItem key={item.id} item={item} onPick={onPick} now={now} />
      ))}
    </ul>
  );
}
