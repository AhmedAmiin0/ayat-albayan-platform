import { execFileSync } from 'node:child_process';
import { pairMoves, parseEntries, parseHunks } from './changed.ts';
import { filesOfTest } from './files-of-test.ts';
import { codeLines, isSameCode, newBindings } from './source-lines.ts';
import type { Change, Entry, Hunk } from '../strength.types.ts';

interface Moved {
  old: string;
  file: string;
}

const CODE = /^(?:apps|packages)\/.+\.tsx?$/;
const TEST = /\.test\.tsx?$/;

const isMoved = (entry: Entry): entry is Moved => entry.old !== null && entry.file !== null;

/** The two texts of a file on both sides of the branch, and what git finds different. */
class Branch {
  readonly #base: string;
  readonly #cwd: string;

  constructor(base: string, cwd: string) {
    this.#cwd = cwd;
    this.#base = this.git('merge-base', base, 'HEAD').trim();
  }

  git(...args: string[]): string {
    const options = { cwd: this.#cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 } as const;
    return execFileSync('git', args, options);
  }

  entries(): Entry[] {
    // -l0: git stops looking for moves above a number of files, and the large moves are above it.
    const text = this.git('diff', '-M', '-l0', '--name-status', `${this.#base}..HEAD`);
    const code = parseEntries(text).filter(({ old, file }) => CODE.test(file ?? old ?? ''));
    return pairMoves(code, (old, file) => isSameCode(...this.#sides({ old, file })));
  }

  #sides({ old, file }: Moved): [string, string] {
    return [this.git('show', `${this.#base}:${old}`), this.git('show', `HEAD:${file}`)];
  }

  compare(moved: Moved): { before: string; now: string; hunks: Hunk[] } {
    const [before, now] = this.#sides(moved);
    const diff = this.git('diff', '-U0', `${this.#base}:${moved.old}`, `HEAD:${moved.file}`);
    return { before, now, hunks: parseHunks(diff) };
  }
}

/** The lines of code that changed: put in, next to lines taken out, or using a new import. */
function changedLines({ before, now, hunks }: ReturnType<Branch['compare']>): number[] {
  const [code, codeBefore] = [codeLines(now), codeLines(before)];
  const touched = hunks.flatMap(({ removed, added, at }) =>
    added.length === 0 && removed.some((line) => codeBefore.has(line)) ? [at, at + 1] : added,
  );
  const names = newBindings(before, now).map((name) => new RegExp(`\\b${name}\\b`));
  const using = now
    .split('\n')
    .flatMap((line, i) => (names.some((name) => name.test(line)) ? [i + 1] : []));
  const lines = new Set([...touched, ...using]);
  return [...code].filter((line) => lines.has(line));
}

function weakened(branch: Branch, entry: Entry): boolean {
  if (!isMoved(entry)) return entry.file === null;
  const { before, hunks } = branch.compare(entry);
  const code = codeLines(before);
  return hunks.some(({ removed }) => removed.some((line) => code.has(line)));
}

const whole = (file: string): Change => ({ file, added: false, changed: null });

/**
 * What the branch changes against the commit it left `base` at. A file that only moved, or whose
 * comments or import paths alone changed, is left out. A test that was deleted or lost lines counts
 * as a change of the files it is about: otherwise tests could go without anyone measuring it.
 */
export function changedSince(base: string, cwd = process.cwd()): Change[] {
  const branch = new Branch(base, cwd);
  const entries = branch.entries();
  const tests = entries.filter(({ old, file }) => TEST.test(old ?? file ?? ''));
  const sources = entries.filter((entry) => !tests.includes(entry));
  const added = sources.flatMap(({ old, file }) =>
    old === null && file !== null ? [{ file, added: true, changed: null }] : [],
  );
  const edited = sources
    .filter(isMoved)
    .map((entry) => ({
      file: entry.file,
      added: false,
      changed: changedLines(branch.compare(entry)),
    }))
    .filter(({ changed }) => changed.length > 0);
  const tracked = branch.git('ls-files', 'apps', 'packages').split('\n');
  const deleted = sources.flatMap(({ old, file }) => (file === null && old !== null ? [old] : []));
  const untested = tests
    .filter(({ old }) => old !== null)
    .filter((entry) => weakened(branch, entry))
    .flatMap(({ old, file }) => filesOfTest(file ?? old ?? '', tracked, deleted));
  const wholes = [...added, ...[...new Set(untested)].map(whole)];
  const named = new Set(wholes.map(({ file }) => file));
  return [...wholes, ...edited.filter(({ file }) => !named.has(file))];
}
