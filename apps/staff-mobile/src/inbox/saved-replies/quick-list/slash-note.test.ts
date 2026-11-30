import { t } from '@ab/mobile-kit';
import { slashNote } from './slash-note';

test('a failed read says so, even while a retry loads', () => {
  expect(slashNote({ failed: true, loading: true, search: 'x' })).toBe(t.savedReplies.loadError);
});

test('while loading: the loading line', () => {
  expect(slashNote({ failed: false, loading: true, search: '' })).toBe(t.common.loading);
});

test('a search with no match, or no replies at all', () => {
  expect(slashNote({ failed: false, loading: false, search: 'x' })).toBe(t.savedReplies.noMatch);
  expect(slashNote({ failed: false, loading: false, search: '' })).toBe(t.savedReplies.emptyShared);
});
