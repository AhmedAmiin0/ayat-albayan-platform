import { academyKey } from '@ab/core';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';

jest.unmock('./supabase');
jest.mock('./env', () => ({
  env: { supabaseUrl: 'https://sample.example.test', supabaseAnonKey: 'public-key' },
}));

afterEach(async () => supabase.auth.stopAutoRefresh());

test('the app looks for its sign-in under the name installed phones hold', async () => {
  const read = jest.spyOn(AsyncStorage, 'getItem');
  await supabase.auth.getSession();
  const names = new Set(read.mock.calls.map(([name]) => name));
  expect(names).toEqual(new Set(['sb-sample-auth-token']));
  expect(names).toEqual(new Set([academyKey('signIn', { address: 'sample' })]));
});
