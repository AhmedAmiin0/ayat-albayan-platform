export interface MigrationLists {
  /** The versions in the copy's own list of migrations. */
  readonly applied: readonly string[];
  /** The names of the files in this checkout. */
  readonly files: readonly string[];
}

export interface MigrationPlan {
  /** Files the copy does not know: they must not run before its rows are loaded. */
  readonly aside: readonly string[];
  /** Those of them that are older than the newest migration of the copy. */
  readonly early: readonly string[];
  /** Versions of the copy without a file. */
  readonly unknown: readonly string[];
}
