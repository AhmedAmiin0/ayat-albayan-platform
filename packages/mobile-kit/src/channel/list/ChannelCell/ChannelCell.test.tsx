import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import type { ChannelRow } from '@ab/client-core';
import { channelMessage } from '../../testing/channel-fixtures';
import { CellFrames } from './channel-cell.context';
import { ChannelCell } from './ChannelCell';

const row = (id: string): ChannelRow => ({
  message: channelMessage({ id }),
  dayText: 'اليوم',
  opensDay: false,
  unread: null,
  space: 4,
  followUp: false,
});

const frame = { x: 0, y: 120, width: 320, height: 48 };

function cell() {
  const root = screen.root;
  if (root === null) throw new Error('the cell did not render');
  return root;
}

function renderCell(input: { report: jest.Mock; onLayout?: jest.Mock }) {
  return render(
    <CellFrames value={input.report}>
      <ChannelCell
        cellKey="m7"
        index={0}
        item={row('m7')}
        style={{ opacity: 1 }}
        onLayout={input.onLayout}
      >
        <Text>الرسالة</Text>
      </ChannelCell>
    </CellFrames>,
  );
}

test('a cell reports its frame under its message id and keeps the list’s own onLayout', async () => {
  const report = jest.fn();
  const onLayout = jest.fn();
  await renderCell({ report, onLayout });
  await fireEvent(cell(), 'layout', { nativeEvent: { layout: frame } });
  expect(onLayout).toHaveBeenCalledTimes(1);
  expect(report).toHaveBeenCalledWith('m7', frame);
});

test('a cell with no list onLayout still reports its frame', async () => {
  const report = jest.fn();
  await renderCell({ report });
  await fireEvent(cell(), 'layout', { nativeEvent: { layout: frame } });
  expect(report).toHaveBeenCalledWith('m7', frame);
});

test('a cell that goes away clears its frame', async () => {
  const report = jest.fn();
  const view = await renderCell({ report });
  await view.unmount();
  expect(report).toHaveBeenLastCalledWith('m7', null);
});

test('the cell renders its children inside the list’s style', async () => {
  await renderCell({ report: jest.fn() });
  expect(screen.getByText('الرسالة')).toBeTruthy();
  expect(cell().props.style).toEqual({ opacity: 1 });
});
