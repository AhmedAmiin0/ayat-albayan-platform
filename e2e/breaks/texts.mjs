import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const FOLDER = join(import.meta.dirname, '../../packages/db/supabase/migrations');
const files = readdirSync(FOLDER);

/** The statement that writes `name` in migration <file>, ready to be run again. */
export function textOf({ file, name }) {
  const sql = readFileSync(join(FOLDER, files.find((f) => f.startsWith(file))), 'utf8');
  const fn = new RegExp(`create (?:or replace )?function public\\.${name}\\(.*?\\$\\$.*?\\$\\$;`, 's');
  const view = new RegExp(`create (?:or replace )?view public\\.${name} .*?;`, 's');
  const [text] = fn.exec(sql) ?? view.exec(sql) ?? [];
  if (!text) throw new Error(`no text of ${name} in ${file}`);
  return text.replace(/^create (?!or replace)/, 'create or replace ');
}

export function broken(change) {
  const text = textOf(change);
  const { from, to, n, id } = change;
  const found = typeof from === 'string' ? text.split(from).length - 1 : (text.match(new RegExp(from.source, 'g' + from.flags)) ?? []).length;
  if (found !== n) throw new Error(`${id}: stands ${found} times, not ${n}`);
  const next = typeof from === 'string' ? text.split(from).join(to) : text.replace(from, to);
  if (next === text) throw new Error(`${id}: changes nothing`);
  return next;
}
