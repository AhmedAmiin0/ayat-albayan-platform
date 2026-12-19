// The family app's entry (package.json main): it names its audience for the shared session gate
// (@ab/mobile-kit: guardians and students stay signed in, staff get «wrongApp»), then the router.
// The lesson call (docs/79 §4-5): the lock-screen activity's own root, and the task a data-only
// call push runs when it wakes a killed app.
import {
  defineLessonCallTask,
  installMobileErrorReporting,
  registerLessonCallRoot,
  setAudience,
} from '@ab/mobile-kit';
import { familyCallLink } from '@/push';
import 'expo-router/entry';

setAudience('family');
registerLessonCallRoot();
defineLessonCallTask({ link: familyCallLink });
// Optional error tracker: nothing at all unless the build sets EXPO_PUBLIC_SENTRY_DSN.
installMobileErrorReporting('family-mobile');
