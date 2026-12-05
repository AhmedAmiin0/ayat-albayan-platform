import { LessonCountdown } from '@ab/web-kit/portal/lessons/LessonCountdown';
import type { Props } from './RoomCountdown.types';
import { useRoomCountdown } from './use-room-countdown';

export function RoomCountdown({ lesson }: Props) {
  const { now } = useRoomCountdown();
  return <LessonCountdown lesson={lesson} now={now} />;
}
