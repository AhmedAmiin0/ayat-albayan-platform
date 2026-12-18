import { View } from 'react-native';
import { useTheme } from '../../../../../theme';
import { AppText } from '../../../../primitives/AppText';
import { body, heading, stack } from '../weekday-time-picker.style';
import type { LessonDatesProps } from './LessonDates.types';

/** The course's lesson dates by weekday; read again aloud whenever a pick changes them. */
export function LessonDates({ view }: LessonDatesProps) {
  const { color } = useTheme();
  return (
    <View accessibilityLiveRegion="polite" style={stack}>
      <AppText accessibilityRole="header" style={heading(color.ink)}>
        {view.title}
      </AppText>
      {view.lines.map((line) => (
        <View key={line.weekday} testID={`lesson-dates-${line.weekday}`}>
          <AppText style={heading(color.ink2)}>{line.heading}</AppText>
          <AppText style={body(color.ink2)}>{line.dates}</AppText>
          {line.clash === null ? null : <AppText style={body(color.bad)}>{line.clash}</AppText>}
        </View>
      ))}
    </View>
  );
}
