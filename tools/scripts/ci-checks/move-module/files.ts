import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmdirSync,
  writeFileSync,
} from 'node:fs';
import { posix } from 'node:path';

const SKIP = new Set([
  'node_modules',
  'dist',
  'build',
  'coverage',
  '.turbo',
  '.expo',
  '.git',
  'android',
  'ios',
  'playwright-report',
  'test-results',
  'supabase',
]);
const CODE = /\.[cm]?[jt]sx?$/;
const TEXT = /\.(md|ya?ml|json)$/;
/**
 * Never rewritten: the plan (it names the source paths on purpose), the move maps, generated
 * lockfiles.
 */
const TEXT_KEEP = [
  /^docs\/27-refactor-plan\.md$/,
  /^refactor\/moves\//,
  /(^|\/)pnpm-lock\.yaml$/,
  /(^|\/)package\.json$/,
];

const hiddenAtRoot = (dir: string, name: string): boolean =>
  dir === '' && name.startsWith('.') && name !== '.github';

const skipDir = (dir: string, name: string): boolean => SKIP.has(name) || hiddenAtRoot(dir, name);

function walk(root: string, dir: string, keep: RegExp): string[] {
  const abs = dir === '' ? root : posix.join(root, dir);
  return readdirSync(abs, { withFileTypes: true }).flatMap((d) => {
    const rel = dir === '' ? d.name : posix.join(dir, d.name);
    if (d.isDirectory()) return skipDir(dir, d.name) ? [] : walk(root, rel, keep);
    return keep.test(d.name) ? [rel] : [];
  });
}

/** Every code file of the monorepo: apps, packages, tools, e2e and the root config files. */
export const codeFiles = (root: string): string[] => walk(root, '', CODE);

/** Docs, workflows and JSON/YAML configs that may name a moved file by its repo path. */
export const textFiles = (root: string): string[] =>
  walk(root, '', TEXT).filter((f) => !TEXT_KEEP.some((re) => re.test(f)));

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Replaces whole repo paths (`apps/api/src/env.ts`) with their new path. */
export function rewriteText(text: string, pairs: [string, string][]): string {
  return pairs.reduce(
    (acc, [from, to]) =>
      acc.replace(new RegExp(`(?<![\\w./-])${escape(from)}(?![\\w-]|\\.\\w)`, 'g'), to),
    text,
  );
}

/** Data files keyed by folder-relative paths: the e2e spec lists (D8; pure-move/configs.mjs). */
const RELATIVE_TO: Record<string, string> = {
  'e2e/areas.json': 'e2e/tests',
  'e2e/shard-durations.json': 'e2e',
};

const SUPPRESSIONS = ['oxlint-suppressions.json'];

/**
 * The pairs a text file may name: repo paths, and in a package's `oxlint-suppressions.json` (keyed
 * by package-relative paths, docs/31b §4) the moves inside that package, relative to it; the same
 * for the e2e spec lists, relative to their folder.
 */
export function textPairs(file: string, pairs: [string, string][]): [string, string][] {
  const suppressions = SUPPRESSIONS.includes(posix.basename(file));
  const dir = suppressions ? posix.dirname(file) : RELATIVE_TO[file];
  if (dir === undefined || dir === '.') return pairs;
  const pre = `${dir}/`;
  const inside = pairs.filter(([from, to]) => from.startsWith(pre) && to.startsWith(pre));
  return [
    ...pairs,
    ...inside.map(([from, to]): [string, string] => [from.slice(pre.length), to.slice(pre.length)]),
  ];
}

export function readText(root: string, file: string): string {
  return readFileSync(posix.join(root, file), 'utf8');
}

export function writeIfChanged(root: string, file: string, text: string): boolean {
  const abs = posix.join(root, file);
  if (existsSync(abs) && readFileSync(abs, 'utf8') === text) return false;
  mkdirSync(posix.dirname(abs), { recursive: true });
  writeFileSync(abs, text);
  return true;
}

function pruneEmpty(root: string, dir: string): void {
  let d = dir;
  while (
    d !== '.' &&
    d !== '' &&
    existsSync(posix.join(root, d)) &&
    readdirSync(posix.join(root, d)).length === 0
  ) {
    rmdirSync(posix.join(root, d));
    d = posix.dirname(d);
  }
}

/** Renames the files on disk (git sees renames) and removes the folders they leave empty. */
export function moveFiles(root: string, pairs: [string, string][]): void {
  for (const [from, to] of pairs) {
    if (existsSync(posix.join(root, to))) throw new Error(`${to} already exists`);
    mkdirSync(posix.dirname(posix.join(root, to)), { recursive: true });
    renameSync(posix.join(root, from), posix.join(root, to));
  }
  for (const [from] of pairs) pruneEmpty(root, posix.dirname(from));
}
