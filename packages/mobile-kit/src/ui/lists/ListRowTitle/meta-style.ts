import { type Palette, type } from '../../../theme';

/** The meta beside the name: strong reads as data, quiet (a phone) steps back so the name leads. */
export function metaStyle(strong: boolean | undefined, color: Palette) {
  return strong === true
    ? { fontFamily: type.ui[500], fontSize: type.size.xs, color: color.ink2, opacity: 1 }
    : { fontFamily: type.ui[400], fontSize: type.size['2xs'], color: color.ink3, opacity: 0.85 };
}
