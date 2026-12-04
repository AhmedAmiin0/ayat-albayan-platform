import { ApiError, t } from '@ab/mobile-kit';
import { photoNote, viewerLabel } from '@/inbox/messages/photo/PhotoPreview/photo-note';

test('no error gives no note', () => {
  expect(photoNote(null, 'photo')).toBeNull();
});

test('a problem that ends here gives its note, a retryable one gives none', () => {
  expect(photoNote(new ApiError(410, {}), 'photo')).toBe(t.inbox.mediaExpired);
  expect(photoNote(new Error('network'), 'photo')).toBeNull();
});

test('the viewer label adds the caption only when there is one', () => {
  expect(viewerLabel('photo', 'hello')).toBe('photo · hello');
  expect(viewerLabel('photo', null)).toBe('photo');
  expect(viewerLabel('photo', '')).toBe('photo');
});
