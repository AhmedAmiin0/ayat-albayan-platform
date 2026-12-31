import { expect, it } from 'vitest';
import { INBOX_DENSITY_KEY } from '../../messaging/inbox/chat-lists/density/inbox-density.store';
import { PICKED_CHILD_KEY } from '../../people/portal/app/pick-store';
import { SEEN_REPORTS_KEY } from '../../people/portal/report-seen';
import { RESUME_KEY } from '../../teaching/audio-player/resume';
import { forgetSavedBook } from '../../teaching/lesson-room/books/store/book-saved';
import { forgetSavedMushaf } from '../../teaching/lesson-room/mushaf/store/mushaf-saved';
import { memoryMushafStorage } from '../../teaching/lesson-room/mushaf/testing/mushaf-storage.fake';
import { HOME_PREFS_KEY } from '../../teaching/teacher-home/home-prefs';

// Another name here means that installed apps no longer find what they saved.

it.each([
  [RESUME_KEY, 'ab.player.resume'],
  [PICKED_CHILD_KEY, 'ab.portal.picked-child'],
  [SEEN_REPORTS_KEY, 'ab.portal.seen-reports'],
  [HOME_PREFS_KEY, 'ab.teacher.home.v1'],
  [INBOX_DENSITY_KEY, 'ab.inbox.density'],
])('%s keeps its name', (name, saved) => {
  expect(name).toBe(saved);
});

it.each([
  ['mushaf:lesson-L1', forgetSavedMushaf],
  ['book:lesson-L1', forgetSavedBook],
])('the room keeps its page under %s', (name, forget) => {
  const storage = memoryMushafStorage();
  storage.write(name, 'saved');
  storage.write(`${name}2`, 'another room');
  forget({ key: 'lesson-L1', storage });
  expect(storage.read(name)).toBeNull();
  expect(storage.read(`${name}2`)).toBe('another room');
});
