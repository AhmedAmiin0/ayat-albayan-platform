import { callScreen } from '@ab/catalog';
import { useWindowDimensions } from 'react-native';
import { useA11yPref } from '../../primitives/use-a11y-pref';
import { archFit, callTexts } from './lesson-call.helpers';
import type { LessonCallProps } from './LessonCall.types';

/** The board's colours from the scheme, Reduce Motion, the arch's fit, and every string. */
export function useLessonCall(props: LessonCallProps) {
  const still = useA11yPref('reduceMotion');
  const { height, fontScale } = useWindowDimensions();
  const fit = archFit(height, fontScale);
  return { c: callScreen[props.scheme], still, fit, ...callTexts(props) };
}
