import type { RoomKit } from '@ab/web-kit/classroom/flow/room-kit';
import { isAlone } from '@ab/web-kit/classroom/flow/spotlight';
import type { RoomSnapshot } from '@ab/web-kit/classroom/room/components/room-types';

/** The family's stage in place of the empty grid; `joining` until it is connected itself. */
export const waitingOf = ({ features, context }: RoomKit, { status, tiles }: RoomSnapshot) => ({
  on: features.waitStage && isAlone(tiles),
  joining: status === 'connecting',
  note: context?.waiting,
});
