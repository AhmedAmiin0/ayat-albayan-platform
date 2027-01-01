import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseJson } from '../../../../units/json.ts';
import {
  type DumpEntry,
  readEntries,
  Red,
  type RowsDigest,
  rowsDigestSchema,
} from '../dump-text/index.ts';
import { linksSchema, outsideSchema, rolesSchema } from './answers.schemas.ts';
import type { Inputs } from './compare.types.ts';

function text(folder: string, name: string): string {
  const bytes = readFileSync(join(folder, name));
  if (bytes.length === 0) throw new Red(`${name} is empty`);
  // `fatal`: replaced signs would make two different texts look alike.
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

/** The files that compare.sh left in `folder`. */
export function readInputs(folder: string): Inputs {
  const rows = (name: string): RowsDigest =>
    parseJson(text(folder, `${name}-rows.json`), rowsDigestSchema);
  const entries = (name: string): DumpEntry[] => readEntries(text(folder, `${name}-schema.sql`));
  const { keys, links } = linksSchema.parse(text(folder, 'links.txt'));
  if (links.length !== keys) throw new Red(`${links.length} of ${keys} links were looked at`);
  return {
    rows: { copy: rows('copy'), target: rows('target') },
    entries: { copy: entries('copy'), target: entries('target') },
    links,
    outside: outsideSchema.parse(text(folder, 'outside.txt')),
    roles: rolesSchema.parse(text(folder, 'roles.txt')),
  };
}

export const readMigrations = (folder: string): string[] =>
  readdirSync(folder)
    .filter((name) => name.endsWith('.sql'))
    .map((name) => readFileSync(join(folder, name), 'utf8'));
