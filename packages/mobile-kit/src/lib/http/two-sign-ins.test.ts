import { academyKey } from '@ab/core';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const ANSWER = new Response(null, { status: 204 });
const AUTH = { storage: AsyncStorage, autoRefreshToken: false, detectSessionInUrl: false };
const clientOf = (name: { storageKey?: string } = {}) =>
  createClient('https://sample.example.test', 'public-key', {
    auth: { ...AUTH, ...name },
    global: { fetch: async () => ANSWER },
  });

/** What the library itself saves for a signed-in person. */
const saveSignIn = (name: string, id: string) =>
  AsyncStorage.setItem(
    name,
    JSON.stringify({
      access_token: `${id}-access`,
      refresh_token: `${id}-refresh`,
      token_type: 'bearer',
      expires_in: 3600,
      expires_at: 4_102_444_800,
      user: { id },
    }),
  );

const signedInAs = async (client: ReturnType<typeof clientOf>) =>
  (await client.auth.getSession()).data.session?.user.id;

beforeEach(() => AsyncStorage.clear());

test('the name from the table finds the sign-in an installed phone holds', async () => {
  const storageKey = academyKey('signIn', { address: 'sample' });
  await saveSignIn(storageKey, 'today');
  await expect(signedInAs(clientOf())).resolves.toBe('today');
  await expect(signedInAs(clientOf({ storageKey }))).resolves.toBe('today');
});

test('two academies keep two sign-ins, and leaving one keeps the other', async () => {
  const noor = academyKey('signIn', { academy: 'noor' });
  const huda = academyKey('signIn', { academy: 'huda' });
  await saveSignIn(noor, 'at-noor');
  await saveSignIn(huda, 'at-huda');
  await expect(signedInAs(clientOf({ storageKey: noor }))).resolves.toBe('at-noor');
  await clientOf({ storageKey: noor }).auth.signOut({ scope: 'local' });
  await expect(signedInAs(clientOf({ storageKey: noor }))).resolves.toBeUndefined();
  await expect(signedInAs(clientOf({ storageKey: huda }))).resolves.toBe('at-huda');
});
