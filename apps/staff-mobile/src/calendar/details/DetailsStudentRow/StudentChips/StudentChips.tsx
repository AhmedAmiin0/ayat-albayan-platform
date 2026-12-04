import { subscriptionStatusStyle } from '@ab/money';
import { View } from 'react-native';
import { t, StatusChip } from '@ab/mobile-kit';
import type { ReportState } from '@/calendar/details/details-text';
import { REPORT } from './report-chip';

/** Nothing when neither applies. */
export function StudentChips({ unpaid, report }: { unpaid: boolean; report: ReportState | null }) {
  if (!unpaid && !report) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {unpaid ? <StatusChip {...subscriptionStatusStyle.unpaid} label={t.subscriptions.unpaidFlag} size="sm" /> : null}
      {report ? <StatusChip {...REPORT[report]} label={t.lessons.sheet.report[report]} size="sm" /> : null}
    </View>
  );
}
