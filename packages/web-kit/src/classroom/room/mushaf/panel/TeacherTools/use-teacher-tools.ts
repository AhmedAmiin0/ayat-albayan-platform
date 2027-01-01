import { useMushafStatus } from '@ab/client-core/mushaf';
import { useId } from 'react';
import { roomWords } from '@ab/web-kit/classroom/room/mushaf/room/room-words';
import type { TeacherToolsProps } from './TeacherTools.types';

export function useTeacherTools({ room }: TeacherToolsProps) {
  const { leads } = useMushafStatus(room.mushaf);
  return { leads, titleId: useId(), note: roomWords(room).share.note };
}
