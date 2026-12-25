import type { WorkspaceFiles } from './strength.types.ts';

const SOURCE = /^(?:apps|packages)\/[^/]+\/src\/.+\.ts$/;
const OTHER_KIND = /\.(?:test|test-util|fakes|types|schemas|routes|keys|builder|module|d|gen)\.ts$/;
const OTHER_PLACE = /\/(?:index|schemas|[^/]+-schemas)\.ts$|\/(?:tests|testing)\//;

/** A source file with decisions in it: no types, schemas, barrels, wiring or test files. */
export const isLogic = (file: string): boolean =>
  SOURCE.test(file) && !OTHER_KIND.test(file) && !OTHER_PLACE.test(file);

const workspaceOf = (file: string): string => file.split('/', 2).join('/');

/** The files of each workspace, relative to its folder, in the order the workspaces appear. */
export function byWorkspace(files: readonly string[]): WorkspaceFiles[] {
  return [...new Set(files.map(workspaceOf))].map((workspace) => ({
    workspace,
    files: files
      .filter((file) => workspaceOf(file) === workspace)
      .map((file) => file.slice(workspace.length + 1)),
  }));
}
