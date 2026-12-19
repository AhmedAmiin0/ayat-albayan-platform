import { defineLessonCallTask, registerLessonCallRoot } from '@ab/mobile-kit';
import { familyCallLink } from '@/push';

jest.mock('expo-router/entry', () => ({}));
jest.mock('@ab/mobile-kit', () => ({
  ...jest.requireActual('@ab/mobile-kit'),
  installMobileErrorReporting: jest.fn(),
  setAudience: jest.fn(),
  registerLessonCallRoot: jest.fn(),
  defineLessonCallTask: jest.fn(),
}));

// docs/79 §4: the lock-screen activity mounts the call screen alone, and a killed app's call push
// runs the call task, so both are set up when the bundle loads, beside the router.
test('the entry registers the call screen and the call task with the family room link', async () => {
  await import('./index');
  expect(registerLessonCallRoot).toHaveBeenCalled();
  expect(defineLessonCallTask).toHaveBeenCalledWith({ link: familyCallLink });
});
