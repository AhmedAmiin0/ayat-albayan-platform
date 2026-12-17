import { ROW } from '@ab/web-kit/components/channel/media/tabs/MediaGroups/MediaItem/media-item.styles';
import type { MediaRowProps } from './MediaRow.types';
import { MediaRowWords } from './MediaRowWords';

/** A file or link row that opens in a new tab; a file whose link is missing reads, not links. */
export function MediaRow({ item }: MediaRowProps) {
  if (!item.url) {
    return (
      <div className={ROW}>
        <MediaRowWords item={item} />
      </div>
    );
  }
  return (
    <a href={item.url} target="_blank" rel="noopener noreferrer" className={`${ROW} hover:bg-sunk`}>
      <MediaRowWords item={item} />
    </a>
  );
}
