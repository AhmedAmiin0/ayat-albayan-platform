import { fireEvent, render, screen } from '@testing-library/react-native';
import { I18nManager } from 'react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { shape } from '../../../../../theme';
import { ProgressBar } from '../ProgressBar';

const named = () => screen.getByRole('adjustable', { name: t.audioPlayer.seek });

test('a 44 pt adjustable bar that speaks where it is out of the whole', async () => {
  await render(<ProgressBar position={30} duration={120} seek={jest.fn()} />);
  expect(named()).toHaveStyle({ height: shape.control.touch });
  expect(named()).toHaveProp('testID', 'player-seek');
  expect(named().props.accessibilityValue.text).toContain('0:30');
  expect(named().props.accessibilityValue.text).toContain('2:00');
});

test('an unknown length shows a dash', async () => {
  await render(<ProgressBar position={0} duration={0} seek={jest.fn()} />);
  expect(named().props.accessibilityValue.text).toContain('—');
});

test('a tap and a drag seek to their share of the bar, from the start edge', async () => {
  const seek = jest.fn();
  await render(<ProgressBar position={0} duration={100} seek={seek} />);
  await fireEvent(named(), 'layout', { nativeEvent: { layout: { width: 200 } } });
  await fireEvent(named(), 'responderGrant', { nativeEvent: { locationX: 20 } });
  expect(seek).toHaveBeenLastCalledWith(I18nManager.isRTL ? 90 : 10);
  await fireEvent(named(), 'responderMove', { nativeEvent: { locationX: 100 } });
  expect(seek).toHaveBeenLastCalledWith(50);
});

test('a screen reader swipe moves 10 s; an unknown action stays put', async () => {
  const seek = jest.fn();
  await render(<ProgressBar position={40} duration={100} seek={seek} />);
  await fireEvent(named(), 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
  expect(seek).toHaveBeenLastCalledWith(50);
  await fireEvent(named(), 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
  expect(seek).toHaveBeenLastCalledWith(30);
  await fireEvent(named(), 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });
  expect(seek).toHaveBeenLastCalledWith(40);
});
