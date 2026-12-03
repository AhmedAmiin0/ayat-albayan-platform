import type { ChatFileProblem, ThreadView } from '@ab/shared';
import type {
  ComposerMode,
  ComposerToolFlags,
} from '@/features/messaging/inbox/composer/components/ComposerPhone/ComposerPhone.types';

export interface ComposerToolsProps {
  thread: ThreadView;
  mode: ComposerMode;
  onMode: (mode: ComposerMode) => void;
  tools: ComposerToolFlags;
  onPick: (file: File) => void;
  onProblem: (problem: ChatFileProblem) => void;
}
