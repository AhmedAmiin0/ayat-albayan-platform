import type { TimedItem } from '@ab/schedule';
import { Pressable, StyleSheet, View } from 'react-native';
import { shape, space, type, useTheme } from '../../../../../theme';
import { AppText } from '../../../../primitives/AppText';
import { NuqtaGlyph } from '../../../../primitives/NuqtaGlyph';
import { MAX_SCALE } from '../../calendar-look';
import { useWeekBlock } from './use-week-block';
import type { WeekBlockProps } from './WeekBlock.types';

/** One lesson, or several at one time, at its time and length in its status look. */
export function WeekBlock<L extends TimedItem>(props: WeekBlockProps<L>) {
  const { color } = useTheme();
  const b = useWeekBlock(props);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={b.face.spoken}
      hitSlop={b.slop}
      onPress={b.face.press}
      style={{
        position: 'absolute',
        top: b.frame.top,
        height: b.frame.height - StyleSheet.hairlineWidth,
        start: b.frame.start,
        width: b.frame.width,
        overflow: 'hidden',
        paddingHorizontal: space[1] / 2,
        borderRadius: shape.radius.sm,
        borderWidth: shape.stroke.thin,
        borderStartWidth: shape.stroke.bold,
        borderStyle: b.colors.border,
        borderColor: b.colors.bar,
        backgroundColor: b.colors.fill,
      }}
    >
      {b.lines.map((line, i) => (
        <View
          key={line.key}
          style={{ flexDirection: 'row', alignItems: 'center', gap: space[1] / 2 }}
        >
          {i === 0 && b.face.glyph !== null ? (
            <NuqtaGlyph shape={b.face.glyph} color={b.colors.bar} size={space[2]} />
          ) : null}
          <AppText
            numberOfLines={1}
            maxFontSizeMultiplier={MAX_SCALE}
            style={{
              flexShrink: 1,
              fontFamily: type.ui[i === 0 ? 600 : 400],
              fontSize: type.size['2xs'],
              lineHeight: type.lineHeight(type.size['2xs']),
              color: i === 0 ? color.ink2 : color.ink,
              textDecorationLine: b.colors.struck ? 'line-through' : 'none',
            }}
          >
            {line.text}
          </AppText>
        </View>
      ))}
    </Pressable>
  );
}
