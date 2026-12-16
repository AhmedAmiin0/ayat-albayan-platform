import type { MushafMessageOf, WordKey } from '@ab/shared';
import { isLeader } from './mushaf-permissions';
import { withLeader } from './mushaf-state';
import type { MushafSender, MushafState } from './mushaf.types';

/** A copy of `record` without `key`, or the same record when it has no such key. */
export function without<V>(
  record: Readonly<Record<string, V>>,
  key: string,
): Readonly<Record<string, V>> {
  if (record[key] === undefined) return record;
  return Object.fromEntries(Object.entries(record).filter(([k]) => k !== key));
}

export function open(state: MushafState, msg: MushafMessageOf<'open'>): MushafState {
  if (state.open === msg.on && state.page === msg.p) return state;
  const pointers = msg.on ? state.pointers : {};
  return { ...state, open: msg.on, page: msg.p, pointers, local: withLeader(msg.p) };
}

const pullsBack = (state: MushafState): boolean => state.follow && state.local.browsing;

export function goto(state: MushafState, msg: MushafMessageOf<'goto'>): MushafState {
  if (state.page === msg.p && !pullsBack(state)) return state;
  const local = state.follow ? withLeader(msg.p) : state.local;
  return { ...state, page: msg.p, local };
}

export function follow(state: MushafState, msg: MushafMessageOf<'follow'>): MushafState {
  if (state.follow === msg.on) return state;
  const local = msg.on ? withLeader(state.page) : state.local;
  return { ...state, follow: msg.on, local };
}

export function perm(state: MushafState, msg: MushafMessageOf<'perm'>): MushafState {
  return state.studentPerm === msg.student ? state : { ...state, studentPerm: msg.student };
}

export function mark(state: MushafState, msg: MushafMessageOf<'mark'>): MushafState {
  if (state.marks[msg.w] === msg.k) return state;
  const marks = { ...state.marks, [msg.w]: msg.k };
  return { ...state, marks, lastMark: { w: msg.w, k: msg.k } };
}

export function unmark(state: MushafState, msg: MushafMessageOf<'unmark'>): MushafState {
  const marks = without(state.marks, msg.w);
  return marks === state.marks ? state : { ...state, marks };
}

export function shade(state: MushafState, msg: MushafMessageOf<'shade'>): MushafState {
  if (Boolean(state.shades[msg.a]) === msg.on) return state;
  const shades = msg.on
    ? { ...state.shades, [msg.a]: true as const }
    : without(state.shades, msg.a);
  return { ...state, shades };
}

function clearPointer(state: MushafState, from: MushafSender): MushafState {
  const pointers = without(state.pointers, from.identity);
  return pointers === state.pointers ? state : { ...state, pointers };
}

function setPointer(state: MushafState, at: { w: WordKey; from: MushafSender }): MushafState {
  const lead = isLeader(at.from.role);
  const had = state.pointers[at.from.identity];
  if (had?.w === at.w && had.lead === lead) return state;
  return { ...state, pointers: { ...state.pointers, [at.from.identity]: { w: at.w, lead } } };
}

/** Each sender has one pointer; `null` clears it. */
export function point(
  state: MushafState,
  msg: MushafMessageOf<'point'>,
  from: MushafSender,
): MushafState {
  return msg.w === null ? clearPointer(state, from) : setPointer(state, { w: msg.w, from });
}
