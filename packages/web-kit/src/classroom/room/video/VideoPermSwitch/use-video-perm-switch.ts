import { isLeader, useRoomVideo } from '@ab/client-core/video';
import { useId } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { VideoPermSwitchProps } from './VideoPermSwitch.types';

export function useVideoPermSwitch({ room }: VideoPermSwitchProps) {
  const view = useRoomVideo(room.video);
  const V = t.classroom.video;
  return {
    labelId: useId(),
    shown: room.enabled && isLeader(room.video.me.role),
    checked: view.studentPerm,
    words: { on: V.permOn, off: V.permOff },
    allow: view.setStudentPerm,
  };
}
