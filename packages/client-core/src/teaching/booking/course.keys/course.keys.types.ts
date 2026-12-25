import type { RouteOwner as CardTree } from '@ab/catalog';
import type { CourseMoveKind } from '../course-actions';

export type CourseKey = readonly unknown[];

export interface CourseRef {
  studentId: string;
  subscriptionId: string;
}

/** Without `subscriptionId`: the student's current package. */
export interface CourseMoveRef {
  studentId: string;
  subscriptionId?: string | undefined;
}

export interface PauseWindow {
  studentId: string;
  from: string;
  until: string | null;
}

export interface CourseKeys {
  stopPreview: (ref: CourseRef) => CourseKey;
  move: (ref: CourseMoveRef, kind: CourseMoveKind) => CourseKey;
  current: (studentId: string, source: string | null) => CourseKey;
  teachers: (studentId: string) => CourseKey;
  card: (studentId: string, tree: CardTree) => CourseKey;
  extend: (ref: CourseRef) => CourseKey;
  cardLesson: (lessonId: string) => CourseKey;
}

export interface PauseKeys {
  preview: (window: PauseWindow) => CourseKey;
  resume: (studentId: string) => CourseKey;
}
