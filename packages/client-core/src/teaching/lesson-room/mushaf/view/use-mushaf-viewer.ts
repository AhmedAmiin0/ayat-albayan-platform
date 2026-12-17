import { isStudent } from '../model';
import { useMushafLastMark, useMushafStatus, type MushafStore } from '../store';
import type { MushafFollow, MushafShareToggle, MushafWatch } from './view.types';

/** The student's follow banner: following the teacher, or browsing alone; a tap switches. */
export function useMushafFollow(mushaf: MushafStore): MushafFollow {
  const status = useMushafStatus(mushaf);
  return {
    shown: isStudent(mushaf.me.role),
    browsing: status.browsing,
    toggle: () => (status.browsing ? mushaf.rejoinTeacher() : mushaf.browse(status.page)),
  };
}

/** The leader's share toggle: the page is shared now, and the press that flips it. */
export function useMushafShareToggle(mushaf: MushafStore): MushafShareToggle {
  const { open } = useMushafStatus(mushaf);
  return { on: open, toggle: () => (open ? mushaf.close() : mushaf.open()) };
}

/** Whoever neither leads nor learns (the guardian, staff who only attend) watches. */
export function useMushafWatch(mushaf: MushafStore): MushafWatch {
  const status = useMushafStatus(mushaf);
  return {
    shown: !status.leads && !isStudent(mushaf.me.role),
    last: useMushafLastMark(mushaf),
  };
}
