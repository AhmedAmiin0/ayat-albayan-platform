import type { JoinRole } from '@ab/schedule';

/** A participant as a receiver trusts it: the LiveKit identity and the role from its token. */
export interface RoomSender {
  identity: string;
  role: JoinRole | null;
}

/** One data packet from another participant (server packets without a sender never arrive). */
export interface DataPacketIn {
  bytes: Uint8Array;
  topic: string | undefined;
  from: RoomSender;
}

/** Reliable data on a topic; `to` limits it to some identities. */
export interface DataSendOptions {
  topic: string;
  to?: string[] | undefined;
}

export interface PeerEvent {
  t: 'joined' | 'left';
  who: RoomSender;
}

/** The room's data channel and who is in it (the shared mushaf page rides on it). */
export interface RoomData {
  /** Never throws: a token that may not publish (a guardian's) just sends nothing. */
  sendData: (bytes: Uint8Array, options: DataSendOptions) => void;
  onData: (listener: (packet: DataPacketIn) => void) => () => void;
  /** The other participants now. */
  participants: () => RoomSender[];
  /** Each participant who connects or disconnects after now; returns the unsubscribe. */
  onPeers: (listener: (event: PeerEvent) => void) => () => void;
}
