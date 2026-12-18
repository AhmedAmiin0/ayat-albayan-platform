import { isLeader, useRoomVideo } from '@ab/client-core/video';
import type { VideoPermSwitchProps } from './VideoPermSwitch.types';

export function useVideoPermSwitch({ room }: VideoPermSwitchProps) {
  const view = useRoomVideo(room.video);
  return {
    shown: room.enabled && isLeader(room.video.me.role),
    checked: view.studentPerm,
    allow: view.setStudentPerm,
  };
}
