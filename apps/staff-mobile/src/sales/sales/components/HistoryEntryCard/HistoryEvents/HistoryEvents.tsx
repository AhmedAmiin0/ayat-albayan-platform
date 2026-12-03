import { t, type, useTheme, AppText } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { SmallHeading } from '@/sales/sales/components/SmallHeading';
import type { HistoryEventsProps } from './HistoryEvents.types';

/** Status changes and linked payments appear in the history only, never in student details. */
export function HistoryEvents({ lines }: HistoryEventsProps) {
  const { color } = useTheme();
  const h = t.sales.history;
  const body = { fontFamily: type.ui[400], fontSize: type.size.body, color: color.ink } as const;
  return (
    <>
      <SmallHeading>{h.changes}</SmallHeading>
      {lines.changes.length === 0 ? <Note>{h.noChanges}</Note> : null}
      {lines.changes.map((line, i) => (
        <AppText key={`${i}-${line}`} style={body}>
          {line}
        </AppText>
      ))}
      <SmallHeading>{h.payments}</SmallHeading>
      {lines.payments.length === 0 ? <Note>{h.noPayments}</Note> : null}
      {lines.payments.map((line, i) => (
        <AppText key={`${i}-${line}`} style={body}>
          {line}
        </AppText>
      ))}
    </>
  );
}
