import { execFileSync } from 'node:child_process';
import { pairMoves, parseEntries, parseHunks, parsePatch } from './changed.ts';
import { isSameCode } from './source-lines.ts';
import type { Compared, Entry, Hunk, Moved } from '../strength.types.ts';

const CODE = /^(?:apps|packages)\/.+\.tsx?$/;
const PLACES = ['--', 'apps', 'packages'];
// -l0: git stops looking for moves above a number of files, and the large moves are above it.
const DIFF = ['-c', 'core.quotepath=off', 'diff', '-M', '-l0'];
const UNCHANGED: Compared = { before: '', now: '', hunks: [] };

/** Both sides of the branch. One git call answers for all files: a large move has thousands. */
export class Branch {
  readonly entries: readonly Entry[];
  readonly #added: ReadonlySet<string | null>;
  readonly #base: string;
  readonly #cwd: string;
  readonly #hunks: ReadonlyMap<string, readonly Hunk[]>;
  readonly #texts = new Map<string, string>();

  constructor(base: string, cwd: string) {
    this.#cwd = cwd;
    this.#base = this.git('merge-base', base, 'HEAD').trim();
    const span = `${this.#base}..HEAD`;
    this.#hunks = parsePatch(this.git(...DIFF, '-U0', span, ...PLACES));
    const found = parseEntries(this.git(...DIFF, '--name-status', span, ...PLACES));
    const code = found.filter(({ old, file }) => CODE.test(file ?? old ?? ''));
    this.#added = new Set(code.filter(({ old }) => old === null).map(({ file }) => file));
    this.#load(code);
    this.entries = pairMoves(code, (old, file) =>
      isSameCode(this.#text(this.#before(old)), this.#text(`HEAD:${file}`)),
    );
  }

  git(...args: string[]): string {
    return this.#run(args).toString('utf8');
  }

  #run(args: readonly string[], input = ''): Buffer {
    return execFileSync('git', args, { cwd: this.#cwd, input, maxBuffer: 1024 ** 3 });
  }

  #before(old: string): string {
    return `${this.#base}:${old}`;
  }

  #text(name: string): string {
    return this.#texts.get(name) ?? this.git('show', name);
  }

  /** Reads the texts that differ: `<id> blob <size>`, the text and a line break for each. */
  #load(entries: readonly Entry[]): void {
    const names = entries
      .filter(({ file }) => file === null || this.#hunks.has(file))
      .flatMap(({ old, file }) => [
        ...(old === null ? [] : [this.#before(old)]),
        ...(file === null ? [] : [`HEAD:${file}`]),
      ]);
    const out = this.#run(['cat-file', '--batch'], names.map((name) => `${name}\n`).join(''));
    let at = 0;
    for (const name of names) {
      const start = out.indexOf('\n', at) + 1;
      const end = start + Number(out.toString('utf8', at, start).split(' ')[2]);
      this.#texts.set(name, out.toString('utf8', start, end));
      at = end + 1;
    }
  }

  compare({ old, file }: Moved): Compared {
    const names = [this.#before(old), `HEAD:${file}`] as const;
    const hunks = this.#hunks.get(file);
    if (hunks === undefined) return UNCHANGED;
    const [before, now] = [this.#text(names[0]), this.#text(names[1])];
    // To git a pair that pairMoves made is a new file: its hunks are all of it.
    const isPair = this.#added.has(file);
    return { before, now, hunks: isPair ? parseHunks(this.git('diff', '-U0', ...names)) : hunks };
  }
}
