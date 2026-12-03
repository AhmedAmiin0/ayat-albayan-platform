import { type } from '../../../../theme';
import { DIAMETER } from '../avatar.helpers';
import type { AvatarSize } from '../Avatar.types';

const DISPLAY: ReadonlySet<AvatarSize> = new Set(['lg', 'xl']);

/** lg/xl set the initials in the display face, as on the web. */
export function lettersFont(size: AvatarSize) {
  const fontSize = Math.max(type.size['2xs'], Math.round(DIAMETER[size] * 0.4));
  const fontFamily = DISPLAY.has(size) ? type.display : type.ui[700];
  return { fontFamily, fontSize, lineHeight: Math.round(fontSize * 1.6) };
}
