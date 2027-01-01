import { BoardStage } from '../../../board';
import { BookStage } from '../../../books';
import { MushafStage } from '../../../mushaf';
import { ParticipantGrid } from '../../ParticipantGrid';
import type { RoomStageProps } from './RoomStage.types';
import { stageFlags } from './room-stage.helpers';

/** The board, the shared book or mushaf page in place of the videos, or the videos. */
export function RoomStage(props: RoomStageProps) {
  const s = stageFlags(props);
  return (
    <>
      {s.board ? <BoardStage phone={props.board} /> : null}
      {s.book ? <BookStage room={props.books} font={props.mushaf.font} /> : null}
      {s.mushaf ? <MushafStage room={props.mushaf} /> : null}
      {s.grid ? (
        <ParticipantGrid tiles={props.snap.tiles} Video={props.Video} actions={props.controls} />
      ) : null}
    </>
  );
}
