import { View } from 'react-native';
import { Note, Sheet, space, t } from '@ab/mobile-kit';
import type { SkippedSheetProps } from './SkippedSheet.types';

/** Every person a bulk action skipped, with the reason; long answers scroll. */
export function SkippedSheet({ open, lines, onClose }: SkippedSheetProps) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      testID="contacts-bulk-skipped"
      label={t.crm.contacts.phone.bulk.skippedTitle}
      title={t.crm.contacts.phone.bulk.skippedTitle}
      scroll
    >
      <View style={{ gap: space[2], padding: space[4] }}>
        {lines.map((line, i) => (
          <Note key={`${String(i)}:${line}`}>{line}</Note>
        ))}
      </View>
    </Sheet>
  );
}
