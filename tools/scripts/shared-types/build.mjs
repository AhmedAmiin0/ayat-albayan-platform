import { listDeclarations } from './declarations.mjs';
import { listImports } from './imports.mjs';
import { targetOf, workspaceOf } from './workspaces.mjs';

const keyOf = (workspace, name) => `${workspace}#${name}`;

const importerPaths = ({ files, packages }) => {
  const paths = new Map();
  for (const { path, specifier, names } of files.flatMap(listImports)) {
    const target = targetOf({ path, specifier, packages });
    names
      .map((name) => keyOf(target, name))
      .forEach((key) => paths.set(key, (paths.get(key) ?? new Set()).add(path)));
  }
  return paths;
};

const countByWorkspace = (paths, own) => {
  const counts = {};
  [...paths]
    .filter((path) => path !== own)
    .forEach((path) => {
      const workspace = workspaceOf(path);
      counts[workspace] = (counts[workspace] ?? 0) + 1;
    });
  return counts;
};

const withImporters = (declaration, paths) => {
  const workspace = workspaceOf(declaration.path);
  const found = paths.get(keyOf(workspace, declaration.name)) ?? new Set();
  return { ...declaration, workspace, importers: countByWorkspace(found, declaration.path) };
};

const byPath = (a, b) => a.path.localeCompare(b.path);

const groupBy = (declarations, keyOfItem) => {
  const groups = new Map();
  declarations.forEach((item) => {
    const key = keyOfItem(item);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  });
  return [...groups]
    .filter(([, places]) => new Set(places.map(({ path }) => path)).size > 1)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([key, places]) => ({ key, places: places.sort(byPath) }));
};

const hasShape = ({ shape }) => !shape.startsWith('alias:');

export const buildInventory = ({ files, packages }) => {
  const paths = importerPaths({ files, packages });
  const declarations = files
    .flatMap(listDeclarations)
    .map((declaration) => withImporters(declaration, paths));
  const byName = groupBy(declarations, ({ name }) => name).map(({ key, places }) => ({
    name: key,
    places,
  }));
  const byShape = groupBy(declarations.filter(hasShape), ({ shape }) => shape).map(
    ({ key, places }) => ({ shape: key, places }),
  );
  return { declarations, byName, byShape, fileCount: files.length };
};
