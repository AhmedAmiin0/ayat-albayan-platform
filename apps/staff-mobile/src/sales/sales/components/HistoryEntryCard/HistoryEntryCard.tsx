import { View } from 'react-native';
import { AppText } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import type { HistoryEntryCardProps } from './HistoryEntryCard.types';
import { HistoryEvents } from './HistoryEvents';
import { useHistoryEntryCard } from './use-history-entry-card';

/**
 * One subscription in the history: package and status, dates, lessons used / left, status changes
 * and the linked payments with date, kind and amount. The opened subscription is outlined in lapis.
 */
export function HistoryEntryCard(props: HistoryEntryCardProps) {
  const c = useHistoryEntryCard(props);
  return (
    <View style={c.cardStyle}>
      <AppText accessibilityRole="header" style={c.headingStyle}>
        {c.lines.heading}
      </AppText>
      {c.currentText ? <AppText style={c.currentStyle}>{c.currentText}</AppText> : null}
      {c.lines.dates.map((line) => (
        <Note key={line}>{line}</Note>
      ))}
      <AppText style={c.numberStyle}>{c.lines.lessons}</AppText>
      {c.part ? <AppText style={c.numberStyle}>{c.part}</AppText> : null}
      {c.brief ? null : <HistoryEvents lines={c.lines} />}
    </View>
  );
}
