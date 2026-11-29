import { textDir } from '@ab/core';
import { I18nManager } from 'react-native';
import { AppText } from '../AppText';
import type { ContentTextProps } from './ContentText.types';

/**
 * User-authored text (a message, a note, a name) aligned by its own language, like WhatsApp:
 * English in the Arabic UI sits on the left, Arabic in the English UI on the right; digits only
 * stay at the start. 'left'/'right' are swapped by RN in RTL, so 'left' = start. No
 * writingDirection (Android ignores it). A caller style still wins.
 */
export function ContentText({ source, style, ...props }: ContentTextProps) {
  const ui = I18nManager.isRTL ? 'rtl' : 'ltr';
  const textAlign = (textDir(source) ?? ui) === ui ? 'left' : 'right';
  return <AppText {...props} style={[{ textAlign }, style]} />;
}
