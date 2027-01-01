import type { ReactNode } from 'react';
import type { TitleLink } from '../../lists/ListRowTitle';

export interface ListRowProps {
  /** At the inline-start, usually an <Avatar>. */
  leading?: ReactNode;
  /** Arabic name, one line. */
  title: string;
  /** Second line (last message, teacher, program…), one line. */
  subtitle?: string;
  /** Before the subtitle on its line: a thread's delivery ticks when its last message is ours. */
  subtitleLeading?: ReactNode;
  /**
   * What the reader says for the subtitle when it differs (the ticks' status word, then the
   * text).
   */
  subtitleLabel?: string;
  /** LTR value beside the title: «AB-0183» or formatPhone(phone). */
  meta?: string;
  /**
   * The meta at the subtitle's size in ink-2 (a code the reader must read), not the quiet 2xs
   * ink-3.
   */
  metaStrong?: boolean;
  /** Third line: chips and short words that wrap (a thread's lead status + source). */
  tags?: ReactNode;
  /** At the inline-end, usually a <StatusChip>. At most 45 % of the row: a long word ellipsizes. */
  trailing?: ReactNode;
  /** Makes the title the row's header and a link of its own (a student's name → their file). */
  titleLink?: TitleLink;
  /** Makes the row a button (opens the detail). Without it the row is plain text. */
  onPress?: () => void;
  /** What a tap opens, for the screen reader (only with onPress). */
  accessibilityHint?: string;
  /** The row's spoken name when its lines do not say what a tap opens (only with onPress). */
  accessibilityLabel?: string;
}

export type ListRowBodyProps = Omit<
  ListRowProps,
  'onPress' | 'accessibilityHint' | 'accessibilityLabel'
>;
