import { callScreenMotion, callScreenSize } from '@ab/catalog';
import { useCycle } from '../../../../motion/use-cycle';
import type { RosetteProps } from './Rosette.types';

/** One slow turn every 90 s, centred on the avatar; Reduce Motion leaves it at 0°. */
export function useRosette({ still }: Pick<RosetteProps, 'still'>) {
  const turn = useCycle({ duration: callScreenMotion.rosette.ms, still });
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const { arch, avatar, avatarTop, rosette } = callScreenSize;
  const place = { top: avatarTop + (avatar - rosette) / 2, start: (arch.width - rosette) / 2 };
  return { rotate, place };
}
