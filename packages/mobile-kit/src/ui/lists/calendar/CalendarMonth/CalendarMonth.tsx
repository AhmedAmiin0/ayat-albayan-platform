import type { TimedItem } from '@ab/schedule';
import { RefreshControl, ScrollView, View } from 'react-native';
import { type, useTheme } from '../../../../theme';
import { t } from '../../../../lib/i18n/i18n';
import { AppText } from '../../../primitives/AppText';
import { MAX_SCALE } from '../calendar-look';
import type { CalendarMonthProps } from './CalendarMonth.types';
import { MonthCell } from './MonthCell';
import { useCalendarMonth } from './use-calendar-month';

/**
 * The month like a wall calendar: whole weeks Saturday to Friday filling the free height, today
 * marked, each day's first lessons as short lines then «+n»; a day opens that day. It scrolls
 * only when large text needs more room than the screen has.
 */
export function CalendarMonth<L extends TimedItem>(props: CalendarMonthProps<L>) {
  const { color } = useTheme();
  const m = useCalendarMonth(props);
  return (
    <ScrollView
      testID="calendar-month-scroll"
      accessibilityLabel={t.teacherSchedule.monthGrid}
      style={{ flex: 1 }}
      contentContainerStyle={{ flexGrow: 1, paddingBottom: m.end }}
      onLayout={m.onLayout}
      refreshControl={props.refresh ? <RefreshControl {...props.refresh} /> : undefined}
    >
      <View importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row' }}>
        {m.weekdays.map((cell) => (
          <AppText
            key={cell.date}
            numberOfLines={1}
            maxFontSizeMultiplier={MAX_SCALE}
            style={{
              flex: 1,
              textAlign: 'center',
              fontSize: type.size['2xs'],
              lineHeight: type.lineHeight(type.size['2xs']),
              color: color.ink3,
            }}
          >
            {props.day(cell.date).weekday}
          </AppText>
        ))}
      </View>
      {props.weeks.map((week) => (
        <View key={week[0]?.date} style={{ flex: 1, flexDirection: 'row', minHeight: m.cell }}>
          {week.map((cell) => (
            <MonthCell
              key={cell.date}
              cell={cell}
              text={props.text}
              day={props.day(cell.date)}
              size={m.size}
              onDay={props.onDay}
            />
          ))}
        </View>
      ))}
    </ScrollView>
  );
}
