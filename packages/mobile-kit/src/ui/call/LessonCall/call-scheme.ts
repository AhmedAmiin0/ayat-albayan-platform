import type { ThemePref } from '@ab/catalog';
import type { ColorSchemeName } from 'react-native';
import type { CallScheme } from './LessonCall.types';

const phoneScheme = (phone: ColorSchemeName | null | undefined): CallScheme =>
  phone === 'dark' ? 'dark' : 'light';

/** The app's saved appearance wins; «auto» follows the phone, light when it cannot say. */
export function callSchemeOf(
  pref: ThemePref,
  phone: ColorSchemeName | null | undefined,
): CallScheme {
  return pref === 'auto' ? phoneScheme(phone) : pref;
}
