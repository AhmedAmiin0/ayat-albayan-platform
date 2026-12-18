import {
  assignedAudienceSchema,
  bookAudienceSchema,
  type AssignedAudience,
  type LessonBook,
} from '@ab/shared';
import { t } from '@ab/web-kit';
import { z } from 'zod';

const a = t.bookLibrary.assignDialog;

/** A teacher's own upload opens as «chosen» with that teacher kept in the list. */
const START_AUDIENCE = z
  .record(bookAudienceSchema, assignedAudienceSchema)
  .readonly()
  .decode({ all_teachers: 'all_teachers', chosen: 'chosen', owner: 'chosen' });

export const startAudience = (book: LessonBook): AssignedAudience => START_AUDIENCE[book.audience];

export const startTeachers = (book: LessonBook): string[] => [
  ...new Set([...book.teacher_ids, ...[book.owner_teacher_id].flatMap((id) => id ?? [])]),
];

export const AUDIENCE_OPTIONS: readonly { value: AssignedAudience; label: string }[] = [
  { value: 'all_teachers', label: a.all },
  { value: 'chosen', label: a.chosen },
];
