import { useFonts } from 'expo-font';
import { APP_FONTS } from '../../../../root/app-fonts';
import { launchCall } from './launch-call';
import type { LessonCallRootProps } from './LessonCallRoot.types';

/** The call from the launch props, once the fonts are in (a font error falls through). */
export function useLessonCallRoot(props: LessonCallRootProps) {
  const [loaded, error] = useFonts(APP_FONTS);
  return { call: launchCall(props), ready: loaded || error !== null };
}
