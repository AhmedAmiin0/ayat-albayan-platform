import { isFamilySide } from '@ab/client-core/video';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';

/** One row per person: a screen tile belongs to someone already listed by their camera tile. */
export const cameraTiles = (tiles: TileView[]): TileView[] =>
  tiles.filter((x) => x.kind === 'camera');

/** How many students' seats (a guest link or a guardian login) are in the room. */
export const familySeats = (people: TileView[]): number =>
  people.filter((x) => isFamilySide(x.role)).length;
