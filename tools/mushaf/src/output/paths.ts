import { fileURLToPath } from 'node:url';

export const REPO_ROOT = fileURLToPath(new URL('../../../../', import.meta.url));

export const SOURCE_DIR = 'tools/mushaf/source';

/** Each web host serves the set from its public folder (docs/73 «Data delivery»). */
export const PUBLIC_DIRS = ['apps/staff-web/public/mushaf', 'apps/family-web/public/mushaf'];

export const SET_MODULE = 'packages/shared/src/schedule/mushaf/mushaf-set.ts';

export const setModule = (set: string): string =>
  [
    '// Written by tools/mushaf (pnpm mushaf:generate): the content hash of every page file and the font.',
    `export const MUSHAF_SET = '${set}';`,
    '',
  ].join('\n');
