import { PAGE_COUNT } from '@ab/shared';
import type { MushafLocal, MushafState } from './mushaf.types';

export const initialMushafState = (page = 1): MushafState => ({
  open: false,
  page,
  follow: false,
  studentPerm: false,
  marks: {},
  shades: {},
  pointers: {},
  lastMark: null,
  local: { browsing: false, browsePage: page },
});

/** Back on the leader's page. */
export const withLeader = (page: number): MushafLocal => ({ browsing: false, browsePage: page });

/** The page this viewer sees: their own while browsing alone, else the leader's. */
export const viewPage = (state: MushafState): number =>
  state.local.browsing ? state.local.browsePage : state.page;

export const clampPage = (page: number): number => Math.min(PAGE_COUNT, Math.max(1, page));
