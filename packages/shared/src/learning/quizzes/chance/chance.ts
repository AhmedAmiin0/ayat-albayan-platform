const spread = (value: number): number => {
  const once = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  const twice = Math.imul(once ^ (once >>> 16), 0x45d9f3b);
  return (twice ^ (twice >>> 16)) >>> 0;
};

/** 0 below 2^32, always the same for the same numbers: the server and a phone draw alike. */
export const chanceOf = (seed: number, ...path: readonly number[]): number =>
  path.reduce((chance, step) => spread(chance + Math.imul(step + 1, 0x9e3779b9)), spread(seed));

/** The order numbered `rank` of `count` places; 0 is the written one, all others follow once. */
export function mixedOrder(count: number, rank: number): number[] {
  const left = Array.from({ length: count }, (_, i) => i);
  let rest = rank;
  return Array.from({ length: count }, (_, i) => {
    const size = count - i;
    const at = rest % size;
    rest = Math.floor(rest / size);
    return left.splice(at, 1);
  }).flat();
}

export const ordersOf = (count: number): number => (count < 2 ? 1 : count * ordersOf(count - 1));
