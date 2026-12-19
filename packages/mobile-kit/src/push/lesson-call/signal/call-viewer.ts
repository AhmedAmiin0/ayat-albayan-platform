import { viewerTz } from '@ab/client-core';
import { Appearance } from 'react-native';
import { loadAppearance } from '../../../lib/appearance/appearance';
import { locale } from '../../../lib/i18n/locale';
import { callSchemeOf } from '../../../ui/call/LessonCall';
import type { CallViewer } from './signal.types';

/**
 * Read when a ring comes, also with no screen (killed app): the saved appearance over the phone's,
 * the language this run booted in, and the viewer's zone (the person's once signed in this run,
 * else the phone's).
 */
export async function readCallViewer(): Promise<CallViewer> {
  const pref = await loadAppearance();
  return {
    scheme: callSchemeOf(pref, Appearance.getColorScheme()),
    locale,
    timeZone: viewerTz(),
  };
}
