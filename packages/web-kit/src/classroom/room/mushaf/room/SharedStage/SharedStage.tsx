import { BoardStage } from '@ab/web-kit/classroom/board/BoardStage';
import { BookSlot } from '@ab/web-kit/classroom/room/books/room/BookSlot';
import { MushafSlot } from '@ab/web-kit/classroom/room/mushaf/room/MushafSlot';
import type { SharedStageProps } from './SharedStage.types';

/** The stage's shared content: a shared book, else the mushaf page while shared, else the board. */
export function SharedStage({ room, tools }: SharedStageProps) {
  const { board, share, mushaf, books } = tools;
  if (books.open) return <BookSlot key={books.store.me.identity} room={books} />;
  if (mushaf.open) return <MushafSlot room={mushaf} />;
  return <BoardStage board={board} room={room} requests={share} />;
}
