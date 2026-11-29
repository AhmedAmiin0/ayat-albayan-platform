import type ts from 'typescript';

/** Items grouped by the node `key` returns, in first-seen order. */
export function groupBy<T>(items: readonly T[], key: (t: T) => ts.Node): T[][] {
  const groups = new Map<ts.Node, T[]>();
  items.forEach((item) => groups.set(key(item), [...(groups.get(key(item)) ?? []), item]));
  return [...groups.values()];
}
