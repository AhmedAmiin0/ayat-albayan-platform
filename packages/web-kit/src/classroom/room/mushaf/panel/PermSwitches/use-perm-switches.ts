import { useMushafStatus } from '@ab/client-core/mushaf';
import { useId } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { roomWords } from '@ab/web-kit/classroom/room/mushaf/room/room-words';
import type { PermSwitchesProps } from './PermSwitches.types';

export function usePermSwitches({ room }: PermSwitchesProps) {
  const { mushaf } = room;
  const status = useMushafStatus(mushaf);
  return {
    titleId: useId(),
    names: roomWords(room).perms,
    words: { on: t.mushaf.perms.on, off: t.mushaf.perms.off },
    studentPerm: status.studentPerm,
    follow: status.follow,
    allow: (on: boolean) => mushaf.setStudentPerm(on),
    setFollow: (on: boolean) => mushaf.setFollow(on),
  };
}
