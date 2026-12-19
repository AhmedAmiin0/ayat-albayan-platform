import { callScreenMotion, callScreenSize } from '@ab/catalog';
import { usePulse } from '../../../motion/use-pulse';
import type { CallHeaderProps } from './CallHeader.types';

const { glow } = callScreenMotion;
const SPREAD = (callScreenSize.liveHalo - callScreenSize.liveDot) / 2;

/** The live dot breathes between its two glows; under Reduce Motion it stays fully lit. */
export function useCallHeader({ c, still }: Pick<CallHeaderProps, 'c' | 'still'>) {
  const pulse = usePulse({ duration: glow.ms, still });
  const breathing = pulse.interpolate({ inputRange: [0, 1], outputRange: [glow.low, glow.high] });
  const opacity = still ? 1 : breathing;
  const halo = `0 0 0 ${SPREAD}px ${c.liveGlow}`;
  return { opacity, halo };
}
