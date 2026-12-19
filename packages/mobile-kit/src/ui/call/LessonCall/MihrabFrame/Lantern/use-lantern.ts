import { callScreenMotion, callScreenSize } from '@ab/catalog';
import { usePulse } from '../../../../motion/use-pulse';
import type { LanternProps } from './Lantern.types';

const { swing, glow } = callScreenMotion;
const TILT = `${swing.degrees}deg`;

/** Swings ±6° on its chain and its halo breathes; Reduce Motion hangs it straight and lit. */
export function useLantern({ still }: Pick<LanternProps, 'still'>) {
  const sway = usePulse({ duration: swing.ms, still });
  const breath = usePulse({ duration: glow.ms, still });
  const swinging = sway.interpolate({ inputRange: [0, 1], outputRange: [`-${TILT}`, TILT] });
  const breathing = breath.interpolate({ inputRange: [0, 1], outputRange: [glow.low, glow.high] });
  const box = callScreenSize.lantern;
  return { box, rotate: still ? '0deg' : swinging, glowOpacity: still ? glow.high : breathing };
}
