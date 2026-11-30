import { t, toneColors, useHolds, useIsAdmin, useTheme, NuqtaGlyph } from '@ab/mobile-kit';
import { useSettings } from '@/ops/settings/use-settings';
import type { SendLine, SettingsScreenState } from './SettingsScreen.types';

/** docs/26b §5.4: a stopped send state stays visible; shape says it, colour only confirms. */
function useSendLine(): SendLine | undefined {
  const { color } = useTheme();
  const data = useSettings().data;
  if (!data) return undefined;
  const on = data.messaging_enabled;
  const state = on ? t.numbers.chips.enabled : t.numbers.chips.disabled;
  const fg = toneColors(color, on ? 'ok' : 'neutral').fg;
  return {
    text: t.settingsPages.sendingState.replace('{state}', state),
    glyph: <NuqtaGlyph shape={on ? 'fill' : 'struck'} color={fg} />,
  };
}

export function useSettingsScreen(): SettingsScreenState {
  // The Google screen is the admins' (settings.read AND base-role admin, as the API checks).
  const holds = useHolds('settings.read');
  const admin = useIsAdmin();
  return {
    google: holds && admin,
    replies: useHolds('saved_replies.manage'),
    sendLine: useSendLine(),
  };
}
