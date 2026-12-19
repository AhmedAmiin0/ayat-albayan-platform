import { useFonts } from 'expo-font';
import { useEffect } from 'react';
import type { GateStatus } from '../auth/use-auth-gate';
import { useOverridesReady } from '../lib/i18n/i18n-overrides';
import { useLocaleReady } from '../lib/i18n/locale-switch';
import { restoreAppearance } from '../lib/appearance/appearance';
import { APP_FONTS } from './app-fonts';

export interface RootBoot {
  /** Fonts, language, overrides and the session gate are settled. */
  settled: boolean;
  fontsLoaded: boolean;
}

/**
 * What every app's root waits for before its first screen (the staff app and the family app,
 * docs/50 §7): fonts + language + translation overrides + the session gate.
 */
export function useRootBoot(gate: GateStatus): RootBoot {
  const [loaded, error] = useFonts(APP_FONTS);
  // The saved language before any screen: a mismatch reloads, so nothing paints in the wrong one.
  const localeReady = useLocaleReady();
  // The admins' translation overrides saved by the last run, in `t` before the first screen.
  const overridesReady = useOverridesReady();
  // Re-applies the saved light/dark override while fonts and the session load.
  useEffect(() => {
    void restoreAppearance();
  }, []);
  // On a font error fall through: the system Arabic font is better than a blank app.
  const ready = (loaded || error) && localeReady && overridesReady && gate !== 'booting';
  return { settled: Boolean(ready), fontsLoaded: loaded };
}
