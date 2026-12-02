import type { PublicProblem } from '@/features/teaching/feedback/api';

export interface RetryNoticeProps {
  problem: PublicProblem | null;
  onRetry: () => void;
}
