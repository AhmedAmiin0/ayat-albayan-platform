import { z } from 'zod';
import { RATING_TEMPLATE } from '../../lesson/rating';
import { ACCOUNT_CODE_TEMPLATE } from '../../../people/users';
import { TEMPLATE_KEYS } from '../templates';

// Code-bound templates: the platform sends them by itself with a fixed number of
// variables and fixed buttons (the reminders, booking_*, teacher_lesson_*, report_ready* =
// session_report_* on Meta, renewal_due, account_code, lesson_join_link, the feedback and rating
// ones…). An edit may change their wording only.

/**
 * Every key a producer queues (TEMPLATE_KEYS), the sign-in code, the rating buttons, and the CRM's
 * own name of teacher_new_student's alert (teacher_lesson_v2, docs/19).
 */
export const CODE_BOUND_TEMPLATES: ReadonlySet<string> = new Set<string>([
  ...TEMPLATE_KEYS,
  ACCOUNT_CODE_TEMPLATE,
  RATING_TEMPLATE,
  'teacher_lesson_v2',
]);

export const isCodeBound = (key: string): boolean => CODE_BOUND_TEMPLATES.has(key);

/**
 * Variables the code fills where a seeded row declares fewer (migration 182 seeded
 * lesson_join_link with {{1}} only); an edit saves this list into the row.
 */
const CODE_PARAMS = z.record(z.string(), z.array(z.string()).readonly()).readonly().decode({
  lesson_join_link: ['student_name', 'lesson_when'],
});

/** The names of a template's variables as its producer fills them: the code's, else the row's. */
export const boundParams = (key: string, rowParams: readonly string[]): readonly string[] =>
  (Object.hasOwn(CODE_PARAMS, key) ? CODE_PARAMS[key] : undefined) ?? rowParams;

/** What the code relies on: how many body variables, and each button's type and link. */
export interface BoundShape {
  params: number;
  buttons: readonly { type: string; url?: string }[];
}

export type CodeBoundReason = 'code_bound_variables' | 'code_bound_buttons';

const buttonSig = (b: BoundShape['buttons'][number]): string => `${b.type}|${b.url ?? ''}`;
const sameButtons = (a: BoundShape, b: BoundShape): boolean =>
  a.buttons.map(buttonSig).join('\n') === b.buttons.map(buttonSig).join('\n');

/**
 * Why this edit of a code-bound template is refused, or null: another number of variables, or
 * buttons that differ in count, type, order or link (a button's words may change).
 */
export function codeBoundProblem(before: BoundShape, after: BoundShape): CodeBoundReason | null {
  if (before.params !== after.params) return 'code_bound_variables';
  return sameButtons(before, after) ? null : 'code_bound_buttons';
}
