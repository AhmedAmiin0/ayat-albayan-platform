export interface NumberedLesson {
  id: string;
  starts_at: string;
}

/** A student and the lesson's number in a view, both nullable as the views type them. */
export type NumberRow = readonly [string | null, number | null];

export interface EarlierQuery {
  view: 'v_lesson_sequence' | 'v_package_lessons';
  lesson: NumberedLesson;
  ids: readonly string[];
}
