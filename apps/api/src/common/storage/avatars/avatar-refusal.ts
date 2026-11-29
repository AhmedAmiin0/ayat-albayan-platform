import { AVATAR_MAX_BYTES, AVATAR_MIMES } from '@ab/shared';

const isAvatarMime = (mime: string): boolean => AVATAR_MIMES.some((m) => m === mime);
const sizeAllowed = (size: number): boolean => size >= 1 && size <= AVATAR_MAX_BYTES;

/** Storage's own type and size, checked before any byte is read; null when both pass. */
export function metaRefusal(file: { size: number; mime: string }): string | null {
  if (!isAvatarMime(file.mime)) return 'avatar_type';
  return sizeAllowed(file.size) ? null : 'avatar_too_large';
}
