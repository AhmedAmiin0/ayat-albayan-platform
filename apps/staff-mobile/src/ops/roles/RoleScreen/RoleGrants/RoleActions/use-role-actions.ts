import { StyleSheet } from 'react-native';
import { space, useTabBarInset, useTheme } from '@ab/mobile-kit';
import type { RoleActionsView } from './RoleActions.types';

/** The bar ends above the floating tab bar, which the list over it no longer clears. */
export function useRoleActions(): RoleActionsView {
  const { color } = useTheme();
  const inset = useTabBarInset();
  return {
    bar: {
      gap: space[2],
      paddingTop: space[3],
      paddingHorizontal: space[4],
      paddingBottom: inset + space[3],
      backgroundColor: color.margin,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: color.rule,
    },
  };
}
