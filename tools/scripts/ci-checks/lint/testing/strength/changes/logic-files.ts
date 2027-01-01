import type { Change, WorkspaceChanges } from '../strength.types.ts';

const SOURCE = /^(?:apps|packages)\/[^/]+\/src\/.+\.ts$/;
const OTHER_KIND =
  /\.(?:test|test-util|fakes?|fixtures?|probe|types|schemas|routes|keys|builder|module|d|gen)\.ts$/;
const OTHER_PLACE =
  /-(?:fakes?|fixtures?)\.ts$|\/(?:index|(?:[^/]+-)?(?:schemas|types))\.ts$|\/(?:tests?|testing)\//;

// Schemas that hold a rule of their own, not only a shape.
const RULES: ReadonlySet<string> = new Set([
  'packages/money/src/pricing/price-table/price-table.schemas.ts',
  'packages/schedule/src/groups/times/times.schemas.ts',
]);

/** Workspaces without tests of their own to measure: generated types, set-ups, test tools. */
const TOOLING = /^packages\/(?:config|db|testing)\//;

/** A source file with decisions in it: no types, schemas, barrels, wiring or test files. */
export const isLogic = (file: string): boolean =>
  RULES.has(file) ||
  (SOURCE.test(file) && ![TOOLING, OTHER_KIND, OTHER_PLACE].some((left) => left.test(file)));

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
