import type { CallPalette } from '@ab/catalog';

export interface CallAvatarProps {
  c: CallPalette;
  /** The caller's first letter: never a photo or any image of a person. */
  letter: string;
  label: string;
}
