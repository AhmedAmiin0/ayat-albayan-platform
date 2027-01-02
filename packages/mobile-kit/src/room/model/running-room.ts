import { roomHeld } from '@ab/client-core';

// The room screen open on this phone. A second room over it would be a second LiveKit client: the
// person twice in the lesson, the teacher heard twice. Every opener returns to this one instead.
let running: ((ownFirst: boolean) => boolean) | null = null;

const hold = (back: typeof running): void => {
  running = back;
  roomHeld.setState({ held: back !== null });
};

/** Holds `back` (true while the room is still there to return to) until the returned release. */
export function holdRoom(back: (ownFirst: boolean) => boolean): () => void {
  hold(back);
  return () => hold(running === back ? null : running);
}

/**
 * Back to the open room, closing what sits above it; false with none, so the caller opens one.
 * `ownFirst`: the screen in front is the caller's own and must not stay (a link's). It closes
 * whatever the others say: one that asks before it is left then asks in front, not beneath it.
 */
export const backToRunningRoom = ({ ownFirst = false } = {}): boolean =>
  running?.(ownFirst) ?? false;

interface Stack {
  index: number;
  routes: readonly { key: string }[];
}

/** Screens stacked above the room's route; null once that route has left the stack. */
export function screensAbove(stack: Stack, key: string): number | null {
  const at = stack.routes.findIndex((route) => route.key === key);
  return at < 0 ? null : stack.index - at;
}

/** How many screens each step closes, of those above the room: never the room itself. */
export const popsOf = (above: number, ownFirst: boolean): number[] =>
  (ownFirst ? [Math.min(above, 1), above - 1] : [above]).filter((count) => count > 0);
