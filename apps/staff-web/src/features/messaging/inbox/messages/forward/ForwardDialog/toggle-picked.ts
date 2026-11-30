import type { ThreadView } from '@ab/shared';
import type { Picked } from './ForwardDialog.types';

/** A picked chat leaves; another joins only while the pick is not full. */
export function togglePicked(picked: Picked, th: ThreadView, full: boolean): Picked {
  const next = new Map(picked);
  const leaving = next.delete(th.phone_e164);
  return leaving || full ? next : next.set(th.phone_e164, th.display_name);
}
