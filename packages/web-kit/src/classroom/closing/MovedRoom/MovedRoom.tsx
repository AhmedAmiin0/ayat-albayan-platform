import { MovingRoom } from '@ab/web-kit/classroom/closing/MovingRoom';
import type { MovedRoomProps } from './MovedRoom.types';
import { useMovedRoom } from './use-moved-room';

/**
 * A room that moved to another engine (docs/82 §1): the page asks for one new join by itself,
 * which lands there, and says so meanwhile.
 */
export function MovedRoom({ follow, refused, children }: MovedRoomProps) {
  const { joining } = useMovedRoom({ follow, refused });
  return joining ? <MovingRoom /> : children;
}
