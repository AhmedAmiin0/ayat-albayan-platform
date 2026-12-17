import { t } from '@ab/web-kit/lib/i18n/i18n';
import {
  MISSING,
  THUMB,
} from '@ab/web-kit/components/channel/media/tabs/MediaGroups/MediaItem/media-item.styles';
import type { MediaPhotoProps } from './MediaPhoto.types';

/**
 * A photo thumbnail that opens full size in a new tab. Without a signed link it is a text tile,
 * never an empty link; a link that fails to load (expired) asks the tab for fresh ones.
 */
export function MediaPhoto({ item, onStale }: MediaPhotoProps) {
  if (!item.url) return <p className={MISSING}>{t.studentChannel.mediaTabs.photoMissing}</p>;
  return (
    <a href={item.url} target="_blank" rel="noopener noreferrer" className={THUMB}>
      <img
        src={item.url}
        alt={item.title}
        loading="lazy"
        className="size-full object-cover"
        onError={onStale}
      />
    </a>
  );
}
