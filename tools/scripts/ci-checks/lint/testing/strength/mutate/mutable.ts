import { posix } from 'node:path';

/**
 * The changed files that a workspace's own mutation patterns name, read as Stryker does: the last
 * pattern that fits a file decides, and a leading `!` leaves it out.
 */
export function mutable(patterns: readonly string[], changed: readonly string[]): string[] {
  return changed.filter((file) => {
    const last = patterns.findLast((pattern) => posix.matchesGlob(file, pattern.replace(/^!/, '')));
    return last !== undefined && !last.startsWith('!');
  });
}
