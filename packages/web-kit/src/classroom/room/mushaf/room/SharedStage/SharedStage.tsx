import { BoardStage } from '@ab/web-kit/classroom/board/BoardStage';
import { MushafSlot } from '@ab/web-kit/classroom/room/mushaf/room/MushafSlot';
import { VideoStage } from '@ab/web-kit/classroom/room/video/VideoStage';
import type { SharedStageProps } from './SharedStage.types';

/** The stage's shared content: the video while it plays, the mushaf page, else the board. */
export function SharedStage({ room, board, requests, mushaf, video }: SharedStageProps) {
  if (video?.open) return <VideoStage room={video} />;
  if (mushaf.open) return <MushafSlot room={mushaf} />;
  return <BoardStage board={board} room={room} requests={requests} />;
}
