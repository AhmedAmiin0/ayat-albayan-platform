import type { JoinWindowConfig, WindowLesson } from '../join-window/join-window';

/** What the ring gate reads; the API fills it from the DB and its own clock. */
export interface LessonCallGateInput {
  enabled: boolean;
  lesson: WindowLesson & { room_ended_at?: string | null };
  now: Date;
  /** The configurable join window (settings joinWindow), so Answer never lands too early. */
  joinWindow: JoinWindowConfig;
  calleeInRoom: boolean;
  /** Rings this side already made for this student today (academy day). */
  used: number;
  max: number;
}
