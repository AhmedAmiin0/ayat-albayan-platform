import type { MaterialLesson, MaterialLessonKind } from '@ab/client-core';

export interface LessonMaterialsProps {
  studentId: string;
  tz: string;
  /** The chat window's lesson: the next one, the default target. */
  next: { lesson_id: string; starts_at: string } | null;
  /** The chat window read's server_now: it decides which held lesson is the last. */
  serverNow: string | undefined;
}

export interface LessonMaterialsView {
  /** The lessons she may pick, with their words; empty: no materials block. */
  options: { value: MaterialLessonKind; label: string }[];
  /** The lesson the materials go to; null with none to pick. */
  picked: MaterialLesson | null;
  pick: (kind: MaterialLessonKind) => void;
  label: string;
}
