import type { RoomCamera, RoomSpeak } from './room-rules.schemas';

export interface GroupRoomRules {
  speak: RoomSpeak;
  camera: RoomCamera;
}

/** The teacher and the office. A parent beside a child, or a helper, does not count. */
export interface RoomStaff {
  isInside: boolean;
  /** When the last of them went out; null = none has been inside yet. */
  leftAt: Date | null;
}

export interface ChildInRoom {
  /** The teacher let this child speak; kept when it drops and comes back. */
  maySpeak: boolean;
  staff: RoomStaff;
}

export interface ChildMedia {
  microphone: boolean;
  camera: boolean;
}
