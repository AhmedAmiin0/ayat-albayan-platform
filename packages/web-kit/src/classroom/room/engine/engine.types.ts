import type { MediaChoice, RoomClient } from '@ab/web-kit/classroom/room/components/room-types';

/** Fetches an engine's SDK and resolves to its client factory. */
export type LoadRoomEngine = () => Promise<() => RoomClient>;

type BeforeOpen = 'snapshot' | 'setMic' | 'setCamera' | 'disconnect';

/** What a room answers by itself until its engine is open. */
export interface HeldCall extends Pick<RoomClient, BeforeOpen> {
  /** The devices to join with: the device check's choice, the taps made since over it. */
  media: (chosen?: MediaChoice) => MediaChoice;
}
