import type { TimedItem } from '@ab/schedule';
import { RefreshControl, ScrollView, View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import type { CalendarWeekProps } from './CalendarWeek.types';
import { HourAxis } from './HourAxis';
import { useCalendarWeek } from './use-calendar-week';
import { WeekColumn } from './WeekColumn';
import { WeekHead } from './WeekHead';

/**
 * The week like a wall calendar: seven day columns Saturday to Friday (right to left in Arabic)
 * under their heads, an hour axis, each lesson at its time and length, and a line for now. The
 * grid is the screen's one vertical scroll and fits the width.
 */
export function CalendarWeek<L extends TimedItem>(props: CalendarWeekProps<L>) {
  const w = useCalendarWeek(props);
  return (
    <View testID={props.testID} accessibilityLabel={t.scheduleViews.weekGrid} style={{ flex: 1 }}>
      <WeekHead dates={props.view.days.map((d) => d.date)} day={props.day} onDay={props.onDay} />
      <ScrollView
        testID="calendar-week-scroll"
        style={{ flex: 1 }}
        contentOffset={w.offset}
        contentContainerStyle={{ paddingBottom: w.end }}
        refreshControl={props.refresh ? <RefreshControl {...props.refresh} /> : undefined}
      >
        <View style={{ flexDirection: 'row', height: w.height }}>
          <HourAxis marks={w.marks} from={w.from} hour={w.hour} label={props.hour} />
          {props.view.days.map((day) => (
            <WeekColumn
              key={day.date}
              day={day}
              marks={w.marks}
              from={w.from}
              hour={w.hour}
              now={w.nowOn(day.date)}
              text={props.text}
              group={props.group}
              onItem={props.onItem}
              onGroup={props.onGroup}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
