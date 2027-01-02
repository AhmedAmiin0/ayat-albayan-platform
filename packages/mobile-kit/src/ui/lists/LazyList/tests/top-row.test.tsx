import { act, render, screen } from '@testing-library/react-native';
import { listPlace } from '../../../../testing/list-window';
import { AppText } from '../../../primitives/AppText';
import { LazyList } from '../LazyList';

// The chats screen: a title, a search field and two rows of chips (225 dp) over compact rows.
// FlashList picks the rows to draw from how far it believes the list is scrolled. Were the list's
// own place on the screen counted as scrolling, the top row would stay an empty slot.

interface Row {
  id: string;
}
const rowsOf = (n: number, kind: string): Row[] =>
  Array.from({ length: n }, (_, i) => ({ id: `${kind}${i}` }));
const chats = rowsOf(50, 'chat');
const draw = ({ item }: { item: Row }) => <AppText>{item.id}</AppText>;
const keyOf = (r: Row) => r.id;
const list = (data: Row[]) => (
  <LazyList testID="lazy" data={data} keyExtractor={keyOf} renderItem={draw} />
);

const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));
const scrollTo = (y: number) =>
  act(async () => {
    jest.advanceTimersByTime(16);
    const nativeEvent = {
      contentOffset: { x: 0, y },
      contentSize: { width: 400, height: 3200 },
      layoutMeasurement: { width: 400, height: 900 },
    };
    screen.getByTestId('lazy').props.onScroll({ nativeEvent });
  });
const drag = async (...offsets: number[]) => {
  for (const y of offsets) await scrollTo(y);
  await wait(500);
};

beforeEach(() => {
  jest.useFakeTimers();
  listPlace({ above: 225, row: 61 });
});
afterEach(() => jest.useRealTimers());

test('the first painted frame already has the first row', async () => {
  await render(list(chats));
  expect(screen.queryByText('chat0')).not.toBeNull();
});

test.each([
  ['a small nudge down and back', [6, 14, 20, 0]],
  ['a fast way back up, told in two steps', [40, 80, 120, 200, 90, 0]],
])('%s: the first row is drawn again', async (_name, offsets) => {
  await render(list(chats));
  await wait(500);
  await drag(...offsets);
  expect(screen.queryByText('chat0')).not.toBeNull();
});

test.each([230, 290])('at rest %i dp down: the row at the list’s top edge is drawn', async (y) => {
  await render(list(chats));
  await wait(500);
  await drag(...Array.from({ length: 10 }, (_, i) => ((i + 1) * y) / 10));
  expect(screen.queryByText(`chat${Math.floor(y / 61)}`)).not.toBeNull();
});

test('a short chip from further down, then all the chats: the first row is drawn', async () => {
  const view = await render(list(chats));
  await wait(500);
  await drag(50, 100, 150, 230);
  await view.rerender(list(rowsOf(3, 'waiting')));
  await drag(0);
  await view.rerender(list(chats));
  await wait(500);
  expect(screen.queryByText('chat0')).not.toBeNull();
});

test('a new chat in front after a nudge is drawn', async () => {
  const view = await render(list(chats));
  await wait(500);
  await drag(6, 14, 20, 0);
  await view.rerender(list([{ id: 'new' }, ...chats]));
  await wait(500);
  expect(screen.queryByText('new')).not.toBeNull();
});
