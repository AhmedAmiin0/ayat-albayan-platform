import { Modal, View } from 'react-native';
import { useTheme, Button } from '@ab/mobile-kit';
import { Grip } from '@/teacher/report/v2/picker/Grip';
import { PickerHint as Hint } from '@/teacher/report/v2/picker/PickerHint';
import { PickerRecent } from '@/teacher/report/v2/picker/PickerRecent';
import { PickerSearch } from '@/teacher/report/v2/picker/PickerSearch';
import { RangeSteppers } from '@/teacher/report/v2/picker/RangeSteppers';
import { SheetHeader } from '@/teacher/report/v2/picker/SheetHeader';
import { SurahList } from '@/teacher/report/v2/picker/SurahList';
import type { SurahPickerSheetProps } from './SurahPickerSheet.types';
import { useSurahPickerSheet } from './use-surah-picker-sheet';

export function SurahPickerSheet(p: SurahPickerSheetProps) {
  const { color } = useTheme();
  const s = useSurahPickerSheet(p);
  return (
    <Modal visible transparent animationType="slide" onRequestClose={p.onCancel}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: color.scrim }}>
        <View
          accessibilityViewIsModal
          accessibilityLabel={p.title}
          style={{
            height: '88%',
            gap: 12,
            paddingHorizontal: 16,
            paddingTop: 10,
            paddingBottom: 28,
            backgroundColor: color.page,
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
          }}
        >
          <Grip />
          <SheetHeader title={p.title} onCancel={p.onCancel} />
          <PickerSearch value={s.query} onChange={s.setQuery} />
          <PickerRecent recent={p.recent} picked={s.picked} onPick={s.pick} />
          {p.multi ? <Hint>{s.picker.multiHint}</Hint> : null}
          <SurahList query={s.query} selected={s.picked} multi={p.multi} onPick={s.pick} />
          {s.picked.length > 1 ? (
            <Hint>{s.count}</Hint>
          ) : (
            <RangeSteppers draft={s.draft} setDraft={s.setDraft} setTyped={s.setTyped} />
          )}
          {s.summary ? <Hint>{s.summary}</Hint> : null}
          <Button
            label={s.picker.done}
            disabled={s.picked.length === 0}
            onPress={() => p.onDone(s.ranges())}
          />
        </View>
      </View>
    </Modal>
  );
}
