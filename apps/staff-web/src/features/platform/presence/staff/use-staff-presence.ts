import { useQuery } from '@tanstack/react-query';
import { presenceOrder, usePresenceWatch, withOnline } from '@ab/web-kit';
import { meQuery } from '@/features/people/auth';
import { staffPresenceQuery } from '@/features/platform/presence/api';
import { usePresenceClock } from '@/features/platform/presence/use-presence-clock';

/** Only a base-role admin is shown the staff (docs/33 §2); watches at most PRESENCE_WATCH_MAX. */
export function useStaffPresence() {
  const shown = useQuery(meQuery).data?.role === 'admin';
  const query = useQuery({ ...staffPresenceQuery, enabled: shown });
  const enabled = query.data?.enabled === true;
  const staff = enabled ? (query.data?.staff ?? []) : [];
  const watch = usePresenceWatch(staff.map((row) => row.profile_id));
  const clock = usePresenceClock();
  const rows = presenceOrder(withOnline(staff, { watch, now: clock.now }));
  return {
    shown,
    enabled,
    query,
    rows,
    clock,
    online: rows.filter((row) => row.online).length,
  };
}
