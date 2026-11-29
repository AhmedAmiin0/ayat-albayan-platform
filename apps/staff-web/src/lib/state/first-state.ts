/** The state of the first case that holds, else `fallback`; the cases read in priority order. */
export function firstState<S extends string>(
  cases: readonly (readonly [boolean, S])[],
  fallback: S,
): S {
  return cases.find(([holds]) => holds)?.[1] ?? fallback;
}
