import { surahName, type SurahRange } from '@ab/shared';
import { fillSlots, rangeSummary } from '@ab/client-core';
import { Modal, TextInput, View } from 'react-native';
import { t, locale, shape, type, useTheme, AppText, Button } from '@ab/mobile-kit';
import { Pills } from '@/teacher/report/v2/ui/Pills';
import { rangeOf, type PickerStart } from './picker-state';
import { RangeSteppers } from './RangeSteppers';
import { PickerHint as Hint } from './PickerHint';
import { SurahList } from './SurahList';
import { useSurahPicker } from './use-surah-picker';

interface SurahPickerSheetProps {
  title: string;
  start: PickerStart;
  recent: readonly number[];
  /** Several surahs can be ticked at once (a new part); else one surah and its range. */
  multi: boolean;
  onCancel: () => void;
  onDone: (ranges: SurahRange[]) => void;
}

export function SurahPickerSheet(p: SurahPickerSheetProps) {
  const { color } = useTheme();
  const v2 = t.reports.v2;
  const { query, setQuery, draft, setDraft, setTyped, picked, pick, ranges } = useSurahPicker({
    start: p.start,
    multi: p.multi,
  });
  const several = picked.length > 1;
  const range = rangeOf(draft);
  const afterLast = p.start.afterAyah !== null && draft.surah === p.start.draft.surah;
  const summary = range && !several
    ? rangeSummary(range, { ayahs: v2.ayahs, summary: v2.picker.summary })
    : null;
  const recent = p.recent.map((n) => ({ value: String(n), label: surahName(n, locale) }));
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
          <View
            style={{
              alignSelf: 'center',
              width: 40,
              height: 4,
              borderRadius: shape.radius.pill,
              backgroundColor: color.ruleStrong,
            }}
          />
          <View
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
          >
            <AppText
              accessibilityRole="header"
              style={{ fontFamily: type.ui[700], fontSize: type.size.lg, color: color.ink }}
            >
              {p.title}
            </AppText>
            <Button variant="ghost" label={v2.picker.cancel} onPress={p.onCancel} />
          </View>
          <TextInput
            accessibilityLabel={v2.picker.search}
            placeholder={v2.picker.searchPlaceholder}
            placeholderTextColor={color.ink3}
            value={query}
            onChangeText={setQuery}
            style={{
              minHeight: shape.control.comfort,
              paddingHorizontal: 14,
              borderWidth: 1,
              borderColor: color.ruleInput,
              borderRadius: 10,
              backgroundColor: color.sunk,
              color: color.ink,
              fontFamily: type.ui[400],
              fontSize: type.size.body,
            }}
          />
          {recent.length > 0 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <AppText style={{ fontSize: type.size['2xs'], color: color.ink3 }}>
                {v2.picker.recent}
              </AppText>
              <Pills
                label={v2.picker.recent}
                items={recent}
                isOn={(n) => picked.includes(Number(n))}
                onPress={(n) => pick(Number(n))}
              />
            </View>
          ) : null}
          {p.multi ? <Hint>{v2.picker.multiHint}</Hint> : null}
          <SurahList query={query} selected={picked} multi={p.multi} onPick={pick} />
          {several ? (
            <Hint>{fillSlots(v2.picker.selectedCount, { n: picked.length })}</Hint>
          ) : (
            <RangeSteppers draft={draft} setDraft={setDraft} setTyped={setTyped} />
          )}
          {summary ? (
            <AppText
              style={{
                fontSize: type.size.xs,
                lineHeight: type.lineHeight(type.size.xs),
                color: color.ink2,
              }}
            >
              {afterLast
                ? `${summary} ${fillSlots(v2.picker.afterLast, { ayah: p.start.afterAyah ?? '' })}`
                : summary}
            </AppText>
          ) : null}
          <Button
            label={v2.picker.done}
            disabled={picked.length === 0}
            onPress={() => p.onDone(ranges())}
          />
        </View>
      </View>
    </Modal>
  );
}
