import { Button, WarnLine } from '@ab/mobile-kit';
import { PickerHint as Hint } from '@/teacher/report/v2/picker/PickerHint';
import { PickerRecent } from '@/teacher/report/v2/picker/PickerRecent';
import { PickerSearch } from '@/teacher/report/v2/picker/PickerSearch';
import { RangeSteppers } from '@/teacher/report/v2/picker/RangeSteppers';
import { SheetFrame } from '@/teacher/report/v2/picker/SheetFrame';
import { SurahList } from '@/teacher/report/v2/picker/SurahList';
import type { SurahPickerSheetProps } from './SurahPickerSheet.types';
import { useSurahPickerSheet } from './use-surah-picker-sheet';

export function SurahPickerSheet(p: SurahPickerSheetProps) {
  const s = useSurahPickerSheet(p);
  return (
    <SheetFrame title={p.title} onCancel={p.onCancel}>
      <PickerSearch value={s.query} onChange={s.setQuery} />
      <PickerRecent recent={p.recent} picked={s.picked} onPick={s.pick} />
      <Hint>{s.picker.multiHint}</Hint>
      <SurahList query={s.query} selected={s.picked} multi onPick={s.pick} />
      {s.picked.length > 1 ? (
        <Hint>{s.count}</Hint>
      ) : (
        <RangeSteppers draft={s.draft} setDraft={s.setDraft} setTyped={s.setTyped} />
      )}
      {s.summary ? <Hint>{s.summary}</Hint> : null}
      {s.over ? <WarnLine message={s.over} /> : null}
      <Button
        label={s.picker.done}
        disabled={s.picked.length === 0}
        onPress={() => p.onDone(s.ranges())}
      />
    </SheetFrame>
  );
}
