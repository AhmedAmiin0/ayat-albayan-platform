// Config files in a move PR (docs/32 critic correction 5): they may follow moved files, nothing
// more. Workflows and tsconfigs: only moved paths (repo or package-relative) change. The root
// knip.json: each workspace's own relative paths follow moves inside it. refactor/: new or extended
// move maps, docs, and the count baselines (jscpd, lint, cycles) with the same keys and counts at
// or below base. Anything else fails.
import { posix } from 'node:path';
import { relativePairs } from './baselines.mjs';
export { followDomains } from './domains.mjs';

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Whole paths of moved files replaced by their new path (as the codemod writes them). */
export const rewritePaths = (text, pairs) =>
  pairs.reduce(
    (acc, [f, t]) => acc.replace(new RegExp(`(?<![\\w./-])${escape(f)}(?![\\w-]|\\.\\w)`, 'g'), t),
    text,
  );

// Data files keyed by paths relative to a folder: the e2e spec lists (D8; move-module/files.ts).
const RELATIVE_TO = new Map([
  ['e2e/areas.json', 'e2e/tests'],
  ['e2e/shard-durations.json', 'e2e'],
]);
/** The pairs a data file may name: repo paths, and the e2e spec lists the moves in their folder. */
export function textPairs(file, renames) {
  const dir = RELATIVE_TO.get(file);
  return dir === undefined ? renames : [...renames, ...relativePairs(dir, renames)];
}

const parse = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};
const isRecord = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

const STRING_MAPPERS = [
  [(v) => typeof v === 'string', (v, fn) => fn(v)],
  [Array.isArray, (v, fn) => v.map((x) => mapStrings(x, fn))],
  [
    isRecord,
    (v, fn) => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, mapStrings(x, fn)])),
  ],
];
const keep = (v) => v;

/** Every string of a JSON value mapped through `fn`. */
const mapStrings = (v, fn) => (STRING_MAPPERS.find(([is]) => is(v))?.[1] ?? keep)(v, fn);

/** Root knip.json: repo paths anywhere, and each workspace's relative paths for moves inside it. */
export function knipConfigMoved(texts, renames) {
  const [base, head] = [parse(rewritePaths(texts.base, renames)), parse(texts.head)];
  if (!isRecord(base) || !isRecord(head)) return false;
  const ws = isRecord(base.workspaces) ? base.workspaces : {};
  const moved = Object.fromEntries(
    Object.entries(ws).map(([dir, cfg]) => {
      const table = new Map(dir === '.' ? [] : relativePairs(dir, renames));
      return [dir, mapStrings(cfg, (s) => table.get(posix.normalize(s)) ?? s)];
    }),
  );
  return JSON.stringify({ ...base, workspaces: moved }) === JSON.stringify(head);
}

/**
 * A count baseline (`{ key: number }`, nested allowed): same keys, every number at or below base.
 */
export function countsNotRaised(base, head) {
  if (typeof base === 'number') return typeof head === 'number' && head <= base;
  if (!isRecord(base) || !isRecord(head)) return false;
  return Object.entries(head).every(
    ([k, v]) => Object.hasOwn(base, k) && countsNotRaised(base[k], v),
  );
}

const COUNTS = /^refactor\/guards\/(jscpd|lint|cycles)\.json$/;
const MAPS = /^refactor\/moves\/[^/]+\.json$/;
const ok = { kind: 'config' };
const bad = (why) => ({ kind: 'bad', why });

const verdict = (passes, why) => (passes ? ok : bad(why));
const IN_PLACE = [
  {
    is: (to) => COUNTS.test(to),
    passes: (_to, texts) => countsNotRaised(parse(texts.base), parse(texts.head)),
    why: 'a baseline count rose or gained a key',
  },
  {
    is: (to) => /(^|\/)knip\.json$/.test(to) && !to.startsWith('refactor/'),
    passes: (_to, texts, renames) => knipConfigMoved(texts, renames),
    why: 'knip.json changes more than moved file paths',
  },
  {
    is: (to) => /^\.github\/workflows\//.test(to) || /(^|\/)tsconfig[^/]*\.json$/.test(to),
    passes: (to, texts, renames) =>
      rewritePaths(texts.base, [...renames, ...relativePairs(posix.dirname(to), renames)]) ===
      texts.head,
    why: 'changes more than moved file paths',
  },
];

/** The verdict for a config file edited in place: what its kind lets a move change. */
function editedInPlace(to, texts, renames) {
  const rule = IN_PLACE.find((r) => r.is(to));
  if (rule === undefined) return bad('config a move may not change');
  return verdict(rule.passes(to, texts, renames), rule.why);
}

const isDoc = (to) => /\.md$/.test(to);
const docMoved = ({ status, from, to }, read, renames) =>
  status === 'M' && rewritePaths(read('base', from), renames) === read('head', to);

/**
 * The verdict for a non-code config file of a move PR (`.md`: free under refactor/, paths only
 * elsewhere).
 */
export function classifyConfig(entry, read, renames) {
  const { status, from, to } = entry;
  if (isDoc(to) && to.startsWith('refactor/')) return ok;
  if (isDoc(to))
    return verdict(docMoved(entry, read, renames), 'a doc changes more than moved file paths');
  if (MAPS.test(to))
    return verdict(status === 'A' || status === 'M', `${status}: move maps are only added or extended`);
  if (status !== 'M') return bad(`${status}: a move only edits config in place`);
  return editedInPlace(to, { base: read('base', from), head: read('head', to) }, renames);
}
