import { withLeader } from '../model/mushaf-state';
import type { MushafState } from '../model';

/** This viewer turns to `page` alone; the same state when already there. */
export function browseTo(state: MushafState, page: number): MushafState {
  const { browsing, browsePage } = state.local;
  if (browsing && browsePage === page) return state;
  return { ...state, local: { browsing: true, browsePage: page } };
}

/** Back on the leader's page; the same state when not browsing. */
export function rejoin(state: MushafState): MushafState {
  return state.local.browsing ? { ...state, local: withLeader(state.page) } : state;
}
