import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { notificationsQuery, useMarkRead } from '@ab/web-kit';
import type { BellFilter } from './bell-filter.schemas';

export function useNotificationPanel() {
  const data = useQuery(notificationsQuery).data;
  const markAll = useMarkRead();
  const [filter, setFilter] = useState<BellFilter>('all');
  return {
    titleId: useId(),
    unread: data?.unread ?? 0,
    /** The filter shows only once there is something to filter. */
    any: (data?.items.length ?? 0) > 0,
    markAll,
    filter,
    setFilter,
  };
}
