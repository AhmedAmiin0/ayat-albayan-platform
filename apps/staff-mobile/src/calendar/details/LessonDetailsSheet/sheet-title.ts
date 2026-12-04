import { t } from '@ab/mobile-kit';
import type { DetailsLesson } from '@/calendar/details/details-text';

/** The students' names; empty while the sheet is closed. */
export const sheetTitle = (lesson: Pick<DetailsLesson, 'students'> | null): string =>
  lesson ? lesson.students.map((s) => s.name).join(t.common.listSeparator) : '';
