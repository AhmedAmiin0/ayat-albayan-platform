import type { ChannelRow } from '@ab/client-core';
import type { ChannelMessageView } from '@ab/shared';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { channelMessage } from '../../testing/channel-fixtures';
import { ChannelRowItem } from './ChannelRowItem';

const NOW = new Date('2026-10-27T12:00:00.000Z');
const actions = () => ({
  onHold: jest.fn(),
  onReply: jest.fn(),
  onReads: jest.fn(),
  onJump: jest.fn(),
});
const rowOf = (
  over: Partial<ChannelRow>,
  message: Partial<ChannelMessageView> = {},
): ChannelRow => ({
  ...{ message: channelMessage({ body: 'السلام عليكم', ...message }), dayText: 'اليوم' },
  ...{ opensDay: false, unread: null, space: 4, followUp: false },
  ...over,
});
const show = async (row: ChannelRow, mode: 'write' | 'read' | 'closed' = 'write') => {
  const a = actions();
  await render(
    <ChannelRowItem
      row={row}
      audience="teacher"
      mode={mode}
      clock={{ tz: 'Asia/Riyadh', now: NOW }}
      lit={false}
      actions={a}
      cards={{ answered: new Set() }}
    />,
  );
  return a;
};

test('the first row of a day carries its day chip; the next rows do not', async () => {
  await show(rowOf({ opensDay: true }));
  expect(screen.getByText('اليوم')).toBeTruthy();
  await show(rowOf({}));
  expect(screen.queryByText('اليوم')).toBeNull();
});

test('the unread band shows only over the first unread row', async () => {
  await show(rowOf({ unread: 3 }));
  expect(screen.getByTestId('channel-unread-band')).toBeTruthy();
  await show(rowOf({}));
  expect(screen.queryByTestId('channel-unread-band')).toBeNull();
});

test('the air over the row is its rhythm space', async () => {
  await show(rowOf({ space: 8 }));
  const root = screen.toJSON();
  const style = root && !Array.isArray(root) ? StyleSheet.flatten(root.props.style) : undefined;
  expect(style?.paddingTop).toBe(8);
});

test('a hold on a live message in a writable thread opens its menu with its offers', async () => {
  const a = await show(rowOf({}, { mine: true }));
  await fireEvent(screen.getByTestId('channel-bubble-m1'), 'longPress');
  expect(a.onHold).toHaveBeenCalledWith(
    expect.objectContaining({ id: 'm1' }),
    expect.objectContaining({ reply: true, reads: true }),
  );
});

test('a deleted message in a closed thread offers nothing, so a hold opens no menu', async () => {
  const a = await show(rowOf({}, { deleted: true }), 'closed');
  await fireEvent(screen.getByTestId('channel-bubble-m1'), 'longPress');
  expect(a.onHold).not.toHaveBeenCalled();
});
