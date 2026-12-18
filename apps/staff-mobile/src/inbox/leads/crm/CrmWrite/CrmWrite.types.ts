import type { ComposerTab } from '@ab/mobile-kit';
import type { ReactNode } from 'react';

export type WriteMode = 'reply' | 'note';

export interface CrmWriteProps {
  /** The key the chat opened with: the phone, or a teacher's opaque ref. */
  thread: string;
  /** Today's composer; it gets the write tabs only while notes may be written here. */
  children: (tabs: readonly ComposerTab[] | undefined) => ReactNode;
}
