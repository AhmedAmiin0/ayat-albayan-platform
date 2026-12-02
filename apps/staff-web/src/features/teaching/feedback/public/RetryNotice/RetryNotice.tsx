import { Button, FormAlert, t } from '@ab/web-kit';
import { isRetryable } from '@/features/teaching/feedback/api';
import type { RetryNoticeProps } from './RetryNotice.types';

/** Throttling or a failed load keeps a retry; every other problem has a closing screen. */
export function RetryNotice({ problem, onRetry }: RetryNoticeProps) {
  if (!isRetryable(problem)) return null;
  return (
    <div className="grid gap-3">
      <FormAlert>{problem === 'too_many' ? t.feedback.tooMany : t.feedback.loadFailed}</FormAlert>
      <Button variant="secondary" onClick={onRetry} className="justify-self-start">
        {t.feedback.retry}
      </Button>
    </div>
  );
}
