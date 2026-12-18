import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { Button, Note, Sheet } from '../../../../ui';
import { space } from '../../../../theme';
import type { ScreenShareSheetProps } from './ScreenShareSheet.types';

const P = t.classroom.phoneShare;

/** What the room will see, said before the phone's own capture question. */
export function ScreenShareSheet({ open, family, onStart, onClose }: ScreenShareSheetProps) {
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
        <Note>{hint}</Note>
        <Button label={P.start} onPress={onStart} />
        <Button variant="ghost" label={P.cancel} onPress={onClose} />
      </View>
    </Sheet>
  );
}
