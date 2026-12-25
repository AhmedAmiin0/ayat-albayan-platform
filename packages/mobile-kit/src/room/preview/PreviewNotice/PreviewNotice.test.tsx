import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../lib/i18n/i18n';
import { CameraOffIcon, MicOffIcon } from '../../../ui';
import { PreviewNotice } from './PreviewNotice';
import { refusalView } from './preview-notice.helpers';

const P = t.mobileRoom.permission;
const M = t.mobileRoom.mic;

beforeEach(() => jest.clearAllMocks());
afterEach(() => jest.restoreAllMocks());

test.each([
  ['mic', M.denied, M.allow],
  ['cam', P.camDenied, P.allowCam],
  ['both', P.bothDenied, P.allowBoth],
] as const)('%s refused: named, and its button asks the phone', async (devices, line, label) => {
  const onAllow = jest.fn();
  await render(
    <PreviewNotice refusal={{ devices, why: 'denied' }} onAllow={onAllow} onSettings={jest.fn()} />,
  );
  expect(screen.getByText(line).props.accessibilityLiveRegion).toBe('polite');
  await fireEvent.press(screen.getByRole('button', { name: label }));
  expect(onAllow).toHaveBeenCalledTimes(1);
  expect(screen.getAllByRole('button')).toHaveLength(1);
});

test.each([
  ['mic', M.blockedAndroid],
  ['cam', P.camBlocked],
  ['both', P.bothBlocked],
] as const)(
  '%s blocked: the way in the settings, which the button opens',
  async (devices, line) => {
    const open = jest.fn();
    const onAllow = jest.fn();
    await render(
      <PreviewNotice refusal={{ devices, why: 'blocked' }} onAllow={onAllow} onSettings={open} />,
    );
    expect(screen.getByText(line)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: P.openSettings }));
    expect(open).toHaveBeenCalledTimes(1);
    expect(onAllow).not.toHaveBeenCalled();
  },
);

test('the words an admin changed after this file loaded are the ones shown', async () => {
  jest.replaceProperty(M, 'denied', 'line of the admin');
  jest.replaceProperty(M, 'allow', 'button of the admin');
  const refusal = { devices: 'mic', why: 'denied' } as const;
  await render(<PreviewNotice refusal={refusal} onAllow={jest.fn()} onSettings={jest.fn()} />);
  expect(screen.getByText('line of the admin')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'button of the admin' })).toBeTruthy();
});

test.each([
  ['mic', MicOffIcon],
  ['cam', CameraOffIcon],
  ['both', MicOffIcon],
] as const)('%s: its own crossed-out icon', (devices, Icon) => {
  const refusal = { devices, why: 'denied' } as const;
  expect(refusalView({ refusal, onAllow: jest.fn(), onSettings: jest.fn() }).Icon).toBe(Icon);
});
