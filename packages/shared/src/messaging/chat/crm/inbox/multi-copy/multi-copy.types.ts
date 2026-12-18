import type { ClockOptions } from '@ab/time';
import type { CopyMessageKind } from './multi-copy.schemas';

export interface CopyMessage {
  /** The name the bubble shows. */
  sender: string;
  /** The message's instant (ISO). */
  at: string;
  kind: CopyMessageKind;
  /** The text or caption; null for a file without one. */
  text: string | null;
}

export interface CopyOptions {
  /** The viewer's zone, 12/24 h cycle and UI language. */
  clock: ClockOptions;
  /** The words a file without a caption is copied as (from the i18n bundle). */
  mediaLabel: string;
}
