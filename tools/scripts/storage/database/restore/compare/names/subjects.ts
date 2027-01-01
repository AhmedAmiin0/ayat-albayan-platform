import type { DumpEntry } from '../../dump-text/index.ts';
import type { Subject } from './names.types.ts';

const QUOTED_OR_PLAIN = /"(?:[^"]|"")*"|[^."]+/g;
const plain = (part: string): string =>
  part.startsWith('"') ? part.slice(1, -1).replaceAll('""', '"') : part;

/** `what`: `table` or `counter`; `name`: `schema.name` as pg_dump writes it, quotes included. */
export const ofTable = (what: string, name: string): Subject => ({
  what,
  names: (name.match(QUOTED_OR_PLAIN) ?? []).map(plain),
  table: null,
  shown: `${what} ${name}`,
});

/** `name`: `schema.table.key`. */
export function ofLink(name: string): Subject {
  const names = name.split('.');
  return { what: 'link', names, table: names.slice(0, -1).join('.'), shown: `link ${name}` };
}

export const ofThing = (kind: string, name: string): Subject => ({
  what: kind,
  names: [name],
  table: null,
  shown: `${kind} ${name}`,
});

// Their names begin with the table they stand on.
const ON_A_TABLE = new Set([
  'POLICY',
  'TRIGGER',
  'CONSTRAINT',
  'FK CONSTRAINT',
  'CHECK CONSTRAINT',
  'DEFAULT',
  'RULE',
]);

/** `f(uuid, text)` is the name `f` and the words of its arguments. */
function namesOf(text: string): string[] {
  const [name = '', ...args] = text.split('(');
  return [name, ...(args.join(' ').match(/[\p{L}\p{N}_$]+/gu) ?? [])];
}

// The kinds that pg_dump writes before the name of a right or a comment. Any other word in
// capitals can be a part of the name, and then it must stand in the migrations as well.
const KINDS =
  'TABLE,COLUMN,VIEW,MATERIALIZED VIEW,SEQUENCE,INDEX,FUNCTION,PROCEDURE,SCHEMA,TYPE,DOMAIN,' +
  'CONSTRAINT,TRIGGER,POLICY,EXTENSION';
const KIND = new RegExp(`^(?:${KINDS.replaceAll(',', '|')}) `);

/** `TABLE lessons`, `COLUMN lessons.id`, `POLICY read ON lessons`: the kind comes first. */
const namesBehindKind = (text: string): string[] =>
  text
    .replace(KIND, '')
    .split(/\.(?![^(]*\))| ON /)
    .flatMap(namesOf);

const NAMES: ReadonlyMap<string, (text: string) => string[]> = new Map([
  ['ACL', namesBehindKind],
  ['COMMENT', namesBehindKind],
  // The words that pg_dump itself puts there: DEFAULT PRIVILEGES FOR TABLES.
  ['DEFAULT ACL', () => []],
]);

export function ofEntry({ type, name, schema }: DumpEntry): Subject {
  const inSchema = schema === '-' ? [] : [schema];
  const shown = [`${type} ${name}`, ...inSchema.map((one) => `(${one})`)].join(' ');
  const read = NAMES.get(type) ?? namesOf;
  if (!ON_A_TABLE.has(type))
    return { what: type, names: [...inSchema, ...read(name)], table: null, shown };
  const [table = '', ...rest] = name.split(' ');
  return { what: type, names: [...inSchema, table, rest.join(' ')], table, shown };
}
