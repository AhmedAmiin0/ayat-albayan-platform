import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText, Button, Sheet } from '../../../../ui';
import { space, type, useTheme } from '../../../../theme';
import type { ScreenShareSheetProps } from './ScreenShareSheet.types';

/** What the room will see, said before the phone's own capture question. */
export function ScreenShareSheet({ open, family, onStart, onClose }: ScreenShareSheetProps) {
  const { color } = useTheme();
  const P = t.classroom.phoneShare;
  const hint = family ? P.hintFamily : P.hint;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      surface="page"
      label={P.sheetTitle}
      title={P.sheetTitle}
      testID="screen-share-sheet"
    >
      <View style={{ gap: space[3] }}>
        <AppText
          style={{
            fontSize: type.size.base,
            lineHeight: type.lineHeight(type.size.base),
            color: color.ink,
          }}
        >
          {hint}
        </AppText>
        <Button label={P.start} onPress={onStart} />
        <Button variant="ghost" label={P.cancel} onPress={onClose} />
      </View>
    </Sheet>
  );
}
