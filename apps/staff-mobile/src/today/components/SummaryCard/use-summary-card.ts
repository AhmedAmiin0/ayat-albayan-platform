import { t, raisedCard, useTheme } from '@ab/mobile-kit';
import { useLessonStatusText } from '@/core/ui/feedback/lesson-status';
import { TODAY_FILTERS, type TodayFilter } from '@/today/lib/timeline';
import type { SummaryCardProps } from './SummaryCard.types';

/** Without required confirmation, scheduled lessons read as upcoming. */
const LABELS: Record<'on' | 'off', Record<TodayFilter, string>> = {
  on: t.today.summary,
  off: { ...t.today.summary, scheduled: t.lessons.noConfirm.scheduledShort },
};

export function useSummaryCard({ counts, filter, onFilter }: SummaryCardProps) {
  const { color } = useTheme();
  const { required } = useLessonStatusText();
  const labels = LABELS[required ? 'on' : 'off'];
  return {
    cardStyle: {
      ...raisedCard(color),
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      paddingVertical: 14,
      paddingHorizontal: 8,
    },
    dividerStyle: {
      width: 1,
      alignSelf: 'stretch' as const,
      marginVertical: 6,
      backgroundColor: color.rule,
    },
    columns: TODAY_FILTERS.map((value, i) => ({
      value,
      divided: i > 0,
      count: counts[value],
      label: labels[value],
      active: filter === value,
      act: required && value === 'scheduled',
      onFilter,
    })),
  };
}
