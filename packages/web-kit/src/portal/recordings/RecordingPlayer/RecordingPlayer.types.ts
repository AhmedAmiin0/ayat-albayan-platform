import type { PortalRecording } from '@ab/shared';

export interface Played {
  id: string;
  url: string;
  /** The student's code over a video's picture. */
  code: string;
}

export interface Props {
  studentId: string;
  recording: Pick<PortalRecording, 'id' | 'media'>;
  code: string;
}
