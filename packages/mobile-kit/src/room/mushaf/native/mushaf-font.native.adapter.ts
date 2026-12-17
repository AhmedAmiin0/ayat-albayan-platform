import type { MushafFontPort } from '@ab/client-core/mushaf';
import { loadAsync } from 'expo-font';
import { env } from '../../../lib/http/env';

/**
 * expo-font downloads a remote font once into the app's cache folder (named by its URL, which
 * carries the set hash) and registers it. The TrueType copy, since phone loaders read no woff2.
 */
export const mushafFontFrom = (origin: string): MushafFontPort => ({
  load: ({ family, ttf }) => loadAsync({ [family]: `${origin}${ttf}` }),
});

export const nativeMushafFont: MushafFontPort = mushafFontFrom(env.familyWebUrl);
