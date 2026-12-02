import { ayahCount, juzOf, searchSurahs, surahName } from '@ab/shared';
import { fillSlots } from '@ab/client-core';
import { FlatList, Pressable, View } from 'react-native';
import { t, locale, type, useTheme, AppText } from '@ab/mobile-kit';
import { Note } from '@/more';

const ROW = 52;

interface SurahListProps {
  query: string;
  selected: readonly number[];
  /** Several rows can be ticked (checkbox rows) instead of one. */
  multi?: boolean;
  onPick: (surah: number) => void;
}

interface SurahRowProps {
  n: number;
  on: boolean;
  multi: boolean;
  onPick: (surah: number) => void;
}

function SurahRow({ n, on, multi, onPick }: SurahRowProps) {
  const { color } = useTheme();
  const name = fillSlots(t.reports.v2.picker.surahItem, { name: surahName(n, locale) });
  const meta = fillSlots(t.reports.v2.picker.surahMeta, {
    n: ayahCount(n),
    juz: juzOf({ surah: n, ayah: 1 }),
  });
  return (
    <Pressable
      accessibilityRole={multi ? 'checkbox' : 'button'}
      accessibilityLabel={`${n} · ${name} · ${meta}`}
      accessibilityState={multi ? { checked: on } : { selected: on }}
      onPress={() => onPick(n)}
      style={{
        height: ROW,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 14,
        borderBottomWidth: 1,
        borderBottomColor: color.rule,
        backgroundColor: on ? color.lapisWash : color.page,
      }}
    >
      <AppText
        style={{
          width: 32,
          fontSize: type.size.xs,
          color: color.ink3,
          fontVariant: ['tabular-nums'],
        }}
      >
        {String(n)}
      </AppText>
      <AppText
        style={{ flex: 1, fontFamily: type.ui[600], fontSize: type.size.base, color: color.ink }}
      >
        {name}
      </AppText>
      <AppText style={{ fontSize: type.size['2xs'], color: color.ink3 }}>{meta}</AppText>
    </Pressable>
  );
}

/** The 114 surahs (or those matching the search): number, name, ayahs, juz; picked in mint. */
export function SurahList({ query, selected, multi = false, onPick }: SurahListProps) {
  const { color } = useTheme();
  const found = searchSurahs(query);
  const at = found.findIndex((n) => selected.includes(n));
  return (
    <View
      style={{
        flex: 1,
        borderWidth: 1,
        borderColor: color.rule,
        borderRadius: 12,
        overflow: 'hidden',
      }}
    >
      <FlatList
        data={found}
        keyExtractor={(n) => String(n)}
        renderItem={({ item }) => (
          <SurahRow n={item} on={selected.includes(item)} multi={multi} onPick={onPick} />
        )}
        getItemLayout={(_d, index) => ({ length: ROW, offset: ROW * index, index })}
        initialScrollIndex={at > 0 ? at : undefined}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View style={{ padding: 14 }}>
            <Note>{t.reports.v2.picker.noMatch}</Note>
          </View>
        }
      />
    </View>
  );
}
