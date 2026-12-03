import { t } from '@ab/web-kit';
import type { PublicProblem } from '@/features/teaching/feedback/api';
import { FEEDBACK_RECOMMEND } from '@/features/teaching/feedback/types';

export const RECOMMEND = FEEDBACK_RECOMMEND.map((r) => ({
  value: r,
  label: t.enums.feedbackRecommend[r],
}));

export const PROBLEM_TEXT: Record<PublicProblem, string> = {
  expired: t.feedback.expired,
  invalid: t.feedback.invalid,
  already: t.feedback.alreadySent,
  too_many: t.feedback.tooMany,
  failed: t.feedback.submitFailed,
};
