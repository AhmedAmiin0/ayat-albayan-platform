import { avatarInitials } from '@ab/shared';
import { AppText } from '../../AppText';
import { DIAMETER } from '../avatar.helpers';
import { PersonGlyph } from '../PersonGlyph';
import { lettersFont } from './letters.helpers';
import type { LettersProps } from './Letters.types';

/** The initials, or the person glyph when the name has no letter. */
export function Letters({ name, size, theme }: LettersProps) {
  const letters = avatarInitials(name);
  const glyph = Math.round(DIAMETER[size] * 0.55);
  if (!letters) return <PersonGlyph size={glyph} color={theme.color.ink2} />;
  return (
    <AppText numberOfLines={1} style={{ ...lettersFont(size), color: theme.color.ink }}>
      {letters}
    </AppText>
  );
}
