import type { ChatFileProblem, ThreadView } from '@ab/shared';
import type { ReopenBarProps } from '@/features/messaging/inbox/composer/reopen';
import type { PrefillContext } from '@/features/messaging/inbox/composer/lib/template-params';

export type ComposerMode = 'text' | 'template';

export type ComposerShown = 'none' | 'template' | 'file' | 'replies' | 'text';

export interface ComposerPhoneProps {
  thread: ThreadView;
  context: PrefillContext;
  /** The send gate's note (queued until sending is on), already in words; null when open. */
  gateNote: string | null;
  mode: ComposerMode;
  onMode: (mode: ComposerMode) => void;
  /** A teacher's own chat number: the template list is the teacher's. */
  teacher: boolean;
}

export interface ComposerToolFlags {
  toggle: boolean;
  attach: boolean;
  locked: boolean;
  quote: boolean;
}

export interface PickedFile {
  file: File | null;
  problem: ChatFileProblem | null;
  pick: (file: File) => void;
  setProblem: (problem: ChatFileProblem) => void;
  clearFile: () => void;
}

export interface ComposerToolsInput {
  thread: ThreadView;
  mode: ComposerMode;
  onMode: (mode: ComposerMode) => void;
  tools: ComposerToolFlags;
  onPick: (file: File) => void;
  onProblem: (problem: ChatFileProblem) => void;
}

export interface ComposerBodyInput {
  shown: ComposerShown;
  thread: ThreadView;
  context: PrefillContext;
  teacher: boolean;
  file: File | null;
}

export interface ComposerPhoneState {
  notes: string[];
  closed: boolean;
  reopen: ReopenBarProps;
  /** The tool row above a template: only when it has a tool to show. */
  toolRow: boolean;
  /** Above a template: no paperclip. */
  rowTools: ComposerToolsInput;
  /** Before the message box: no locked saved replies. */
  leadTools: ComposerToolsInput;
  body: ComposerBodyInput;
  clearFile: () => void;
  /** A picked file's problem; a template box hides it. */
  problem: ChatFileProblem | null;
}
