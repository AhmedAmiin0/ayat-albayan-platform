import { MEDIA_BODIES } from './media-bodies';
import type { MediaItemProps } from './MediaItem.types';

/** One saved item, drawn the way its tab shows it. */
export function MediaItem(p: MediaItemProps) {
  const Body = MEDIA_BODIES[p.item.tab];
  return <Body {...p} />;
}
