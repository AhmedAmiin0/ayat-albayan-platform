// deploy/database as the tests read it: every file, the versions and the compose file.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import type { SetCompose, SetVersions } from './set.schemas.ts';
import { composeSchema, versionsSchema } from './set.schemas.ts';

export const ROOT = fileURLToPath(new URL('../../../../../', import.meta.url));
export const SET_FOLDER = join(ROOT, 'deploy/database');

export const setFile = (path: string): string => readFileSync(join(SET_FOLDER, path), 'utf8');

/** Every file of the set, as a path from its folder. */
export const setFiles = (): readonly string[] =>
  readdirSync(SET_FOLDER, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(SET_FOLDER.length + 1))
    .sort();

/** NAME=value lines; a remark or an empty line is no value. */
export const envLines = (text: string): Record<string, string> =>
  Object.fromEntries(
    [...text.matchAll(/^([A-Z][A-Z0-9_]*)=(.*)$/gm)].map(([, name = '', value = '']) => [
      name,
      value,
    ]),
  );

export const versions: SetVersions = versionsSchema.parse(envLines(setFile('versions.env')));
/** The number of an image as its tag has it, without the «v». */
export const numberOf = (name: keyof SetVersions): string =>
  /:v?([^@]+)@/.exec(versions[name])?.[1] ?? '';
export const compose: SetCompose = composeSchema.parse(
  parse(setFile('compose.yml'), { merge: true }),
);
