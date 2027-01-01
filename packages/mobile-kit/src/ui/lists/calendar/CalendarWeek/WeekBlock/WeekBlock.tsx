import type { TimedItem } from '@ab/schedule';
import { Pressable, StyleSheet } from 'react-native';
import { shape, space } from '../../../../../theme';
import { useWeekBlock } from './use-week-block';
import { BlockLine } from './BlockLine';
import type { WeekBlockProps } from './WeekBlock.types';

/** One lesson, or several at one time, at its time and length in its status look. */
export function WeekBlock<L extends TimedItem>(props: WeekBlockProps<L>) {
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
        <BlockLine
          key={line.key}
          text={line.text}
          lead={i === 0}
          glyph={i === 0 ? b.face.glyph : null}
          ink={b.colors.bar}
          struck={b.colors.struck}
        />
      ))}
    </Pressable>
  );
}
