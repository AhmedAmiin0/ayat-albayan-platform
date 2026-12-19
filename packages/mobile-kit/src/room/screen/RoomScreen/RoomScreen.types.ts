import type { RoomTarget } from '@ab/schedule';
import type { ReactNode } from 'react';
import type { RoomCredentials, RoomPlatform } from '../../model/room-types';
import type { RoomScreenInput } from '../room-flow.types';

export type { RoomChat } from '../room-flow.types';

export interface RoomScreenProps extends RoomScreenInput {
  platform: RoomPlatform;
  target: RoomTarget;
  /** The app's join endpoint (a retry, or no token handed over by the press). */
  fetchJoin: (target: RoomTarget) => Promise<RoomCredentials>;
  /** The app's ring buttons for whoever has not come in yet (docs/79 §3), in the people list. */
  ring?: ReactNode;
}
