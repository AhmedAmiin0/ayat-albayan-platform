import type { JoinRole, MuteSource } from '@ab/schedule';

/** Another participant: the LiveKit identity and the role from its token metadata. */
export interface RoomSender {
  identity: string;
  role: JoinRole | null;
}

export interface RoomPresence {
  t: 'joined' | 'left';
  who: RoomSender;
}

export interface ModeratedEvent {
  source: MuteSource;
}

export interface DataSendOptions {
  topic: string;
  to?: string[];
}

export interface DataPacketIn {
  bytes: Uint8Array;
  topic: string | undefined;
  from: RoomSender;
}
