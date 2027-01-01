import { t } from '@ab/web-kit';
import type {
  Said,
  Unsaved,
} from '@/features/teaching/schedule/stand-in/LeaveLessonsPage/LeaveLessons/LeaveLessons.types';

const W = t.hr.standIn.web;
const LINES = { failed: W.notSaved, unsure: W.unsureOf } as const;

const line = (words: string, { student, when, reason }: Said): string =>
  words.replace('{student}', student).replace('{when}', when).replace('{reason}', reason);

/** A saved decision that nobody was told of. */
export const untoldLine = (lesson: Said): string => line(W.unsureOf, lesson);

/** One lesson that left the list; without an answer it is never called «not saved». */
export const goneLine = (lesson: Unsaved): string => line(LINES[lesson.state], lesson);
