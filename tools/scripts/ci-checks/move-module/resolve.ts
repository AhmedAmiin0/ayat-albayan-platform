import { existsSync, readdirSync, statSync } from 'node:fs';
import { posix } from 'node:path';
import { selfExportPaths } from './package-self.ts';
import { ownPaths, workspacePaths } from './tsconfig-paths.ts';

/** A tsconfig `paths` alias such as `@/*` → `apps/staff-web/src/*`, for files under `scope`. */
export interface Alias {
  prefix: string;
  dir: string;
  scope: string;
}
/** How a specifier reached its file, so the rewritten one keeps the same style. */
export type Style = 'exact' | 'js' | 'bare' | 'index';
export interface Target {
  file: string;
  style: Style;
  alias?: Alias;
  /** The extension the specifier wrote for `js` style (`.js` for a `.ts` file). */
  written?: string;
}
export interface Resolver {
  root: string;
  aliases: Alias[];
  /**
   * Old paths of every file a move map renames: they resolve even when the file is already gone.
   */
  renamed: Map<string, string>;
}

const EXTS = ['.ts', '.tsx', '.mts', '.cts', '.d.ts', '.js', '.jsx', '.mjs', '.cjs', '.json'];
const JS_TO_TS: Record<string, string[]> = {
  '.js': ['.ts', '.tsx'],
  '.jsx': ['.tsx'],
  '.mjs': ['.mts'],
  '.cjs': ['.cts'],
};

/**
 * An app takes the `@/*` its tsconfig inherits from the root base; a package or tool only its
 * own paths, since packages never import `@/` (CLAUDE.md rule 13); a package also its own name.
 */
const PATHS_OF: Record<string, typeof workspacePaths> = {
  apps: workspacePaths,
  packages: (root, scope) => [...ownPaths(root, scope), ...selfExportPaths(root, scope)],
  tools: ownPaths,
};

function aliasesOf(root: string, group: string, scope: string): Alias[] {
  const paths = (PATHS_OF[group] ?? ownPaths)(root, scope);
  return paths.flatMap(({ key, target }) => {
    if (!key.endsWith('/*') || !target.endsWith('/*')) return [];
    return [{ prefix: key.slice(0, -1), dir: target.slice(0, -2), scope }];
  });
}

/** The `paths` aliases of every app and package tsconfig. */
export function loadAliases(root: string): Alias[] {
  return Object.keys(PATHS_OF).flatMap((group) => {
    if (!existsSync(posix.join(root, group))) return [];
    const scopes = readdirSync(posix.join(root, group)).map((n) => posix.join(group, n));
    return scopes.flatMap((scope) => aliasesOf(root, group, scope));
  });
}

const under = (file: string, dir: string): boolean => file === dir || file.startsWith(`${dir}/`);

function isFile(r: Resolver, rel: string): boolean {
  if (r.renamed.has(rel)) return true;
  const abs = posix.join(r.root, rel);
  return existsSync(abs) && statSync(abs).isFile();
}

function candidates(base: string): Omit<Target, 'alias'>[] {
  const ext = posix.extname(base);
  const stem = base.slice(0, -ext.length);
  return [
    { file: base, style: 'exact' },
    ...(JS_TO_TS[ext] ?? []).map((t): Omit<Target, 'alias'> => ({
      file: stem + t,
      style: 'js',
      written: ext,
    })),
    ...EXTS.map((e): Omit<Target, 'alias'> => ({ file: base + e, style: 'bare' })),
    ...EXTS.map((e): Omit<Target, 'alias'> => ({ file: `${base}/index${e}`, style: 'index' })),
  ];
}

const lookup = (r: Resolver, base: string): Omit<Target, 'alias'> | undefined =>
  candidates(base).find((c) => isFile(r, c.file));

const RELATIVE = /^\.\.?(\/|$)/;

/** The repo file a specifier in `from` points at; undefined for packages and unknown paths. */
export function resolveSpec(r: Resolver, from: string, spec: string): Target | undefined {
  if (RELATIVE.test(spec)) {
    return lookup(r, posix.normalize(posix.join(posix.dirname(from), spec)).replace(/\/$/, ''));
  }
  const alias = r.aliases.find((a) => spec.startsWith(a.prefix) && under(from, a.scope));
  if (alias === undefined) return undefined;
  const found = lookup(r, posix.join(alias.dir, spec.slice(alias.prefix.length)));
  return found && { ...found, alias };
}

const stripExt = (file: string): string =>
  file.endsWith('.d.ts') ? file.slice(0, -5) : file.slice(0, -posix.extname(file).length);

function pathFor(target: Target, file: string): string {
  if (target.style === 'exact') return file;
  if (target.style === 'js') return stripExt(file) + (target.written ?? '.js');
  if (target.style === 'index' && posix.basename(file).startsWith('index.'))
    return posix.dirname(file);
  return stripExt(file);
}

const covers = (a: Alias, from: string, path: string): boolean =>
  under(from, a.scope) && under(path, a.dir);

const viaAlias = (a: Alias | undefined, from: string, path: string): string | undefined =>
  a !== undefined && covers(a, from, path) ? a.prefix + posix.relative(a.dir, path) : undefined;

const dotted = (rel: string): string => (rel.startsWith('.') ? rel : `./${rel}`);

function relativeSpec(opts: { from: string; aliases?: Alias[] }, path: string): string {
  const rel = posix.relative(posix.dirname(opts.from), path);
  if (rel === '') return '.';
  const app = rel.startsWith('../')
    ? opts.aliases?.find((a) => covers(a, opts.from, path))
    : undefined;
  return viaAlias(app, opts.from, path) ?? dotted(rel);
}

/**
 * The specifier `from` (its new path) should write for `target` once it lives at `file`. An alias
 * spec keeps its alias; a relative one that would climb (`../`) takes the app's alias from
 * `aliases` when one covers both ends (docs/32 R12), so a move never writes `../`.
 */
export function formatSpec(
  target: Target,
  opts: { from: string; file: string; aliases?: Alias[] },
): string {
  const path = pathFor(target, opts.file);
  return viaAlias(target.alias, opts.from, path) ?? relativeSpec(opts, path);
}
