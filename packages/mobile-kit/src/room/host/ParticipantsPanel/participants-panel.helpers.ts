import { isFamilySide } from '@ab/client-core/video';
import type { RoomTile } from '../../model/room-types';

/** More than one student's seat: the video switch covers them all. */
export const isGroup = (people: readonly RoomTile[]): boolean =>
  people.filter((p) => isFamilySide(p.role)).length > 1;
