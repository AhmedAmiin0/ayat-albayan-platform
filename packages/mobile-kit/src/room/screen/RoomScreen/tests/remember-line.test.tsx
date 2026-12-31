import { screen } from '@testing-library/react-native';
import { fakePlatform } from '../../../state/room-test-kit';
import { t } from '../../../../lib/i18n/i18n';
import { mount, watchPhone } from './mic-kit';

const MEETING = { kind: 'meeting', id: '0a5c2b1e-6c3e-4d61-9a43-1b2f9b8e7d11' } as const;
const line = () => screen.queryByText(t.mobileRoom.remember);

beforeEach(watchPhone);

test('a lesson that keeps the choice says so in the preview', async () => {
  await mount(fakePlatform(), { rememberChoice: true });
  expect(await screen.findByTestId('room-preview')).toBeTruthy();
  expect(line()).toBeTruthy();
});

test('a meeting keeps no choice, so it promises none', async () => {
  await mount(fakePlatform(), { rememberChoice: true, target: MEETING });
  expect(await screen.findByTestId('room-preview')).toBeTruthy();
  expect(line()).toBeNull();
});

test('the staff see the preview every time, so it promises no straight way in', async () => {
  await mount(fakePlatform());
  expect(await screen.findByTestId('room-preview')).toBeTruthy();
  expect(line()).toBeNull();
});
