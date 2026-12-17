import { useLessonFileUrl } from '@ab/web-kit/portal/recordings/use-recordings';
import type { Props } from './VoiceNotePlayer.types';

export function useVoiceNotePlayer({ studentId, id }: Props) {
  const link = useLessonFileUrl({ studentId, fileId: id });
  return { link };
}
