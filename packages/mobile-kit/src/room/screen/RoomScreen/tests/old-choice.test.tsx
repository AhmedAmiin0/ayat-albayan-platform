import AsyncStorage from '@react-native-async-storage/async-storage';
import { screen } from '@testing-library/react-native';
import { deviceMemory } from '../../../native/device-memory';
import { fakePlatform, type FakePlatform } from '../../../state/room-test-kit';
import type { CamMicAnswer } from '../../../model/room-types';
import { t } from '../../../../lib/i18n/i18n';
import { BOTH, entersWith, MIC_ONLY, NO_CAM } from './lessons-kit';
import { ALL, camShown, mount, NO, press, watchPhone } from './mic-kit';

// What the phone itself holds: the records are written as text, as an app version left them.

const R = t.mobileRoom;
const KEY = 'ab.room.devices';
const FAMILY = { rememberChoice: true };
const PUSH = { rememberChoice: true, direct: true };

let last: Awaited<ReturnType<typeof mount>> | null = null;

beforeEach(async () => {
  watchPhone();
  last = null;
  await AsyncStorage.clear();
});

const left = (record: string) => AsyncStorage.setItem(KEY, record);

async function visit(check: CamMicAnswer, ask = check, entry = FAMILY): Promise<FakePlatform> {
  const p = { ...fakePlatform(check, ask), devices: deviceMemory } as unknown as FakePlatform;
  await last?.unmount();
  last = await mount(p, entry);
  return p;
}

const micShown = (on: boolean) =>
  screen.getByRole('button', { name: R.controls.mute, selected: !on });

/** The preview is up and waits for the join button. */
async function previewOf(p: FakePlatform) {
  expect(await screen.findByTestId('room-preview')).toBeTruthy();
  expect(p.client.connect).not.toHaveBeenCalled();
}

test.each([
  { record: '{"mic":false,"cam":true}', cam: true },
  { record: '{"mic":false,"cam":false}', cam: false },
])('left $record: one more preview, the microphone on, the camera as kept', async (old) => {
  await left(old.record);
  const p = await visit(ALL);
  await previewOf(p);
  expect(micShown(true)).toBeTruthy();
  expect(camShown(old.cam)).toBeTruthy();
  expect(p.openPreview).toHaveBeenCalledTimes(old.cam ? 1 : 0);
  await press(R.preview.join);
  await entersWith(p, { mic: true, cam: old.cam });
  await entersWith(await visit(ALL), { mic: true, cam: old.cam });
});

test('left with the microphone off, and turned off again in that preview: now it stays', async () => {
  await left('{"mic":false,"cam":false}');
  const p = await visit(ALL);
  await previewOf(p);
  await press(R.controls.mute);
  await press(R.preview.join);
  await entersWith(p, { mic: false, cam: false });
  await entersWith(await visit(ALL), { mic: false, cam: false });
});

test('left without going in: the preview shows again', async () => {
  await left('{"mic":false,"cam":true}');
  await previewOf(await visit(ALL));
  await previewOf(await visit(ALL));
});

test.each([
  ['{"mic":true,"cam":false}', MIC_ONLY],
  ['{"mic":true,"cam":true}', BOTH],
])('left %s: straight in as before', async (record, wish) => {
  await left(record);
  await entersWith(await visit(ALL), wish);
});

test('left with no camera chosen: an «allow» for it keeps it, and the microphone is still asked for', async () => {
  await left('{"mic":false}');
  const p = await visit(NO_CAM, ALL);
  await press(R.permission.allow);
  await previewOf(p);
  expect(micShown(true)).toBeTruthy();
  expect(camShown(true)).toBeTruthy();
  const again = await visit(ALL);
  await previewOf(again);
  await press(R.preview.join);
  await entersWith(again, BOTH);
});

test('left with the camera off: an «allow» for both turns no camera on', async () => {
  await left('{"mic":false,"cam":false}');
  const p = await visit(NO, ALL);
  await press(R.permission.allow);
  await previewOf(p);
  expect(camShown(false)).toBeTruthy();
  expect(p.openPreview).not.toHaveBeenCalled();
  await press(R.preview.join);
  await entersWith(p, MIC_ONLY);
});

test.each([
  ['{"mic":false,"cam":true}', BOTH],
  ['{"mic":false,"cam":false}', MIC_ONLY],
])('left %s: from the push straight in, and the next lesson shows it', async (record, wish) => {
  await left(record);
  await entersWith(await visit(ALL, ALL, PUSH), wish);
  await previewOf(await visit(ALL));
  expect(camShown(wish.cam)).toBeTruthy();
});

test.each(['{"mic":0,"cam":true}', '{"mic":fal', '[]', '"x"'])(
  'a damaged record %s is no choice: the preview, and no camera from the push',
  async (record) => {
    await left(record);
    await previewOf(await visit(ALL));
    await entersWith(await visit(ALL, ALL, PUSH), MIC_ONLY);
  },
);
