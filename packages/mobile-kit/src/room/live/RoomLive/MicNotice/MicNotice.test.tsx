import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Platform, ScrollView } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import type { MicOff } from '../../../model/mic';
import { MicNotice } from './MicNotice';
import { MicNoticeShowcase } from './MicNotice.showcase';

const M = t.mobileRoom.mic;
const settings = t.mobileRoom.permission.openSettings;
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const off = (part: Partial<MicOff>): MicOff => ({
  problem: 'failed',
  trying: false,
  said: 1,
  ...part,
});
const draw = (part: Partial<MicOff>, onFix = jest.fn(), onClose = jest.fn()) =>
  render(<MicNotice off={off(part)} onFix={onFix} onSettings={jest.fn()} onClose={onClose} />);

beforeEach(() => jest.clearAllMocks());
afterEach(() => jest.restoreAllMocks());

test.each([
  ['denied', M.denied, M.allow],
  ['failed', M.failed, t.common.retry],
  ['off', M.off, M.turnOnSpoken],
] as const)('%s: says no one hears you, its button tries again', async (problem, line, label) => {
  const onFix = jest.fn();
  await draw({ problem }, onFix);
  expect(screen.getByText(line)).toBeTruthy();
  await press(label);
  expect(onFix).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('button', { name: settings })).toBeNull();
});

test.each([
  ['ios', M.blocked],
  ['android', M.blockedAndroid],
] as const)('blocked on %s: the way in its settings, which the button opens', async (os, line) => {
  jest.replaceProperty(Platform, 'OS', os);
  const onFix = jest.fn();
  const onSettings = jest.fn();
  await render(
    <MicNotice
      off={off({ problem: 'blocked' })}
      onFix={onFix}
      onSettings={onSettings}
      onClose={jest.fn()}
    />,
  );
  expect(screen.getByText(line)).toBeTruthy();
  await press(settings);
  expect(onSettings).toHaveBeenCalledTimes(1);
  expect(onFix).not.toHaveBeenCalled();
});

test('during a try its one button is busy and says so', async () => {
  await draw({ trying: true });
  expect(screen.getByText(M.failed)).toBeTruthy();
  expect(screen.getByRole('button', { name: M.tryingSpoken, busy: true })).toBeDisabled();
  expect(screen.queryByRole('button', { name: t.common.retry })).toBeNull();
});

test('the cross closes it, on a 44 pt target', async () => {
  const onClose = jest.fn();
  await draw({}, jest.fn(), onClose);
  expect(screen.getByRole('button', { name: t.common.close })).toHaveStyle({
    width: 44,
    height: 44,
  });
  await press(t.common.close);
  expect(onClose).toHaveBeenCalledTimes(1);
});

test('cut short on the button, the label is read in full', async () => {
  await draw({ problem: 'off' });
  expect(screen.getByRole('button', { name: M.turnOnSpoken })).toHaveTextContent(M.turnOn);
});

test('VoiceOver’s bar flashes when the line is laid out, as iOS hides it otherwise', async () => {
  const flash = jest.spyOn(ScrollView.prototype, 'flashScrollIndicators');
  await draw({});
  await fireEvent(screen.getByTestId('mic-notice-scroll'), 'layout');
  expect(flash).toHaveBeenCalled();
});

test('TalkBack reads the line, and VoiceOver hears it when it shows', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const say = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  await draw({});
  expect(screen.getByText(M.failed).props.accessibilityLiveRegion).toBe('polite');
  expect(say).toHaveBeenCalledWith(M.failed);
});

test('the same words after another failed try are a new line, so TalkBack reads them', async () => {
  await draw({ said: 1 });
  const first = screen.getByText(M.failed);
  await screen.rerender(
    <MicNotice
      off={off({ said: 1 })}
      onFix={jest.fn()}
      onSettings={jest.fn()}
      onClose={jest.fn()}
    />,
  );
  expect(screen.getByText(M.failed)).toBe(first);
  await screen.rerender(
    <MicNotice
      off={off({ said: 2 })}
      onFix={jest.fn()}
      onSettings={jest.fn()}
      onClose={jest.fn()}
    />,
  );
  expect(screen.getByText(M.failed)).not.toBe(first);
});

test('the showcase shows every problem in both directions', async () => {
  await render(<MicNoticeShowcase />);
  expect(screen.getByTestId('showcase-rtl')).toBeTruthy();
  expect(screen.getAllByTestId(/^room-mic-/)).toHaveLength(10);
});

test('the words an admin changed after this file loaded are the ones shown', async () => {
  jest.replaceProperty(M, 'off', 'line of the admin');
  jest.replaceProperty(M, 'turnOn', 'button of the admin');
  await draw({ problem: 'off' });
  expect(screen.getByText('line of the admin')).toBeTruthy();
  expect(screen.getByText('button of the admin')).toBeTruthy();
});

test('on Android TalkBack reads the line by itself, so it is not announced again', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const say = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  await draw({});
  expect(say).not.toHaveBeenCalled();
});

test('a line longer than its part shows that it scrolls', async () => {
  await draw({});
  expect(screen.getByTestId('mic-notice-scroll').props.persistentScrollbar).toBe(true);
});
