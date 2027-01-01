import { View } from 'react-native';
import { t } from '../../../../../../lib/i18n/i18n';
import { AppText, Button } from '../../../../../../ui';
import { space, type, useTheme } from '../../../../../../theme';
import type { BookUploadRowProps } from './BookUploadRow.types';
import { useBookUploadRow } from './use-book-upload-row';

/** The last row of the books sheet: pick a PDF; its progress or refusal is said below it. */
export function BookUploadRow(props: BookUploadRowProps) {
  const { color } = useTheme();
  const u = useBookUploadRow(props);
  return (
    <View testID="books-upload" style={{ gap: space[2], paddingTop: space[2] }}>
      <Button variant="secondary" label={t.bookRoom.upload.pick} busy={u.busy} onPress={u.pick} />
      {props.toLibrary ? (
        <AppText style={{ fontSize: type.size.sm, color: color.ink2 }}>
          {t.bookRoom.upload.toLibrary}
        </AppText>
      ) : null}
      {u.line ? (
        <AppText
          accessibilityLiveRegion="polite"
          style={{ fontSize: type.size.sm, color: u.refused ? color.bad : color.ink2 }}
        >
          {u.line}
        </AppText>
      ) : null}
    </View>
  );
}
