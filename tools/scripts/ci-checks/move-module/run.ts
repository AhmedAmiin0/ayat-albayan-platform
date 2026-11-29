import { existsSync, readdirSync } from 'node:fs';
import { posix } from 'node:path';
import type { Project } from 'ts-morph';
import { barrelText } from './barrels.ts';
import {
  codeFiles,
  moveFiles,
  readText,
  rewriteText,
  textFiles,
  textPairs,
  writeIfChanged,
} from './files.ts';
import { expandMap, readMap, writeMap, type MoveMap } from './map.ts';
import { rewriteKnipWorkspaces } from './knip.ts';
import { mentions, renameGuardNames, renameIdentifiers, renameTable } from './renames.ts';
import { loadAliases, type Resolver } from './resolve.ts';
import { needles, newProject, rewriteFile } from './rewrite.ts';

export interface RunReport {
  id: string;
  moved: number;
  rewritten: number;
}

/** The map's file list: the one it recorded, or its patterns expanded now (and recorded). */
function filesOf(root: string, mapFile: string): { map: MoveMap; pairs: [string, string][] } {
  const map = readMap(posix.join(root, mapFile));
  if (map.files !== undefined) return { map, pairs: map.files };
  const pairs = expandMap(root, map);
  const recorded = { ...map, files: pairs };
  writeMap(posix.join(root, mapFile), recorded);
  return { map: recorded, pairs };
}

/**
 * A text file's new text: repo paths, then the root knip.json workspace paths and the knip guard
 * names.
 */
function rewriteTextFile(
  file: string,
  text: string,
  ctx: { pairs: [string, string][]; table: Map<string, string> },
): string {
  const paths = rewriteText(text, textPairs(file, ctx.pairs));
  if (file === 'knip.json') return rewriteKnipWorkspaces(paths, ctx.pairs);
  if (file === 'refactor/guards/knip.json' && ctx.table.size > 0)
    return renameGuardNames(ctx.table, paths);
  return paths;
}

interface CodeContext {
  r: Resolver;
  project: Project;
  keys: string[];
  table: Map<string, string>;
}

function rewriteCode(ctx: CodeContext, file: string): boolean {
  const { r, project, table } = ctx;
  const text = readText(r.root, file);
  const moved = r.renamed.has(file) || ctx.keys.some((k) => text.includes(k));
  if (!moved && !mentions(table, text)) return false;
  const specs = moved ? rewriteFile(project, r, { file, text }) : text;
  return writeIfChanged(r.root, file, renameIdentifiers(project, table, { file, text: specs }));
}

function rewriteAll(r: Resolver, pairs: [string, string][], table: Map<string, string>): number {
  const { root } = r;
  const ctx: CodeContext = { r, project: newProject(), keys: needles(r.renamed), table };
  const code = codeFiles(root).filter((file) => rewriteCode(ctx, file));
  const texts = textFiles(root).filter((file) =>
    writeIfChanged(root, file, rewriteTextFile(file, readText(root, file), { pairs, table })),
  );
  return code.length + texts.length;
}

/** Rewrites every specifier and repo path for `pairs`, then renames the files on disk. */
export function applyPairs(root: string, pairs: [string, string][]): number {
  const r: Resolver = { root, aliases: loadAliases(root), renamed: new Map(pairs) };
  const rewritten = rewriteAll(r, pairs, new Map());
  moveFiles(
    root,
    pairs.filter(([from]) => existsSync(posix.join(root, from))),
  );
  return rewritten;
}

/**
 * Applies one move map: rewrites every specifier, path reference and renamed identifier, moves the
 * files, writes barrels.
 */
export function runMap(root: string, mapFile: string): RunReport {
  const { map, pairs } = filesOf(root, mapFile);
  const pending = pairs.filter(([from]) => existsSync(posix.join(root, from)));
  const r: Resolver = { root, aliases: loadAliases(root), renamed: new Map(pairs) };
  const rewritten = rewriteAll(r, pairs, renameTable(map.renames));
  moveFiles(root, pending);
  const project = newProject();
  for (const barrel of map.barrels ?? []) {
    writeIfChanged(root, posix.join(barrel.dir, 'index.ts'), barrelText(project, root, barrel));
  }
  return { id: map.id, moved: pending.length, rewritten };
}

/**
 * Every committed map in `refactor/moves/`, in `seq` order: an open branch follows all the moves.
 */
export function replay(root: string): RunReport[] {
  const dir = posix.join(root, 'refactor', 'moves');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((n) => n.endsWith('.json'))
    .map((n) => ({
      file: posix.join('refactor', 'moves', n),
      seq: readMap(posix.join(dir, n)).seq,
    }))
    .sort((a, b) => a.seq - b.seq)
    .map(({ file }) => runMap(root, file));
}
