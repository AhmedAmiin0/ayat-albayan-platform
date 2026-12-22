/** The items in order, each key kept once (the first wins). */
export function uniqueBy<T>(items: readonly T[], keyOf: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = keyOf(item);
    const fresh = !seen.has(key);
    seen.add(key);
    return fresh;
  });
}
