import { LessonRing } from '@ab/mobile-kit';
import type { RoomRingProps } from './RoomRing.types';
import { useRoomRing } from './use-room-ring';

/** Inside a lesson's room, the ring for its student while they are not in (docs/79 §3). */
export function RoomRing(props: RoomRingProps) {
  const { lessonId, name } = useRoomRing(props);
  if (!lessonId || !props.studentId) return null;
  return <LessonRing side="staff" lessonId={lessonId} studentId={props.studentId} name={name} />;
}
