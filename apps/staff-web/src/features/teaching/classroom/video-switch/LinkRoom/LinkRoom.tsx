import { ClassroomRoom } from '@ab/web-kit/room';
import type { LinkRoomProps } from './LinkRoom.types';
import { useLinkRoom } from './use-link-room';

/** The room a lesson link opens: a student the teacher allows may start a video (docs/78). */
export function LinkRoom({ join, make, onRejoin, presses }: LinkRoomProps) {
  const { video } = useLinkRoom();
  return (
    <ClassroomRoom
      join={join}
      {...(make && { make })}
      onRejoin={onRejoin}
      presses={presses}
      video={video}
    />
  );
}
