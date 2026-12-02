// Pure-move gate for refactor PRs (docs/27 §4, §6), run with <base> [head]. It allows
// only renames, changed module paths (imports, require, vi/jest mocks), identifier renames from the
// move maps, new export-from index.ts barrels, config that only follows moved paths and baselines
// whose entries only follow their moved files (pure-move/*). Anything else fails.
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { classifyBaseline } from './pure-move/baselines.mjs';
import {
  classifyConfig,
  followDomains,
  rewritePaths as rewriteText,
  textPairs,
} from './pure-move/configs.mjs';
import { classifyDeps } from './pure-move/deps.mjs';
import { headModules } from './pure-move/exports.mjs';
import { headTree, parseNameStatus } from './pure-move/git.mjs';
import {
  CODE_SPECS,
  grepFiles,
  identifierTable,
  renameIdentifiers,
  renameProblems,
} from './pure-move/identifiers.mjs';
import { barrelPaths, isBarrel, normalize, onlyPathsChanged } from './pure-move/normalize.mjs';
import { reexportsOf, renameTable } from './pure-move-paths.mjs';
import { substitutions } from './pure-move-tokens.mjs';

export { barrelPaths, isBarrel, normalize, onlyPathsChanged } from './pure-move/normalize.mjs';

const CODE = /\.[cm]?[jt]sx?$/;
const CONFIG = [
  /\.md$/,
  /^\.github\/workflows\/[^/]+\.ya?ml$/,
  /(^|\/)(vitest|vite|jest|playwright)\.config\.[cm]?[jt]s$/,
  /(^|\/)tsconfig[^/]*\.json$/,
  /(^|\/)lint\.blocks\.mjs$/,
  /(^|\/)knip\.json$/,
  /^refactor\//,
  /(^|\/)routeTree\.gen\.ts$/,
];
/** Docs and JSON/YAML data: only whole repo paths of moved files may change. */
const TEXT = /(^docs\/.*|\.md|(?<!tsconfig[^/]*|knip)\.json|\.ya?ml)$/;
export { rewriteText };

const isConfig = (file) => CONFIG.some((re) => re.test(file));

const bad = (why) => ({ kind: 'bad', why });
const isTextData = ({ status, to }) =>
  TEXT.test(to) && !/^(\.github|refactor)\//.test(to) && status !== 'A' && status !== 'D';
const isPlainConfig = ({ to }) => isConfig(to) && !CODE.test(to);
const isCodeChange = ({ status, to }) =>
  (status.startsWith('R') || status === 'M') && CODE.test(to);

function textPaths({ from, to }, read, ctx) {
  const renamed = rewriteText(read('base', from), textPairs(to, ctx.renames ?? []));
  return renamed === read('head', to)
    ? { kind: 'paths' }
    : bad('changes more than moved file paths');
}

function addedFile({ to }, read) {
  if (isBarrel(to, read('head', to))) return { kind: 'barrel' };
  return bad('new file (only index.ts barrels may be added)');
}

function codeChange({ from, to }, read, ctx) {
  const base = renameIdentifiers(read('base', from), ctx.ids ?? new Map());
  const head = followDomains(base, read('head', to), { file: to, renames: ctx.renames ?? [] });
  if (!onlyPathsChanged(base, head, { ...ctx, from, to }))
    return bad('changes more than import/export/mock paths');
  return { kind: isConfig(to) ? 'config' : 'paths' };
}

/** Entry kinds in order: the first whose test holds classifies the entry. */
const KINDS = [
  [({ status }) => status === 'R100', () => ({ kind: 'rename' })],
  [isTextData, textPaths],
  [isPlainConfig, (entry, read, ctx) => classifyConfig(entry, read, ctx.renames ?? [])],
  [({ status }) => status === 'A', addedFile],
  [({ status }) => status === 'D', () => bad('deleted file (a move is a rename)')],
  [isCodeChange, codeChange],
];

/** Why one `git diff --name-status` entry is not a pure move (null = fine), and its kind. */
export function classify(entry, read, ctx = {}) {
  const early = classifyBaseline(entry, read, ctx) ?? classifyDeps(entry, read, ctx);
  if (early) return early;
  const kind = KINDS.find(([test]) => test(entry));
  return kind ? kind[1](entry, read, ctx) : bad(`${entry.status}: not a move`);
}

const labelOf = (e) => (e.from === e.to ? e.to : `${e.from} → ${e.to}`);
const NOTES = {
  bad: (e, result) => `✗ ${labelOf(e)}: ${result.why}`,
  config: (e) => `• config: ${e.to}`,
};

/** Counts per kind (starting from `bad` rename problems), printing each bad entry and config. */
function tally(entries, classifyOne, bad) {
  const counts = { rename: 0, paths: 0, barrel: 0, config: 0, bad };
  for (const e of entries) {
    const result = classifyOne(e);
    counts[result.kind] += 1;
    const note = NOTES[result.kind];
    if (note) console.log(note(e, result));
  }
  return counts;
}

function main([base, head = 'HEAD']) {
  if (!base) {
    console.error('usage: pure-move-check.mjs <base> [head]');
    process.exit(2);
  }
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 28 });
  const mergeBase = git('merge-base', base, head).trim();
  const refs = { base: mergeBase, head };
  const read = (side, file) => git('show', `${refs[side]}:${file}`);
  const entries = parseNameStatus(
    git('diff', '--name-status', '-M50%', '--no-color', mergeBase, head),
  );
  const renames = entries.filter((e) => e.status.startsWith('R')).map((e) => [e.from, e.to]);
  const gone = (dir) => git('ls-tree', '-d', '--name-only', head, '--', dir).trim() === '';
  const readHead = (file) =>
    git('ls-tree', '--name-only', head, '--', file).trim() ? read('head', file) : '';
  const ids = identifierTable(entries, read);
  const grep = (re, files = CODE_SPECS) =>
    grepFiles(() => git('grep', '-lE', re, mergeBase, '--', ...files));
  const [table, subs] = [renameTable(renames), substitutions(renames, gone)];
  const ctx = { renames, gone, ids, table, subs, reexports: reexportsOf(readHead, barrelPaths) };
  ctx.modules = headModules(headTree(git, head), normalize);
  const problems = renameProblems(
    ids,
    grep,
    entries.map((e) => e.from),
  );
  for (const p of problems) console.log(`✗ renames: ${p}`);
  const counts = tally(entries, (e) => classify(e, read, ctx), problems.length);
  console.log(
    `pure-move-check: ${counts.rename} renames, ${counts.paths} path rewrites, ${counts.barrel} barrels, ${counts.config} config, ${counts.bad} not pure`,
  );
  if (counts.bad > 0) process.exit(1);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main(process.argv.slice(2));
