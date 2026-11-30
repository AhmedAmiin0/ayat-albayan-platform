import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { z } from 'zod';
import { readJson } from '../ci-checks/lint/json-file.mjs';

const groups = ['apps', 'packages'];
const skipped = new Set(['node_modules', 'dist', 'build', '.turbo', '.expo']);
const sources = ['.ts', '.tsx'];

const isSource = (name, suffix) =>
  sources.some((ending) => name.endsWith(`${ending}${suffix}`)) && !name.endsWith('.d.ts');

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true })
    .filter((entry) => !skipped.has(entry.name))
    .flatMap((entry) => {
      const path = join(dir, entry.name);
      return entry.isDirectory() ? walk(path) : [path];
    });

const workspaceDirs = (root) =>
  groups
    .filter((group) => existsSync(join(root, group)))
    .flatMap((group) => readdirSync(join(root, group)).map((name) => join(root, group, name)))
    .filter((dir) => existsSync(join(dir, 'package.json')));

const sourceFiles = ({ root, dir, suffix }) =>
  walk(join(dir, 'src'))
    .filter((path) => isSource(path, suffix))
    .map((path) => ({
      path: withoutSuffix(relative(root, path), suffix),
      text: readFileSync(path, 'utf8'),
    }));

const withoutSuffix = (path, suffix) => path.slice(0, path.length - suffix.length);

const manifest = z.object({ name: z.string() });

const nameOf = (dir) => readJson(join(dir, 'package.json'), manifest).name;

export const readRepo = ({ root, suffix = '' }) => {
  const dirs = workspaceDirs(root).filter((dir) => existsSync(join(dir, 'src')));
  const files = dirs.flatMap((dir) => sourceFiles({ root, dir, suffix }));
  const packages = new Map(dirs.map((dir) => [nameOf(dir), relative(root, dir)]));
  return { files, packages };
};
