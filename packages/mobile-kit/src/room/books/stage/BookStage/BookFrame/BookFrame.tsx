import { ScrollView, View } from 'react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { space } from '../../../../../theme';
import { BookCanvas } from '../../BookCanvas';
import { BookPager } from '../../BookPager';
import { BookSave } from '../../BookSave';
import { BookTools } from '../../BookTools';
import type { BookFrameProps } from './BookFrame.types';
import { useBookFrame } from './use-book-frame';

/** The page's place on top, the page and the save scrolling, the tools pinned below. */
export function BookFrame(props: BookFrameProps) {
  const f = useBookFrame(props);
  return (
    <View
      testID="book-stage"
      accessibilityLabel={t.bookRoom.stage}
      style={{ flex: 1, gap: space[2] }}
    >
      <BookPager room={props.room} count={f.count} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: space[3], padding: space[3] }}>
        <BookCanvas room={props.room} pen={props.pen} read={f.read} page={props.at.page} />
        <BookSave room={props.room} />
      </ScrollView>
      <BookTools room={props.room} pen={props.pen} />
    </View>
  );
}
