import { useRecordingUrl } from '@ab/web-kit/portal/recordings/use-recordings';
import { PLAYER } from './recording-player.helpers';
import type { Props } from './RecordingPlayer.types';

export function useRecordingPlayer({
  studentId,
  recording,
}: Pick<Props, 'studentId' | 'recording'>) {
  const link = useRecordingUrl({ studentId, recordingId: recording.id });
  return { link, Player: PLAYER[recording.media] };
}
