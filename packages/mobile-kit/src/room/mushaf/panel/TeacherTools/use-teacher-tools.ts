import { useMushafStatus } from '@ab/client-core/mushaf';
import { roomWords } from '../../look';
import type { TeacherToolsProps } from './TeacherTools.types';

export function useTeacherTools({ room }: TeacherToolsProps) {
  return { leads: useMushafStatus(room.mushaf).leads, note: roomWords(room).share.note };
}
