import type { RoomTarget } from '@ab/schedule';

export interface RoomRingProps {
  target: RoomTarget;
  /** The room's student (the press passes the lesson's first student); null: none known. */
  studentId: string | null;
}

export interface RoomRingView {
  lessonId: string | null;
  name: string;
}
