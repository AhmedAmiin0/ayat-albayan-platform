import { globSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { loadAliases, resolveSpec, type Resolver } from '../../../move-module/resolve.ts';
import { loopsIn } from './loops.ts';
import { runtimeImports } from './runtime-imports.ts';

const SRC = 'apps/api/src';

/** The files that import each other in a loop when the API starts, the largest loop first. */
export function ringsIn(root: string): string[][] {
  const resolver: Resolver = { root, aliases: loadAliases(root), renamed: new Map() };
  const files = globSync(`${SRC}/**/*.ts`, { cwd: root });
  const targets = (file: string): string[] =>
    runtimeImports(readFileSync(posix.join(root, file), 'utf8')).flatMap(
      (spec) => resolveSpec(resolver, file, spec)?.file ?? [],
    );
  const graph = new Map(files.map((f) => [f, new Set(targets(f))]));
  return loopsIn(graph).toSorted((a, b) => b.length - a.length);
}

type Rings = readonly (readonly string[])[];

const filesOf = (rings: Rings, largest: number): number => rings.slice(0, largest).flat().length;

const nameOf = (largest: number): string =>
  largest === 1 ? 'largest loop' : `${largest} largest loops`;

/**
 * Where the n largest loops together hold more files than the base branch's, for every n: a loop
 * that grows is seen even when another one goes, and a loop may still split. Largest first.
 */
export function problemsOf(now: Rings, base: Rings): string[] {
  return now
    .map((_, i) => i + 1)
    .filter((n) => filesOf(now, n) > filesOf(base, n))
    .map((n) => `${nameOf(n)}: ${filesOf(now, n)} files, the base branch has ${filesOf(base, n)}`);
}
