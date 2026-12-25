import { Skeleton } from '@ab/web-kit';
import { RuleValue } from '@/features/platform/settings/values/gender-rule/RuleValue';
import { ValuesLoadError } from '@/features/platform/settings/values/ValuesStates';
import type { RuleStateProps } from './RuleState.types';

/** The value cell: the answer, a bar while it is read, or the failed read with its retry. */
export function RuleState({ view, isFailed, onRetry }: RuleStateProps) {
  if (isFailed) return <ValuesLoadError onRetry={onRetry} />;
  if (!view) return <Skeleton className="w-24" />;
  return <RuleValue view={view} />;
}
