// guard:scroll (docs/66 §1): one vertical scroll area per staff view. Whole-tree, no baseline:
// every finding fails.
import { headTree } from '../tree.mjs';
import { EXCEPTIONS, isScanned } from './exceptions.mjs';
import { crowdedRoutes } from './lists.mjs';
import { fileOffences } from './tokens.mjs';

const TAG = 'guard:scroll:';

/** `path:line why` for every scroller or rail import outside EXCEPTIONS (checks a and c). */
export const scrollFindings = (tree) =>
  tree.paths
    .filter((p) => isScanned(p) && !EXCEPTIONS.has(p))
    .flatMap((p) => fileOffences(tree.read(p), p).map((o) => `${p}:${o.line} ${o.why}`));

/** `path why` for every route that shows two fill lists in one view (check b). */
export const listFindings = (tree) =>
  crowdedRoutes(tree).map((r) => `${r.path} shows ${r.lists} fill lists in one view`);

/** Runs the guard on `tree`; returns the exit code. */
export function scrollGate(tree, log) {
  const found = [...scrollFindings(tree), ...listFindings(tree)];
  found.forEach((line) => log(`${TAG} ${line}`));
  log(`${TAG} ${found.length} findings (a Tabs + TabPanel, a route or a Drawer fixes one).`);
  return found.length === 0 ? 0 : 1;
}

export const gate = ({ cwd, log }) => scrollGate(headTree(cwd), log);
