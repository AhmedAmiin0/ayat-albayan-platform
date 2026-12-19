import { callScreenSize } from '@ab/catalog';
import { View } from 'react-native';
import { ArchArt } from '../mihrab-icons';
import { CallAvatar } from './CallAvatar';
import { Lantern } from './Lantern';
import type { MihrabFrameProps } from './MihrabFrame.types';
import { RingPulse } from './RingPulse';
import { Rosette } from './Rosette';

/**
 * The gold mihrab framing the caller: the rosette turning behind the avatar, two ring pulses
 * spreading from it, and the lantern swinging from the arch's top.
 */
export function MihrabFrame({ c, still, letter, avatarLabel }: MihrabFrameProps) {
  const { arch, avatar, avatarTop } = callScreenSize;
  const avatarBox = {
    position: 'absolute',
    top: avatarTop,
    start: (arch.width - avatar) / 2,
    width: avatar,
    height: avatar,
  } as const;
  return (
    <View style={{ width: arch.width, height: arch.height }}>
      <Rosette color={c.rosette} still={still} />
      <ArchArt c={c} />
      <Lantern c={c} still={still} />
      <View style={avatarBox}>
        <RingPulse n={1} color={c.pulse} still={still} />
        <RingPulse n={2} color={c.pulse} still={still} />
        <CallAvatar c={c} letter={letter} label={avatarLabel} />
      </View>
    </View>
  );
}
