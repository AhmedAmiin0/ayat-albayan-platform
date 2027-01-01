import type { LessonEndResult, MuteSource } from '@ab/schedule';

/**
 * The host's writes for one lesson room, injected by the app that may use them (the staff app:
 * lessonRoomSends); the family app mounts the room without them (a read-only participants list).
 */
export interface RoomHost {
  mute: (input: { identity: string; source: MuteSource }) => Promise<void>;
  /** Rejects with the first refusal. */
  muteAll: (identities: readonly string[]) => Promise<void>;
  remove: (identity: string) => Promise<void>;
  /** DeleteRoom: every later join answers 410 lesson_ended until a reopen. */
  end: () => Promise<LessonEndResult>;
  /** Undo the end while the lesson time runs (the lesson's teacher or an admin). */
  reopen?: (() => Promise<unknown>) | undefined;
  /** Allow or stop a family member's screen share (the LiveKit grant, nothing stored). */
  share?: ((input: { identity: string; allow: boolean }) => Promise<void>) | undefined;
}

/**
 * The shared book's one student permission for the whole lesson (docs/78 part 1): the same switch
 * on every family row. `group`: more than one family seat, so the row says it is for every student.
 */
export interface RoomBookPerm {
  on: boolean;
  set: (on: boolean) => void;
  group: boolean;
  /** A meeting: the row says «guests». */
  meeting?: boolean | undefined;
}
