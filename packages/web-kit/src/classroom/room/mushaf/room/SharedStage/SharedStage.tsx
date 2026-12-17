import { BoardStage } from '@ab/web-kit/classroom/board/BoardStage';
import { MushafSlot } from '@ab/web-kit/classroom/room/mushaf/room/MushafSlot';
import type { SharedStageProps } from './SharedStage.types';

/** The stage's shared content: the mushaf page while it is shared, else the board. */
export function SharedStage({ room, board, requests, mushaf }: SharedStageProps) {
  if (mushaf.open) return <MushafSlot room={mushaf} />;
  return <BoardStage board={board} room={room} requests={requests} />;
}
