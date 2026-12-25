import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { PreviewNotice } from './PreviewNotice';

const P = t.mobileRoom.permission;
const M = t.mobileRoom.mic;

beforeEach(() => jest.clearAllMocks());

test.each([
  ['mic', M.denied, M.allow],
  ['cam', P.camDenied, P.allowCam],
  ['both', P.bothDenied, P.allowBoth],
] as const)('%s refused: named, and its button asks the phone', async (devices, line, label) => {
  const onAllow = jest.fn();
  await render(<PreviewNotice refusal={{ devices, why: 'denied' }} onAllow={onAllow} />);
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
    const open = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    const onAllow = jest.fn();
    await render(<PreviewNotice refusal={{ devices, why: 'blocked' }} onAllow={onAllow} />);
    expect(screen.getByText(line)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: P.openSettings }));
    expect(open).toHaveBeenCalledTimes(1);
    expect(onAllow).not.toHaveBeenCalled();
  },
);
