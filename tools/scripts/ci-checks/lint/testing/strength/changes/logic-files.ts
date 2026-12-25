import type { Change, WorkspaceChanges } from '../strength.types.ts';

const SOURCE = /^(?:apps|packages)\/[^/]+\/src\/.+\.ts$/;
const OTHER_KIND =
  /\.(?:test|test-util|fakes?|fixtures?|probe|types|schemas|routes|keys|builder|module|d|gen)\.ts$/;
const OTHER_PLACE = /\/(?:index|schemas|[^/]+-schemas)\.ts$|\/(?:tests?|testing)\//;

// Schemas that hold a rule of their own, not only a shape.
const RULES: ReadonlySet<string> = new Set([
  'packages/money/src/pricing/price-table/price-table.schemas.ts',
  'packages/schedule/src/groups/times/times.schemas.ts',
]);

/** A source file with decisions in it: no types, schemas, barrels, wiring or test files. */
export const isLogic = (file: string): boolean =>
  RULES.has(file) || (SOURCE.test(file) && !OTHER_KIND.test(file) && !OTHER_PLACE.test(file));

const workspaceOf = (file: string): string => file.split('/', 2).join('/');

/** The changes of each workspace, their files named from its folder. */
export function byWorkspace(changes: readonly Change[]): WorkspaceChanges[] {
  return [...new Set(changes.map(({ file }) => workspaceOf(file)))].map((workspace) => ({
    workspace,
    changes: changes
      .filter(({ file }) => workspaceOf(file) === workspace)
      .map((change) => ({ ...change, file: change.file.slice(workspace.length + 1) })),
  }));
}
