import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Linking, Platform } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { MicNotice } from './MicNotice';
import { MicNoticeShowcase } from './MicNotice.showcase';

const M = t.mobileRoom.mic;
const settings = t.mobileRoom.permission.openSettings;
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

test.each([
  ['denied', M.denied, M.allow],
  ['failed', M.failed, t.common.retry],
] as const)(
  '%s: says no one hears you, and its button tries again',
  async (problem, line, label) => {
    const onFix = jest.fn();
    await render(<MicNotice problem={problem} onFix={onFix} />);
    expect(screen.getByText(line)).toBeTruthy();
    await press(label);
    expect(onFix).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: settings })).toBeNull();
  },
);

test('blocked: only the phone settings help, so its button opens them', async () => {
  const open = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
  const onFix = jest.fn();
  await render(<MicNotice problem="blocked" onFix={onFix} />);
  expect(screen.getByText(M.blocked)).toBeTruthy();
  await press(settings);
  expect(open).toHaveBeenCalledTimes(1);
  expect(onFix).not.toHaveBeenCalled();
});

test('it can be closed only where the screen offers that', async () => {
  const onClose = jest.fn();
  await render(<MicNotice problem="denied" onFix={jest.fn()} onClose={onClose} />);
  await press(t.common.close);
  expect(onClose).toHaveBeenCalledTimes(1);
  await screen.rerender(<MicNotice problem="denied" onFix={jest.fn()} />);
  expect(screen.queryByRole('button', { name: t.common.close })).toBeNull();
});

test('VoiceOver hears the line when it shows', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const say = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  await render(<MicNotice problem="failed" onFix={jest.fn()} />);
  expect(say).toHaveBeenCalledWith(M.failed);
});

test('the showcase shows every problem in both directions', async () => {
  await render(<MicNoticeShowcase />);
  expect(screen.getByTestId('showcase-rtl')).toBeTruthy();
  expect(screen.getAllByTestId(/^room-mic-/)).toHaveLength(6);
});
