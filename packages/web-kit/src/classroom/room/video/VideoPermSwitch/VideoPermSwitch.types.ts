import type { RoomVideo } from '@ab/web-kit/classroom/room/video/room-video.types';

export interface VideoPermSwitchProps {
  room: RoomVideo;
  /** More than one family seat: one switch covers every student («For all students»). */
  group: boolean;
}
