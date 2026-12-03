import { useViewerTz } from '@/core/lib/clock';
import { t, type, useTheme } from '@ab/mobile-kit';
import { partPaidLine } from '@/payments';
import { historyLines } from '@/sales/sales/lib/sales-text';
import type { HistoryEntryCardProps } from './HistoryEntryCard.types';

const currentLabel = (brief: boolean) =>
  brief ? t.sales.student.current : t.sales.history.current;

export function useHistoryEntryCard({ entry, current, brief = false }: HistoryEntryCardProps) {
  const { color } = useTheme();
  const tz = useViewerTz();
  const body = { fontFamily: type.ui[400], fontSize: type.size.body, color: color.ink } as const;
  return {
    brief,
    lines: historyLines({ status_changes: [], payments: [], ...entry }, tz),
    // Only a self.sales_money viewer gets part_paid, and only while 0 < paid < price.
    part: entry.part_paid ? partPaidLine(entry.part_paid) : null,
    currentText: current ? currentLabel(brief) : null,
    cardStyle: {
      gap: 6,
      padding: 16,
      borderRadius: 8,
      borderWidth: current ? 2 : 1,
      borderColor: current ? color.lapis : color.rule,
      backgroundColor: color.raised,
    },
    headingStyle: { fontFamily: type.ui[700], fontSize: type.size.base, color: color.ink },
    currentStyle: { fontSize: type.size.xs, color: color.lapis },
    numberStyle: { ...body, fontVariant: ['tabular-nums' as const] },
  };
}
