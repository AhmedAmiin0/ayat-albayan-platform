import { StyleSheet, type ViewStyle } from 'react-native';
import { shape, space } from '../../../../theme';
import type { HoldMenuTone } from './HoldMenuItem.types';

interface RowLook {
  pressed: boolean;
  tone: HoldMenuTone;
  wash: string;
  rule: string;
}

const SET_APART: Record<HoldMenuTone, number> = { default: 0, danger: StyleSheet.hairlineWidth };

export function rowStyle({ pressed, tone, wash, rule }: RowLook): ViewStyle {
  return {
    minHeight: shape.control.touch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingHorizontal: space[4],
    paddingVertical: space[2],
    borderTopWidth: SET_APART[tone],
    borderTopColor: rule,
    backgroundColor: pressed ? wash : 'transparent',
  };
}
