import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText, Button, Sheet } from '../../../../ui';
import { space } from '../../../../theme';
import type { LetterSheetProps } from './LetterSheet.types';
import { useLetterSheet } from './use-letter-sheet';

/** The word large, one button per letter and cancel: a phone's letter choice (docs/74). */
export function LetterSheet(props: LetterSheetProps) {
  const s = useLetterSheet(props);
  return (
    <Sheet open={s.open} onClose={s.close} label={s.title} title={s.title} testID="typed-letters">
      <View style={{ gap: space[3] }}>
        <AppText style={s.large}>{s.word}</AppText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
          {s.letters.map((letter) => (
            <Button
              key={letter.l}
              variant="secondary"
              label={letter.letter}
              accessibilityLabel={letter.label}
              onPress={() => s.pick(letter.l)}
            />
          ))}
        </View>
        <Button variant="ghost" label={t.bookRoom.typed.cancel} onPress={s.close} />
      </View>
    </Sheet>
  );
}
