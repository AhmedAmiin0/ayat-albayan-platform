import { useBookStatus } from '@ab/client-core/books';
import { isFamilySide } from '@ab/schedule';
import type { RoomBookPerm } from '../../host/host-types';
import type { RoomTile } from '../../model/room-types';
import type { RoomBooks } from './room-books.types';

/**
 * The people sheet's «highlighting on the page» switch: the leader's, while a book is on the
 * stage. One switch covers every family seat, so a group lesson says it is for all of them.
 */
export function useBookPerm(books: RoomBooks, tiles: readonly RoomTile[]): RoomBookPerm | null {
  const { leads, studentPerm } = useBookStatus(books.store);
  const family = new Set(tiles.filter((x) => isFamilySide(x.role)).map((x) => x.identity));
  const perm = {
    on: studentPerm,
    set: (on: boolean) => books.store.setStudentPerm(on),
    group: family.size > 1,
    meeting: books.access?.target.kind === 'meeting',
  };
  return leads && books.open ? perm : null;
}
