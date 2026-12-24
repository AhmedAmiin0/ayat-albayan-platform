import type { SavedScheduleView } from '@ab/client-core';

/** The period and styles in effect, and the day the period is drawn around. */
export interface AdminView extends SavedScheduleView {
  date: string;
}
