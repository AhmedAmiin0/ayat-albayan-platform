import { View } from 'react-native';
import { AXIS } from '../calendar-week.helpers';
import { DayHead } from './DayHead';
import type { WeekHeadProps } from './WeekHead.types';

/** The day heads over the columns; the corner over the hour axis stays empty. */
export function WeekHead({ dates, day, onDay }: WeekHeadProps) {
  return (
    <View style={{ flexDirection: 'row' }}>
      <View style={{ width: AXIS }} />
      {dates.map((date) => (
        <DayHead key={date} date={date} text={day(date)} onDay={onDay} />
      ))}
    </View>
  );
}
