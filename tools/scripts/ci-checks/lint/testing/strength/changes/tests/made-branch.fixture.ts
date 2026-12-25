import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after } from 'node:test';

export const PAY = 'packages/money/src/pay/pay.ts';
export const PAY_TEST = 'packages/money/src/pay/tests/pay.test.ts';
const OTHER = 'packages/money/src/pay/other.ts';
export const START = {
  [PAY]: `import { a } from './a';\n\nexport const one = a(1);\nexport const two = a(2);\n`,
  [PAY_TEST]: `import { one } from '../pay';\n\none();\nit('pays', () => run());\n`,
  [OTHER]: 'export const other = 1;\n',
};
const made: string[] = [];
after(() => {
  for (const dir of made) rmSync(dir, { recursive: true });
});

/** A repository whose last commit makes these edits (null deletes the file): its folder. */
export function branchWith(edits: Readonly<Record<string, string | null>>, start = {}): string {
  const cwd = mkdtempSync(join(tmpdir(), 'since-'));
  made.push(cwd);
  const git = (...args: string[]): string =>
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], {
      cwd,
      encoding: 'utf8',
    });
  const save = (files: Readonly<Record<string, string | null>>, name: string): void => {
    for (const [file, text] of Object.entries(files)) {
      mkdirSync(dirname(join(cwd, file)), { recursive: true });
      if (text === null) rmSync(join(cwd, file));
      else writeFileSync(join(cwd, file), text);
    }
    git('add', '-A');
    git('commit', '-qm', name);
  };
  git('init', '-q');
  save({ ...START, ...start }, 'start');
  save(edits, 'edit');
  return cwd;
}
