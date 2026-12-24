import type { TimedItem } from '@ab/schedule';
import { StyleSheet, View } from 'react-native';
import { shape, useTheme } from '../../../../../theme';
import { minuteTop } from '../calendar-week.helpers';
import { WeekBlock } from '../WeekBlock';
import type { WeekColumnProps } from './WeekColumn.types';

/** One day: its hour lines, its blocks at their times and, today, the line for now. */
export function WeekColumn<L extends TimedItem>(props: WeekColumnProps<L>) {
  const { color } = useTheme();
  const { day, marks, from, hour, now } = props;
  return (
    <View style={{ flex: 1, borderStartWidth: StyleSheet.hairlineWidth, borderColor: color.rule }}>
      {marks.map((mark) => (
        <View
          key={mark}
          style={{
            position: 'absolute',
            top: (mark - from) * hour,
            start: 0,
            end: 0,
            height: StyleSheet.hairlineWidth,
            backgroundColor: color.rule,
          }}
        />
      ))}
      {day.blocks.map((block) => (
        <WeekBlock
          key={block.key}
          block={block}
          date={day.date}
          at={{ from, hour }}
          text={props.text}
          group={props.group}
          onItem={props.onItem}
          onGroup={props.onGroup}
        />
      ))}
      {now === null ? null : (
        <View
          testID="calendar-now"
          importantForAccessibility="no-hide-descendants"
          style={{
            position: 'absolute',
            top: minuteTop(now, { from, hour }),
            start: 0,
            end: 0,
            height: shape.stroke.bold,
            backgroundColor: color.badSolid,
          }}
        />
      )}
    </View>
  );
}
