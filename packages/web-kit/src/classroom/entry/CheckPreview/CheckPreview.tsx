import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RoomIcon } from '@ab/web-kit/classroom/room/components/room-icons';
import type { CheckPreviewProps } from './CheckPreview.types';
import { NO_PICTURE, showTrack } from './check-preview.helpers';

/** Mirrored like the room's own tile, or a dark box with the reason there is no picture. */
export function CheckPreview({ cam }: CheckPreviewProps) {
  return (
    <div className="relative grid aspect-video w-full place-items-center overflow-hidden rounded-md bg-inverse text-on-inverse">
      {cam.status === 'on' ? (
        <video
          ref={showTrack(cam.track)}
          autoPlay
          playsInline
          muted
          className="absolute inset-0 size-full -scale-x-100 object-cover"
        />
      ) : (
        <p role="status" className="grid justify-items-center gap-2 text-sm font-semibold">
          <RoomIcon name="cam" className="size-8" />
          {NO_PICTURE[cam.status]}
        </p>
      )}
      <span className="absolute inset-s-3 bottom-3 rounded-md bg-inverse/85 px-2 py-0.5 text-xs font-semibold">
        {t.classroom.you}
      </span>
    </div>
  );
}
