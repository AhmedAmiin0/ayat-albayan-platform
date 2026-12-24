import { Modal, View } from 'react-native';
import { PhotoViewer } from '../../../../chat-ui/photo/PhotoViewer';
import { t } from '../../../../lib/i18n/i18n';
import { space } from '../../../../theme';
import { EmptyState } from '../../../../ui/feedback/EmptyState';
import { FilterPills } from '../../../../ui/form/FilterPills';
import { Screen } from '../../../../ui/layout/Screen';
import { ScreenHeader } from '../../../../ui/layout/ScreenHeader';
import { LazyList } from '../../../../ui/lists/LazyList';
import { Button } from '../../../../ui/primitives/Button';
import { MediaRow, type MediaRowData } from './MediaRow';
import type { ChannelMediaSheetProps } from './ChannelMediaSheet.types';
import { useChannelMediaSheet } from './use-channel-media-sheet';

/**
 * The chat's saved media like WhatsApp (docs/72 Part 7 item 6), a page sheet over the chat: four
 * tabs, grouped by lesson or by date, one virtualised list read a page at a time.
 */
export function ChannelMediaSheet(p: ChannelMediaSheetProps) {
  const v = useChannelMediaSheet(p);
  return (
    <Modal
      visible={p.open}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={p.onClose}
    >
      <Screen sheet>
        <ScreenHeader
          size="h2"
          title={v.words.title}
          trailing={<Button variant="ghost" label={t.common.close} onPress={p.onClose} />}
        />
        <View style={{ gap: space[2], paddingBottom: space[2] }}>
          <FilterPills
            items={v.tabs}
            value={v.tab}
            onChange={v.setTab}
            accessibilityLabel={v.words.tabsLabel}
            fit
          />
          <FilterPills
            items={v.groupings}
            value={v.group}
            onChange={v.setGroup}
            accessibilityLabel={v.words.groupLabel}
            role="radiogroup"
          />
        </View>
        <LazyList<MediaRowData>
          paged={v.paged}
          keyExtractor={(row) => row.key}
          renderItem={({ item }) => <MediaRow row={item} onOpen={v.onOpen} />}
          getItemType={(row) => row.kind}
          tabBar={false}
          inset={false}
          ListEmptyComponent={<EmptyState title={v.words.empty[v.tab]} />}
        />
      </Screen>
      {v.photo ? (
        <PhotoViewer uri={v.photo.uri} label={v.photo.label} onClose={v.closePhoto} />
      ) : null}
    </Modal>
  );
}
