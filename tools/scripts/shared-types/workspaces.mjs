export const workspaceOf = (path) => path.split('/').slice(0, 2).join('/');

export const shortName = (workspace) => workspace.split('/')[1];

const isLocal = (specifier) => specifier.startsWith('@/') || specifier.startsWith('.');

const packageName = (specifier) => {
  const parts = specifier.split('/');
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
};

export const targetOf = ({ path, specifier, packages }) =>
  isLocal(specifier) ? workspaceOf(path) : packages.get(packageName(specifier));
