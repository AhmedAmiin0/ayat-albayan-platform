import { isFamilySide } from '@ab/client-core/video';
import { Button } from '@ab/web-kit/components/ui/form/Button';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { VideoPermSwitch } from '@ab/web-kit/classroom/room/video/VideoPermSwitch';
import type { SeatToolsProps } from './SeatTools.types';

/** A student's seat: stop a granted screen share, and the room's video permission (docs/78). */
export function SeatTools({ tile, video, group, share }: SeatToolsProps) {
  const granted = share?.granted.includes(tile) === true;
  return (
    <>
      {share && granted && (
        <Button type="button" variant="secondary" size="sm" onClick={() => share.revoke(tile)}>
          {t.classroom.shareRequest.stop.replace('{name}', tile.name)}
        </Button>
      )}
      {video && isFamilySide(tile.role) && <VideoPermSwitch room={video} group={group} />}
    </>
  );
}
