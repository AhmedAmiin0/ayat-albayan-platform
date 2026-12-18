import { BoardStage } from '@ab/web-kit/classroom/board/BoardStage';
import { BookSlot } from '@ab/web-kit/classroom/room/books/room/BookSlot';
import { MushafSlot } from '@ab/web-kit/classroom/room/mushaf/room/MushafSlot';
import { VideoStage } from '@ab/web-kit/classroom/room/video/VideoStage';
import type { SharedStageProps } from './SharedStage.types';

/** The stage: the video while it plays, else a shared book, the mushaf page or the board. */
export function SharedStage({ room, tools }: SharedStageProps) {
  const { board, share, mushaf, books, video } = tools;
  if (video.open) return <VideoStage room={video} />;
  if (books.open) return <BookSlot key={books.store.me.identity} room={books} />;
  if (mushaf.open) return <MushafSlot room={mushaf} />;
  return <BoardStage board={board} room={room} requests={share} />;
}
