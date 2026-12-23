import { View } from 'react-native';
import { t } from '../../../../../../lib/i18n/i18n';
import { AppText } from '../../../../../../ui';
import { shape, space, type, useTheme } from '../../../../../../theme';
import { ownUploadText } from '@ab/client-core/books';
import type { OwnUploadsProps } from './OwnUploads.types';

/**
 * The teacher's own uploads not ready yet, each saying it is being prepared or why it failed;
 * a polite live region, so a change read again in the background is announced.
 */
export function OwnUploads({ books }: OwnUploadsProps) {
  const { color } = useTheme();
  const words = { upload: t.bookRoom.upload, failure: t.bookApi.failure };
  if (books.length === 0) return null;
  return (
    <View
      testID="books-own"
      accessibilityLabel={t.bookRoom.upload.own}
      accessibilityLiveRegion="polite"
      style={{ gap: space[2] }}
    >
      {books.map((book) => (
        <View
          key={book.id}
          style={{
            gap: space[1],
            padding: space[3],
            borderWidth: 1,
            borderColor: book.status === 'failed' ? color.bad : color.rule,
            borderRadius: shape.radius.md,
          }}
        >
          <AppText style={{ fontFamily: type.ui[700], fontSize: type.size.body, color: color.ink }}>
            {book.title}
          </AppText>
          <AppText
            style={{
              fontSize: type.size.sm,
              color: book.status === 'failed' ? color.bad : color.ink2,
            }}
          >
            {ownUploadText(book, words)}
          </AppText>
        </View>
      ))}
    </View>
  );
}
