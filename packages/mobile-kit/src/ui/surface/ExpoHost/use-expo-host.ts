import { I18nManager } from 'react-native';
import { useTheme } from '../../../theme';
import type { ExpoHostProps, ExpoHostView } from './ExpoHost.types';
import { hostThemeOf } from './host-theme';

/** The native subtree follows the app, not the device: its theme and direction (RTL in Arabic). */
export function useExpoHost({ ltr = false, matchContents = true }: ExpoHostProps): ExpoHostView {
  const theme = useTheme();
  const rtl = I18nManager.isRTL && !ltr;
  return {
    ...hostThemeOf(theme),
    layoutDirection: rtl ? 'rightToLeft' : 'leftToRight',
    matchContents,
  };
}
