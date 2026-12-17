import type { CardRoom } from '@ab/client-core';

export interface Props {
  room: CardRoom;
  /** The family's clock. */
  tz: string;
}
