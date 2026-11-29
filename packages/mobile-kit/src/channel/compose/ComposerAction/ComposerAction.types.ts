import type { useComposer } from '../use-composer';
import type { useRecording } from '../use-recording';

export interface ComposerActionProps {
  box: Pick<ReturnType<typeof useComposer>, 'hasText' | 'canSend' | 'submit'>;
  voice: Pick<ReturnType<typeof useRecording>, 'available' | 'on' | 'start' | 'stop'>;
}
