import { AppRegistry } from 'react-native';
import { LessonCallRoot } from './LessonCallRoot';

/** The RN component LessonCallActivity mounts (getMainComponentName "LessonCall"). */
export const LESSON_CALL_COMPONENT = 'LessonCall';

/** Called from each app's entry, beside the router's own registration. */
export function registerLessonCallRoot(): void {
  AppRegistry.registerComponent(LESSON_CALL_COMPONENT, () => LessonCallRoot);
}
