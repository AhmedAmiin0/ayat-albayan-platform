import { shortName } from './workspaces.mjs';

const none = 'None.';

const section = (title, lines) =>
  [`## ${title}`, '', ...(lines.length > 0 ? lines : [none]), ''].join('\n');

const importerList = (importers) =>
  Object.entries(importers)
    .map(([workspace, count]) => `${shortName(workspace)} ${count}`)
    .sort()
    .join(', ');

const outside = ({ workspace, importers }) =>
  Object.fromEntries(Object.entries(importers).filter(([name]) => name !== workspace));

const isShared = (declaration) => Object.keys(outside(declaration)).length > 0;

const isApp = ({ workspace }) => workspace.startsWith('apps/');

const nameLine = ({ name, places }) =>
  `- \`${name}\`: ${places.map((p) => `${shortName(p.workspace)} (${p.kind})`).join(', ')}`;

const shapeLine = ({ shape, places }) =>
  `- \`${shape}\`: ${places.map((p) => `\`${p.name}\` ${shortName(p.workspace)}`).join(', ')}`;

const sharedRow = (declaration) =>
  `| \`${declaration.name}\` | ${shortName(declaration.workspace)} | ` +
  `${importerList(outside(declaration))} |`;

const appLine = (declaration) =>
  `- \`${declaration.name}\` in ${shortName(declaration.workspace)}: ` +
  `${importerList(outside(declaration))}`;

const sharedTable = (rows) =>
  rows.length > 0 ? ['| Declaration | Home | Importers |', '|---|---|---|', ...rows] : [];

export const formatReport = ({ declarations, byName, byShape, fileCount }) => {
  const shared = declarations.filter(isShared);
  return [
    '# Shared types inventory',
    '',
    `${declarations.length} declarations in ${fileCount} files. Importers are matched by name ` +
      'and by the workspace that the import specifier points at.',
    '',
    section('Same name in two or more files', byName.map(nameLine)),
    section('Same shape in two or more files', byShape.map(shapeLine)),
    section('Used by two or more workspaces', sharedTable(shared.map(sharedRow))),
    section('Declared in an app, imported by another workspace', shared.filter(isApp).map(appLine)),
  ].join('\n');
};
