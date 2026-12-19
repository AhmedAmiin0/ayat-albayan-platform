import { callScreenMotion } from '@ab/catalog';
import { usePulse } from '../../../../motion/use-pulse';
import type { SparkleProps } from './Sparkle.types';

const { twinkle } = callScreenMotion;

/** Full at rest; dims and comes back, each sparkle from its own moment. */
export function useSparkle({ spot, still }: Pick<SparkleProps, 'spot' | 'still'>) {
  const pulse = usePulse({ duration: twinkle.ms, lead: spot.lead, still });
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, twinkle.low] });
  return { opacity };
}
