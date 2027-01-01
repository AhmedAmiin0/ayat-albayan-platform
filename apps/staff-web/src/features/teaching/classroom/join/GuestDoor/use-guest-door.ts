import { useClock, useNow } from '@ab/web-kit';
import { doorOf } from './guest-door.helpers';
import type { Door, GuestDoorProps } from './GuestDoor.types';

/** One second: the button turns on the moment the room opens. */
const TICK_MS = 1000;

export function useGuestDoor({ error, problem }: GuestDoorProps): Door {
  const now = useNow(TICK_MS);
  const { cycle } = useClock();
  return doorOf({ error, problem, now, cycle });
}
