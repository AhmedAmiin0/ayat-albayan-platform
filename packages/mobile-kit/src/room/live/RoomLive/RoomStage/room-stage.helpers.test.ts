import { shareButtons, stageFlags } from './room-stage.helpers';

const access = { call: jest.fn(), target: { kind: 'lesson', id: 'l-1' } as const, token: 'tok' };
const books = (open: boolean, withAccess = true) => ({ open, access: withAccess ? access : null });
const board = (shown: boolean) => ({ shown });
const only = (kind: 'board' | 'book' | 'mushaf' | 'grid') => ({
  board: kind === 'board',
  book: kind === 'book',
  mushaf: kind === 'mushaf',
  grid: kind === 'grid',
});

test('a shared book wins, then the shared mushaf page, else the videos', () => {
  const off = board(false);
  expect(stageFlags({ board: off, books: books(true), mushaf: { open: true } })).toEqual(
    only('book'),
  );
  expect(stageFlags({ board: off, books: books(false), mushaf: { open: true } })).toEqual(
    only('mushaf'),
  );
  expect(stageFlags({ board: off, books: books(false), mushaf: { open: false } })).toEqual(
    only('grid'),
  );
});

test('the open board wins over a shared book and page', () => {
  expect(stageFlags({ board: board(true), books: books(true), mushaf: { open: true } })).toEqual(
    only('board'),
  );
});

test('a book the room cannot read (no lesson) leaves the videos', () => {
  const shown = { board: board(false), books: books(true, false), mushaf: { open: false } };
  expect(stageFlags(shown)).toEqual(only('grid'));
});

test('the share buttons: books for a book leader, else the page; none under the board', () => {
  expect(shareButtons({ board: board(false), canShareBooks: true })).toEqual({
    books: true,
    mushaf: false,
  });
  expect(shareButtons({ board: board(false), canShareBooks: false })).toEqual({
    books: false,
    mushaf: true,
  });
  expect(shareButtons({ board: board(true), canShareBooks: true })).toEqual({
    books: false,
    mushaf: false,
  });
});
