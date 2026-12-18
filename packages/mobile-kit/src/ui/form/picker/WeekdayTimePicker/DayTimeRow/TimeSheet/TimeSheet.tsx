import { View } from 'react-native';
import { t } from '../../../../../../lib/i18n/i18n';
import { space } from '../../../../../../theme';
import { Note } from '../../../../../feedback/Note';
import { Sheet } from '../../../../../feedback/Sheet';
import { WarnLine } from '../../../../../feedback/WarnLine';
import { LazyList } from '../../../../../lists/LazyList';
import { Button } from '../../../../../primitives/Button';
import { FilterPills } from '../../../../FilterPills';
import { CHIP_COLUMNS } from '../../weekday-time-picker.style';
import type { ChipView } from '../../WeekdayTimePicker.types';
import { TimeChip } from './TimeChip';
import type { TimeSheetProps } from './TimeSheet.types';
import { useTimeSheet } from './use-time-sheet';

/** One day's times by part of the day as radio chips, the busy weeks in words, then «تم». */
export function TimeSheet(props: TimeSheetProps) {
  const v = useTimeSheet(props);
  return (
    <Sheet
      open={props.open}
      onClose={props.onClose}
      testID={v.testID}
      label={props.title}
      title={props.title}
      scroll={false}
    >
      <Note>{v.zone}</Note>
      <FilterPills
        items={v.parts}
        value={v.part}
        onChange={v.setPart}
        accessibilityLabel={t.lessonTimes.pickTime}
        role="radiogroup"
        fit
      />
      {v.empty === null ? null : <Note>{v.empty}</Note>}
      <View accessibilityRole="radiogroup" accessibilityLabel={props.title} style={v.box}>
        <LazyList<ChipView>
          data={v.chips}
          numColumns={CHIP_COLUMNS}
          keyExtractor={(chip) => chip.time}
          renderItem={({ item }) => <TimeChip chip={item} onPick={props.onPick} />}
          inset={false}
          tabBar={false}
          gap={space[2]}
        />
      </View>
      {v.notes.map((line) => (
        <WarnLine key={line} message={line} />
      ))}
      {v.beside.map((line) => (
        <Note key={line}>{line}</Note>
      ))}
      <Button label={t.lessonTimes.ok} onPress={props.onClose} />
    </Sheet>
  );
}
