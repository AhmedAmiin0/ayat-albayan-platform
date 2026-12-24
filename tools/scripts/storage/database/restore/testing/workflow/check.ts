// db-restore-check.yml as the tests read it: the text, and what it says.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { checkSchema } from './check.schemas.ts';

export const ROOT = fileURLToPath(new URL('../../../../../../../', import.meta.url));
export const WORKFLOWS = `${ROOT}.github/workflows/`;
export const CHECK_FILE = 'db-restore-check.yml';

export const text = readFileSync(`${WORKFLOWS}${CHECK_FILE}`, 'utf8');
export const check = checkSchema.parse(parse(text));
