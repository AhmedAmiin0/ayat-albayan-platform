import { globSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { loadAliases, resolveSpec, type Resolver } from '../../move-module/resolve.ts';
import { loopsIn } from './loops.ts';
import { runtimeImports } from './runtime-imports.ts';

const SRC = 'apps/api/src';
/** Loaded by tests only: vitest starts elsewhere, so their loops say nothing of a start. */
const TEST = /\.(?:test|spec|fakes?)\.ts$|\/(?:tests?|testing)\/|test-app[^/]*\.ts$|\.d\.ts$/;

/** The files that import each other in a loop when the API starts, the largest loop first. */
export function ringsIn(root: string): string[][] {
  const resolver: Resolver = { root, aliases: loadAliases(root), renamed: new Map() };
  const files = globSync(`${SRC}/**/*.ts`, { cwd: root }).filter((f) => !TEST.test(f));
  const targets = (file: string): string[] =>
    runtimeImports(readFileSync(posix.join(root, file), 'utf8')).flatMap(
      (spec) => resolveSpec(resolver, file, spec)?.file ?? [],
    );
  const graph = new Map(files.map((f) => [f, new Set(targets(f))]));
  return loopsIn(graph).toSorted((a, b) => b.length - a.length);
}

type Rings = readonly (readonly string[])[];

const MEASURES = {
  'files in import loops': (rings: Rings) => rings.flat().length,
  'files in the largest loop': (rings: Rings) => Math.max(0, ...rings.map((r) => r.length)),
};

/** A count above the base branch's own; the total alone would miss two loops growing into one. */
export function problemsOf(now: Rings, base: Rings): string[] {
  return Object.entries(MEASURES)
    .filter(([, count]) => count(now) > count(base))
    .map(([name, count]) => `${count(now)} ${name}, the base branch has ${count(base)}`);
}
