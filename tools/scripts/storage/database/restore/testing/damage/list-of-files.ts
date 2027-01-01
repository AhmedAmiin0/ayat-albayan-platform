import type { Damage } from './damage.types.ts';

/** What the files of a night can lack: the database that is filled is not touched. */
export const inTheFiles: readonly Damage[] = [
  {
    name: 'a saved key of the whole platform is away',
    program: 'needs',
    lost: 'integration:WA_VERIFY_TOKEN',
    says: 'integration:WA_VERIFY_TOKEN',
  },
  {
    name: 'a saved key of one number is away',
    program: 'needs',
    lost: 'wa_number:f0000000-0000-4000-8000-000000000004:access_token',
    says: 'wa_number:<id>:access_token (saved in the app, never cleared)',
  },
  {
    name: 'a key that was cleared and saved again is away',
    program: 'needs',
    lost: 'integration:EXPO_ACCESS_TOKEN',
    says: 'integration:EXPO_ACCESS_TOKEN (saved in the app, never cleared)',
  },
  {
    name: 'the key of a number that sends is away',
    program: 'needs',
    lost: 'wa_number:f0000000-0000-4000-8000-000000000005:access_token',
    says: 'wa_number:<id>:access_token (an enabled Meta number sends with it)',
  },
  {
    name: 'the only one of two keys that a number can send with is away',
    program: 'needs',
    lost: 'wa_number:f0000000-0000-4000-8000-000000000006:evolution_token',
    says: 'wa_number:<id>:evolution_token (an enabled Evolution number sends with it)',
  },
  {
    name: 'the key of the connected Google account is away',
    program: 'needs',
    lost: 'google:refresh_token',
    says: 'google:refresh_token (the Google account is connected)',
  },
  {
    name: 'a copy without the list of migrations',
    program: 'open',
    parts: ['--schema=public', '--schema=auth', '--schema=wa_import'],
    says: 'this copy has no list of migrations',
  },
  {
    name: 'a copy without the sign-ins',
    program: 'open',
    parts: ['--schema=public', '--schema=supabase_migrations', '--schema=wa_import'],
    says: 'this copy has no logins',
  },
  {
    // What every nightly copy was before docs/backups.md changed: whole, but without any right.
    name: 'a copy without the rights',
    program: 'open',
    parts: ['--schema=public', '--schema=auth', '--schema=supabase_migrations', '--no-privileges'],
    says: 'this copy has no rights',
  },
];
