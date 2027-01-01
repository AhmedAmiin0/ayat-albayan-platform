// Tables, functions, rules and rights as `pg_dump --schema-only` writes them:
// `schemaText(aTable('lessons'), aPolicy('lessons', 'read'), rightsOn('TABLE lessons', 'anon'))`.
import { framed, header } from './dump-frame.ts';
import type { ObjectText } from './schema-text.types.ts';

const POSTGRES = { schema: 'public', owner: 'postgres', owned: '' };

export const anObject = (over: Pick<ObjectText, 'name' | 'type' | 'sql'>): ObjectText => ({
  ...POSTGRES,
  ...over,
});

export const aTable = (name: string, column = 'id uuid NOT NULL'): ObjectText => ({
  ...anObject({ name, type: 'TABLE', sql: `CREATE TABLE public.${name} (\n    ${column}\n);\n` }),
  owned: `TABLE public.${name}`,
});

/** `name` with the types of its arguments, `body` as it stands between the dollar signs. */
export const aFunction = (name: string, body = '\nbegin return null; end '): ObjectText => ({
  ...anObject({
    name,
    type: 'FUNCTION',
    sql:
      `CREATE FUNCTION public.${name} RETURNS trigger\n    LANGUAGE plpgsql\n` +
      `    SET search_path TO ''\n    AS $$${body}$$;\n`,
  }),
  owned: `FUNCTION public.${name}`,
});

export const aPolicy = (table: string, name: string, check = 'true'): ObjectText =>
  anObject({
    name: `${table} ${name}`,
    type: 'POLICY',
    sql: `CREATE POLICY ${name} ON public.${table} FOR SELECT TO authenticated USING ((${check}));\n`,
  });

// The one object whose text pg_dump writes without a line end.
export const rowSecurity = (table: string): ObjectText =>
  anObject({
    name: table,
    type: 'ROW SECURITY',
    sql: `ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`,
  });

export const aTrigger = (table: string, name: string): ObjectText =>
  anObject({
    name: `${table} ${name}`,
    type: 'TRIGGER',
    sql:
      `CREATE TRIGGER ${name} BEFORE INSERT ON public.${table} ` +
      `FOR EACH ROW EXECUTE FUNCTION public.${name}();\n`,
  });

export const aLink = (table: string, name: string, to: string): ObjectText =>
  anObject({
    name: `${table} ${name}`,
    type: 'FK CONSTRAINT',
    sql:
      `ALTER TABLE ONLY public.${table}\n` +
      `    ADD CONSTRAINT ${name} FOREIGN KEY (${to}_id) REFERENCES public.${to}(id);\n`,
  });

/** `what`: `TABLE lessons`, `FUNCTION f(uuid)`. */
export function rightsOn(what: string, ...roles: string[]): ObjectText {
  const [kind = '', name = ''] = what.split(' ');
  const on = `ON ${kind} public.${name}`;
  const grants = roles.map((role) => `GRANT ALL ${on} TO ${role};\n`);
  return anObject({
    name: what,
    type: 'ACL',
    sql: `REVOKE ALL ${on} FROM PUBLIC;\n${grants.join('')}`,
  });
}

export const defaultRights = (owner: string, ...roles: string[]): ObjectText => {
  const lead = `ALTER DEFAULT PRIVILEGES FOR ROLE ${owner} IN SCHEMA public GRANT ALL ON TABLES TO`;
  const name = 'DEFAULT PRIVILEGES FOR TABLES';
  const sql = roles.map((role) => `${lead} ${role};\n`).join('');
  return { ...anObject({ name, type: 'DEFAULT ACL', sql }), owner };
};

const oneLine = (name: string): string => name.replaceAll(/[\r\n]/g, ' ');

function objectText({ name, type, schema, owner, sql, owned }: ObjectText): string {
  const lead = header(`Name: ${oneLine(name)}; Type: ${type}; Schema: ${schema}; Owner: ${owner}`);
  const alter = owned === '' ? '' : `ALTER ${owned} OWNER TO ${owner};\n\n`;
  return `${lead}${sql}\n\n${alter}`;
}

const SETTINGS = "SET default_tablespace = '';\n\nSET default_table_access_method = heap;\n\n";

/** The settings stand before the first table, so behind the object that comes before it. */
export function schemaText(...objects: readonly ObjectText[]): string {
  const first = objects.findIndex(({ type }) => type === 'TABLE');
  const texts = objects.map((one, at) => (at === first ? SETTINGS : '') + objectText(one));
  return framed(texts.join(''));
}
