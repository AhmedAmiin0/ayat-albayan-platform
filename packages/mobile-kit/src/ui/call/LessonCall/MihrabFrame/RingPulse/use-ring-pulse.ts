import { callScreenMotion } from '@ab/catalog';
import { useCycle } from '../../../../motion/use-cycle';
import type { RingPulseProps } from './RingPulse.types';

const { pulse } = callScreenMotion;

/** Spreads to 1.8× and fades out, again and again; Reduce Motion leaves it on the avatar's edge. */
export function useRingPulse({ n, still }: Pick<RingPulseProps, 'n' | 'still'>) {
  const wave = useCycle({ duration: pulse.ms, delay: (n - 1) * pulse.delay, still });
  const scale = wave.interpolate({ inputRange: [0, 1], outputRange: [1, pulse.scale] });
  const opacity = wave.interpolate({ inputRange: [0, 1], outputRange: [pulse.opacity, 0] });
  return { scale, opacity };
}
