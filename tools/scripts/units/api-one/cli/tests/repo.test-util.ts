import { execFileSync } from 'node:child_process';
import { makeRepo } from '../../../../ci-checks/move-module/fixture.test-util.ts';
import { runApiOne } from '../run.ts';

/** A committed git repo holding `files`, as `trackedFiles` reads one. */
export function repo(files: Record<string, string>): string {
  const root = makeRepo(files);
  const git = (...args: string[]): string =>
    execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  git('init', '-q');
  git('add', '.');
  git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'base');
  return root;
}

/** The lines one `pnpm api:one` run logs, without formatting. */
export const run = (root: string, argv: string[]): string[] => {
  const out: string[] = [];
  runApiOne(argv, { root, cwd: root, log: (l) => out.push(l), format: () => undefined });
  return out;
};
