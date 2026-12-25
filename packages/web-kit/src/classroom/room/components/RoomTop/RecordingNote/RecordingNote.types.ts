import type { RoomJoinResult } from '@ab/schedule';

export interface RecordingNoteProps {
  join: Pick<RoomJoinResult, 'recording' | 'agora'>;
}
