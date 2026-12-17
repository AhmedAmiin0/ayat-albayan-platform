import type { t } from '@ab/web-kit';
import type { LessonResourceView } from '@ab/shared';

export interface ResourceItemProps {
  resource: LessonResourceView;
}

export interface ResourceItemView {
  /** The words this block reads (ar.json / en.json). */
  words: typeof t.teacherLessonPanel.resources;
  /** «File», «Link», «Voice note». */
  kind: string;
  removeLabel: string;
  canOpen: boolean;
  open: () => void;
  asking: boolean;
  ask: () => void;
  close: () => void;
  confirm: () => void;
  removing: boolean;
  error: string | null;
}
