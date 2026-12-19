import type { ThreadLesson } from '@ab/shared';

export interface CrmContactPanelProps {
  phone: string;
  /** The family's next lessons, from the chat's own read. */
  lessons: readonly ThreadLesson[];
}
