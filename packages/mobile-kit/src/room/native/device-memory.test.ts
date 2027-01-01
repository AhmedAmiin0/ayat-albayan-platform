import AsyncStorage from '@react-native-async-storage/async-storage';
import { z } from 'zod';
import { deviceMemory } from './device-memory';

beforeEach(() => AsyncStorage.clear());

test('no choice yet, then the saved one', async () => {
  await expect(deviceMemory.load()).resolves.toBeNull();
  await deviceMemory.save({ mic: true, cam: false });
  await expect(deviceMemory.load()).resolves.toEqual({ mic: true, cam: false });
});

test('a damaged or unreadable copy reads as no choice', async () => {
  await AsyncStorage.setItem('ab.room.devices', '{"mic":1');
  await expect(deviceMemory.load()).resolves.toBeNull();
  jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('io'));
  await expect(deviceMemory.load()).resolves.toBeNull();
});

test('a camera not chosen yet stays unchosen', async () => {
  await deviceMemory.save({ mic: true });
  await expect(deviceMemory.load()).resolves.toEqual({ mic: true });
});

const KEY = 'ab.room.devices';
const left = (record: string) => AsyncStorage.setItem(KEY, record);

test.each([
  ['{"mic":false,"cam":true}', { cam: true }],
  ['{"mic":false,"cam":false}', { cam: false }],
  ['{"mic":false}', {}],
  ['{"mic":true,"cam":false}', { mic: true, cam: false }],
  ['{"mic":true}', { mic: true }],
])('left by a version without the mark, %s loses only a microphone off', async (record, read) => {
  await left(record);
  await expect(deviceMemory.load()).resolves.toEqual(read);
});

test.each([{ mic: false, cam: true }, { mic: false, cam: false }, { mic: false }, { cam: true }])(
  'what is kept now is read as it was: %j',
  async (choice) => {
    await deviceMemory.save(choice);
    await expect(deviceMemory.load()).resolves.toEqual(choice);
  },
);

/** What the version before read: no choice where it does not parse. */
const readBefore = z.object({ mic: z.boolean(), cam: z.boolean().optional() });

test.each([
  [
    { mic: false, cam: true },
    { mic: false, cam: true },
  ],
  [{ mic: true }, { mic: true }],
  [{ cam: true }, undefined],
])('kept now as %j, the version before reads %j', async (choice, before) => {
  await deviceMemory.save(choice);
  const record: unknown = JSON.parse((await AsyncStorage.getItem(KEY)) ?? '');
  expect(readBefore.safeParse(record).data).toEqual(before);
});
