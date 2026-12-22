import { View } from 'react-native';
import { AppText, Button, Field, Sheet } from '../../../../ui';
import { space } from '../../../../theme';
import type { BooksSheetProps } from './BooksSheet.types';
import { BookUploads } from './BookUploads';
import { useBooksSheet } from './use-books-sheet';

/** The leader's books sheet: the Quran, the books open to the teacher, and stop sharing. */
export function BooksSheet(props: BooksSheetProps) {
  const s = useBooksSheet(props);
  return (
    <Sheet
      open={props.books.sheet.shown}
      onClose={props.books.sheet.hide}
      surface="page"
      label={s.words.title}
      title={s.words.title}
      testID="books-sheet"
    >
      <View style={{ gap: space[2] }}>
        {s.quran ? (
          <Button variant="secondary" label={s.words.quran} onPress={s.showQuran} />
        ) : null}
        {s.list.search ? (
          <Field label={s.words.search} value={s.query} onChangeText={s.setQuery} />
        ) : null}
        {s.read.isPending ? <AppText style={s.hint}>{s.words.loading}</AppText> : null}
        {s.read.isError ? <AppText style={s.hint}>{s.words.failed}</AppText> : null}
        {s.read.isError ? (
          <Button variant="secondary" label={s.words.retry} onPress={s.retry} />
        ) : null}
        {s.empty ? <AppText style={s.hint}>{s.emptyWord}</AppText> : null}
        {s.list.books.map((b) => (
          <Button
            key={b.id}
            variant={b.id === s.shownId ? 'primary' : 'secondary'}
            label={b.title}
            accessibilityHint={b.id === s.shownId ? s.words.shown : undefined}
            onPress={() => s.showBook({ id: b.id, version: b.version })}
          />
        ))}
        {s.anyShown ? <Button variant="danger" label={s.words.stop} onPress={s.stop} /> : null}
        <BookUploads uploads={s.uploads} own={s.own} list={s.read.data} />
      </View>
    </Sheet>
  );
}
