import { View } from 'react-native';
import { Button } from '../../../../ui';
import { space } from '../../../../theme';
import { BookIcon } from '../../../live/room-icons';
import { BooksSheet } from '../BooksSheet';
import type { BooksButtonProps } from './BooksButton.types';
import { useBooksButton } from './use-books-button';

/**
 * The leader's books row over the round controls: it opens the books sheet, where the Quran,
 * the teacher's books and the stop live. Nobody else gets it, and never in a Meet lesson.
 */
export function BooksButton(props: BooksButtonProps) {
  const b = useBooksButton(props);
  if (!b.shown) return null;
  return (
    <View style={{ paddingHorizontal: space[3], paddingTop: space[2] }}>
      <Button
        label={b.label}
        variant={b.on ? 'primary' : 'secondary'}
        onPress={props.books.sheet.show}
        icon={(ink) => <BookIcon color={ink} />}
      />
      <BooksSheet books={props.books} mushaf={props.mushaf} />
    </View>
  );
}
