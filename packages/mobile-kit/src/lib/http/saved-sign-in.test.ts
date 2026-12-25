import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

test('the sign-in is read under the name made from the first part of the address', async () => {
  const read = jest.spyOn(AsyncStorage, 'getItem');
  const auth = { storage: AsyncStorage, autoRefreshToken: false, detectSessionInUrl: false };
  const client = createClient('https://sample.example.test', 'public-key', { auth });
  await client.auth.getSession();
  expect(new Set(read.mock.calls.map(([key]) => key))).toEqual(new Set(['sb-sample-auth-token']));
});
