import { useMushafStatus } from '@ab/client-core/mushaf';
import type { TeacherPenProps } from './TeacherPen.types';

export function useTeacherPen({ room }: TeacherPenProps) {
  return { leads: useMushafStatus(room.mushaf).leads };
}
