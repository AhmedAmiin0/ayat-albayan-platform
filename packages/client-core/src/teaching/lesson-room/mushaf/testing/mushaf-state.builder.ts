import type { AyahKey, MarkKind, WordKey } from '@ab/shared';
import { initialMushafState } from '../model/mushaf-state';
import type { MushafSender, MushafState } from '../model/mushaf.types';

export const TEACHER: MushafSender = { identity: 'teacher-1', role: 'teacher' };
export const ADMIN: MushafSender = { identity: 'admin-1', role: 'admin' };
export const STUDENT: MushafSender = { identity: 'student-1', role: 'guest' };
export const ASSISTANT: MushafSender = { identity: 'assistant-1', role: 'assistant' };
export const NOBODY: MushafSender = { identity: 'unknown-1', role: null };

/** A page state for tests: `aMushafState().opened(3).marked('1:1:1', 'mistake').build()`. */
export function aMushafState(base: MushafState = initialMushafState()) {
  const next = (patch: Partial<MushafState>) => aMushafState({ ...base, ...patch });
  return {
    opened: (page = base.page) =>
      next({ open: true, page, local: { ...base.local, browsePage: page } }),
    following: () => next({ follow: true }),
    studentsAllowed: () => next({ studentPerm: true }),
    marked: (w: WordKey, k: MarkKind) => next({ marks: { ...base.marks, [w]: k } }),
    shaded: (a: AyahKey) => next({ shades: { ...base.shades, [a]: true } }),
    pointed: (who: string, w: WordKey, lead = false) =>
      next({ pointers: { ...base.pointers, [who]: { w, lead } } }),
    browsing: (browsePage: number) => next({ local: { browsing: true, browsePage } }),
    build: (): MushafState => base,
  };
}
