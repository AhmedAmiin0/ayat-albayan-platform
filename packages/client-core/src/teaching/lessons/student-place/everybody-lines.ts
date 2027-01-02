import { mayRemoveStudent, type PlacedLesson } from '@ab/schedule';
import type { EverybodyAsk, EverybodyWords } from './everybody-lines.types';

/** `placed` is absent in a screen whose lesson has no button for it, whoever reads it. */
export function wayOff(
  placed: PlacedLesson | undefined,
  { now, canBook }: { now: Date; canBook: boolean },
): EverybodyAsk['way'] {
  if (placed && !mayRemoveStudent(placed, now)) return null;
  return placed && canBook ? 'button' : 'office';
}

/**
 * Before a lesson of several students is cancelled or moved: that it is so for all of them, and how
 * only one is taken off. Nothing for a lesson of one student.
 */
export function everybodyLines(
  words: EverybodyWords,
  { students, kind, way }: EverybodyAsk,
): string[] {
  if (students.length < 2) return [];
  const names = students.map((s) => s.name).join(words.separator);
  return [words[kind].replace('{names}', names), ...(way ? [words[way]] : [])];
}
