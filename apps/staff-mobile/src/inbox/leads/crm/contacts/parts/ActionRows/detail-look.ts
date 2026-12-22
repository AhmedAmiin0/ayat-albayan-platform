import { type, type Palette } from '@ab/mobile-kit';
import type { TextStyle } from 'react-native';

/** A field's value is quiet; a tag's name on that line keeps the row title's look. */
export const detailLook = (color: Palette, strong: boolean): TextStyle =>
  strong
    ? {
        flexShrink: 1,
        fontFamily: type.ui[600],
        fontSize: type.size.body,
        lineHeight: type.lineHeight(type.size.body),
        color: color.ink,
      }
    : { flexShrink: 1, fontSize: type.size.sm, color: color.ink2 };
