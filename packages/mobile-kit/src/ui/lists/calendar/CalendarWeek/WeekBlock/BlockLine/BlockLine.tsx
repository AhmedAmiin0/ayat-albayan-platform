import { View } from 'react-native';
import { space, type, useTheme } from '../../../../../../theme';
import { AppText } from '../../../../../primitives/AppText';
import { NuqtaGlyph } from '../../../../../primitives/NuqtaGlyph';
import { MAX_SCALE } from '../../../calendar-look';
import type { BlockLineProps } from './BlockLine.types';

/** One line of a block: the glyph and time first, then the name, cut with an ellipsis. */
export function BlockLine({ text, lead, glyph, ink, struck }: BlockLineProps) {
  const { color } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[1] / 2 }}>
      {glyph === null ? null : <NuqtaGlyph shape={glyph} color={ink} size={space[2]} />}
      <AppText
        numberOfLines={1}
        maxFontSizeMultiplier={MAX_SCALE}
        style={{
          flexShrink: 1,
          fontFamily: type.ui[lead ? 600 : 400],
          fontSize: type.size['2xs'],
          lineHeight: type.lineHeight(type.size['2xs']),
          color: lead ? color.ink2 : color.ink,
          textDecorationLine: struck ? 'line-through' : 'none',
        }}
      >
        {text}
      </AppText>
    </View>
  );
}
