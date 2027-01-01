import { Branch } from './branch.ts';
import { changedLines, isCut } from './changed-lines.ts';
import { filesOfTest } from './files-of-test.ts';
import type { Change, Entry, Moved } from '../strength.types.ts';

const TEST = /\.test\.tsx?$/;

export const isTest = ({ old, file }: Entry): boolean => TEST.test(old ?? file ?? '');
export const isMoved = (entry: Entry): entry is Moved => entry.old !== null && entry.file !== null;

/** The files whose tests the branch deletes or cuts. */
function untested(branch: Branch, tests: readonly Entry[], sources: readonly Entry[]): string[] {
  const tracked = branch.git('ls-files', 'apps', 'packages').split('\n');
  const gone = new Map(sources.flatMap(({ old, file }) => (old === null ? [] : [[old, file]])));
  return tests
    .filter((entry) => (isMoved(entry) ? isCut(branch.compare(entry)) : entry.file === null))
    .flatMap(({ old, file }) => filesOfTest(file ?? old ?? '', tracked, gone));
}

/**
 * What the branch changes against the commit it left `base` at. A file that only moved, or whose
 * comments or import paths alone changed, is left out. A test that is deleted or checks less counts
 * as a change of the files it is about: otherwise tests could go without anyone measuring it.
 */
export function changedSince(base: string, cwd = process.cwd()): Change[] {
  const branch = new Branch(base, cwd);
  const { entries } = branch;
  const tests = entries.filter(isTest);
  const sources = entries.filter((entry) => !tests.includes(entry));
  const added = sources.flatMap(({ old, file }) => (old === null && file !== null ? [file] : []));
  const edited = new Map(
    sources.filter(isMoved).map((entry) => [entry.file, changedLines(branch.compare(entry))]),
  );
  const cut = new Set(untested(branch, tests, sources).filter((file) => !added.includes(file)));
  return [
    ...added.map((file) => ({ file, added: true, whole: true, changed: [] })),
    ...[...new Set([...cut, ...edited.keys()])]
      .map((file) => ({
        ...{ file, added: false, whole: cut.has(file) },
        changed: edited.get(file) ?? [],
      }))
      .filter(({ whole, changed }) => whole || changed.length > 0),
  ];
}
