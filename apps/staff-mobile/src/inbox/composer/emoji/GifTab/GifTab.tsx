import { ActivityIndicator, FlatList, View } from 'react-native';
import { t, useTheme } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { SearchField } from '@/core/ui/form/SearchField';
import { GifCell } from './GifCell';
import type { GifTabProps } from './GifTab.types';
import { useGifTab } from './use-gif-tab';

/** A GIF is sent as a WhatsApp video; without a GIPHY key the tab says an admin must add it. */
export function GifTab(props: GifTabProps) {
  const { color } = useTheme();
  const s = useGifTab(props);
  if (s.noKey) return <Note>{t.inbox.composer.gifNoKey}</Note>;
  return (
    <View style={{ flex: 1, gap: 8 }}>
      <SearchField compact label={t.inbox.composer.gifSearch} onSearch={s.setQ} />
      {s.loading ? (
        <ActivityIndicator accessibilityLabel={t.common.loading} color={color.ink3} />
      ) : null}
      {s.empty ? <Note>{t.inbox.composer.gifEmpty}</Note> : null}
      {s.failed ? <Note alert>{t.inbox.error.giphy_failed}</Note> : null}
      <FlatList
        data={s.items}
        keyExtractor={(g) => g.id}
        numColumns={2}
        renderItem={({ item }) => <GifCell gif={item} onPick={s.pick} />}
      />
      <Note>{t.inbox.composer.gifPowered}</Note>
    </View>
  );
}
