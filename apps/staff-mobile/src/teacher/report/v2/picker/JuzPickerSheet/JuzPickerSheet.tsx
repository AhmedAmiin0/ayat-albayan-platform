import { ScrollView } from 'react-native';
import { Button, WarnLine } from '@ab/mobile-kit';
import { PickerHint as Hint } from '@/teacher/report/v2/picker/PickerHint';
import { SheetFrame } from '@/teacher/report/v2/picker/SheetFrame';
import type { JuzPickerSheetProps } from './JuzPickerSheet.types';
import { JuzRow } from './JuzRow';
import { useJuzPickerSheet } from './use-juz-picker-sheet';

/** Whole juz for one track: tick several, done adds them in pick order. */
export function JuzPickerSheet(p: JuzPickerSheetProps) {
  const s = useJuzPickerSheet(p);
  return (
    <SheetFrame title={p.title} onCancel={p.onCancel}>
      <Hint>{s.picker.juzHint}</Hint>
      <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
        {s.rows.map((row) => (
          <JuzRow key={row.juz} row={row} onPick={s.pick} />
        ))}
      </ScrollView>
      {s.count ? <Hint>{s.count}</Hint> : null}
      {s.over ? <WarnLine message={s.over} /> : null}
      <Button
        label={s.picker.done}
        disabled={s.picked.length === 0}
        onPress={() => p.onDone(s.picked)}
      />
    </SheetFrame>
  );
}
