import { BookStage } from '../../../books';
import { MushafStage } from '../../../mushaf';
import { ParticipantGrid } from '../../ParticipantGrid';
import type { RoomStageProps } from './RoomStage.types';
import { stageFlags } from './room-stage.helpers';

/** The shared book or mushaf page in place of the videos, or the videos. */
export function RoomStage(props: RoomStageProps) {
  const s = stageFlags(props);
  return (
    <>
      {s.book ? <BookStage room={props.books} /> : null}
      {s.mushaf ? <MushafStage room={props.mushaf} /> : null}
      {s.grid ? (
        <ParticipantGrid tiles={props.snap.tiles} Video={props.Video} actions={props.controls} />
      ) : null}
    </>
  );
}
