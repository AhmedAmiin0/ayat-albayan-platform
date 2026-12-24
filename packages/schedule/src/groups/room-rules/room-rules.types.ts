import type { RoomCamera, RoomSpeak } from './room-rules.schemas';

export interface GroupRoomRules {
  speak: RoomSpeak;
  camera: RoomCamera;
}

export interface ChildInRoom {
  /** The teacher let this child speak; kept when it drops and comes back. */
  maySpeak: boolean;
  /** When the last adult went out; null while one is inside. */
  adultLeftAt: Date | null;
}

export interface ChildMedia {
  microphone: boolean;
  camera: boolean;
}
