import { MINUTE_MS } from '@ab/time';
import type { RoomSpeak } from './room-rules.schemas';
import type { ChildInRoom, ChildMedia, GroupRoomRules, RoomStaff } from './room-rules.types';

const ASK_FROM_PLACES = 7;
const ADULTS = 4;
const QUIET_AFTER_MS = 2 * MINUTE_MS;

/** How a new group speaks until somebody chooses otherwise. */
export const speakOfPlaces = (places: number): RoomSpeak =>
  places >= ASK_FROM_PLACES ? 'ask' : 'open';

/** Each child with a parent beside it, and the adults of the academy. */
export const mostPeople = (places: number): number => places * 2 + ADULTS;

/**
 * Children are never alone with each other: without the teacher or the office the room falls
 * silent, also when nobody knows since when.
 */
export function isRoomQuiet({ isInside, leftAt }: RoomStaff, now: Date): boolean {
  const hasJustLeft = leftAt !== null && now.getTime() - leftAt.getTime() < QUIET_AFTER_MS;
  return !isInside && !hasJustLeft;
}

export function childMedia(rules: GroupRoomRules, child: ChildInRoom, now: Date): ChildMedia {
  const isAwake = !isRoomQuiet(child.staff, now);
  return {
    microphone: isAwake && (rules.speak === 'open' || child.maySpeak),
    camera: isAwake && rules.camera !== 'off',
  };
}
