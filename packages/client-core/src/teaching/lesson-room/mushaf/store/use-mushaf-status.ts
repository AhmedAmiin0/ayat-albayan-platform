import { useStore } from 'zustand';
import { isLeader, mayApply, viewPage } from '../model';
import type { MarkedWord, MushafLastMark } from '../model';
import { markedWords } from './mushaf-selectors';
import type { MushafStatus } from './mushaf-status.types';
import type { MushafStore } from './mushaf-store.types';

/** The page this viewer sees now (their own while browsing alone). */
export function useMushafPage(mushaf: MushafStore): number {
  return useStore(mushaf.state, viewPage);
}

/** Everything around the page except the words: toolbar, switches, banners. */
export function useMushafStatus(mushaf: MushafStore): MushafStatus {
  const { state, me } = mushaf;
  return {
    open: useStore(state, (s) => s.open),
    page: useStore(state, viewPage),
    leaderPage: useStore(state, (s) => s.page),
    follow: useStore(state, (s) => s.follow),
    studentPerm: useStore(state, (s) => s.studentPerm),
    browsing: useStore(state, (s) => s.local.browsing),
    leads: isLeader(me.role),
    canPoint: useStore(state, (s) => mayApply('point', me.role, s)),
  };
}

/** The lesson's marks in mushaf order. */
export function useMushafMarks(mushaf: MushafStore): MarkedWord[] {
  return markedWords(useStore(mushaf.state, (s) => s.marks));
}

/** The latest mark a leader set (the guardian's status line). */
export function useMushafLastMark(mushaf: MushafStore): MushafLastMark | null {
  return useStore(mushaf.state, (s) => s.lastMark);
}
