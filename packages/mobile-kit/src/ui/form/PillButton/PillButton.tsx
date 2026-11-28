import { Pressable } from 'react-native';
import { shape, type, useTheme } from '../../../theme';
import { NuqtaGlyph } from '../../primitives/NuqtaGlyph';
import { AppText } from '../../primitives/AppText';
import type { PillButtonProps } from './PillButton.types';
import { pillLook, a11yState, glyphInk, countText, box, shownBadge } from './pill-button.helpers';
import { Badge } from './Badge';

/** One pill: its glyph, its word (and the API's count), its unread badge. */
export function PillButton<V extends string>(props: PillButtonProps<V>) {
  const { item, selected, radio, tight, onPress } = props;
  const { color } = useTheme();
  const look = pillLook(color, selected);
  const badge = shownBadge(item.badge);
  return (
    <Pressable
      accessibilityRole={radio ? 'radio' : 'tab'}
      accessibilityLabel={badge?.label}
      accessibilityState={a11yState(radio, selected, item.disabled)}
      disabled={item.disabled}
      onPress={() => onPress(item.value)}
      hitSlop={{ top: 4, bottom: 4 }}
      style={{
        ...box(radio, tight, item.disabled),
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        borderRadius: shape.radius.pill,
        borderWidth: 1,
        borderColor: look.border,
        backgroundColor: look.fill,
      }}
    >
      {item.glyph ? (
        <NuqtaGlyph shape={item.glyph} color={glyphInk(color, item, selected)} />
      ) : null}
      <AppText
        style={{
          fontFamily: type.ui[600],
          fontSize: type.size.sm,
          lineHeight: 22,
          color: look.fg,
          fontVariant: ['tabular-nums'],
        }}
      >
        {item.label}
        {countText(item.count)}
      </AppText>
      {badge ? <Badge count={badge.count} /> : null}
    </Pressable>
  );
}
