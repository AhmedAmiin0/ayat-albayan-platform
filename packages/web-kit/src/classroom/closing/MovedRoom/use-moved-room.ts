import { useFollowMove } from '@ab/web-kit/classroom/closing/use-follow-move';
import type { MovedRoomProps } from './MovedRoom.types';

/** Joining: the page went along with the move, and was not refused. */
export function useMovedRoom({ follow, refused }: Omit<MovedRoomProps, 'children'>) {
  const follows = useFollowMove(follow);
  return { joining: follows && !refused };
}
