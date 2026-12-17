import { useMushafStatus } from '@ab/client-core/mushaf';
import { useId } from 'react';
import type { TeacherToolsProps } from './TeacherTools.types';

export function useTeacherTools({ room }: TeacherToolsProps) {
  return { leads: useMushafStatus(room.mushaf).leads, titleId: useId() };
}
