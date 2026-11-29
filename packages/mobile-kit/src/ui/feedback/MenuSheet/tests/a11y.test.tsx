import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { MenuSheet } from '../MenuSheet';

async function sheet(open: boolean, onClose = jest.fn()) {
  await render(
    <MenuSheet open={open} label="menu" testID="menu" onClose={onClose}>
      <Text>row</Text>
    </MenuSheet>,
  );
  return onClose;
}

test('the sheet is a named modal and the cancel is a sibling, not a cover over the rows', async () => {
  await sheet(true);
  const body = screen.getByTestId('menu');
  expect(body.props.accessibilityLabel).toBe('menu');
  expect(body.props.accessibilityViewIsModal).toBe(true);
  const cancel = screen.getByRole('button', { name: t.common.cancel, hidden: true });
  expect(body.parent).not.toBe(cancel);
  expect(screen.getByText('row')).toBeTruthy();
});

test('a tap on the scrim closes it', async () => {
  const onClose = await sheet(true);
  await fireEvent.press(screen.getByRole('button', { name: t.common.cancel, hidden: true }));
  expect(onClose).toHaveBeenCalledTimes(1);
});

test('the modal body hides the scrim from VoiceOver, so its escape gesture closes it', async () => {
  const onClose = await sheet(true);
  await fireEvent(screen.getByTestId('menu'), 'accessibilityEscape');
  expect(onClose).toHaveBeenCalledTimes(1);
});

test("android's back closes it", async () => {
  const onClose = await sheet(true);
  await fireEvent(screen.getByTestId('menu-modal'), 'requestClose');
  expect(onClose).toHaveBeenCalledTimes(1);
});

test('closed: neither the rows nor the cancel render', async () => {
  await sheet(false);
  expect(screen.queryByText('row')).toBeNull();
  expect(screen.queryByRole('button', { name: t.common.cancel, hidden: true })).toBeNull();
});
