import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../lib/i18n/i18n';
import { AttachSheet } from './AttachSheet';

const m = t.studentChannel.media;

test('closed: nothing is shown', async () => {
  await render(<AttachSheet open={false} sources={{ photo: jest.fn() }} onClose={jest.fn()} />);
  expect(screen.queryByTestId('channel-attach')).toBeNull();
});

test('open: one tile per offered source and the size hint', async () => {
  const sources = { photo: jest.fn(), pdf: jest.fn() };
  await render(<AttachSheet open sources={sources} onClose={jest.fn()} />);
  expect(screen.getByRole('button', { name: m.gallery })).toBeTruthy();
  expect(screen.getByRole('button', { name: m.document })).toBeTruthy();
  expect(screen.queryByRole('button', { name: m.camera })).toBeNull();
  expect(screen.getByText(m.hint)).toBeTruthy();
});

test('a tile closes the sheet, then opens its picker', async () => {
  const order: string[] = [];
  const camera = jest.fn(() => order.push('camera'));
  const onClose = jest.fn(() => order.push('close'));
  await render(<AttachSheet open sources={{ camera }} onClose={onClose} />);
  await fireEvent.press(screen.getByRole('button', { name: m.camera }));
  expect(order).toEqual(['close', 'camera']);
});
