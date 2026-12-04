import type { ReactNode } from 'react';

export interface ChatHeaderProps {
  /** The name (or the number); one line, cut with an ellipsis. */
  title: string;
  subtitle?: string;
  /** docs/33 §4; empty or unset means no line. */
  status?: string;
  onBack: () => void;
  /** The contact's initials circle, beside the chevron (decorative: the title reads the name). */
  avatar?: ReactNode;
  trailing?: ReactNode;
  /** Tapping the name or number: the student's details. Unset = not tappable. */
  onTitlePress?: () => void;
}
