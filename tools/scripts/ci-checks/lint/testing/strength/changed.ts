import { execFileSync } from 'node:child_process';
import type { Change } from './strength.types.ts';

/** Reads `git diff --name-status`: a deleted file is left out, a moved one is not new. */
export function parseChanges(text: string): Change[] {
  return text
    .split('\n')
    .map((line) => line.split('\t'))
    .filter(([status]) => status !== '' && status !== 'D')
    .map((parts) => ({ file: parts.at(-1) ?? '', added: parts[0] === 'A' }));
}

const ENTRY = /(\d+|-)\t(\d+|-)\t(?:([^\0]+)|\0[^\0]+\0([^\0]+))\0/g;

/** Reads `git diff --numstat -z`: the files with at least one line that counts as changed. */
export function parseTouched(text: string): ReadonlySet<string> {
  const entries = [...text.matchAll(ENTRY)].filter(
    ([, plus, minus]) => plus !== '0' || minus !== '0',
  );
  return new Set(entries.map(([, , , file, movedTo]) => file ?? movedTo ?? ''));
}

// Moving a folder rewrites import paths in hundreds of files whose logic stays as it was.
const NOT_IMPORT_PATHS = ["-I from '[^']+';$", "-I^import '[^']+';$"];

/** What the branch changes against the commit it left `base` at, import paths apart. */
export function changedSince(base: string): Change[] {
  const diff = (...options: string[]): string =>
    execFileSync('git', ['diff', '-M', ...options, `${base}...HEAD`], {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    });
  const touched = parseTouched(diff('--numstat', '-z', ...NOT_IMPORT_PATHS));
  return parseChanges(diff('--name-status')).filter((change) => touched.has(change.file));
}
