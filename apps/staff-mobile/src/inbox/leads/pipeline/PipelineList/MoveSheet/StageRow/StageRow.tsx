import { View } from 'react-native';
import { leadStatusStyle } from '@ab/money';
import { AppText, Button, NuqtaGlyph, space, type, useTheme } from '@ab/mobile-kit';
import { rowWords } from './stage-row.helpers';
import type { StageRowProps } from './StageRow.types';

/**
 * One stage of the sheet. An open stage is a button; an action also says what it opens; a closed
 * stage and the current one are plain rows with their reason, so a reader reads them in order.
 */
export function StageRow({ move, clock, onPick }: StageRowProps) {
  const { color } = useTheme();
  const w = rowWords(move, clock);
  const muted = { fontSize: type.size.sm, color: color.ink3 };
  return (
    <View
      testID={`pipeline-stage-${move.stage}`}
      style={{ gap: space[1], paddingVertical: space[1] }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
        <NuqtaGlyph shape={leadStatusStyle[move.stage].glyph} color={color.ink3} />
        <AppText style={{ flex: 1, fontFamily: type.ui[600], color: color.ink }}>{w.name}</AppText>
      </View>
      {w.button === null ? (
        <AppText style={muted}>{w.why}</AppText>
      ) : (
        <Button
          label={w.button}
          variant="secondary"
          accessibilityLabel={`${w.name}: ${w.button}`}
          onPress={() => onPick(move)}
        />
      )}
      {w.hint ? <AppText style={muted}>{w.hint}</AppText> : null}
    </View>
  );
}
