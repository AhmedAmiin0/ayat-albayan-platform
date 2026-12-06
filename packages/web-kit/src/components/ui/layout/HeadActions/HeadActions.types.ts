import type { ReactNode } from 'react';

export interface HeadActionsProps {
  /** The page's ONE primary action (a filled button), always in view. */
  primary?: ReactNode;
  /** Inline from 640px, behind the more menu on phones. */
  more?: ReactNode;
  /** Names the group (e.g. the dashboard's quick actions). */
  label?: string;
}
