import { Pressable } from 'react-native';
import { type, useTheme } from '../../../../theme';
import { AppText } from '../../../primitives/AppText';
import { rowStyle } from './hold-menu-item.helpers';
import type { HoldMenuItemProps } from './HoldMenuItem.types';

/** One row of a HoldMenu: icon then label from the start edge, at least 44 px tall. */
export function HoldMenuItem(props: HoldMenuItemProps) {
  const { color } = useTheme();
  const tone = props.tone ?? 'default';
  const off = props.disabled === true || props.busy === true;
  const ink = tone === 'danger' ? color.bad : color.ink;
  const tint = off ? color.ink3 : ink;
  const Icon = props.icon;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      accessibilityState={{ disabled: off, busy: props.busy === true }}
      disabled={off}
      onPress={props.onPress}
      style={(s) => rowStyle({ pressed: s.pressed, tone, wash: color.sunk, rule: color.rule })}
    >
      {Icon ? <Icon color={tint} size={20} /> : null}
      <AppText
        style={{
          flexShrink: 1,
          fontFamily: type.ui[500],
          fontSize: type.size.base,
          lineHeight: type.lineHeight(type.size.base),
          color: tint,
        }}
      >
        {props.label}
      </AppText>
    </Pressable>
  );
}
