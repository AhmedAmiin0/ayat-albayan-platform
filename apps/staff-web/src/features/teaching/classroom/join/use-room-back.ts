import { HOME_BY_ROLE } from '@ab/catalog';
import { useQuery } from '@tanstack/react-query';
import { meQuery } from '@ab/web-kit';

/**
 * Back to the login's home from the room's end screens: the room route has no shell, so without it
 * a closed room is a dead end. A full load also drops what is left of the call.
 */
export function useRoomBack(): (() => void) | undefined {
  const role = useQuery(meQuery).data?.role;
  if (!role) return undefined;
  const home = HOME_BY_ROLE[role];
  return () => window.location.assign(home);
}
