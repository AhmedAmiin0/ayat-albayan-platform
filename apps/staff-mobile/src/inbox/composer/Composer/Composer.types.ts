import type { ThreadLesson, ThreadView } from '@ab/shared';
import type { Outgoing } from '@/inbox/thread/hooks/use-thread';

export interface ComposerProps {
  phone: string;
  thread: ThreadView | null;
  lessons: ThreadLesson[];
  /** The family's first student: a saved reply's {student}. */
  student?: string | null;
  /** No message yet (the server answered since the chat opened): the first one is a template. */
  fresh?: boolean;
}

export interface TemplatePickerInput {
  /** A new staff chat opens on its allowed templates. */
  fresh: boolean;
  lessons: readonly ThreadLesson[];
  contactName: string | null | undefined;
  teacher: boolean;
  sendTemplate: (out: Outgoing) => void;
}

export interface QuoteSheetInput {
  phone: string;
  staff: boolean;
  /** A message may go now (QuoteSheet sends the quote or opens a template). */
  open: boolean;
}

export interface RowExtra {
  phone: string;
  staff: boolean;
  onTemplate: () => void;
  quietTemplate: boolean;
  onQuote: (() => void) | undefined;
}
