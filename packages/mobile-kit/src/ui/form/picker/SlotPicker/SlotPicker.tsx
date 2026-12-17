import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText } from '../../../primitives/AppText';
import { PeriodSwitcher } from '../PeriodSwitcher';
import type { SlotPickerProps } from './SlotPicker.types';
import { SlotsBody } from './SlotsBody';
import { useSlotPicker } from './use-slot-picker';

/** R-SCH-07: only clash-free slots are offered and nothing is typed (rule 6). */
export function SlotPicker(props: SlotPickerProps) {
  const { week, note, line, label, current, canPrev } = useSlotPicker(props);
  return (
    <View style={{ gap: 10 }}>
      <PeriodSwitcher
        label={label}
        current={current}
        canPrev={canPrev}
        prevLabel={t.schedule.prevWeek}
        nextLabel={t.schedule.nextWeek}
        onPrev={week.prev}
        onNext={week.next}
        onToday={week.today}
      />
      <SlotsBody {...props} />
      <AppText accessibilityLiveRegion="polite" style={note}>
        {line}
      </AppText>
    </View>
  );
}
