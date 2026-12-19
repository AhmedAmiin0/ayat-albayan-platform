import type { MessageView } from '@ab/shared';

type Picked = ReadonlyMap<string, MessageView>;

/** `m` added, or dropped when it was already picked. */
export function toggled(picked: Picked, m: MessageView): Picked {
  const next = new Map(picked);
  if (!next.delete(m.id)) next.set(m.id, m);
  return next;
}
