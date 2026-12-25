/** Which child holds which place, by the number of the place. */
type Holders = Map<number, string>;

interface Search {
  places: readonly ReadonlySet<string>[];
  holders: Holders;
  seen: Set<number>;
}

/** Finds a place for the child; whoever holds it moves on when another place is right for both. */
function findPlace(child: string, search: Search): boolean {
  const { places, holders, seen } = search;
  return places.some((had, no) => {
    if (seen.has(no) || had.has(child)) return false;
    seen.add(no);
    const holder = holders.get(no);
    const isFree = holder === undefined || findPlace(holder, search);
    if (isFree) holders.set(no, child);
    return isFree;
  });
}

/**
 * The children who get a place, first come first served: none gets one it had already, and none
 * stays empty while a child waits who may have it.
 */
export function handOut(
  children: readonly string[],
  places: readonly ReadonlySet<string>[],
): ReadonlySet<string> {
  const holders: Holders = new Map();
  return new Set(
    children.filter((child) => findPlace(child, { places, holders, seen: new Set() })),
  );
}
