import type { MessageView } from '@ab/shared';
import type { MediaProblem } from '@/inbox/messages/photo/media-problem';

export interface FileOpenerProps {
  message: MessageView;
  phone: string;
  kind: string;
}

export type FileOpenerState =
  | { step: 'idle' | 'loading' }
  | { step: 'problem'; problem: MediaProblem };
