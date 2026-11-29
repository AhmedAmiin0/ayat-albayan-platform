import { noUpdates } from '../updates.none.adapter';
import { expoUpdates } from '../updates.expo.adapter';
import { updatesPort } from '../updates.registry';

jest.mock('expo-updates', () => ({ isEnabled: true }));

test('development (jest runs with __DEV__) never checks: the none adapter', async () => {
  expect(updatesPort()).toBe(noUpdates);
  await expect(noUpdates.fetchIfAvailable()).resolves.toBe('none');
  await expect(noUpdates.reload()).resolves.toBeUndefined();
});

test('a release build uses expo-updates', () => {
  expect(updatesPort('expo')).toBe(expoUpdates);
});

test('the none adapter runs the embedded bundle: no update id, no date', () => {
  const run = noUpdates.running();
  expect([run.updateId, run.createdAt]).toEqual([null, null]);
});
