import { View } from 'react-native';
import { AppText, Button, NuqtaGlyph, space, type, useTheme } from '@ab/mobile-kit';
import type { StageRowProps } from './StageRow.types';

/**
 * One stage of the sheet. An open stage is a button; an action also says what it opens; a closed
 * stage and the current one are plain rows with their reason, so a reader reads them in order.
 */
export function StageRow({ row, onPick }: StageRowProps) {
  const { color } = useTheme();
  const muted = { fontSize: type.size.sm, color: color.ink3 };
  return (
    <View testID={`pipeline-stage-${row.id}`} style={{ gap: space[1], paddingVertical: space[1] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
        {row.glyph ? <NuqtaGlyph shape={row.glyph} color={color.ink3} /> : null}
        <AppText style={{ flex: 1, fontFamily: type.ui[600], color: color.ink }}>
          {row.name}
        </AppText>
      </View>
      {row.button === null ? (
        <AppText style={muted}>{row.why}</AppText>
      ) : (
        <Button
          label={row.button}
          variant="secondary"
          accessibilityLabel={`${row.name}: ${row.button}`}
          onPress={onPick}
        />
      )}
      {row.hint ? <AppText style={muted}>{row.hint}</AppText> : null}
    </View>
  );
}
