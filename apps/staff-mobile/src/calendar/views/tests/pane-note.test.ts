import { t } from '@ab/mobile-kit';
import { paneNote } from '@/calendar/views/PaneNote/pane-note.helpers';

const read = { data: [], isPlaceholderData: false, fetchStatus: 'idle' as const };

test('a fresh period says nothing', () => {
  expect(paneNote(read)).toBeNull();
});

test('the last period shown while the next loads says it is updating', () => {
  expect(paneNote({ ...read, isPlaceholderData: true, fetchStatus: 'fetching' })).toBe(
    t.scheduleViews.updating,
  );
});

test('offline with a saved period says the saved schedule is shown', () => {
  expect(paneNote({ ...read, fetchStatus: 'paused' })).toBe(t.scheduleViews.offline);
  expect(paneNote({ ...read, data: undefined, fetchStatus: 'paused' })).toBeNull();
});
