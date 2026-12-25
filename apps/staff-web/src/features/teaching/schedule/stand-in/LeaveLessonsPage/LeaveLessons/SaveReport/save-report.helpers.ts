import { t } from '@ab/web-kit';
import type { Unsaved } from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveLessons.types';

const W = t.hr.standIn.web;
const LINES = { failed: W.notSaved, unsure: W.unsureOf } as const;

/** One lesson that left the list; without an answer it is never called «not saved». */
export const goneLine = ({ state, student, when, reason }: Unsaved): string =>
  LINES[state].replace('{student}', student).replace('{when}', when).replace('{reason}', reason);
