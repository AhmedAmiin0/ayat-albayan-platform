import type { FeedbackRating } from '@ab/catalog';
import type { PublicProblem } from '@/features/teaching/feedback/api';
import type { FeedbackFormView, FeedbackRecommend } from '@/features/teaching/feedback/types';

export interface FeedbackFormProps {
  token: string;
  form: FeedbackFormView;
  /** The server said it is done (sent, or already sent): the page swaps to its closing screen. */
  onDone: (outcome: 'sent' | PublicProblem) => void;
}

export interface FeedbackAnswers {
  rating: FeedbackRating | null;
  recommend: FeedbackRecommend | null;
  note: string;
  phone: string;
}
