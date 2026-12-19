// The app's entry (package.json main). The push sync task (docs/43 §5) is defined here, when the
// bundle loads (after the router entry's import, as imports run first): a message push that starts
// the app in the background with no screen (Android, killed) loads this bundle and runs the task.
// The lesson call (docs/79 §4-5): the lock-screen activity's own root, and the task a data-only
// call push runs when it wakes a killed app.
import {
  defineLessonCallTask,
  installMobileErrorReporting,
  registerLessonCallRoot,
} from '@ab/mobile-kit';
import { staffCallLink } from '@/core/push/lesson-call';
import { definePushSyncTask } from '@/inbox/thread/local/push-task';
import 'expo-router/entry';

definePushSyncTask();
registerLessonCallRoot();
defineLessonCallTask({ link: staffCallLink });
// Optional error tracker: nothing at all unless the build sets EXPO_PUBLIC_SENTRY_DSN.
installMobileErrorReporting('staff-mobile');
