import { ParticipantGrid } from '@ab/web-kit/classroom/room/components/ParticipantGrid';
import { RoomStage } from '@ab/web-kit/classroom/room/components/RoomStage';
import { ownTile } from '@ab/web-kit/classroom/flow/spotlight';
import { WaitingStage } from '@ab/web-kit/classroom/flow/WaitingStage';
import type { Props } from './RoomMain.types';

/** The middle of the room: waiting for the teacher, the even grid, or the stage with its strip. */
export function RoomMain({ layout, tiles, slots, board, waiting }: Props) {
  const me = ownTile(tiles);
  const { on, joining, note } = waiting;
  const { attach, turn } = slots;
  if (on) return <WaitingStage {...{ joining, me, note, attach, turn }} />;
  return layout.mode === 'grid' ? (
    <ParticipantGrid tiles={layout.tiles} {...slots} />
  ) : (
    <RoomStage stage={layout.stage} strip={layout.strip} board={board} {...slots} />
  );
}
