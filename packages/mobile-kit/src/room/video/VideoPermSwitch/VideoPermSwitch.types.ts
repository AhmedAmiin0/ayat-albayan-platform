import type { RoomVideo } from '../video.types';

export interface VideoPermSwitchProps {
  room: RoomVideo;
  /** More than one family seat: one switch covers every student («لكل الطلاب»). */
  group: boolean;
}
