import { screen } from '@testing-library/react-native';
import { fakePlatform, LESSON } from '../../../state/room-test-kit';
import type { CamMicAnswer } from '../../../model/room-types';
import { t } from '../../../../lib/i18n/i18n';
import { NO_CAM } from './lessons-kit';
import { allow, ALL, comeBack, mount, NO, press, watchPhone } from './mic-kit';

const MEETING = { kind: 'meeting', id: LESSON.id } as const;
const NO_MIC: CamMicAnswer = { mic: 'denied', cam: 'granted' };

beforeEach(watchPhone);

async function previewSaysKept(says: boolean) {
  expect(await screen.findByTestId('room-preview')).toBeTruthy();
  expect(screen.queryByText(t.mobileRoom.remember) !== null).toBe(says);
}

test.each([
  { where: 'a family’s lesson', entry: { rememberChoice: true }, says: true },
  { where: 'a family’s meeting', entry: { target: MEETING }, says: false },
  {
    where: 'a meeting that asks for the kept choice',
    entry: { target: MEETING, rememberChoice: true },
    says: false,
  },
  { where: 'a staff lesson, its preview shown every time', entry: {}, says: false },
])('$where: says the choice is kept only where it is: $says', async ({ entry, says }) => {
  await mount(fakePlatform(), entry);
  await previewSaysKept(says);
});

test.each([
  { where: 'the microphone kept off, no camera', kept: { mic: false, cam: true }, now: NO_CAM },
  { where: 'nothing kept, no microphone', kept: null, now: NO_MIC },
])('from the push, $where: what shows there is not what is kept', async ({ kept, now }) => {
  const p = fakePlatform(NO, now);
  p.devices.load.mockResolvedValue(kept);
  await allow(p, { rememberChoice: true, direct: true });
  await previewSaysKept(false);
});

test('from the push, both allowed in the settings, then «continue without»: still not kept', async () => {
  const p = fakePlatform(NO);
  p.devices.load.mockResolvedValue({ mic: false, cam: true });
  await mount(p, { rememberChoice: true, direct: true });
  await screen.findByRole('button', { name: t.mobileRoom.permission.skip });
  p.media.check.mockResolvedValue(ALL);
  await comeBack();
  await press(t.mobileRoom.permission.skip);
  await previewSaysKept(false);
});

test('a microphone not chosen yet: the one more preview says that this choice is kept', async () => {
  const p = fakePlatform();
  p.devices.load.mockResolvedValue({ cam: false });
  await mount(p, { rememberChoice: true });
  await previewSaysKept(true);
});

test.each([
  { refused: 'the camera', now: NO_CAM },
  { refused: 'the microphone', now: NO_MIC },
  { refused: 'both', now: NO },
])(
  'the phone refuses $refused: it asks again next time, so no straight way in is promised',
  async ({ now }) => {
    await allow(fakePlatform(NO, now), { rememberChoice: true });
    await previewSaysKept(false);
  },
);

test('both allowed at the phone’s question: the preview says that the choice is kept', async () => {
  const p = fakePlatform(NO, ALL);
  p.devices.load.mockResolvedValue({ cam: false });
  await allow(p, { rememberChoice: true });
  await previewSaysKept(true);
});
