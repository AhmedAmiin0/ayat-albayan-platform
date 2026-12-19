import { Platform } from 'react-native';
import { nativeLessonCall } from './lesson-call.native.adapter';
import { noopLessonCall } from './lesson-call.noop.adapter';
import type { LessonCallPort } from './lesson-call.port';

/** The port of this phone: the module on Android when linked, else the noop (docs/79 §3). */
export function lessonCallPort(): LessonCallPort {
  if (Platform.OS !== 'android') return noopLessonCall;
  return nativeLessonCall() ?? noopLessonCall;
}
