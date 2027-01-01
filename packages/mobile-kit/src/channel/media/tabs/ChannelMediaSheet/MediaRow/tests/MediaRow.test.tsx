import type { ChannelMediaItem } from '@ab/shared';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../../../lib/i18n/i18n';
import { MediaRow } from '../MediaRow';
import { MediaRowShowcase } from '../MediaRow.showcase';

const AT = '2026-12-16T18:00:00.000Z';
const item = (over: Partial<ChannelMediaItem> = {}): ChannelMediaItem => ({
  ...{ id: 'f1', source: 'message', tab: 'files', title: 'واجب.pdf', url: 'https://s/f1' },
  ...{ mime: null, size_bytes: null, duration_ms: null, created_at: AT, lesson_id: null },
  ...over,
});

test('a file hands its item, with its signed link, to the opener', async () => {
  const onOpen = jest.fn();
  await render(<MediaRow row={{ kind: 'item', key: 'k', item: item() }} onOpen={onOpen} />);
  await fireEvent.press(screen.getByRole('link', { name: 'واجب.pdf' }));
  expect(onOpen).toHaveBeenCalledWith(
    expect.objectContaining({ url: 'https://s/f1', tab: 'files' }),
  );
});

test('a resource says it comes from the lesson; an item without a link does not open', async () => {
  const onOpen = jest.fn();
  const row = { kind: 'item' as const, key: 'k', item: item({ source: 'resource', url: null }) };
  await render(<MediaRow row={row} onOpen={onOpen} />);
  expect(screen.getByText(t.studentChannel.mediaTabs.resource)).toBeOnTheScreen();
  expect(screen.queryByRole('link')).toBeNull();
});

test('a heading is a header', async () => {
  await render(
    <MediaRow row={{ kind: 'head', key: 'h', text: 'خارج الحلقات' }} onOpen={jest.fn()} />,
  );
  expect(screen.getByRole('header', { name: 'خارج الحلقات' })).toBeOnTheScreen();
});

test('the showcase: a heading, four items, one LTR row', async () => {
  await render(<MediaRowShowcase />);
  expect(screen.getAllByRole('header')).toHaveLength(1);
  expect(screen.getAllByRole('link')).toHaveLength(4);
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
});
