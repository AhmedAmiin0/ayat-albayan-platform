import { screen } from '@testing-library/react-native';
import { fakePlatform, LESSON } from '../../../state/room-test-kit';
import type { CamMicAnswer } from '../../../model/room-types';
import { t } from '../../../../lib/i18n/i18n';
import { NO_CAM } from './lessons-kit';
import { allow, mount, NO, watchPhone } from './mic-kit';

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

test('a microphone not chosen yet: the one more preview says that this choice is kept', async () => {
  const p = fakePlatform();
  p.devices.load.mockResolvedValue({ cam: false });
  await mount(p, { rememberChoice: true });
  await previewSaysKept(true);
});
