import { useMushafStatus } from '@ab/client-core/mushaf';
import type { PermSwitchesProps } from './PermSwitches.types';

export function usePermSwitches({ room }: PermSwitchesProps) {
  const { mushaf } = room;
  const status = useMushafStatus(mushaf);
  return {
    studentPerm: status.studentPerm,
    follow: status.follow,
    allow: (on: boolean) => mushaf.setStudentPerm(on),
    setFollow: (on: boolean) => mushaf.setFollow(on),
  };
}
