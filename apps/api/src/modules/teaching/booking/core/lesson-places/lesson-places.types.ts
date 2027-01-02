import type { PlaceAction, PlaceQuery, PlaceScope, StudentAdd, StudentRemove } from '@ab/schedule';
import type { AuthUser } from '@/common/auth/verify-token';
import type { MessageDraft } from '@/modules/teaching/booking/core/booking.messages';

interface OfLesson {
  lessonId: string;
  user: AuthUser;
}
export interface PreviewInput extends OfLesson {
  query: PlaceQuery;
}
export interface AddInput extends OfLesson {
  body: StudentAdd;
}
export interface RemoveInput extends OfLesson {
  body: StudentRemove;
}

export interface PlaceLesson {
  id: string;
  rule_id: string | null;
  teacher_id: string;
  starts_at: string;
  meeting_link: string | null;
  /** Its weekly rule still makes lessons. */
  running: boolean;
  /** The rule is paused: nobody joins it, a student may still leave it. */
  paused: boolean;
  /** Whose package the weekly rule carries; null without a rule or a package. */
  owner_id: string | null;
  /** Its rule's package: a trial follows its own academy switch (lessonAcademyDefault). */
  package: string | null;
  student_ids: string[];
}

/** The package against the lessons ahead: what the preview says of the money. */
export interface PackageAhead {
  lessons_left: number;
  lessons_total: number;
  /** The first day a package of the student counts from. */
  starts_on: string;
}

/** An open lesson that counts on the student's package. */
export interface BookedLesson {
  id: string;
  starts_at: string;
}

/** lesson_place_targets' arguments: the preview and the write touch the same lessons. */
export interface TargetQuery {
  lessonId: string;
  studentId: string;
  scope: PlaceScope;
  action: PlaceAction;
}
export interface TargetLesson {
  lesson_id: string;
  starts_at: string;
  ends_at: string;
}

/** change_lesson_students' argument (migration 20261230000110). */
export interface PlaceWrite {
  action: PlaceAction;
  scope: PlaceScope;
  actor: string;
  client_request_id: string;
  lesson_id: string;
  student_id: string;
  counted: boolean | null;
  messages: MessageDraft[];
  expected: {
    starts_at: string;
    ends_at: string;
    teacher_id: string;
    rule_id: string | null;
    student_ids: string[];
    lessons: number;
  };
}
