import { t } from '@ab/mobile-kit';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { formatAt } from '@/ops/activity/activity-format';
import type { RuleChangeProps } from './RuleChange.types';

/** Who changed the rule last and when, as the other values say it. */
export function useRuleChange({ changed }: RuleChangeProps): string {
  const cycle = useClockCycle();
  const tz = useViewerTz();
  if (changed === null) return t.settingsValues.never;
  const line = changed.by === null ? t.config.changed : t.config.changedBy;
  return line.replace('{at}', formatAt(changed.at, cycle, tz)).replace('{name}', changed.by ?? '');
}
