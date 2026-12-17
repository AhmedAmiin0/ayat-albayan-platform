import { Pressable } from 'react-native';
import { type, useTheme } from '../../../theme';
import { AppText } from '../../../ui/primitives/AppText';
import type { MenuRowProps } from './MenuRow.types';
import { menuRowStyle } from './menu-row.helpers';

/** One row of the message menu (ChatXMenu): 48pt, a 20pt icon, then its word at 15/500. */
export function MenuRow({ label, Icon, danger = false, onPress }: MenuRowProps) {
  const { color } = useTheme();
  const ink = danger ? color.bad : color.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={menuRowStyle(color)}
    >
      <Icon color={ink} size={20} />
      <AppText style={{ fontFamily: type.ui[500], fontSize: 15, color: ink }}>{label}</AppText>
    </Pressable>
  );
}
