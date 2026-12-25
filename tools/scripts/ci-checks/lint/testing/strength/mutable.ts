import { globSync } from 'node:fs';

/** The changed files that a workspace's own mutation patterns name (a leading `!` leaves out). */
export function mutable(
  folder: string,
  patterns: readonly string[],
  changed: readonly string[],
): string[] {
  const exclude = patterns.filter((p) => p.startsWith('!')).map((p) => p.slice(1));
  const wanted = patterns.filter((p) => !p.startsWith('!'));
  const named = new Set(globSync(wanted, { cwd: folder, exclude }));
  return changed.filter((file) => named.has(file));
}
