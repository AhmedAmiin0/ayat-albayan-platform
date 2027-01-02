import type { RoomKit } from '@ab/web-kit/classroom/flow/room-kit';
import { isAlone } from '@ab/web-kit/classroom/flow/spotlight';
import type { RoomSnapshot } from '@ab/web-kit/classroom/room/components/room-types';
import type { CameraTurning } from '@ab/web-kit/classroom/room/components/TurnCamera';
import type { RoomController } from '@ab/web-kit/classroom/room/livekit/use-room';

export const turningOf = (room: Pick<RoomController, 'snap' | 'turnCamera'>): CameraTurning => ({
  state: room.snap.camTurn,
  press: room.turnCamera,
});

/** The family's stage in place of the empty grid; `joining` until it is connected itself. */
export const waitingOf = ({ features, context }: RoomKit, { status, tiles }: RoomSnapshot) => ({
  on: features.waitStage && isAlone(tiles),
  joining: status === 'connecting',
  note: context?.waiting,
});
