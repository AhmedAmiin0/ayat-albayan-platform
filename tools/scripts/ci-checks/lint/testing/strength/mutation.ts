// Usage (repo root): node tools/scripts/ci-checks/lint/testing/strength/mutation.ts <base ref>
// Rule 14: mutation tests of the files this branch changes, in every workspace that has them.
// The full run is `pnpm --filter <workspace> mutation`. Exit 1 when one stays below its limit.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { z } from 'zod';
import { changedSince } from './changed.ts';
import { byWorkspace, isLogic } from './logic-files.ts';
import { mutable } from './mutable.ts';
import type { WorkspaceFiles } from './strength.types.ts';

const configSchema = z.object({ default: z.object({ mutate: z.array(z.string()) }) });
const configOf = (workspace: string): string =>
  join(process.cwd(), workspace, 'stryker.config.mjs');

async function picked({ workspace, files }: WorkspaceFiles): Promise<WorkspaceFiles> {
  const loaded: unknown = await import(pathToFileURL(configOf(workspace)).href);
  const { mutate } = configSchema.parse(loaded).default;
  return { workspace, files: mutable(workspace, mutate, files) };
}

function passes({ workspace, files }: WorkspaceFiles): boolean {
  console.log(`mutation: ${workspace}\n  ${files.join('\n  ')}`);
  const args = ['--filter', `./${workspace}`, 'mutation', '--mutate', files.join(',')];
  return spawnSync('pnpm', args, { stdio: 'inherit' }).status === 0;
}

const files = changedSince(process.argv[2] ?? 'origin/develop')
  .map((change) => change.file)
  .filter(isLogic);
const groups = byWorkspace(files).filter(({ workspace }) => existsSync(configOf(workspace)));
const runs = (await Promise.all(groups.map(picked))).filter((run) => run.files.length > 0);
if (runs.length === 0) console.log('mutation: no changed file has mutation tests');
process.exitCode = runs.map(passes).every(Boolean) ? 0 : 1;
