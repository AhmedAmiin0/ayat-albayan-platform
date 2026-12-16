import { MEDIA_BODIES } from './media-item.helpers';
import type { MediaItemProps } from './MediaItem.types';

/** One saved item: a photo thumbnail, a file or link row, or a voice note with its player. */
export function MediaItem({ item }: MediaItemProps) {
  return MEDIA_BODIES[item.tab](item);
}
