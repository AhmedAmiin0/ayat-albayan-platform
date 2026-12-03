import { Fragment } from 'react';
import { View } from 'react-native';
import { t } from '@ab/mobile-kit';
import type { SummaryCardProps } from './SummaryCard.types';
import { SummaryColumn } from './SummaryColumn';
import { useSummaryCard } from './use-summary-card';

/**
 * Three equal columns (docs/29 §2): the day's lessons, those needing confirmation (`act`, with
 * its dot) and the ended ones. Each column filters the list; the active one takes the lapis wash, a
 * second tap on it shows everything again. Every label stays on ONE line in both languages:
 * short words, shrunk to fit at a large font scale, and the number and label centred alike in
 * each column. Without required confirmation, the middle column reads as upcoming.
 */
export function SummaryCard(props: SummaryCardProps) {
  const s = useSummaryCard(props);
  return (
    <View accessibilityRole="toolbar" accessibilityLabel={t.today.summaryLabel} style={s.cardStyle}>
      {s.columns.map(({ divided, ...column }) => (
        <Fragment key={column.value}>
          {divided ? <View style={s.dividerStyle} /> : null}
          <SummaryColumn {...column} />
        </Fragment>
      ))}
    </View>
  );
}
