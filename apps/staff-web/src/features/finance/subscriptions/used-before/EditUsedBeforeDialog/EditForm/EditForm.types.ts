import type { UsedBeforeState } from '@ab/shared';
import type { useEditUsedBefore } from '@/features/finance/subscriptions/used-before/use-edit-used-before';

export interface EditFormProps {
  state: UsedBeforeState;
  run: ReturnType<typeof useEditUsedBefore>;
}
