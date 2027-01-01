import { isFamilySide } from '@ab/schedule';
import type { RoomBooks } from '@ab/web-kit/classroom/room/books/room/room-books.types';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';
import type { BookPermRow } from './ParticipantRow/BookPermSwitch';

/** One row per person: a screen tile belongs to someone already listed by their camera tile. */
export const cameraTiles = (tiles: TileView[]): TileView[] =>
  tiles.filter((x) => x.kind === 'camera');

/** How many students' seats (a guest link or a guardian login) are in the room. */
export const familySeats = (people: TileView[]): number =>
  people.filter((x) => isFamilySide(x.role)).length;

/** One switch state for the whole lesson, offered only while a book is on the stage. */
export const bookPermOf = (books: RoomBooks | undefined, people: TileView[]): BookPermRow | null =>
  books?.open === true
    ? {
        store: books.store,
        group: familySeats(people) > 1,
        meeting: books.access?.target.kind === 'meeting',
      }
    : null;
