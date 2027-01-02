import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { AccessibilityInfo, Platform } from 'react-native';
import { t } from '@ab/mobile-kit';
import { RoomNotOpen } from './RoomNotOpen';

const SENTENCE = 'لم تُفتح الحلقة بعد. يُفتح الدخول الأحد 14:45.';
const WAIT = t.appLinks.lessonWait;
const names = () => screen.getAllByRole('button').map((b) => b.props.accessibilityLabel);

afterEach(() => jest.restoreAllMocks());

test('a room that lets its reader in by itself: both lines, and the way home alone', async () => {
  const onHome = jest.fn();
  await render(<RoomNotOpen text={SENTENCE} hint={WAIT} onHome={onHome} />);
  expect(screen.getByRole('header', { name: SENTENCE })).toBeTruthy();
  expect(screen.getByText(WAIT)).toBeTruthy();
  expect(names()).toEqual([t.appLinks.home]);
  await fireEvent.press(screen.getByRole('button', { name: t.appLinks.home }));
  expect(onHome).toHaveBeenCalledTimes(1);
});

test('a room its reader asks for again: no second line, and trying again comes first', async () => {
  const onRetry = jest.fn();
  await render(<RoomNotOpen text={SENTENCE} onHome={jest.fn()} onRetry={onRetry} />);
  expect(screen.queryByText(WAIT)).toBeNull();
  expect(names()).toEqual([t.mobile.retry, t.appLinks.home]);
  await fireEvent.press(screen.getByRole('button', { name: t.mobile.retry }));
  expect(onRetry).toHaveBeenCalledTimes(1);
});

test('the words replace «opening…», so they are read aloud: on iOS by an announcement', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const say = jest.mocked(AccessibilityInfo.announceForAccessibility).mockClear();
  const { rerender } = await render(<RoomNotOpen text={SENTENCE} hint={WAIT} onHome={jest.fn()} />);
  expect(screen.getByTestId('room-not-open').props.accessibilityLiveRegion).toBe('polite');
  expect(say.mock.calls).toEqual([[`${SENTENCE} ${WAIT}`]]);
  await rerender(<RoomNotOpen text={t.classroom.error.meeting_ended} onHome={jest.fn()} />);
  expect(say).toHaveBeenLastCalledWith(t.classroom.error.meeting_ended);
});

test('a large font pushes no button off the screen: it scrolls, clear of the system bar', async () => {
  const { root } = await render(<RoomNotOpen text={SENTENCE} hint={WAIT} onHome={jest.fn()} />);
  expect(root?.props.edges).toMatchObject({ top: 'additive', bottom: 'additive' });
  const scroller = within(screen.getByTestId('screen-scroll'));
  expect(scroller.getByRole('button', { name: t.appLinks.home })).toBeTruthy();
});
