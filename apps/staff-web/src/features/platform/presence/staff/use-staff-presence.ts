import type { StaffPresence, StaffPresenceRow } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { presenceOrder, usePresenceWatch, withOnline } from '@ab/web-kit';
import { meQuery } from '@/features/people/auth';
import { staffPresenceQuery } from '@/features/platform/presence/api';
import { usePresenceClock } from '@/features/platform/presence/use-presence-clock';

const NO_STAFF: StaffPresenceRow[] = [];

const staffOf = (data: StaffPresence | undefined): StaffPresenceRow[] =>
  data?.enabled === true ? data.staff : NO_STAFF;

/** Only a base-role admin is shown the staff (docs/33 §2); watches at most PRESENCE_WATCH_MAX. */
export function useStaffPresence() {
  const me = useQuery(meQuery).data;
  const shown = me?.role === 'admin';
  const query = useQuery({ ...staffPresenceQuery, enabled: shown });
  const staff = staffOf(query.data);
  const watch = usePresenceWatch(
    staff.map((row) => row.profile_id),
    me?.id,
  );
  const clock = usePresenceClock();
  const rows = presenceOrder(withOnline(staff, { watch, now: clock.now }));
  return {
    shown,
    enabled: query.data?.enabled === true,
    query,
    rows,
    clock,
    online: rows.filter((row) => row.online).length,
  };
}
