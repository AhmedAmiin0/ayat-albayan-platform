import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../lib/i18n/i18n';
import { NewestButton } from './NewestButton';
import { NewestButtonShowcase } from './NewestButton.showcase';

const LABEL = t.studentChannel.newMessages;

test('no new message: nothing over the chat', async () => {
  await render(<NewestButton shown={false} onPress={jest.fn()} />);
  expect(screen.toJSON()).toBeNull();
});

test('new messages: a named button of full size that leads to the newest', async () => {
  const onPress = jest.fn();
  await render(<NewestButton shown onPress={onPress} />);
  const button = screen.getByRole('button', { name: LABEL });
  expect(button).toHaveProp('accessibilityHint', t.inbox.jumpLatest);
  expect(button).toHaveStyle({ minHeight: 48 });
  expect(screen.getByTestId('chevron-down', { includeHiddenElements: true })).toBeTruthy();
  await fireEvent.press(button);
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('the showcase: both directions', async () => {
  await render(<NewestButtonShowcase />);
  expect(screen.getAllByText(LABEL)).toHaveLength(2);
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
});
