import { callScreen } from '@ab/catalog';
import { useA11yPref } from '../../primitives/use-a11y-pref';
import { callTexts } from './lesson-call.helpers';
import type { LessonCallProps } from './LessonCall.types';

/** The board's colours from the scheme, Reduce Motion, and every string from the props. */
export function useLessonCall(props: LessonCallProps) {
  const still = useA11yPref('reduceMotion');
  return { c: callScreen[props.scheme], still, ...callTexts(props) };
}
