import { stageFlags } from './room-stage.helpers';

const access = { call: jest.fn(), lessonId: 'l-1', token: 'tok' };
const books = (open: boolean, withAccess = true) => ({ open, access: withAccess ? access : null });
const only = (kind: 'book' | 'mushaf' | 'grid') => ({
  book: kind === 'book',
  mushaf: kind === 'mushaf',
  grid: kind === 'grid',
});

test('a shared book wins, then the shared mushaf page, else the videos', () => {
  expect(stageFlags({ books: books(true), mushaf: { open: true } })).toEqual(only('book'));
  expect(stageFlags({ books: books(false), mushaf: { open: true } })).toEqual(only('mushaf'));
  expect(stageFlags({ books: books(false), mushaf: { open: false } })).toEqual(only('grid'));
});

test('a book the room cannot read (no lesson) leaves the videos', () => {
  expect(stageFlags({ books: books(true, false), mushaf: { open: false } })).toEqual(only('grid'));
});
