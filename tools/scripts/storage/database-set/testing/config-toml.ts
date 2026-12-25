// The part of packages/db/supabase/config.toml that describes the local database. The file also
// holds a block of the live project: nothing from there on is ever read.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './set.ts';

const FILE = join(ROOT, 'packages/db/supabase/config.toml');

const localPart = (text: string): string => text.split(/^\[remotes\b/m)[0] ?? '';

const pairsOf = (section: string): readonly (readonly [string, string])[] => {
  const name = section.slice(0, section.indexOf(']'));
  return [...section.matchAll(/^(\w+)[ \t]*=[ \t]*(\S.*?)[ \t]*$/gm)].map(
    ([, key = '', value = '']) => [`${name}.${key}`, value],
  );
};

/** `section.key` → the value as it is written there: `"text"`, `30`, `true`, `["a", "b"]`. */
export const readToml = (text: string): Readonly<Record<string, string>> =>
  Object.fromEntries(localPart(text).split(/^\[/m).slice(1).flatMap(pairsOf));

const config = readToml(readFileSync(FILE, 'utf8'));

export function configValue(name: string): unknown {
  const value = config[name];
  if (value === undefined) throw new Error(`config.toml has no ${name}`);
  return JSON.parse(value);
}
