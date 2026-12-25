import { act } from '@testing-library/react-native';
import { CREDS, type FakePlatform } from '../../../state/room-test-kit';
import { t } from '../../../../lib/i18n/i18n';
import { BOTH, entersWith, lesson, meeting, MIC_ONLY, newPhone, phone } from './lessons-kit';
import { ALL, connected, join, press } from './mic-kit';

const R = t.mobileRoom;

beforeEach(newPhone);

/** Muted inside, the room lost, and joined again from its preview. */
async function mutedThenJoinedAgain(p: FakePlatform) {
  await join(p, true);
  await press(R.controls.mute);
  await connected(p, false);
  await act(async () => p.client.push({ status: 'dropped' }));
  await press(t.classroom.rejoin);
  await press(R.preview.join);
  expect(p.client.connect).toHaveBeenLastCalledWith(CREDS, { mic: false, cam: true });
}

test('a mute inside a meeting, joined again: the next lesson has its microphone', async () => {
  phone.kept = BOTH;
  await mutedThenJoinedAgain(await meeting(ALL));
  expect(phone.kept).toEqual(BOTH);
  await entersWith(await lesson(ALL), BOTH);
});

test('a meeting with the camera on leaves the lessons’ camera off', async () => {
  phone.kept = MIC_ONLY;
  const p = await meeting(ALL);
  await press(R.preview.join);
  await entersWith(p, BOTH);
  expect(phone.kept).toEqual(MIC_ONLY);
  await entersWith(await lesson(ALL), MIC_ONLY);
});

test('a camera turned on inside a meeting is not chosen for the lessons', async () => {
  phone.kept = { mic: true };
  const p = await meeting(ALL);
  await press(R.controls.camera);
  await join(p, true);
  await press(R.controls.camera);
  expect(p.client.setCamera.mock.calls).toEqual([[true]]);
  expect(phone.kept).toEqual({ mic: true });
});

test('a mute inside a lesson, joined again: kept is what was pressed in the preview', async () => {
  await mutedThenJoinedAgain(await lesson(ALL, ALL, {}));
  expect(phone.kept).toEqual(BOTH);
  await entersWith(await lesson(ALL), BOTH);
});

test('a camera turned off inside a lesson, joined again: still kept on', async () => {
  const p = await lesson(ALL, ALL, {});
  await press(R.preview.join);
  await act(async () => p.client.push({ status: 'connected', micOn: true, camOn: true }));
  await press(R.controls.camera);
  await act(async () => p.client.push({ status: 'dropped' }));
  await press(t.classroom.rejoin);
  await press(R.preview.join);
  expect(p.client.connect).toHaveBeenLastCalledWith(CREDS, MIC_ONLY);
  expect(phone.kept).toEqual(BOTH);
});

test('the microphone turned off in the preview is kept, whatever is pressed inside', async () => {
  const p = await lesson(ALL, ALL, {});
  await press(R.controls.mute);
  await join(p, false);
  await press(R.controls.mute);
  await connected(p, true);
  await act(async () => p.client.push({ status: 'dropped' }));
  await press(t.classroom.rejoin);
  await press(R.preview.join);
  expect(phone.kept).toEqual({ mic: false, cam: true });
});
