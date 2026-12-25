type Graph = ReadonlyMap<string, ReadonlySet<string>>;

interface Walk {
  graph: Graph;
  /** The lowest open node each one reaches, by the order of the visit. */
  low: Map<string, number>;
  open: string[];
  isOpen: Set<string>;
  loops: string[][];
}

function close(walk: Walk, node: string): void {
  const loop = walk.open.splice(walk.open.lastIndexOf(node));
  loop.forEach((n) => walk.isOpen.delete(n));
  if (loop.length > 1) walk.loops.push(loop.toSorted());
}

function visit(walk: Walk, node: string): number {
  const index = walk.low.size;
  walk.low.set(node, index);
  walk.open.push(node);
  walk.isOpen.add(node);
  const reached = [...(walk.graph.get(node) ?? [])].map((next) => {
    const low = walk.low.get(next) ?? visit(walk, next);
    return walk.isOpen.has(next) ? low : index;
  });
  const low = Math.min(index, ...reached);
  walk.low.set(node, low);
  if (low === index) close(walk, node);
  return low;
}

/** The strongly connected components with more than one node (Tarjan), each sorted. */
export function loopsIn(graph: Graph): string[][] {
  const walk: Walk = { graph, low: new Map(), open: [], isOpen: new Set(), loops: [] };
  for (const node of [...graph.keys()].toSorted()) if (!walk.low.has(node)) visit(walk, node);
  return walk.loops.toSorted(([a = ''], [b = '']) => a.localeCompare(b));
}
