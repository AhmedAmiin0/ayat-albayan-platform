import { hostOf } from '@ab/shared/video';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RoomIcon } from '@ab/web-kit/classroom/room/components/room-icons';
import type { LinkPreviewProps } from './LinkPreview.types';
import { thumbOf } from './link-preview.helpers';

/** What the pasted link will play: YouTube's still, or the site of a direct video. */
export function LinkPreview({ source }: LinkPreviewProps) {
  const thumb = thumbOf(source);
  const words =
    source.k === 'yt'
      ? t.classroom.video.previewYoutube
      : t.classroom.video.previewDirect.replace('{host}', hostOf(source.u));
  return (
    <div
      role="status"
      data-testid="video-preview"
      className="flex items-center gap-3 rounded-md border border-rule bg-sunk p-2 text-sm text-ink"
    >
      {thumb ? (
        <img src={thumb} alt="" className="aspect-video w-28 shrink-0 rounded-sm object-cover" />
      ) : (
        <span className="grid aspect-video w-28 shrink-0 place-items-center rounded-sm bg-inverse text-on-inverse">
          <RoomIcon name="play" />
        </span>
      )}
      <span className="min-w-0 break-words">{words}</span>
    </div>
  );
}
