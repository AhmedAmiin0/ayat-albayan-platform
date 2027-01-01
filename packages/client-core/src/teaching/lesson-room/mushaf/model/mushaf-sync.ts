import type { AyahKey, MarkKind, WordKey } from '@ab/shared';
import {
  compareWordKeys,
  MUSHAF_SYNC_MAX_BYTES,
  type MushafMessageOf,
  type MushafMessageType,
} from '@ab/shared/mushaf';
import { studentPointersOff } from './mushaf-handlers';
import { isLeader } from './mushaf-permissions';
import { withLeader } from './mushaf-state';
import type { MushafInput, MushafState } from './mushaf.types';

type Sync = MushafMessageOf<'sync'>;

/** Same keys with the same values: lets a merge keep the old record and its selectors quiet. */
function sameRecord<V>(a: Readonly<Record<string, V>>, b: Readonly<Record<string, V>>): boolean {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => b[k] === a[k]);
}

const keepIfSame = <V>(next: Record<string, V>, old: Readonly<Record<string, V>>) =>
  sameRecord(next, old) ? old : next;

const FIELDS = ['open', 'page', 'follow', 'studentPerm', 'marks', 'shades'] as const;

/** A sync moves a following viewer back only when the leader's page really changed. */
const moves = (state: MushafState, msg: Sync): boolean =>
  msg.f && (state.open !== msg.on || state.page !== msg.p || !state.follow);

/** A sync that turns student permission off takes the students' pointers with it. */
const withoutStudentsIfOff = (state: MushafState): MushafState =>
  state.studentPerm ? state : studentPointersOff(state);

/**
 * One chunk of a leader's answer: the first replaces the marks and shades, later ones add to
 * them; the flags come with every chunk.
 */
export function mergeSync(state: MushafState, msg: Sync): MushafState {
  const shaded = msg.sh.map((a): [AyahKey, true] => [a, true]);
  const marks = keepIfSame(
    { ...(msg.first ? {} : state.marks), ...Object.fromEntries(msg.m) },
    state.marks,
  );
  const shades = keepIfSame(
    { ...(msg.first ? {} : state.shades), ...Object.fromEntries(shaded) },
    state.shades,
  );
  const local = moves(state, msg) ? withLeader(msg.p) : state.local;
  const next = { open: msg.on, page: msg.p, follow: msg.f, studentPerm: msg.st, marks, shades };
  const same = FIELDS.every((k) => next[k] === state[k]);
  return withoutStudentsIfOff(same ? state : { ...state, ...next, local });
}

const ON_PAGE: ReadonlySet<MushafMessageType> = new Set(['goto', 'mark', 'unmark', 'shade']);

/** A leader's live message for a page this viewer does not have open (its `open` was lost). */
export const lacksPage = (state: MushafState, { msg, from }: MushafInput): boolean =>
  !state.open && isLeader(from.role) && ON_PAGE.has(msg.t);

interface Chunk {
  m: [WordKey, MarkKind][];
  sh: AyahKey[];
  size: number;
}

interface Item {
  bytes: number;
  put: (chunk: Chunk) => void;
}

// ASCII only, so the JSON length is the byte length; +1 for the comma before an item.
const sizeOf = (value: unknown): number => JSON.stringify(value).length + 1;

function items(state: MushafState): Item[] {
  const words = Object.keys(state.marks).sort(compareWordKeys);
  const marks = words.flatMap((w) => {
    const k = state.marks[w];
    return k ? [{ bytes: sizeOf([w, k]), put: (c: Chunk) => void c.m.push([w, k]) }] : [];
  });
  const shades = Object.keys(state.shades).map((a) => ({
    bytes: sizeOf(a),
    put: (c: Chunk) => void c.sh.push(a),
  }));
  return [...marks, ...shades];
}

function pack(list: Item[], limits: { head: number; max: number }): Chunk[] {
  let current: Chunk = { m: [], sh: [], size: limits.head };
  const out = [current];
  for (const item of list) {
    if (current.size + item.bytes > limits.max) {
      current = { m: [], sh: [], size: limits.head };
      out.push(current);
    }
    item.put(current);
    current.size += item.bytes;
  }
  return out;
}

/** The whole page as `sync` chunks of at most `maxBytes` each, marks in mushaf order. */
export function syncMessages(state: MushafState, maxBytes = MUSHAF_SYNC_MAX_BYTES): Sync[] {
  const flags = { on: state.open, p: state.page, f: state.follow, st: state.studentPerm };
  const empty: Sync = { t: 'sync', first: false, ...flags, m: [], sh: [] };
  const chunks = pack(items(state), { head: JSON.stringify(empty).length, max: maxBytes });
  return chunks.map((c, i) => ({ ...empty, first: i === 0, m: c.m, sh: c.sh }));
}
