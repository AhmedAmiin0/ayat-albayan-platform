// The list of contents as `pg_restore -l` prints it: a head of comment lines, then one line for
// each entry: `<id>; <oid> <oid> <type> <schema or -> <name> <owner>`.
const HEAD = [';', '; Archive created at 2026-12-18 02:17:30 UTC', '; Selected TOC Entries:', ';'];

export const SCHEMAS = [
  'SCHEMA - auth supabase_admin',
  'SCHEMA - public pg_database_owner',
  'SCHEMA - supabase_migrations postgres',
  'TABLE auth users supabase_auth_admin',
  'TABLE public students postgres',
  'TABLE supabase_migrations schema_migrations postgres',
];
export const ROWS = [
  'TABLE DATA auth schema_migrations supabase_auth_admin',
  'TABLE DATA auth users supabase_auth_admin',
  'TABLE DATA public students postgres',
  'TABLE DATA supabase_migrations schema_migrations postgres',
  'SEQUENCE SET public students_code_seq postgres',
];
export const RIGHTS = [
  'ACL - SCHEMA public pg_database_owner',
  'ACL public TABLE students postgres',
];
/** The function that holds the moment its migration ran. */
export const FIXED = ['FUNCTION public lesson_outcomes_since() postgres'];
/** The schema that no migration makes. */
export const EXTRA = [
  'SCHEMA - wa_import postgres',
  'FUNCTION wa_import ingest(jsonb) postgres',
  'TABLE wa_import dict postgres',
  'TABLE DATA wa_import dict postgres',
  'ACL - SCHEMA wa_import postgres',
  'ACL wa_import FUNCTION ingest(jsonb) postgres',
];

export const aContents = (...groups: readonly (readonly string[])[]): string =>
  [
    ...HEAD,
    ...groups.flat().map((entry, at) => `${at + 1}; 1259 ${16_000 + at} ${entry}`),
    '',
  ].join('\n');

export const WHOLE = aContents(SCHEMAS, FIXED, ROWS, RIGHTS, EXTRA);
