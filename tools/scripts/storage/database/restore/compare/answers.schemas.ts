// What psql -A -t prints for links.sql and outside.sql.
import { z } from 'zod';

const linesOf = (text: string): string[] => text.split('\n').filter(Boolean);

const linkSchema = z
  .string()
  .regex(/^[^|].*\|[fps]\|\d+$/)
  .transform((line) => {
    const [orphans = '', match, ...name] = line.split('|').reverse();
    return { name: name.reverse().join('|'), simple: match === 's', orphans: Number(orphans) };
  });

/** `keys|<number>`, then `<schema.table.key>|<match type>|<orphans>` for each foreign key. */
export const linksSchema = z
  .string()
  .transform(linesOf)
  .pipe(z.tuple([z.string().regex(/^keys\|\d+$/)], linkSchema))
  .transform(([keys, ...links]) => ({ keys: Number(keys.slice('keys|'.length)), links }));

const outsideLineSchema = z
  .string()
  .regex(/^[^|]+\|.+\|(?:t|f|true|false)$/)
  .transform((line) => {
    const [kind = '', ...rest] = line.split('|');
    return {
      kind,
      name: rest.slice(0, -1).join('|'),
      found: rest.at(-1)?.startsWith('t') ?? false,
    };
  });

/** `<kind>|<name>|<found>` for each thing that a copy can never hold. */
export const outsideSchema = z.string().transform(linesOf).pipe(z.array(outsideLineSchema));

const THEIRS = ['anon', 'authenticated', 'service_role'];

/** One role a line. A list without those that Supabase makes would excuse the rights of these. */
export const rolesSchema = z
  .string()
  .transform(linesOf)
  .refine((roles) => THEIRS.every((role) => roles.includes(role)));

export type LinkCheck = z.infer<typeof linkSchema>;
export type OutsideCheck = z.infer<typeof outsideLineSchema>;
