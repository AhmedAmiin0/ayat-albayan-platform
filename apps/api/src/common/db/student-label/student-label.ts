import type { StudentIdLabel, StudentLabel, StudentLike } from './student-label.types';

/** The code and name a view shows; a missing student or part reads as ''. */
export function studentLabel(s: StudentLike | null | undefined): StudentLabel {
  return { code: s?.code ?? '', name: s?.name ?? '' };
}

/** As studentLabel, with the id; `fallbackId` when the row lost its student. */
export function studentIdLabel(s: StudentLike | null | undefined, fallbackId = ''): StudentIdLabel {
  return { id: s?.id ?? fallbackId, ...studentLabel(s) };
}
