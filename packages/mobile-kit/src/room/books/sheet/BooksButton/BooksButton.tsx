import { View } from 'react-native';
import { Button } from '../../../../ui';
import { space } from '../../../../theme';
import { BookIcon } from '../../../live/room-icons';
import { BooksSheet } from '../BooksSheet';
import type { BooksButtonProps } from './BooksButton.types';
import { StageToggle } from './StageToggle';
import { useBooksButton } from './use-books-button';

/**
 * The leader's books row over the round controls: one button opens the books sheet, the other
 * hides what is on the stage and shows it again (docs/82 §4). Nobody else gets it, and never in a
 * Meet lesson.
 */
export function BooksButton({ books, mushaf }: BooksButtonProps) {
  const b = useBooksButton({ books, mushaf });
  if (b.access === null) return null;
  return (
    <View
      testID="books-row"
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: space[2],
        paddingHorizontal: space[3],
        paddingTop: space[2],
      }}
    >
      <View style={{ flexGrow: 1 }}>
        <Button
          label={b.label}
          variant={b.on ? 'primary' : 'secondary'}
          onPress={books.sheet.show}
          icon={(ink) => <BookIcon color={ink} />}
        />
      </View>
      <StageToggle books={books} access={b.access} mushaf={mushaf} />
      <BooksSheet books={books} mushaf={mushaf} />
    </View>
  );
}
