import type { ChatFileProblem, ThreadView } from '@ab/shared';
import type { NoneReason } from '@/features/messaging/inbox/composer/lib/allowed-templates';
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

export interface ComposerPhoneState extends PickedFile {
  notes: string[];
  closed: boolean;
  noneAllowed: NoneReason | null;
  trying: boolean;
  template: boolean;
  /** The tool row above a template: only when it has a tool to show. */
  toolRow: boolean;
  tools: ComposerToolFlags;
  shown: ComposerShown;
}
