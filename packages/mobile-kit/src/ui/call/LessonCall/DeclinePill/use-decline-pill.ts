import { shape, space } from '@ab/catalog';
import type { PressableStateCallbackType } from 'react-native';
import { pressScale } from '../../../primitives/Button';
import { useA11yPref } from '../../../primitives/use-a11y-pref';
import type { DeclinePillProps } from './DeclinePill.types';

/** The red pill's look; it shrinks a touch while pressed, unless Reduce Motion is on. */
export function useDeclinePill({ c }: Pick<DeclinePillProps, 'c'>) {
  const still = useA11yPref('reduceMotion');
  const pressStyle = ({ pressed }: PressableStateCallbackType) => ({
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: space[2],
    minHeight: shape.control.touch,
    paddingHorizontal: space[5],
    borderRadius: shape.radius.pill,
    backgroundColor: c.declineFill,
    borderWidth: shape.stroke.thin,
    borderColor: c.declineEdge,
    transform: [{ scale: pressScale(pressed, still) }],
  });
  return { pressStyle };
}
