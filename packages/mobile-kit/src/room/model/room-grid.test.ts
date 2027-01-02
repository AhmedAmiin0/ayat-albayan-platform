import { tile } from '../state/room-test-kit';
import { gridRows, orderTiles, type GridSpace } from './room-grid';

const PHONE: GridSpace = { width: 344, height: 360, gap: 8 };
const UPRIGHT = { video: {}, ratio: 9 / 16 };
const WIDE = { video: {}, ratio: 16 / 9 };
const me = tile({ key: 'me:camera', local: true });
const a = tile({ key: 'a:camera' });
const b = tile({ key: 'b:camera' });
const c = tile({ key: 'c:camera' });
const share = tile({ key: 'a:screen', screen: true });

const keys = (tiles: Parameters<typeof gridRows>[0], space = PHONE) =>
  gridRows(tiles, space).map((row) => row.tiles.map((x) => x.key));
const pair = (one: object, other: object, space = PHONE) =>
  gridRows(
    [
      { ...me, ...one },
      { ...a, ...other },
    ],
    space,
  )[0]?.stacked === true
    ? 'stacked'
    : 'side by side';

test('shared screens first, oneself last', () => {
  expect(orderTiles([me, a, share]).map((x) => x.key)).toEqual([
    'a:screen',
    'a:camera',
    'me:camera',
  ]);
});

test('rows: a screen alone and twice as high, the cameras paired once there are three', () => {
  expect(keys([me])).toEqual([['me:camera']]);
  expect(keys([me, a])).toEqual([['a:camera', 'me:camera']]);
  const rows = gridRows([me, a, b, c, share], PHONE);
  expect(rows.map((row) => [row.tiles.map((x) => x.key), row.flex])).toEqual([
    [['a:screen'], 2],
    [['a:camera', 'b:camera'], 1],
    [['c:camera', 'me:camera'], 1],
  ]);
  expect(rows.some((row) => row.stacked)).toBe(false);
  expect(keys([])).toEqual([]);
});

test.each([
  ['a phone with the share buttons', 344, 360],
  ['a small phone with them', 344, 205],
  ['a large phone', 396, 660],
  ['a tablet', 784, 950],
])('two pictures on %s: upright ones side by side, wide ones stacked', (_, width, height) => {
  const space = { width, height, gap: 8 };
  expect(pair(UPRIGHT, UPRIGHT, space)).toBe('side by side');
  expect(pair(WIDE, WIDE, space)).toBe('stacked');
});

test('one picture alone decides; without any, and with one of no known size, they are stacked', () => {
  expect(pair(UPRIGHT, {})).toBe('side by side');
  expect(pair({}, WIDE)).toBe('stacked');
  expect(pair({}, {})).toBe('stacked');
  expect(pair({ video: {} }, { video: {} })).toBe('stacked');
  expect(pair({ ratio: 9 / 16 }, {})).toBe('stacked');
});

test('an upright and a wide one: the layout in which the one cut most shows more', () => {
  expect(pair(UPRIGHT, WIDE, { ...PHONE, height: 640 })).toBe('stacked');
  expect(pair(UPRIGHT, WIDE, { ...PHONE, height: 205 })).toBe('side by side');
});

test('over the two a shared screen takes its room first', () => {
  const beside = gridRows([share, { ...me, ...UPRIGHT }, { ...a, ...UPRIGHT }], PHONE);
  expect(beside.map((row) => [row.stacked, row.flex])).toEqual([
    [false, 2],
    [false, 1],
  ]);
  const over = gridRows([share, { ...me, ...WIDE }, { ...a, ...WIDE }], { ...PHONE, height: 800 });
  expect(over.map((row) => [row.stacked, row.flex])).toEqual([
    [false, 2],
    [true, 2],
  ]);
});
