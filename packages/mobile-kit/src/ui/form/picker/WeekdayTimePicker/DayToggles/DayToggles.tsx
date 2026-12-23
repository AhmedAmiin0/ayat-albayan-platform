import { View } from 'react-native';
import { Note } from '../../../../feedback/Note';
import { WarnLine } from '../../../../feedback/WarnLine';
import { PillButton } from '../../../PillButton';
import { dayRow, stack } from '../weekday-time-picker.style';
import type { DayTogglesProps } from './DayToggles.types';
import { useDayToggles } from './use-day-toggles';

/** The weekdays as a checkbox group, Saturday first; a tap past the plan is refused aloud. */
export function DayToggles(props: DayTogglesProps) {
  const v = useDayToggles(props);
  return (
    <View style={stack}>
      {v.count === null ? null : <Note>{v.count}</Note>}
      <View accessibilityLabel={props.label} style={dayRow}>
        {v.days.map((day) => (
          <PillButton
            key={day.item.value}
            item={day.item}
            selected={day.selected}
            role="checkbox"
            tight={false}
            onPress={v.toggle}
          />
        ))}
      </View>
      {v.refusal === null ? null : <WarnLine message={v.refusal} />}
      {v.lockedNote === null ? null : <Note>{v.lockedNote}</Note>}
    </View>
  );
}
