import { cn } from '@ab/web-kit/lib/utils';
import type { AvatarProps, AvatarSize } from './Avatar.types';

const SIZES: Record<AvatarSize, string> = {
  // Amiri only from 20px (docs/07 §2): the small circles set their initials in Plex.
  sm: 'size-7 text-xs font-sans',
  md: 'size-9 text-[15px] font-sans',
  lg: 'size-16 text-[26px] font-display',
  xl: 'size-24 text-[34px] font-display',
};

const FRAME =
  'relative grid shrink-0 place-items-center overflow-hidden rounded-full shadow-[inset_0_0_0_1px_var(--avatar-rule)]';

/** The round frame of one size; fixed and shrink-0, so a loading photo never moves the row. */
export const avatarFrame = ({ size = 'md', className }: AvatarProps): string =>
  cn(FRAME, SIZES[size], className);

/** The circle's accessible name: none when decorative, else `alt`, else the name ('' = none). */
export const labelOf = ({ name, alt, decorative }: AvatarProps): string =>
  decorative ? '' : (alt ?? name);
