import { t } from '@ab/mobile-kit';
import { LESSON_PICK } from './lesson-pick';

test('a lesson takes a PDF, audio or an image, and asks for the camera in its own words', () => {
  expect(LESSON_PICK).toEqual({
    documents: ['application/pdf', 'audio/*', 'image/*'],
    camera: { rationale: t.lessonFiles.cameraRationale, confirm: t.inbox.composer.takePhoto },
  });
});
