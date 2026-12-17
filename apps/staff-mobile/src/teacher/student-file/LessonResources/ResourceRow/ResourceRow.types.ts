import type { LessonResourceView } from '@ab/shared';

export interface ResourceRowProps {
  resource: LessonResourceView;
}

export interface ResourceRowView {
  /** «File», «Link», «Voice note». */
  kind: string;
  removeLabel: string;
  open: (() => void) | null;
  asking: boolean;
  ask: () => void;
  close: () => void;
  confirm: () => void;
  removing: boolean;
  error: string | null;
}
