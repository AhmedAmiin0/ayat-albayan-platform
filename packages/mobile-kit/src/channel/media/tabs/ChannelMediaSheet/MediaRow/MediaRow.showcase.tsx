import type { ChannelMediaItem } from '@ab/shared';
import { View } from 'react-native';
import { space, useTheme } from '../../../../../theme';
import { MediaRow } from './MediaRow';
import type { MediaRowData } from './MediaRow.types';

const AT = '2026-12-16T18:00:00.000Z';
const noop = () => undefined;
const item = (id: string, over: Partial<ChannelMediaItem>): MediaRowData => ({
  kind: 'item',
  key: id,
  item: {
    ...{ id, source: 'message', tab: 'files', title: id, url: 'https://example.org', mime: null },
    ...{ size_bytes: null, duration_ms: null, created_at: AT, lesson_id: null },
    ...over,
  },
});
const ROWS: readonly MediaRowData[] = [
  { kind: 'head', key: 'h', text: 'حلقة الأربعاء ١٦ ديسمبر' },
  item('واجب سورة الملك.pdf', {}),
  item('أحكام النون الساكنة.pdf', { source: 'resource' }),
  item('https://quran.com/67', { tab: 'links' }),
  item('تسميع.m4a', { tab: 'voices', url: null }),
];

/**
 * A heading, files (one from the lesson resources), a link and a voice note without a link, in
 * the current scheme (flip the device to dark) and one LTR copy. Each row is a 44pt target read
 * as one link with its name; nothing animates.
 */
export function MediaRowShowcase() {
  const { color } = useTheme();
  return (
    <View style={{ padding: space[4], backgroundColor: color.page }}>
      {ROWS.map((row) => (
        <MediaRow key={row.key} row={row} onOpen={noop} />
      ))}
      <View testID="showcase-ltr" style={{ direction: 'ltr' }}>
        <MediaRow row={item('https://quran.com/1', { tab: 'links' })} onOpen={noop} />
      </View>
    </View>
  );
}
