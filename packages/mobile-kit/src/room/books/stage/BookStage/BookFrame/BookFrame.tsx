import { ScrollView, View } from 'react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { space } from '../../../../../theme';
import { BookNotes } from '../../BookNotes';
import { BookPager } from '../../BookPager';
import { BookSave } from '../../BookSave';
import { BookTools } from '../../BookTools';
import type { BookFrameProps } from './BookFrame.types';

/** The page's place on top; the page, the save and the notes scrolling; the tools pinned below. */
export function BookFrame(props: BookFrameProps) {
  return (
    <View
      testID="book-stage"
      accessibilityLabel={t.bookRoom.stage}
      style={{ flex: 1, gap: space[2] }}
    >
      <BookPager room={props.room} count={props.count} />
      <ScrollView
        testID="book-scroll"
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: space[3], padding: space[3] }}
      >
        {props.children}
        <BookSave room={props.room} />
        <BookNotes room={props.room} pen={props.pen} />
      </ScrollView>
      <BookTools room={props.room} pen={props.pen} />
    </View>
  );
}
