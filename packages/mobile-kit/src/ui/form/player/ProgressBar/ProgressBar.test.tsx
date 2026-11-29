import { fireEvent, render, screen } from '@testing-library/react-native';
import { I18nManager } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { ProgressBar } from './ProgressBar';

const bar = () => screen.getByRole('adjustable', { name: t.audioPlayer.seek });

test('a tap seeks to its share of the bar, mirrored right-to-left', async () => {
  const seek = jest.fn();
  await render(<ProgressBar position={0} duration={120} seek={seek} />);
  await fireEvent(bar(), 'layout', { nativeEvent: { layout: { width: 200 } } });
  await fireEvent(bar(), 'responderGrant', { nativeEvent: { locationX: 50 } });
  expect(seek).toHaveBeenLastCalledWith(I18nManager.isRTL ? 90 : 30);
  await fireEvent(bar(), 'responderMove', { nativeEvent: { locationX: 100 } });
  expect(seek).toHaveBeenLastCalledWith(60);
});

test('a screen reader swipe moves 10 s; an unknown action stays put', async () => {
  const seek = jest.fn();
  await render(<ProgressBar position={40} duration={120} seek={seek} />);
  await fireEvent(bar(), 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
  expect(seek).toHaveBeenLastCalledWith(50);
  await fireEvent(bar(), 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
  expect(seek).toHaveBeenLastCalledWith(30);
  await fireEvent(bar(), 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });
  expect(seek).toHaveBeenLastCalledWith(40);
});

test('the bar claims the touch and reads out where it is', async () => {
  await render(<ProgressBar position={65} duration={120} seek={jest.fn()} />);
  expect(bar().props.onStartShouldSetResponder()).toBe(true);
  expect(bar().props.onMoveShouldSetResponder()).toBe(true);
  expect(bar().props.accessibilityValue.text).toContain('1:05');
  expect(screen.getByText('2:00', { exact: false })).toBeTruthy();
});

test('an unknown length shows a dash', async () => {
  await render(<ProgressBar position={0} duration={0} seek={jest.fn()} />);
  expect(screen.getByText('—', { exact: false })).toBeTruthy();
});
