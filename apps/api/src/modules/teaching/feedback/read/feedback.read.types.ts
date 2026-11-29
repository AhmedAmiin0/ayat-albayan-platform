import type { FeedbackAverage } from '@ab/shared';
import type { FeedbackRow } from '@/modules/teaching/feedback/feedback.types';

export type FeedbackListRow = Pick<
  FeedbackRow,
  | 'id'
  | 'lesson_id'
  | 'student_id'
  | 'teacher_id'
  | 'kind'
  | 'requested_at'
  | 'expires_at'
  | 'rating'
  | 'recommend'
  | 'note'
  | 'contact_phone'
  | 'submitted_at'
  | 'quick_rating'
  | 'quick_rated_at'
>;
export interface FeedbackPage {
  rows: FeedbackListRow[];
  total: number;
}
export type AverageRow = FeedbackAverage & { teacher_id: string };
