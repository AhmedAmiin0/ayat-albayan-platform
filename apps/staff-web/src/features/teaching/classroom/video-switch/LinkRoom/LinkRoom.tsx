import { ClassroomRoom } from '@ab/web-kit/room';
import type { LinkRoomProps } from './LinkRoom.types';
import { useLinkRoom } from './use-link-room';

/** The room a lesson link opens: a student the teacher allows may start a video (docs/78). */
export function LinkRoom({ join, make, ...ways }: LinkRoomProps) {
  const { video } = useLinkRoom();
  const own = make && { make };
  return <ClassroomRoom key={join.token} join={join} {...own} {...ways} video={video} />;
}
